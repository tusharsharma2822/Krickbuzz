import ApiError from "./ApiError.js";

const activeMatches = new Set();

export const withMatchLock = async ( matchId, operation ) => {
    if (activeMatches.has(matchId)) {
        throw new ApiError(
            409,
            "Match operation in progress. Try again..."
        );
    }

    activeMatches.add(matchId);

    try {
        return await operation();
    } finally {
        activeMatches.delete(matchId);
    }
};