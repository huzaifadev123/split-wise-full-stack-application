import { Box, Stack, Typography } from "@mui/material";
import Money from "./Money.jsx";
import { getBalanceBarProps } from "./balance-utils.js";

// Visualize a member's share of a contribution summary.
export default function BalanceBar({
  label,
  value,
  maximum,
  currency,
  color = "primary.dark",
}) {
  const barProps = getBalanceBarProps(label, value, maximum);

  return (
    <Box>
      <Stack
        direction="row"
        spacing={2}
        sx={{ mb: 0.75, justifyContent: "space-between", alignItems: "center" }}
      >
        <Typography variant="body2" fontWeight={600} noWrap>
          {label}
        </Typography>
        <Money
          value={value}
          currency={currency}
          color="text.primary"
          variant="body2"
          fontWeight={700}
          sx={{ flexShrink: 0 }}
        />
      </Stack>
      <Box
        role={barProps.role}
        aria-label={barProps.ariaLabel}
        aria-valuemin={barProps.ariaValueMin}
        aria-valuemax={barProps.ariaValueMax}
        aria-valuenow={barProps.ariaValueNow}
        sx={{
          height: 8,
          borderRadius: 999,
          bgcolor: "action.hover",
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            width: `${barProps.ariaValueNow}%`,
            height: "100%",
            borderRadius: 999,
            bgcolor: color,
            transition: "width 180ms ease",
            "@media (prefers-reduced-motion: reduce)": { transition: "none" },
          }}
        />
      </Box>
    </Box>
  );
}
