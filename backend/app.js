import express from "express";
import morgan from "morgan";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { env } from "./config/env.js";
import healthRoutes from "./routes/health.routes.js";
import { notFound, errorHandler} from "./middleware/error.middleware.js";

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
        methods: [
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS"
        ],
        allowedHeaders: [
            "Content-Type",
            "Authorization"
        ]
    })
);

app.get("/", (req,res) => {
    res.send("Hello from the backend of the Krickbuzz");
})

app.use("/health", healthRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;