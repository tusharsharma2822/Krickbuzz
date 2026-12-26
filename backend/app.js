import express from "express";
import morgan from "morgan";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { env } from "./config/env.js";
import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";
import matchRoutes from "./routes/match.routes.js";
import * as errorMiddleware from "./middleware/error.middleware.js";

const app = express();

app.use(express.json());
app.use(morgan("dev"));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
        origin: env.CLIENT_URL,
        credentials: true,
    })
);

app.get("/", (req,res) => {
    res.send("Hello from the backend of the Krickbuzz");
})

// Legacy routes
app.use("/health", healthRoutes);
app.use("/auth", authRoutes);
app.use("/matches", matchRoutes);

// Assessment mandatory routes
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);

app.use(errorMiddleware.notFound);
app.use(errorMiddleware.errorHandler);

export default app;