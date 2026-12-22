import { Paper, Typography } from "@mui/material";

// Pair a concise label with a prominent dashboard metric.
export default function StatCard({
  label,
  value,
  detail,
  tone = "text.primary",
}) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 2, sm: 2.5 },
        minWidth: 0,
        borderRadius: 3,
        boxShadow: "0 1px 2px rgba(15,23,42,.06)",
      }}
    >
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography
        component="div"
        sx={{
          mt: 1,
          color: tone,
          fontSize: { xs: 22, sm: 26 },
          lineHeight: 1.2,
          fontWeight: 700,
          fontVariantNumeric: "tabular-nums",
          overflowWrap: "anywhere",
        }}
      >
        {value}
      </Typography>
      {detail && (
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: "block" }}>
          {detail}
        </Typography>
      )}
    </Paper>
  );
}
