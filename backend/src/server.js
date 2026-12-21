import app from "./app.js";
import { connectToDatabase } from "./db/connect.js";
import { z } from "zod";

const serverConfigSchema = z.object({
  JWT_SECRET: z
    .string({ error: "JWT_SECRET must be set to at least 32 bytes." })
    .refine((value) => Buffer.byteLength(value) >= 32, {
      error: "JWT_SECRET must be set to at least 32 bytes.",
    }),
  PORT: z.preprocess(
    (value) => (value === undefined || value === "" ? 5000 : Number(value)),
    z.number().int().min(1).max(65535),
  ),
});

async function startServer() {
  const config = serverConfigSchema.safeParse(process.env);
  if (!config.success) {
    throw new Error(config.error.issues[0]?.message || "Invalid server configuration.");
  }
  const { PORT: port } = config.data;
  await connectToDatabase();

  app.listen(port, () => {
    console.log(`Backend listening on port ${port}.`);
  });
}

startServer().catch((error) => {
  console.error("Backend startup failed:", error);
  process.exitCode = 1;
});
