import * as askService from "../services/ask.service.js";
import * as matchValidator from "../validators/match.validator.js";

export const ask = async (req, res, next) => {

    try {

        const matchId =
            matchValidator.matchIdSchema.parse(

                req.params.id
            );

        const result = await askService.askMatch(

            matchId,

            req.body.question
        );

        return res.status(200).json(result);

    } catch (error) {

        next(error);
    }
};
