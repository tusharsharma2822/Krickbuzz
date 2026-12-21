import express from "express";
import morgan from "morgan";
import cors from "cors";
import cookieParser from "cookie-parser";

const app = express();

app.use(express.json());
app.use(morgan("dev"));
app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());


//middleware
//Routes
//Error Handling

app.get("/", (req,res) => {
    res.send("Hello from the backend of the Krickbuzz");
})

export default app;