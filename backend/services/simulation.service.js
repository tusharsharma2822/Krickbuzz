import Match from "../models/match.model.js";
import Ball from "../models/ball.model.js";

import ApiError from "../utils/ApiError.js";

import { teams } from "../config/players.js";

import * as scoring from "../utils/scoring.js";
import * as deliveryUtils from "../utils/delivery.js";
import * as matchLifecycle from "../utils/matchLifecycle.js";
import * as realtimeService from "./realtime.service.js";
import * as matchLock from "../utils/matchLock.js";
import * as predictionWorker from "../workers/prediction.worker.js";

const recoverMatchState = async (match) => {

    const latestBall = await Ball.findOne({
        matchId: match.matchId
    }).sort({ seq: -1 }).lean();

    if (
        latestBall &&
        latestBall.seq > match.lastSeq
    ) {

        if (!latestBall.matchState) {

            throw new Error(
                "Missing recovery snapshot"
            );
        }

        match.set(latestBall.matchState);

        await match.save();
    }

    return match;
};

const simulateDelivery = async (
    matchId,
    customDelivery
) => {

    let match = await Match.findOne({
        matchId
    });

    if (!match) {

        throw new ApiError(
            404,
            "Match not found"
        );
    }

    match = await recoverMatchState(match);

    if (
        match.status === "completed" &&
        match.isDemo
    ) {

        matchLifecycle.resetDemoMatch(match);
    }

    if (match.status !== "live") {

        throw new ApiError(
            409,
            "Match is not live"
        );
    }

    const inningsIndex =
        match.currentInnings - 1;

    const currentInnings =
        match.innings[inningsIndex].toObject();

    const battingPlayers =
        teams[currentInnings.battingTeam];

    const bowlingPlayers =
        teams[currentInnings.bowlingTeam];

    if (!battingPlayers || !bowlingPlayers) {

        throw new ApiError(
            400,
            "Team configuration not found"
        );
    }

    const delivery = {

        ...(
            customDelivery ??
            deliveryUtils.generateDelivery()
        )
    };

    // Ordinary dismissal is not allowed
    // during a free hit.

    if (currentInnings.freeHit) {

        delivery.isWicket = false;
    }

    const batter =
        battingPlayers.batters[
            currentInnings.strikerIndex
        ];

    const overNumber = Math.floor(
        currentInnings.legalBalls / 6
    );

    const bowler =
        bowlingPlayers.bowlers[
            overNumber %
            bowlingPlayers.bowlers.length
        ];

    const result = scoring.applyDelivery(
        currentInnings,
        delivery
    );

    const updatedInnings = result.innings;

    // Free hit continues after another
    // illegal delivery.

    updatedInnings.freeHit =

        delivery.extraType === "no-ball" ||

        (
            currentInnings.freeHit &&
            !result.isLegal
        );

    // Rotate strike after odd bat runs.

    if (
        (delivery.runs ?? 0) % 2 !== 0
    ) {

        matchLifecycle.rotateStrike(
            updatedInnings
        );
    }

    // Replace dismissed batter.

    if (
        delivery.isWicket &&
        updatedInnings.wickets < 10
    ) {

        updatedInnings.strikerIndex =
            updatedInnings.nextBatterIndex;

        updatedInnings.nextBatterIndex += 1;
    }

    // Rotate strike at the end of an over.

    if (
        result.isLegal &&
        updatedInnings.legalBalls % 6 === 0
    ) {

        matchLifecycle.rotateStrike(
            updatedInnings
        );
    }

    const target =

        match.currentInnings === 2

            ? match.target

            : null;

    const inningsCompleted =
        scoring.isInningsComplete(
            updatedInnings,
            match.totalOvers,
            target
        );

    updatedInnings.completed =
        inningsCompleted;

    match.innings[inningsIndex] =
        updatedInnings;

    const ballInnings =
        match.currentInnings;

    const ballCycle = match.cycle;

    // Handle innings transition.

    if (inningsCompleted) {

        if (match.currentInnings === 1) {

            match.target =
                updatedInnings.runs + 1;

            match.currentInnings = 2;

        } else {

            match.status = "completed";

            match.result =
                matchLifecycle.calculateResult(
                    match
                );
        }
    }

    const nextSeq = match.lastSeq + 1;

    match.lastSeq = nextSeq;

    const matchState = {

        innings: match.innings.map(
            (innings) => innings.toObject()
        ),

        currentInnings: match.currentInnings,

        target: match.target,

        status: match.status,

        result: match.result,

        cycle: match.cycle,

        lastSeq: nextSeq
    };

    // Persist ball before updating scoreboard.

    const ball = await Ball.create({

        matchId,

        seq: nextSeq,

        cycle: ballCycle,

        innings: ballInnings,

        over: result.over,

        ball: result.ball,

        batter,

        bowler,

        runs: delivery.runs ?? 0,

        extraRuns: delivery.extraRuns ?? 0,

        extraType: delivery.extraType ?? "none",

        isLegal: result.isLegal,

        isWicket: delivery.isWicket ?? false,

        totalRuns: updatedInnings.runs,

        totalWickets: updatedInnings.wickets,

        legalBalls: updatedInnings.legalBalls,

        overs: result.overs,

        runRate: result.runRate,

        inningsCompleted,

        matchCompleted:
            match.status === "completed",

        freeHit:
            currentInnings.freeHit,

        matchState
    });

    await match.save();

    const ballData = ball.toObject();

    delete ballData.matchState;

    const ballEvent = {

        ...ballData,

        type: "ball"
    };

    // Broadcast only after persistence.

    realtimeService.publishBall(ballEvent);

    return ballEvent;
};

export const simulateBall = async (
    matchId,
    customDelivery = null
) => {

    return matchLock.withMatchLock(

        matchId,

        async () => {

            const ball = await simulateDelivery(
                matchId,
                customDelivery
            );

            try {

                await predictionWorker.processBall(
                    ball
                );

            } catch (error) {

                console.error(

                    "Prediction settlement failed:",

                    error.message
                );
            }

            return ball;
        }
    );
};