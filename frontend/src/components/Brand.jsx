import { Box, Typography } from "@mui/material";
import FlightTakeoffRoundedIcon from "@mui/icons-material/FlightTakeoffRounded";

export default function Brand({ compact = false }) {
  return (
    <Box className={`brand${compact ? " brand--compact" : ""}`}>
      <FlightTakeoffRoundedIcon className="brand__icon" fontSize="small" />
      <Typography component="span" className="brand__name">
        TripSplit
      </Typography>
    </Box>
  );
}
