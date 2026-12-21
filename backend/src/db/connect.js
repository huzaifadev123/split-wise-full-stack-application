import mongoose from "mongoose";
import { z } from "zod";

export async function connectToDatabase() {
  const parsedUri = z
    .string({ error: "MONGODB_URI must be set." })
    .min(1, { error: "MONGODB_URI must be set." })
    .safeParse(process.env.MONGODB_URI);
  if (!parsedUri.success) {
    throw new Error(parsedUri.error.issues[0]?.message || "Invalid MongoDB URI.");
  }

  await mongoose.connect(`${parsedUri.data}/splitwise`);
}
