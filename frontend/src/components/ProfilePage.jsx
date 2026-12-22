import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  LinearProgress,
  Paper,
  Stack,
  Switch,
  Typography,
} from "@mui/material";
import CameraAltRoundedIcon from "@mui/icons-material/CameraAltRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import FormField from "./ui/FormField.jsx";
import PageHeader from "./ui/PageHeader.jsx";
import { Link } from "react-router-dom";

const supportedImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];
const usernamePattern = /^[a-z0-9_]{3,30}$/i;

function initials(name) {
  return (name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

// Edit profile fields, preview the image crop, and adjust appearance.
export default function ProfilePage({
  user,
  busy,
  onSave,
  onLogout,
  themeMode,
  onThemeToggle,
}) {
  const [fullName, setFullName] = useState(user.fullName || "");
  const [username, setUsername] = useState(user.username || "");
  const [picture, setPicture] = useState(null);
  const [removePicture, setRemovePicture] = useState(false);
  const [fileError, setFileError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const previewUrl = useMemo(
    () => (picture ? URL.createObjectURL(picture) : ""),
    [picture],
  );

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const selectPicture = (file) => {
    setFileError("");
    if (!file) return;
    if (file.size > 1 * 1024 * 1024) {
      setFileError("Choose an image smaller than 1 MB.");
      return;
    }
    if (!supportedImageTypes.includes(file.type)) {
      setFileError("Use a JPEG, PNG, WebP, or AVIF image.");
      return;
    }
    setPicture(file);
    setRemovePicture(false);
  };

  const validate = () => {
    const errors = {};
    if (!fullName.trim() || fullName.trim().length > 100) {
      errors.fullName = "Enter a full name of up to 100 characters.";
    }
    if (!usernamePattern.test(username.trim())) {
      errors.username =
        "Username must be 3–30 characters using letters, numbers, or underscores.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!validate() || fileError) return;
    await onSave({ fullName, username, picture, removePicture });
  };

  const handleDrop = (event) => {
    event.preventDefault();
    selectPicture(event.dataTransfer.files?.[0]);
  };

  return (
    <Box sx={{ maxWidth: 960, mx: "auto" }}>
      <PageHeader
        title="Your profile"
        description="Manage your personal information, photo, and appearance."
      />
      <Stack spacing={2.5}>
        <Paper
          component="form"
          onSubmit={submit}
          variant="outlined"
          sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}
        >
          <Typography component="h2" variant="h2" sx={{ mb: 2.5 }}>
            Personal details
          </Typography>
          <Box
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleDrop}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 2,
              flexWrap: "wrap",
              mb: 3,
              p: 2,
              border: "1px dashed",
              borderColor: "divider",
              borderRadius: 3,
              "&:focus-within": { borderColor: "primary.main" },
            }}
          >
            <Avatar
              src={previewUrl || (removePicture ? undefined : user.profilePicture || undefined)}
              alt={`${fullName || user.fullName} profile preview`}
              sx={{
                width: 84,
                height: 84,
                fontSize: 24,
                objectFit: "cover",
                border: 1,
                borderColor: "divider",
              }}
            >
              {initials(fullName || user.fullName)}
            </Avatar>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography fontWeight={700}>Profile photo</Typography>
              <Typography variant="body2" color="text.secondary">
                Drag an image here or choose a file. The circular preview shows
                how the photo will be cropped.
              </Typography>
              <Stack direction="row" useFlexGap sx={{ gap: 1, flexWrap: "wrap", mt: 1 }}>
                <Button
                  component="label"
                  variant="outlined"
                  startIcon={<CameraAltRoundedIcon aria-hidden="true" />}
                >
                  {picture ? "Choose another photo" : "Choose photo"}
                  <input
                    hidden
                    type="file"
                    accept={supportedImageTypes.join(",")}
                    onChange={(event) => selectPicture(event.target.files?.[0])}
                  />
                </Button>
                {(user.profilePicture || picture) && (
                  <Button
                    color="error"
                    startIcon={<DeleteOutlineRoundedIcon aria-hidden="true" />}
                    onClick={() => {
                      setPicture(null);
                      setRemovePicture(true);
                    }}
                  >
                    Remove photo
                  </Button>
                )}
              </Stack>
              <Typography display="block" variant="caption" color="text.secondary" sx={{ mt: 0.75 }}>
                JPEG, PNG, WebP, or AVIF · max 1 MB
              </Typography>
              {fileError && (
                <Typography role="alert" variant="caption" color="error.dark">
                  {fileError}
                </Typography>
              )}
              {removePicture && (
                <Alert severity="info" sx={{ mt: 1 }}>
                  Your current photo will be removed when you save.
                </Alert>
              )}
            </Box>
          </Box>

          <Stack spacing={2}>
            <FormField
              id="profile-full-name"
              label="Full name"
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value);
                setFieldErrors((current) => ({ ...current, fullName: "" }));
              }}
              autoComplete="name"
              required
              error={fieldErrors.fullName}
              slotProps={{ htmlInput: { maxLength: 100 } }}
            />
            <FormField
              id="profile-username"
              label="Username"
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                setFieldErrors((current) => ({ ...current, username: "" }));
              }}
              autoComplete="username"
              required
              error={fieldErrors.username}
              slotProps={{ htmlInput: { minLength: 3, maxLength: 30 } }}
            />
            <FormField
              id="profile-email"
              label="Email address"
              value={user.email}
              disabled
              helperText="Email changes aren’t available for this account."
            />
          </Stack>
          {busy && <LinearProgress aria-label="Saving profile" sx={{ mt: 2 }} />}
          <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2.5 }}>
            <Button type="submit" variant="contained" disabled={busy}>
              {busy ? "Saving profile…" : "Save changes"}
            </Button>
          </Box>
        </Paper>

        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
          <Typography component="h2" variant="h2">
            Appearance
          </Typography>
          <Stack
            direction="row"
            spacing={2}
            sx={{ mt: 1, alignItems: "center", justifyContent: "space-between" }}
          >
            <Box>
              <Typography fontWeight={600}>Dark mode</Typography>
              <Typography variant="body2" color="text.secondary">
                {themeMode === "dark" ? "Dark appearance is on." : "Light appearance is on."}
              </Typography>
            </Box>
            <Switch
              checked={themeMode === "dark"}
              onChange={onThemeToggle}
              slotProps={{ input: { "aria-label": "Toggle dark mode" } }}
            />
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
          <Typography component="h2" variant="h2">
            Password and security
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
            Password changes use the existing email verification reset flow.
          </Typography>
          <Button component={Link} to="/forgot-password" sx={{ mt: 1 }}>
            Start password reset
          </Button>
        </Paper>

        <Paper
          variant="outlined"
          sx={{
            display: "flex",
            alignItems: { xs: "stretch", sm: "center" },
            flexDirection: { xs: "column", sm: "row" },
            justifyContent: "space-between",
            gap: 2,
            p: { xs: 2, sm: 3 },
            borderRadius: 3,
          }}
        >
          <Box>
            <Typography component="h2" variant="h2">
              Sign out
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Sign out of this device and revoke the current session.
            </Typography>
          </Box>
          <Button color="error" variant="outlined" onClick={onLogout}>
            Sign out
          </Button>
        </Paper>
      </Stack>
    </Box>
  );
}
