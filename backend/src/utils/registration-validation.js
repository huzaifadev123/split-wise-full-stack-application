export const usernamePattern = /^[a-z0-9_]{3,30}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegistrationInput(input = {}) {
  const errors = {};
  const fullName =
    typeof input.fullName === "string" ? input.fullName.trim() : "";
  const username =
    typeof input.username === "string"
      ? input.username.trim().toLowerCase()
      : "";
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!fullName || fullName.length > 100) {
    errors.fullName = "Enter a full name of up to 100 characters.";
  }
  if (!usernamePattern.test(username)) {
    errors.username =
      "Username must be 3-30 characters and contain only letters, numbers, or underscores.";
  }
  if (email.length > 254 || !emailPattern.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (
    Array.from(password).length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    errors.password =
      "Password must be at least 8 characters and no more than 72 bytes.";
  }

  return {
    value: { fullName, username, email, password },
    errors,
  };
}
