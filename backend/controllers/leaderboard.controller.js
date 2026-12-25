import * as leaderboardService from "../services/leaderboard.service.js";
import * as matchValidator from "../validators/match.validator.js";

export const getLeaderboard = async ( req, res, next) => {
    try {
        const matchId = matchValidator.matchIdSchema.parse(
            req.params.id
        );

        const leaderboard = await leaderboardService.getLeaderboard(matchId);

        return res.status(200).json({leaderboard});
    } catch (error) {
        next(error);
    }
};