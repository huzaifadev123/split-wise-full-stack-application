import { Box, Paper, Skeleton, Stack, Typography } from "@mui/material";

// Provide an accessible loading or sign-in destination for nested routes.
export default function RoutePlaceholder({
  title,
  description,
  loading = false,
}) {
  return (
    <Box sx={{ maxWidth: 760, mx: "auto" }} aria-busy={loading}>
      <Paper
        variant="outlined"
        sx={{ p: { xs: 3, sm: 4 }, borderRadius: 3 }}
      >
        <Typography component="h1" variant="h1" sx={{ mb: 1 }}>
          {title}
        </Typography>
        <Typography color="text.secondary">{description}</Typography>
        {loading && (
          <Stack role="status" aria-label="Loading your account" spacing={1.5} sx={{ mt: 3 }}>
            <Skeleton variant="rounded" height={56} />
            <Skeleton variant="rounded" height={120} />
          </Stack>
        )}
      </Paper>
    </Box>
  );
}
