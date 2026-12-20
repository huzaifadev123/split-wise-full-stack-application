import {
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";

export default function DeleteTripDialog({
  trip,
  onClose,
  onConfirm,
  busy,
}) {
  return (
    <Dialog
      open={Boolean(trip)}
      onClose={busy ? undefined : onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="delete-trip-title"
    >
      <DialogTitle id="delete-trip-title">Delete trip?</DialogTitle>
      <DialogContent>
        <Typography color="text.secondary">
          “{trip?.name}” will be permanently deleted. This action cannot be
          undone.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button color="inherit" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button
          color="error"
          variant="contained"
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? <CircularProgress size={20} color="inherit" /> : "Delete trip"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
