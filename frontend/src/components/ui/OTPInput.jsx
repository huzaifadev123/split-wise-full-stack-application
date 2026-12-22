import { useRef } from "react";
import { Box, FormHelperText, Typography } from "@mui/material";

// Render a six-digit, keyboard-friendly code input with paste support.
export default function OTPInput({ value, onChange, error, disabled = false }) {
  const inputRefs = useRef([]);
  const digits = value.padEnd(6, "").slice(0, 6).split("");

  const updateAt = (index, input) => {
    const entered = input.replace(/\D/g, "").slice(-1);
    const next = digits.slice();
    next[index] = entered;
    onChange(next.join("").replace(/\s/g, ""));
    if (entered && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handlePaste = (event) => {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    event.preventDefault();
    onChange(pasted);
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  return (
    <Box>
      <Typography component="span" variant="body2" fontWeight={600}>
        Verification code
      </Typography>
      <Box
        role="group"
        aria-label="Six-digit verification code"
        onPaste={handlePaste}
        sx={{ display: "flex", gap: { xs: 0.75, sm: 1 }, mt: 1 }}
      >
        {Array.from({ length: 6 }, (_, index) => (
          <input
            key={index}
            ref={(element) => {
              inputRefs.current[index] = element;
            }}
            aria-label={`Verification digit ${index + 1}`}
            aria-invalid={Boolean(error)}
            autoComplete={index === 0 ? "one-time-code" : "off"}
            disabled={disabled}
            inputMode="numeric"
            maxLength={1}
            value={digits[index] || ""}
            onChange={(event) => updateAt(index, event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Backspace" && !digits[index] && index > 0) {
                inputRefs.current[index - 1]?.focus();
              }
              if (event.key === "ArrowLeft" && index > 0) {
                inputRefs.current[index - 1]?.focus();
              }
              if (event.key === "ArrowRight" && index < 5) {
                inputRefs.current[index + 1]?.focus();
              }
            }}
            style={{
              width: "100%",
              minWidth: 0,
              height: 52,
              border: `1px solid ${error ? "#E5484D" : "var(--mui-palette-divider)"}`,
              borderRadius: 8,
              background: "var(--mui-palette-background-paper)",
              color: "var(--mui-palette-text-primary)",
              font: "600 20px/1 system-ui, sans-serif",
              textAlign: "center",
              fontVariantNumeric: "tabular-nums",
            }}
          />
        ))}
      </Box>
      {error && (
        <FormHelperText error aria-live="polite">
          {error}
        </FormHelperText>
      )}
    </Box>
  );
}
