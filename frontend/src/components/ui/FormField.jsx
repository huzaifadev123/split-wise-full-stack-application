import { TextField } from "@mui/material";

// Keep labels, helper errors, and live announcements consistent across forms.
export default function FormField({
  id,
  label,
  error,
  helperText,
  ...props
}) {
  const helperId = `${id}-helper`;

  return (
    <TextField
      {...props}
      id={id}
      label={label}
      error={Boolean(error)}
      helperText={error || helperText}
      slotProps={{
        ...props.slotProps,
        formHelperText: {
          ...props.slotProps?.formHelperText,
          id: helperId,
          "aria-live": "polite",
        },
        htmlInput: {
          ...props.slotProps?.htmlInput,
          "aria-describedby": helperId,
        },
      }}
    />
  );
}
