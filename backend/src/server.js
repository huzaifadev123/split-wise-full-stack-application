import app from "./app.js";
import { connectToDatabase } from "./db/connect.js";
import { UPLOAD_STAGING_DIR, UPLOAD_DIR } from "./utils/upload-storage.js";
import { mkdir } from "node:fs/promises";

async function startServer() {
  if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32) {
    throw new Error("JWT_SECRET must be set to at least 32 bytes.");
  }

  await mkdir(UPLOAD_DIR, { recursive: true });
  await mkdir(UPLOAD_STAGING_DIR, { recursive: true });
  await connectToDatabase();

  const port = Number(process.env.PORT) || 5000;
  app.listen(port, () => {
    console.log(`Backend listening on port ${port}.`);
  });
}

startServer().catch((error) => {
  console.error("Backend startup failed:", error);
  process.exitCode = 1;
});
