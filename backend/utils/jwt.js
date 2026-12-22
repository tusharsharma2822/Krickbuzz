import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const generateToken = (user) => {
    return jwt.sign(
        {
            sub: user._id.toString()
        },
        env.JWT_SECRET,
        {
            algorithm: "HS256",
            expiresIn: env.JWT_EXPIRES_IN,
            issuer: "kricbuzz-live",
            audience: "kricbuzz-users"
        }
    );
};

export const verifyToken = (token) => {
    return jwt.verify(
        token,
        env.JWT_SECRET,
        {
            algorithms: ["HS256"],
            issuer: "kricbuzz-live",
            audience: "kricbuzz-users"
        }
    );
};