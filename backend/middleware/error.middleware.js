import ApiError from "../utils/ApiError.js";
import { env } from "../config/env.js";

export const notFound = (req, res, next) => {
    next(
        new ApiError(
            404, `Route not found: ${req.method} ${req.originalUrl}`
        )
    );
};

export const errorHandler = (error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    let statusCode = error.statusCode || error.status || 500;

    let message = error.message || "Internal Server Error";

    let errors = error.errors || [];

    //MongoDB duplicate key error
    if (error.code === 11000) {
        statusCode = 409;
        message = "Resource already exists";
        errors = [];
    }

    //MongoDB Validation error
    if (error.name === "ValidationError") {
        statusCode = 400;
        message = "Validation Failed";
        errors = Object.values(error.errors).map((item) => item.message);
    }

    //Invalid MongoDB ObjectID
    if (error.name === "CastError") {
        statusCode = 400;
        message = "Invalid resource identifier";
        errors = [];
    }

    //Zod Validation Error
    if (error.name === "ZodError") {
        statusCode = 400;
        message = "Request Validation Failed";

        errors = error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message
        }));
    }

    //JWT errors
    if (error.name === "JsonWebTokenError") {

        statusCode = 401;
        message = "Invalid authentication token";
    }

    if (error.name === "TokenExpiredError") {

        statusCode = 401;
        message = "Authentication token expired";
    }

    if (
        !Number.isInteger(statusCode) ||
        statusCode < 400 ||
        statusCode > 599
    ) {
        statusCode = 500;
    }

    if (statusCode >= 500) {

        console.error("[API ERROR]", error);

        message = "Internal server error";
        errors = [];
    }

    const response = {
        message
    };

    if (Array.isArray(errors) && errors.length > 0) {
        response.errors = errors;
    }

    if (env.NODE_ENV === "development") {
        response.stack = error.stack;
    }

    return res.status(statusCode).json(response);
}