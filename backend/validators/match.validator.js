import { z } from "zod";

export const matchIdSchema = z.string()
    .trim()
    .min(1)
    .max(100);

export const ballsQuerySchema = z.object({

    since: z.coerce.number()
        .int()
        .min(0)
        .max(Number.MAX_SAFE_INTEGER)
        .default(0)

});