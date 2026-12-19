import { useState } from "react";
import {
  Avatar,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
} from "@mui/material";
import CameraAltRoundedIcon from "@mui/icons-material/CameraAltRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import MailOutlineRoundedIcon from "@mui/icons-material/MailOutlineRounded";
import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";

const supportedImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];

export default function AuthDialog({
  mode,
  open,
  onClose,
  onModeChange,
  onSubmit,
  busy,
  resetEmail,
}) {
  const [values, setValues] = useState(() =>
    mode === "reset" ? { email: resetEmail || "" } : {},
  );
  const [picture, setPicture] = useState(null);
  const [pictureError, setPictureError] = useState("");

  const update = (key) => (event) => {
    setValues((current) => ({ ...current, [key]: event.target.value }));
  };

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
  };

  const submit = (event) => {
    event.preventDefault();
    if (!pictureError) onSubmit({ ...values, profilePicture: picture });
  };

  const title = {
    login: "Welcome back",
    register: "Start your next trip",
    forgot: "Reset your password",
    reset: "Choose a new password",
  }[mode];
  const subtitle = {
    login: "Sign in to pick up where your group left off.",
    register: "One account for every shared adventure.",
    forgot: "Enter the email linked to your account.",
    reset: "Enter the 6-digit code and your new password.",
  }[mode];

  return (
    <Dialog
      open={open}
      onClose={busy ? undefined : onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="auth-dialog-title"
    >
      <Box component="form" onSubmit={submit}>
        <DialogTitle className="dialog-heading">
          <Box>
            <Typography id="auth-dialog-title" variant="h5" fontWeight={800}>
              {title}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.6 }}>
              {subtitle}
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
          <Box className="form-fields">
            {mode === "register" && (
              <>
                <TextField
                  label="Full name"
                  autoComplete="name"
                  required
                  slotProps={{ htmlInput: { maxLength: 100 } }}
                  value={values.fullName || ""}
                  onChange={update("fullName")}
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
                  helperText="3–30 letters, numbers, or underscores"
                  value={values.username || ""}
                  onChange={update("username")}
                />
              </>
            )}

            {mode === "login" && (
              <TextField
                label="Email or username"
                autoComplete="username"
                required
                value={values.identifier || ""}
                onChange={update("identifier")}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <PersonOutlineRoundedIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  },
                }}
              />
            )}

            {(mode === "register" || mode === "forgot" || mode === "reset") && (
              <TextField
                label="Email address"
                type="email"
                autoComplete="email"
                required
                disabled={mode === "reset" && Boolean(resetEmail)}
                value={values.email || ""}
                onChange={update("email")}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <MailOutlineRoundedIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  },
                }}
              />
            )}

            {mode === "reset" && (
              <TextField
                label="6-digit code"
                required
                slotProps={{
                  htmlInput: {
                    inputMode: "numeric",
                    pattern: "[0-9]{6}",
                    maxLength: 6,
                  },
                }}
                value={values.otp || ""}
                onChange={update("otp")}
                helperText={
                  import.meta.env.MODE === "production"
                    ? undefined
                    : "Local testing code: 000000"
                }
              />
            )}

            {(mode === "login" || mode === "register" || mode === "reset") && (
              <TextField
                label={mode === "reset" ? "New password" : "Password"}
                type="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                required
                value={
                  mode === "reset"
                    ? values.newPassword || ""
                    : values.password || ""
                }
                onChange={update(mode === "reset" ? "newPassword" : "password")}
                helperText={
                  mode === "login" ? undefined : "At least 8 characters"
                }
                slotProps={{
                  htmlInput: { minLength: 8, maxLength: 72 },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <LockOutlinedIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  },
                }}
              />
            )}

            {mode === "register" && (
              <Box className="upload-field">
                <Button
                  component="label"
                  variant="outlined"
                  startIcon={<CameraAltRoundedIcon />}
                  sx={{ alignSelf: "flex-start" }}
                >
                  {picture ? "Change profile photo" : "Add a profile photo"}
                  <input
                    hidden
                    type="file"
                    accept={supportedImageTypes.join(",")}
                    onChange={handlePicture}
                  />
                </Button>
                <Typography variant="caption" color="text.secondary">
                  Optional · JPEG, PNG, WebP, or AVIF · max 5 MB
                </Typography>
                {picture && (
                  <Box className="selected-file">
                    <Avatar>
                      <CameraAltRoundedIcon fontSize="small" />
                    </Avatar>
                    <Typography variant="body2" noWrap>
                      {picture.name}
                    </Typography>
                    <IconButton
                      size="small"
                      aria-label="Remove selected profile photo"
                      onClick={() => setPicture(null)}
                    >
                      <CloseRoundedIcon fontSize="small" />
                    </IconButton>
                  </Box>
                )}
                {pictureError && (
                  <Typography variant="caption" color="error">
                    {pictureError}
                  </Typography>
                )}
              </Box>
            )}
          </Box>
          <Box className="dialog-links">
            {mode === "login" && (
              <Button
                variant="text"
                size="small"
                onClick={() => onModeChange("forgot")}
              >
                Forgot password?
              </Button>
            )}
            {mode === "forgot" && import.meta.env.MODE !== "production" && (
              <Typography variant="caption" color="text.secondary">
                Email delivery is not configured yet. In local development, use
                code 000000.
              </Typography>
            )}
            {mode === "reset" && import.meta.env.MODE !== "production" && (
              <Button
                variant="text"
                size="small"
                onClick={() => onModeChange("forgot")}
              >
                Request another code
              </Button>
            )}
          </Box>
        </DialogContent>
        <DialogActions className="dialog-actions">
          <Button
            type="button"
            color="inherit"
            onClick={() =>
              mode === "login" || mode === "register"
                ? onModeChange(mode === "login" ? "register" : "login")
                : onModeChange("login")
            }
            disabled={busy}
          >
            {mode === "login"
              ? "Create account"
              : mode === "register"
                ? "I have an account"
                : "Back to sign in"}
          </Button>
          <Button type="submit" variant="contained" disabled={busy}>
            {busy ? (
              <CircularProgress size={20} color="inherit" />
            ) : mode === "login" ? (
              "Sign in"
            ) : mode === "register" ? (
              "Create account"
            ) : mode === "forgot" ? (
              "Send reset code"
            ) : (
              "Reset password"
            )}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
