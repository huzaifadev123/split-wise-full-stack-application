import { Alert, Button, Stack } from "@mui/material";

// Show an explicit failure and a retry action when recovery is possible.
export default function ErrorState({ message, onRetry }) {
  return (
    <Stack spacing={1.5} sx={{ alignItems: "flex-start" }}>
      <Alert severity="error" role="alert">
        {message || "We couldn’t load this information."}
      </Alert>
      {onRetry && (
        <Button variant="outlined" onClick={onRetry}>
          Try again
        </Button>
      )}
    </Stack>
  );
}
