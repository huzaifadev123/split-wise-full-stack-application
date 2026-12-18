import "dotenv/config";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const backendDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);

export const UPLOAD_DIR = path.resolve(
  backendDirectory,
  process.env.UPLOAD_DIR || "uploads",
);
export const UPLOAD_STAGING_DIR = path.join(UPLOAD_DIR, ".staging");

mkdirSync(UPLOAD_STAGING_DIR, { recursive: true });
