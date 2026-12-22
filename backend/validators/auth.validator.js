import { z } from "zod";

const emailSchema = z.string()
    .trim()
    .email("Invalid email address")
    .max(250)
    .transform((email) => email.toLowerCase()
);

const passwordSchema = z.string()
    .min(8, "Password must be atleast 8 characters long")
    .refine(
        (password) => Buffer.byteLength(password, "utf8") <= 72,
        "Password must not exceed 72 bytes"
);

export const signupSchema = z.object({
    name: z.string()
        .trim()
        .min(3, "Name must be atleast 3 characters long")
        .max(100),

    email: emailSchema,

    password: passwordSchema
}).strict();

export const loginSchema = z.object({
    email: emailSchema,

    password: z.string()
        .min(1)
        .refine(
            (password) => Buffer.byteLength(password, "utf8") <= 72,
            "Invalid Password Length"
        )
}).strict();