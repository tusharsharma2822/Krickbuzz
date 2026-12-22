import bcrypt from "bcryptjs";

import {
    connectDatabase,
    disconnectDatabase
} from "../config/db.js";

import User from "../models/user.model.js";

import {
    signupSchema
} from "../validators/auth.validator.js";

const createAdmin = async () => {

    try {

        const admin = signupSchema.parse({

            name: process.env.ADMIN_NAME,

            email: process.env.ADMIN_EMAIL,

            password: process.env.ADMIN_PASSWORD
        });

        await connectDatabase();

        await User.createIndexes();

        const existingUser = await User.findOne({
            email: admin.email
        });

        if (existingUser) {

            throw new Error(
                "A user with this email already exists"
            );
        }

        const hashedPassword = await bcrypt.hash(
            admin.password,
            12
        );

        const user = await User.create({

            name: admin.name,

            email: admin.email,

            password: hashedPassword,

            role: "admin"
        });

        console.log("Admin created successfully");

        console.log(`Email: ${user.email}`);
        console.log(`Role: ${user.role}`);

    } catch (error) {

        console.error(
            "Admin creation failed:",
            error.message
        );

        process.exitCode = 1;

    } finally {

        await disconnectDatabase();
    }
};

createAdmin();