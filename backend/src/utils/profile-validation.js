import { usernamePattern } from "./registration-validation.js";

export function validateProfileUpdateInput(input = {}, hasFile = false) {
  const errors = {};
  const value = {};

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      value,
      errors: { body: "Profile update must be an object." },
    };
  }

  for (const key of Object.keys(input)) {
    if (!["fullName", "username", "removeProfilePicture"].includes(key)) {
      errors[key] = "This profile field cannot be changed here.";
    }
  }

  if (Object.hasOwn(input, "fullName")) {
    const fullName =
      typeof input.fullName === "string" ? input.fullName.trim() : "";
    if (!fullName || fullName.length > 100) {
      errors.fullName = "Enter a full name of up to 100 characters.";
    } else {
      value.fullName = fullName;
    }
  }

  if (Object.hasOwn(input, "username")) {
    const username =
      typeof input.username === "string"
        ? input.username.trim().toLowerCase()
        : "";
    if (!usernamePattern.test(username)) {
      errors.username =
        "Username must be 3-30 characters and contain only letters, numbers, or underscores.";
    } else {
      value.username = username;
    }
  }

  let removeProfilePicture = false;
  if (Object.hasOwn(input, "removeProfilePicture")) {
    const removeValue = input.removeProfilePicture;
    if (removeValue === true || removeValue === "true") {
      removeProfilePicture = true;
    } else if (removeValue !== false && removeValue !== "false") {
      errors.removeProfilePicture = "Use true or false to remove the profile picture.";
    }
  }

  if (hasFile && removeProfilePicture) {
    errors.removeProfilePicture =
      "Upload a profile picture or remove the current one, not both.";
  }
  if (!hasFile && !removeProfilePicture && Object.keys(value).length === 0) {
    errors.body = "Provide at least one profile field to update.";
  }

  return { value, errors, removeProfilePicture };
}
