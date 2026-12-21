import { z } from "zod";
import { usernameSchema } from "./common-validation.js";
import { parseWithSchema } from "./zod-validation.js";

const removePictureSchema = z.preprocess(
  (value) =>
    value === "true" ? true : value === "false" ? false : value,
  z.boolean({
    error: "Use true or false to remove the profile picture.",
  }),
);

function createProfileUpdateSchema(hasFile) {
  return z
    .strictObject({
      fullName: z
        .string({ error: "Enter a full name of up to 100 characters." })
        .trim()
        .min(1, { error: "Enter a full name of up to 100 characters." })
        .max(100, { error: "Enter a full name of up to 100 characters." })
        .optional(),
      username: usernameSchema.optional(),
      removeProfilePicture: removePictureSchema.optional(),
    })
    .superRefine((value, context) => {
      if (hasFile && value.removeProfilePicture) {
        context.addIssue({
          code: "custom",
          path: ["removeProfilePicture"],
          message: "Upload a profile picture or remove the current one, not both.",
        });
      }

      if (
        !hasFile &&
        !value.removeProfilePicture &&
        value.fullName === undefined &&
        value.username === undefined
      ) {
        context.addIssue({
          code: "custom",
          path: ["body"],
          message: "Provide at least one profile field to update.",
        });
      }
    });
}

export function validateProfileUpdateInput(input = {}, hasFile = false) {
  const { value, errors } = parseWithSchema(
    createProfileUpdateSchema(hasFile),
    input,
    { unknownKeyMessage: "This profile field cannot be changed here." },
  );
  const removeProfilePicture = value.removeProfilePicture === true;
  delete value.removeProfilePicture;

  return { value, errors, removeProfilePicture };
}
