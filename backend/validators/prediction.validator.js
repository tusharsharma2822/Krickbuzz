import { z } from "zod";

import * as predictionConfig from "../config/prediction.js";

export const predictionSchema = z.object({

    innings: z.number()
        .int()
        .min(1)
        .max(2),

    over: z.number()
        .int()
        .min(0),

    bucket: z.enum(
        predictionConfig.PREDICTION_BUCKETS
    )

}).strict();