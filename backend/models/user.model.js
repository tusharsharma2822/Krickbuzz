import mongoose from "mongoose";
import { maxLength, minLength } from "zod";

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            minLength: [3, "Name must be atleast 3 characters long"],
            maxLength: [100, "Name should not be longer than 100 characters long"]
        },

        email: {
            type: String,
            required: true,
            trim: true,
            unique: true,
            lowercase: true,
        },

        password: { 
            type: String,
            required: true,
            select: false
        },

        role: {
            type: String,
            enum: ["fan","admin"],
            default: "fan"
        }
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

const User = mongoose.model("User", userSchema);

export default User;
