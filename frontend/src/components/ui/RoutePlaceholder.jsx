import { Paper, Typography } from "@mui/material";

// Provide an accessible destination while page-specific routes are added.
export default function RoutePlaceholder({ title, description }) {
  return (
    <Paper
      variant="outlined"
      sx={{ maxWidth: 760, mx: "auto", p: { xs: 3, sm: 4 } }}
    >
      <Typography component="h1" variant="h1" sx={{ mb: 1 }}>
        {title}
      </Typography>
      <Typography color="text.secondary">{description}</Typography>
    </Paper>
  );
}
