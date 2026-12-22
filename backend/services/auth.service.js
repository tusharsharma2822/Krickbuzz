import bcrypt from "bcryptjs";

import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import { generateToken } from "../utils/jwt.js";

const SALT_ROUNDS = 12;

const dummyHash = bcrypt.hashSync(
    "unused-authentication-password",
    SALT_ROUNDS
);

export const sanitizeUser = (user) => {

    return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role
    };
};

export const registerUser = async ({
    name,
    email,
    password
}) => {

    const existingUser = await User.findOne({ email });

    if (existingUser) {

        throw new ApiError(
            409,
            "Email already registered"
        );
    }

    const hashedPassword = await bcrypt.hash(
        password,
        SALT_ROUNDS
    );

    const user = await User.create({
        name,
        email,
        password: hashedPassword,
        role: "fan"
    });

    return {
        token: generateToken(user),
        user: sanitizeUser(user)
    };
};

export const loginUser = async ({
    email,
    password
}) => {

    const user = await User.findOne({
        email
    }).select("+password");

    const isPasswordValid = await bcrypt.compare(
        password,
        user?.password || dummyHash
    );

    if (!user || !isPasswordValid) {

        throw new ApiError(
            401,
            "Invalid email or password"
        );
    }

    return {
        token: generateToken(user),
        user: sanitizeUser(user)
    };
};