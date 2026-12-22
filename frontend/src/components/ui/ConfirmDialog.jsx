import { useState } from "react";
import { Alert, Button, Stack, TextField, Typography } from "@mui/material";
import Modal from "./Modal.jsx";

// Confirm a destructive action and optionally require an exact typed phrase.
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  requiredText = "",
  busy = false,
  onClose,
  onConfirm,
}) {
  const [confirmation, setConfirmation] = useState("");
  const isReady = !requiredText || confirmation === requiredText;

  return (
    <Modal
      open={open}
      title={title}
      onClose={() => {
        setConfirmation("");
        onClose();
      }}
      maxWidth="xs"
      disableClose={busy}
      actions={
        <Stack direction="row" spacing={1}>
          <Button
            color="inherit"
            disabled={busy}
            onClick={() => {
              setConfirmation("");
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button
            color="error"
            variant="contained"
            disabled={busy || !isReady}
            onClick={onConfirm}
          >
            {busy ? "Working…" : confirmLabel}
          </Button>
        </Stack>
      }
    >
      <Typography>{description}</Typography>
      {requiredText && (
        <Stack spacing={1} sx={{ mt: 2 }}>
          <Alert severity="warning">
            Type <strong>{requiredText}</strong> to confirm.
          </Alert>
          <TextField
            label={`Type ${requiredText}`}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
          />
        </Stack>
      )}
    </Modal>
  );
}
