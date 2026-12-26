import {
    describe,
    it,
    expect
} from "vitest";

import {
    render,
    screen
} from "@testing-library/react";

import BallItem from
    "../features/commentary/components/BallItem.jsx";

import {
    getFactualCommentary,
    getCommentary,
    getCommentaryStatus
} from "../utils/commentary.js";

import {
    applyCommentaryEvent
} from "../utils/liveMatch.js";

const ball = {
    type: "ball",
    matchId: "demo",
    seq: 101,
    cycle: 1,
    innings: 2,
    over: 15,
    ball: 3,
    batter: "Glenn Maxwell",
    bowler: "Jasprit Bumrah",
    runs: 6,
    extraRuns: 0,
    extraType: "none",
    isLegal: true,
    isWicket: false,
    totalRuns: 148,
    totalWickets: 3,
    legalBalls: 93,
    commentary: null,
    commentaryStatus: "pending"
};

const aiCommentary =
    "SIX! Maxwell adds six runs to Australia's total.";

describe("Phase 21 - AI Commentary", () => {

    it("generates factual six commentary", () => {
        expect(
            getFactualCommentary(ball)
        ).toMatch(/SIX!/);
    });

    it("generates factual four commentary", () => {
        expect(
            getFactualCommentary({
                ...ball,
                runs: 4
            })
        ).toMatch(/FOUR!/);
    });

    it("generates wicket commentary", () => {
        expect(
            getFactualCommentary({
                ...ball,
                runs: 0,
                isWicket: true
            })
        ).toMatch(/Wicket!/);
    });

    it("generates dot ball commentary", () => {
        expect(
            getFactualCommentary({
                ...ball,
                runs: 0
            })
        ).toMatch(/Dot ball/i);
    });

    it("handles wide deliveries", () => {
        expect(
            getFactualCommentary({
                ...ball,
                runs: 0,
                extraRuns: 1,
                extraType: "wide",
                isLegal: false
            })
        ).toMatch(/Wide ball/i);
    });

    it("prefers existing AI commentary", () => {
        expect(
            getCommentary({
                ...ball,
                commentary: aiCommentary
            })
        ).toBe(aiCommentary);
    });

    it("identifies pending commentary", () => {
        expect(
            getCommentaryStatus(ball)
        ).toBe("pending");
    });

    it("renders pending commentary state", () => {
        render(
            <BallItem ball={ball}/>
        );

        expect(
            screen.getByText(
                "Commentary pending"
            )
        ).toBeInTheDocument();
    });

    it("renders completed AI commentary", () => {
        render(
            <BallItem
                ball={{
                    ...ball,
                    commentary: aiCommentary,
                    commentaryStatus: "completed",
                    commentarySource: "ai"
                }}
            />
        );

        expect(
            screen.getByText(aiCommentary)
        ).toBeInTheDocument();

        expect(
            screen.getByText("AI commentary")
        ).toBeInTheDocument();

        expect(
            screen.queryByText(
                "Commentary pending"
            )
        ).not.toBeInTheDocument();
    });

    it("updates existing ball without duplication", () => {
        const { rerender } = render(
            <BallItem ball={ball}/>
        );

        const updatedBalls =
            applyCommentaryEvent(
                [ball],
                {
                    type: "commentary",
                    matchId: "demo",
                    seq: 101,
                    commentary: aiCommentary,
                    source: "ai"
                }
            );

        expect(updatedBalls).toHaveLength(1);

        rerender(
            <BallItem ball={updatedBalls[0]}/>
        );

        expect(
            screen.getByText(aiCommentary)
        ).toBeInTheDocument();

        expect(
            screen.queryByText(
                "Commentary pending"
            )
        ).not.toBeInTheDocument();
    });
});