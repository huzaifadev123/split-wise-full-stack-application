import jwt from "jsonwebtoken";

export function createAuthToken(user) {
  return jwt.sign(
    { sub: user.id, tokenVersion: user.tokenVersion ?? 0 },
    process.env.JWT_SECRET,
    { expiresIn: "7d" },
  );
}
