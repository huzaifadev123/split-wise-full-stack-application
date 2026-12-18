import "dotenv/config";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import authRouter from "./routes/auth.routes.js";
import { UPLOAD_DIR } from "./utils/upload-storage.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "16kb" }));
app.use(
  "/uploads",
  express.static(UPLOAD_DIR, {
    dotfiles: "deny",
    index: false,
    setHeaders(response) {
      response.setHeader("X-Content-Type-Options", "nosniff");
    },
  }),
);
app.use("/api/auth", authRouter);

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
