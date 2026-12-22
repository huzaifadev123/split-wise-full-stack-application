import { Box, Typography } from "@mui/material";

// Give routed pages a shared heading, description, and action slot.
export default function PageHeader({
  title,
  description,
  action,
  headingComponent = "h1",
}) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: { xs: "flex-start", sm: "center" },
        flexDirection: { xs: "column", sm: "row" },
        justifyContent: "space-between",
        gap: 2,
        mb: 3,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography component={headingComponent} variant="h1">
          {title}
        </Typography>
        {description && (
          <Typography color="text.secondary" sx={{ mt: 0.75 }}>
            {description}
          </Typography>
        )}
      </Box>
      {action && (
        <Box
          sx={{
            width: { xs: "100%", sm: "auto" },
            flexShrink: 0,
            "& .MuiButton-root": { width: { xs: "100%", sm: "auto" } },
          }}
        >
          {action}
        </Box>
      )}
    </Box>
  );
}
