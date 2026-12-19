import { Box, Typography } from "@mui/material";
import FlightTakeoffRoundedIcon from "@mui/icons-material/FlightTakeoffRounded";

export default function Brand({ compact = false }) {
  return (
    <Box className={`brand${compact ? " brand--compact" : ""}`}>
      <Box className="brand__mark">
        <FlightTakeoffRoundedIcon fontSize="small" />
      </Box>
      <Typography component="span" className="brand__name">
        trek<span>tally</span>
      </Typography>
    </Box>
  );
}
