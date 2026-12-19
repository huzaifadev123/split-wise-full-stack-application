import { useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField,
  Typography,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

const supportedImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];

export default function ProfileDialog({ open, onClose, user, onSave, busy }) {
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [username, setUsername] = useState(user?.username || "");
  const [picture, setPicture] = useState(null);
  const [removePicture, setRemovePicture] = useState(false);
  const [pictureError, setPictureError] = useState("");

  const handlePicture = (event) => {
    const file = event.target.files?.[0] || null;
    setPictureError("");
    if (file && file.size > 5 * 1024 * 1024) {
      setPictureError("Choose an image smaller than 5 MB.");
      event.target.value = "";
      return;
    }
    if (file && !supportedImageTypes.includes(file.type)) {
      setPictureError("Use a JPEG, PNG, WebP, or AVIF image.");
      event.target.value = "";
      return;
    }
    setPicture(file);
    if (file) setRemovePicture(false);
  };

  const submit = (event) => {
    event.preventDefault();
    if (!pictureError) onSave({ fullName, username, picture, removePicture });
  };

  return (
    <Dialog
      open={open}
      onClose={busy ? undefined : onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="profile-dialog-title"
    >
      <Box component="form" onSubmit={submit}>
        <DialogTitle className="dialog-heading">
          <Box>
            <Typography id="profile-dialog-title" variant="h5" fontWeight={800}>
              Your profile
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.6 }}>
              Keep your details ready for the next adventure.
            </Typography>
          </Box>
          <IconButton
            aria-label="Close dialog"
            onClick={onClose}
            disabled={busy}
          >
            <CloseRoundedIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent
          className="dialog-form"
          sx={{
            px: { xs: 2, sm: 3 },
            pb: 2,
            paddingTop: "24px !important",
            "& .MuiInputLabel-root": { color: "#52645f", fontWeight: 500 },
            "& .MuiInputLabel-root.Mui-focused": { color: "primary.main" },
          }}
        >
          <Box className="profile-picture-editor">
            <Avatar
              src={user?.profilePicture || undefined}
              sx={{ width: 76, height: 76 }}
            >
              {user?.fullName?.charAt(0)}
            </Avatar>
            <Box>
              <Button component="label" variant="outlined" size="small">
                {picture ? "Change photo" : "Upload photo"}
                <input
                  hidden
                  type="file"
                  accept={supportedImageTypes.join(",")}
                  onChange={handlePicture}
                />
              </Button>
              {user?.profilePicture && !picture && (
                <Button
                  color="error"
                  size="small"
                  onClick={() => setRemovePicture((current) => !current)}
                >
                  {removePicture ? "Keep current photo" : "Remove photo"}
                </Button>
              )}
              <Typography
                display="block"
                variant="caption"
                color="text.secondary"
              >
                JPEG, PNG, WebP, or AVIF · max 5 MB
              </Typography>
            </Box>
          </Box>
          {pictureError && (
            <Alert severity="error" sx={{ mb: 1 }}>
              {pictureError}
            </Alert>
          )}
          {removePicture && (
            <Alert severity="info" sx={{ mb: 1 }}>
              Your current profile photo will be removed.
            </Alert>
          )}
          <Box className="form-fields">
            <TextField
              label="Full name"
              autoComplete="name"
              required
              slotProps={{ htmlInput: { maxLength: 100 } }}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
            />
            <TextField
              label="Username"
              autoComplete="username"
              required
              slotProps={{
                htmlInput: {
                  minLength: 3,
                  maxLength: 30,
                  pattern: "[A-Za-z0-9_]+",
                },
              }}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
            <TextField
              label="Email address"
              type="email"
              value={user?.email || ""}
              disabled
              helperText="Email changes aren't available yet."
            />
          </Box>
        </DialogContent>
        <DialogActions className="dialog-actions">
          <Button color="inherit" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={busy}>
            {busy ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              "Save changes"
            )}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
