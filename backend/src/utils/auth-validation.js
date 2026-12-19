const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const usernamePattern = /^[a-z0-9_]{3,30}$/;

export function validateLoginInput(input = {}) {
  const errors = {};
  const identifier =
    typeof input.identifier === "string"
      ? input.identifier.trim().toLowerCase()
      : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (
    !identifier ||
    (identifier.includes("@")
      ? identifier.length > 254 || !emailPattern.test(identifier)
      : !usernamePattern.test(identifier))
  ) {
    errors.identifier = "Enter a valid email address or username.";
  }
  if (!password || Buffer.byteLength(password, "utf8") > 72) {
    errors.password = "Enter a valid password.";
  }

  return { value: { identifier, password }, errors };
}

export function validateForgotPasswordInput(input = {}) {
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  return {
    value: { email },
    errors: emailPattern.test(email) ? {} : { email: "Enter a valid email address." },
  };
}

export function validateResetPasswordInput(input = {}) {
  const { value: forgotValue, errors } = validateForgotPasswordInput(input);
  const otp = typeof input.otp === "string" ? input.otp.trim() : "";
  const newPassword =
    typeof input.newPassword === "string" ? input.newPassword : "";

  if (!/^\d{6}$/.test(otp)) {
    errors.otp = "OTP must be a 6-digit code.";
  }
  if (
    Array.from(newPassword).length < 8 ||
    Buffer.byteLength(newPassword, "utf8") > 72
  ) {
    errors.newPassword =
      "Password must be at least 8 characters and no more than 72 bytes.";
  }

  return {
    value: { email: forgotValue.email, otp, newPassword },
    errors,
  };
}
