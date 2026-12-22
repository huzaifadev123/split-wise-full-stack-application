import { Typography } from "@mui/material";
import { formatMoney } from "./money-utils.js";

// Format an amount at the edge and color it by sign.
export default function Money({
  value,
  currency = "USD",
  showSign = false,
  color,
  sx,
  ...props
}) {
  if (value === null || value === undefined) {
    return <Typography component="span" {...props}>—</Typography>;
  }
  const numericValue = Number(value);
  const signColor =
    color ||
    (numericValue > 0
      ? "success.dark"
      : numericValue < 0
        ? "error.dark"
        : "text.secondary");
  const prefix = showSign && numericValue > 0 ? "+" : "";
  const formatted = formatMoney(Math.abs(numericValue), currency);
  const rendered = numericValue < 0 ? `−${formatted}` : `${prefix}${formatted}`;

  return (
    <Typography
      component="span"
      color={signColor}
      aria-label={`${numericValue < 0 ? "minus " : numericValue > 0 && showSign ? "plus " : ""}${formatMoney(Math.abs(numericValue), currency)}`}
      sx={{ fontVariantNumeric: "tabular-nums", ...sx }}
      {...props}
    >
      {rendered}
    </Typography>
  );
}
