import jwt from "jsonwebtoken";
import { z } from "zod";
import User from "../models/User.js";

const authorizationSchema = z
  .string()
  .regex(/^Bearer\s+.+$/i, { error: "Authentication required." });
const tokenPayloadSchema = z.object({
  sub: z.string().min(1),
  tokenVersion: z.number().int().optional(),
});

export async function requireAuth(request, response, next) {
  const authorization = request.get("authorization");
  const parsedAuthorization = authorizationSchema.safeParse(authorization);
  if (!parsedAuthorization.success) {
    return response.status(401).json({ error: "Authentication required." });
  }

  try {
    const token = parsedAuthorization.data.replace(/^Bearer\s+/i, "");
    const parsedPayload = tokenPayloadSchema.safeParse(
      jwt.verify(token, process.env.JWT_SECRET),
    );
    if (!parsedPayload.success) {
      return response.status(401).json({ error: "Invalid or expired token." });
    }
    const payload = parsedPayload.data;

    const user = await User.findById(payload.sub).select("tokenVersion");
    if (!user || (user.tokenVersion ?? 0) !== (payload.tokenVersion ?? 0)) {
      return response.status(401).json({ error: "Invalid or expired token." });
    }

    request.auth = { userId: user.id, tokenVersion: user.tokenVersion ?? 0 };
    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError") {
      return response.status(401).json({ error: "Invalid or expired token." });
    }
    return next(error);
  }
}
