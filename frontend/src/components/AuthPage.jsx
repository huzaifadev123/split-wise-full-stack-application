import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  LinearProgress,
  Paper,
  Typography,
} from "@mui/material";
import { Link } from "react-router-dom";
import CameraAltRoundedIcon from "@mui/icons-material/CameraAltRounded";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import Brand from "./Brand.jsx";
import FormField from "./ui/FormField.jsx";
import OTPInput from "./ui/OTPInput.jsx";
import ThemeToggle from "./ui/ThemeToggle.jsx";

const supportedImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];

const usernamePattern = /^[a-z0-9_]{3,30}$/i;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function passwordBytes(value) {
  return new TextEncoder().encode(value).length;
}

function validateEmail(value) {
  return emailPattern.test(value.trim()) && value.trim().length <= 254
    ? ""
    : "Enter a valid email address.";
}

function validatePassword(value, allowEmpty = false) {
  if (!value && allowEmpty) return "";
  if (Array.from(value).length < 8 || passwordBytes(value) > 72) {
    return "Password must be at least 8 characters and no more than 72 bytes.";
  }
  return "";
}

function passwordStrength(value) {
  if (!value) return 0;
  const hasLength = Array.from(value).length >= 8;
  const hasLowerAndUpper = /[a-z]/.test(value) && /[A-Z]/.test(value);
  const hasNumber = /\d/.test(value);
  const hasSymbol = /[^a-zA-Z0-9]/.test(value);
  return [hasLength, hasLowerAndUpper, hasNumber, hasSymbol].filter(Boolean).length;
}

const titles = {
  login: "Welcome back",
  register: "Create your account",
  forgot: "Reset your password",
  reset: "Verify your email",
};

// Full-page authentication layouts with inline validation and backend contracts.
export default function AuthPage({
  mode,
  onSubmit,
  busy = false,
  resetEmail = "",
  themeMode,
  onThemeToggle,
}) {
  const [values, setValues] = useState(() =>
    mode === "reset" ? { email: resetEmail } : {},
  );
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [resetStep, setResetStep] = useState("otp");
  const [picture, setPicture] = useState(null);
  const [pictureError, setPictureError] = useState("");

  const update = (key) => (event) => {
    const value = event.target.value;
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  };

  const getErrors = () => {
    const next = {};
    if (mode === "login") {
      const identifier = (values.identifier || "").trim();
      const identifierIsEmail = identifier.includes("@");
      if (
        !identifier ||
        (identifierIsEmail
          ? Boolean(validateEmail(identifier))
          : !usernamePattern.test(identifier))
      ) {
        next.identifier = "Enter a valid email address or username.";
      }
      if (!values.password || passwordBytes(values.password) > 72) {
        next.password = "Enter a valid password.";
      }
    }

    if (mode === "register") {
      if (!(values.fullName || "").trim() || values.fullName.trim().length > 100) {
        next.fullName = "Enter a full name of up to 100 characters.";
      }
      if (!usernamePattern.test((values.username || "").trim())) {
        next.username =
          "Username must be 3–30 characters using letters, numbers, or underscores.";
      }
      const emailError = validateEmail(values.email || "");
      if (emailError) next.email = emailError;
      const passwordError = validatePassword(values.password || "");
      if (passwordError) next.password = passwordError;
    }

    if (mode === "forgot" || (mode === "reset" && !resetEmail)) {
      const emailError = validateEmail(values.email || "");
      if (emailError) next.email = emailError;
    }

    if (mode === "reset" && resetStep === "otp") {
      if (!/^\d{6}$/.test(values.otp || "")) {
        next.otp = "Enter the 6-digit code.";
      }
    }

    if (mode === "reset" && resetStep === "password") {
      const passwordError = validatePassword(values.newPassword || "");
      if (passwordError) next.newPassword = passwordError;
    }
    return next;
  };

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = getErrors();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || pictureError) return;

    if (mode === "reset" && resetStep === "otp") {
      setResetStep("password");
      return;
    }

    if (mode === "register") {
      await onSubmit({ ...values, profilePicture: picture });
      return;
    }
    if (mode === "reset") {
      await onSubmit({
        ...values,
        email: resetEmail || values.email,
        newPassword: values.newPassword,
      });
      return;
    }
    await onSubmit(values);
  };

  const handlePicture = (event) => {
    const file = event.target.files?.[0] || null;
    setPictureError("");
    if (file && file.size > 1 * 1024 * 1024) {
      setPictureError("Choose an image smaller than 1 MB.");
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

  const strength = passwordStrength(values.password || values.newPassword || "");
  const isPasswordForm =
    mode === "login" ||
    mode === "register" ||
    (mode === "reset" && resetStep === "password");

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "minmax(380px, 0.9fr) 1.1fr" },
        bgcolor: "background.default",
      }}
    >
      <Box
        component="aside"
        sx={{
          position: "relative",
          display: { xs: "none", md: "flex" },
          minHeight: "100vh",
          flexDirection: "column",
          justifyContent: "space-between",
          overflow: "hidden",
          p: { md: 5, lg: 8 },
          color: "#F8FFFD",
          bgcolor: "#0D6B59",
          backgroundImage:
            "radial-gradient(circle at 78% 72%, rgba(28,194,159,.8), transparent 34%), linear-gradient(145deg, #0B4B43, #0D6B59 55%, #128C72)",
        }}
      >
        <Brand />
        <Box sx={{ position: "relative", zIndex: 1, maxWidth: 540 }}>
          <Typography
            component="h1"
            sx={{ fontSize: { md: 40, lg: 48 }, lineHeight: 1.1, fontWeight: 700 }}
          >
            Shared plans.
            <br />
            Clear money.
          </Typography>
          <Typography sx={{ mt: 2, maxWidth: 410, color: "rgba(248,255,253,.82)" }}>
            Keep every trip contribution organized, visible, and easy to settle.
          </Typography>
          <Box
            aria-hidden="true"
            sx={{
              mt: 5,
              maxWidth: 390,
              p: 2.5,
              border: "1px solid rgba(255,255,255,.25)",
              borderRadius: 3,
              bgcolor: "rgba(255,255,255,.11)",
              backdropFilter: "blur(10px)",
              transform: "rotate(-2deg)",
              boxShadow: "0 24px 60px rgba(3,34,29,.22)",
            }}
          >
            <Typography variant="caption" sx={{ color: "rgba(255,255,255,.74)" }}>
              BALI · SHARED TRIP
            </Typography>
            <Box sx={{ display: "flex", justifyContent: "space-between", mt: 2 }}>
              <Box>
                <Typography variant="caption" sx={{ color: "rgba(255,255,255,.74)" }}>
                  CONTRIBUTIONS
                </Typography>
                <Typography sx={{ fontSize: 28, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                  $2,480.00
                </Typography>
              </Box>
              <Box
                sx={{
                  width: 52,
                  height: 52,
                  borderRadius: 2,
                  background:
                    "linear-gradient(135deg, rgba(255,255,255,.45), rgba(28,194,159,.2))",
                }}
              />
            </Box>
            <Box
              sx={{
                mt: 2,
                height: 6,
                borderRadius: 999,
                bgcolor: "rgba(255,255,255,.22)",
                "&::after": {
                  content: '""',
                  display: "block",
                  width: "68%",
                  height: "100%",
                  borderRadius: 999,
                  bgcolor: "#72E5C8",
                },
              }}
            />
          </Box>
        </Box>
        <Typography variant="caption" sx={{ color: "rgba(248,255,253,.7)" }}>
          Money plans that make sense to everyone.
        </Typography>
        <Box
          aria-hidden="true"
          sx={{
            position: "absolute",
            right: -120,
            bottom: -180,
            width: 420,
            height: 420,
            border: "1px solid rgba(255,255,255,.13)",
            borderRadius: "50%",
            "&::before": {
              content: '""',
              position: "absolute",
              inset: 34,
              border: "1px solid rgba(255,255,255,.11)",
              borderRadius: "50%",
            },
          }}
        />
      </Box>

      <Box
        sx={{
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          px: { xs: 2.5, sm: 4, lg: 8 },
          py: { xs: 2, sm: 3 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Box sx={{ display: { xs: "block", md: "none" } }}>
            <Brand compact />
          </Box>
          <Box sx={{ display: { xs: "block", md: "none" } }}>
            <ThemeToggle mode={themeMode} onToggle={onThemeToggle} />
          </Box>
        </Box>
        <Box
          sx={{
            width: "100%",
            maxWidth: 440,
            m: "auto",
            py: { xs: 4, sm: 6 },
          }}
        >
          <Typography component="h2" variant="h1">
            {mode === "reset" && resetStep === "password"
              ? "Create a new password"
              : titles[mode]}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>
            {mode === "login" && "Sign in to pick up where your group left off."}
            {mode === "register" && "Create an account to start sharing trip plans."}
            {mode === "forgot" && "We’ll send a one-time code to your email address."}
            {mode === "reset" &&
              (resetStep === "otp"
                ? "Enter the 6-digit code to continue."
                : "Choose a strong password for your account.")}
          </Typography>

          <Paper
            variant="outlined"
            sx={{
              p: { xs: 2.5, sm: 3.5 },
              borderRadius: 3,
              boxShadow: (theme) =>
                theme.palette.mode === "light"
                  ? "0 8px 24px rgba(15,23,42,.06)"
                  : "0 8px 24px rgba(0,0,0,.2)",
            }}
          >
            <Box component="form" onSubmit={submit} noValidate>
              {mode === "register" && (
                <>
                  <FormField
                    id="fullName"
                    label="Full name"
                    autoComplete="name"
                    required
                    value={values.fullName || ""}
                    error={errors.fullName}
                    onChange={update("fullName")}
                    slotProps={{ htmlInput: { maxLength: 100 } }}
                    sx={{ mb: 2 }}
                  />
                  <FormField
                    id="username"
                    label="Username"
                    autoComplete="username"
                    required
                    value={values.username || ""}
                    error={errors.username}
                    helperText="3–30 letters, numbers, or underscores"
                    onChange={update("username")}
                    slotProps={{ htmlInput: { minLength: 3, maxLength: 30 } }}
                    sx={{ mb: 2 }}
                  />
                </>
              )}

              {mode === "login" && (
                <FormField
                  id="identifier"
                  label="Email or username"
                  autoComplete="username"
                  required
                  value={values.identifier || ""}
                  error={errors.identifier}
                  onChange={update("identifier")}
                  sx={{ mb: 2 }}
                />
              )}

              {(mode === "register" || mode === "forgot" || mode === "reset") &&
                (mode !== "reset" || !resetEmail) && (
                  <FormField
                    id="email"
                    label="Email address"
                    type="email"
                    autoComplete="email"
                    required
                    value={values.email || ""}
                    error={errors.email}
                    onChange={update("email")}
                    sx={{ mb: 2 }}
                  />
                )}

              {mode === "reset" && resetStep === "otp" && (
                <Box sx={{ mb: 2 }}>
                  <OTPInput
                    value={values.otp || ""}
                    onChange={(otp) => {
                      setValues((current) => ({ ...current, otp }));
                      setErrors((current) => ({ ...current, otp: "" }));
                    }}
                    error={errors.otp}
                    disabled={busy}
                  />
                  {import.meta.env.DEV && (
                    <Alert severity="info" sx={{ mt: 1.5 }}>
                      Development code: <strong>000000</strong>
                    </Alert>
                  )}
                  {import.meta.env.DEV && (
                    <Button
                      type="button"
                      size="small"
                      onClick={() =>
                        onSubmit({ email: resetEmail || values.email, resend: true })
                      }
                      sx={{ mt: 1 }}
                    >
                      Request another code
                    </Button>
                  )}
                </Box>
              )}

              {isPasswordForm && (
                <>
                  <FormField
                    id={mode === "reset" ? "newPassword" : "password"}
                    label={mode === "reset" ? "New password" : "Password"}
                    type={showPassword ? "text" : "password"}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    required
                    value={
                      mode === "reset"
                        ? values.newPassword || ""
                        : values.password || ""
                    }
                    error={errors[mode === "reset" ? "newPassword" : "password"]}
                    onChange={update(mode === "reset" ? "newPassword" : "password")}
                    slotProps={{
                      htmlInput: { minLength: mode === "login" ? 1 : 8, maxLength: 72 },
                      input: {
                        endAdornment: (
                          <Button
                            type="button"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            onClick={() => setShowPassword((current) => !current)}
                            sx={{ minWidth: 44, px: 1 }}
                          >
                            {showPassword ? (
                              <VisibilityOffOutlinedIcon fontSize="small" />
                            ) : (
                              <VisibilityOutlinedIcon fontSize="small" />
                            )}
                          </Button>
                        ),
                      },
                    }}
                  />
                  {mode !== "login" && (
                    <Box sx={{ mt: 1, mb: 2 }}>
                      <LinearProgress
                        variant="determinate"
                        value={strength * 25}
                        aria-label={`Password strength ${strength} of 4`}
                        sx={{
                          height: 5,
                          borderRadius: 999,
                          bgcolor: "action.hover",
                          "& .MuiLinearProgress-bar": {
                            bgcolor:
                              strength < 2
                                ? "error.main"
                                : strength < 4
                                  ? "warning.main"
                                  : "success.main",
                          },
                        }}
                      />
                      <Typography variant="caption" color="text.secondary">
                        At least 8 characters, up to 72 bytes
                      </Typography>
                    </Box>
                  )}
                </>
              )}

              {mode === "register" && (
                <Box sx={{ mb: 2 }}>
                  <Button
                    component="label"
                    variant="outlined"
                    startIcon={<CameraAltRoundedIcon aria-hidden="true" />}
                    sx={{ minHeight: 44 }}
                  >
                    {picture ? picture.name : "Add a profile photo (optional)"}
                    <input
                      hidden
                      type="file"
                      accept={supportedImageTypes.join(",")}
                      onChange={handlePicture}
                    />
                  </Button>
                  <Typography display="block" variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                    JPEG, PNG, WebP, or AVIF · max 1 MB
                  </Typography>
                  {pictureError && (
                    <Typography role="alert" variant="caption" color="error">
                      {pictureError}
                    </Typography>
                  )}
                </Box>
              )}

              {mode === "login" && (
                <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 1 }}>
                  <Button
                    component={Link}
                    to="/forgot-password"
                    size="small"
                    sx={{ minHeight: 44 }}
                  >
                    Forgot password?
                  </Button>
                </Box>
              )}

              <Button
                type="submit"
                variant="contained"
                fullWidth
                disabled={busy}
                sx={{ mt: 1, minHeight: 48 }}
              >
                {busy
                  ? "Please wait…"
                  : mode === "login"
                    ? "Sign in"
                    : mode === "register"
                      ? "Create account"
                      : mode === "forgot"
                        ? "Send reset code"
                        : resetStep === "otp"
                          ? "Continue"
                          : "Reset password"}
              </Button>

              {mode === "reset" && resetStep === "password" && (
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() => setResetStep("otp")}
                  sx={{ mt: 1, width: "100%" }}
                >
                  Back to verification code
                </Button>
              )}
            </Box>
          </Paper>

          <Typography align="center" variant="body2" sx={{ mt: 3 }}>
            {mode === "login" ? (
              <>
                New to TripSplit?{" "}
                <Button component={Link} to="/register" sx={{ minHeight: 44 }}>
                  Create account
                </Button>
              </>
            ) : mode === "register" ? (
              <>
                Already have an account?{" "}
                <Button component={Link} to="/login" sx={{ minHeight: 44 }}>
                  Sign in
                </Button>
              </>
            ) : (
              <Button component={Link} to="/login" sx={{ minHeight: 44 }}>
                Back to sign in
              </Button>
            )}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
