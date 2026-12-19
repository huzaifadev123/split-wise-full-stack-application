import { createHash, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { createAuthToken } from "../utils/auth-token.js";
import {
  validateForgotPasswordInput,
  validateLoginInput,
  validateResetPasswordInput,
} from "../utils/auth-validation.js";

const DEVELOPMENT_RESET_OTP = "000000";
const RESET_OTP_LIFETIME_MS = 10 * 60 * 1000;
const MAX_RESET_OTP_ATTEMPTS = 5;

function hashResetOtp(otp) {
  return createHash("sha256").update(otp).digest("hex");
}

function safeUser(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    username: user.username,
    email: user.email,
    profilePicture: user.profilePicture,
    createdAt: user.createdAt,
  };
}

function fixedOtpMatches(storedHash, submittedOtp) {
  if (!storedHash) return false;
  const expected = Buffer.from(storedHash, "hex");
  const actual = Buffer.from(hashResetOtp(submittedOtp), "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function resetOtpUnavailable(response) {
  if (process.env.NODE_ENV !== "production") return false;
  response.status(503).json({
    error: "Password reset is unavailable until email OTP delivery is configured.",
  });
  return true;
}

export async function login(request, response, next) {
  const { value, errors } = validateLoginInput(request.body);
  if (Object.keys(errors).length > 0) {
    return response.status(400).json({ error: "Validation failed.", details: errors });
  }

  try {
    const identityQuery = value.identifier.includes("@")
      ? { email: value.identifier }
      : { username: value.identifier };
    const user = await User.findOne(identityQuery).select(
      "+passwordHash +tokenVersion",
    );
    const passwordMatches =
      user && (await bcrypt.compare(value.password, user.passwordHash));

    if (!passwordMatches) {
      return response.status(401).json({ error: "Invalid username/email or password." });
    }

    return response.status(200).json({
      message: "Login successful.",
      token: createAuthToken(user),
      user: safeUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

export async function logout(request, response, next) {
  try {
    const result = await User.updateOne(
      {
        _id: request.auth.userId,
        $or: [
          { tokenVersion: request.auth.tokenVersion },
          ...(request.auth.tokenVersion === 0
            ? [{ tokenVersion: { $exists: false } }]
            : []),
        ],
      },
      { $inc: { tokenVersion: 1 } },
    );
    if (result.matchedCount !== 1) {
      return response.status(401).json({ error: "Invalid or expired token." });
    }

    return response.status(200).json({ message: "Logout successful." });
  } catch (error) {
    return next(error);
  }
}

export async function forgotPassword(request, response, next) {
  if (resetOtpUnavailable(response)) return;

  const { value, errors } = validateForgotPasswordInput(request.body);
  if (Object.keys(errors).length > 0) {
    return response.status(400).json({ error: "Validation failed.", details: errors });
  }

  try {
    await User.updateOne(
      { email: value.email },
      {
        $set: {
          passwordResetCodeHash: hashResetOtp(DEVELOPMENT_RESET_OTP),
          passwordResetExpiresAt: new Date(Date.now() + RESET_OTP_LIFETIME_MS),
          passwordResetAttempts: 0,
        },
      },
    );

    return response.status(200).json({
      message:
        "If an account exists for this email, password reset instructions are available.",
    });
  } catch (error) {
    return next(error);
  }
}

export async function resetPassword(request, response, next) {
  if (resetOtpUnavailable(response)) return;

  const { value, errors } = validateResetPasswordInput(request.body);
  if (Object.keys(errors).length > 0) {
    return response.status(400).json({ error: "Validation failed.", details: errors });
  }

  try {
    const now = new Date();
    const user = await User.findOne({
      email: value.email,
      passwordResetExpiresAt: { $gt: now },
      passwordResetAttempts: { $lt: MAX_RESET_OTP_ATTEMPTS },
    }).select("+passwordResetCodeHash +passwordResetExpiresAt +passwordResetAttempts");

    if (!user || !fixedOtpMatches(user.passwordResetCodeHash, value.otp)) {
      if (user) {
        await User.updateOne(
          {
            _id: user.id,
            passwordResetExpiresAt: { $gt: now },
            passwordResetAttempts: { $lt: MAX_RESET_OTP_ATTEMPTS },
          },
          { $inc: { passwordResetAttempts: 1 } },
        );
      }
      return response.status(400).json({ error: "Invalid or expired reset code." });
    }

    const passwordHash = await bcrypt.hash(value.newPassword, 12);
    const result = await User.updateOne(
      {
        _id: user.id,
        passwordResetCodeHash: user.passwordResetCodeHash,
        passwordResetExpiresAt: { $gt: now },
        passwordResetAttempts: { $lt: MAX_RESET_OTP_ATTEMPTS },
      },
      {
        $set: { passwordHash, passwordResetAttempts: 0 },
        $inc: { tokenVersion: 1 },
        $unset: { passwordResetCodeHash: 1, passwordResetExpiresAt: 1 },
      },
    );

    if (result.matchedCount !== 1) {
      return response.status(400).json({ error: "Invalid or expired reset code." });
    }

    return response.status(200).json({
      message: "Password reset successful. Please log in with your new password.",
    });
  } catch (error) {
    return next(error);
  }
}
