import { Box, Typography } from "@mui/material";
import FlightTakeoffRoundedIcon from "@mui/icons-material/FlightTakeoffRounded";

export default function Brand({ compact = false }) {
  return (
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: 1 }}>
      <FlightTakeoffRoundedIcon
        aria-hidden="true"
        sx={{ color: "primary.text", fontSize: compact ? 18 : 21 }}
      />
      <Typography
        component="span"
        sx={{
          color: "text.primary",
          fontSize: compact ? 14 : 16,
          fontWeight: 700,
        }}
      >
        TripSplit
      </Typography>
    </Box>
  );
}
