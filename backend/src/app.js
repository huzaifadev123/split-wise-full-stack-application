import dotenv from "dotenv";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import authRouter from "./routes/auth.routes.js";
import tripsRouter from "./routes/trips.routes.js";
import usersRouter from "./routes/users.routes.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";

dotenv.config({ path: new URL("../.env", import.meta.url) });

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "16kb" }));
app.use("/api/auth", authRouter);
app.use("/api/trips", tripsRouter);
app.use("/api/users", usersRouter);

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
