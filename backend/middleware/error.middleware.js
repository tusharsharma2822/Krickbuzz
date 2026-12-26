
import { ZodError } from "zod";

import ApiError from "../utils/ApiError.js";

import { env } from "../config/env.js";

export const notFound = (req, res, next) => {

    next(

        new ApiError(

            404,

            "Route not found"
        )
    );
};

export const errorHandler = (

    error,

    req,

    res,

    next

) => {

    if (res.headersSent) {

        return next(error);
    }

    let statusCode = error.statusCode || 500;

    let message = error.message ||
        "Internal server error";

    let errors = error.errors || [];

    // Zod validation errors

    if (error instanceof ZodError) {

        statusCode = 400;

        message = "Validation failed";

        errors = error.issues.map(issue => ({

            field: issue.path.join("."),

            message: issue.message
        }));
    }

    // MongoDB duplicate key

    else if (error.code === 11000) {

        statusCode = 409;

        message = "Resource already exists";

        errors = [];
    }

    // MongoDB validation errors

    else if (

        error.name === "ValidationError" ||

        error.name === "CastError"

    ) {

        statusCode = 400;

        message = "Invalid request data";

        errors = [];
    }

    // JWT errors

    else if (

        error.name === "JsonWebTokenError" ||

        error.name === "TokenExpiredError" ||

        error.name === "NotBeforeError"

    ) {

        statusCode = 401;

        message = "Invalid or expired token";

        errors = [];
    }

    // Invalid JSON request

    else if (error.type === "entity.parse.failed") {

        statusCode = 400;

        message = "Invalid JSON request body";

        errors = [];
    }

    // Request payload too large

    else if (error.type === "entity.too.large") {

        statusCode = 413;

        message = "Request payload too large";

        errors = [];
    }

    if (

        !Number.isInteger(statusCode) ||

        statusCode < 400 ||

        statusCode > 599

    ) {

        statusCode = 500;
    }

    if (statusCode >= 500) {

        console.error(

            "[API ERROR]",

            error.name,

            error.message
        );

        if (env.NODE_ENV === "production") {

            message = statusCode === 503

                ? "Service temporarily unavailable"

                : "Internal server error";

            errors = [];
        }
    }

    const response = {

        message
    };

    if (errors.length) {

        response.errors = errors;
    }

    if (

        env.NODE_ENV === "development" &&

        statusCode >= 500

    ) {

        response.stack = error.stack;
    }

    return res.status(statusCode).json(response);
};
