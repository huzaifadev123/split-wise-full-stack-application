import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function requireAuth(request, response, next) {
  const authorization = request.get("authorization");
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return response.status(401).json({ error: "Authentication required." });
  }

  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET);
    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      (payload.tokenVersion !== undefined &&
        !Number.isInteger(payload.tokenVersion))
    ) {
      return response.status(401).json({ error: "Invalid or expired token." });
    }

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
