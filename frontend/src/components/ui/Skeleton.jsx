import { Box, Skeleton as MuiSkeleton } from "@mui/material";

// Use a low-motion placeholder while page data is loading.
export default function Skeleton({ rows = 1, height = 20, ...props }) {
  return (
    <Box aria-label="Loading content" role="status" {...props}>
      {Array.from({ length: rows }, (_, index) => (
        <MuiSkeleton
          key={index}
          variant="rounded"
          height={height}
          sx={{ mb: index === rows - 1 ? 0 : 1.5, borderRadius: 2 }}
        />
      ))}
    </Box>
  );
}
