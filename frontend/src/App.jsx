import { useEffect, useState } from "react";
import { Alert, Snackbar, ThemeProvider } from "@mui/material";
import AuthDialog from "./components/AuthDialog.jsx";
import LandingPage from "./components/LandingPage.jsx";
import ProfileDialog from "./components/ProfileDialog.jsx";
import { apiRequest, getErrorMessage, TOKEN_KEY } from "./api/client.js";
import theme from "./theme.js";
import "./App.css";

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(
    () => sessionStorage.getItem(TOKEN_KEY) || "",
  );
  const [loadingSession, setLoadingSession] = useState(() =>
    Boolean(sessionStorage.getItem(TOKEN_KEY)),
  );
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [resetEmail, setResetEmail] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileBusy, setProfileBusy] = useState(false);
  const [toast, setToast] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const notify = (message, severity = "success") =>
    setToast({ open: true, message, severity });

  useEffect(() => {
    let active = true;
    const storedToken = sessionStorage.getItem(TOKEN_KEY);
    if (!storedToken) return undefined;

    apiRequest("/api/users/me", { token: storedToken })
      .then((result) => {
        if (active) setUser(result.user);
      })
      .catch((error) => {
        if (error.status === 401) {
          sessionStorage.removeItem(TOKEN_KEY);
          if (active) {
            setToken("");
            setLoadingSession(false);
          }
        } else if (active) {
          notify(getErrorMessage(error), "error");
          setLoadingSession(false);
        }
      })
      .finally(() => {
        if (active) setLoadingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const openAuth = (mode) => {
    setAuthMode(mode);
    setAuthOpen(true);
  };

  const handleAuthSubmit = async (values) => {
    setAuthBusy(true);
    try {
      if (authMode === "forgot") {
        await apiRequest("/api/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ email: values.email }),
        });
        setResetEmail(values.email);
        setAuthMode("reset");
        notify("If that account exists, reset instructions are ready.");
        return;
      }

      if (authMode === "reset") {
        await apiRequest("/api/auth/reset-password", {
          method: "POST",
          body: JSON.stringify({
            email: values.email,
            otp: values.otp,
            newPassword: values.newPassword,
          }),
        });
        setAuthMode("login");
        notify("Password reset. Sign in with your new password.");
        return;
      }

      let result;
      if (authMode === "register") {
        const body = new FormData();
        body.set("fullName", values.fullName);
        body.set("username", values.username);
        body.set("email", values.email);
        body.set("password", values.password);
        if (values.profilePicture) {
          body.set("profilePicture", values.profilePicture);
        }
        result = await apiRequest("/api/auth/register", {
          method: "POST",
          body,
        });
        notify("Your account is ready. Welcome aboard!");
      } else {
        result = await apiRequest("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({
            identifier: values.identifier,
            password: values.password,
          }),
        });
        notify("Welcome back!");
      }

      sessionStorage.setItem(TOKEN_KEY, result.token);
      setToken(result.token);
      setUser(result.user);
      setAuthOpen(false);
    } catch (error) {
      notify(getErrorMessage(error), "error");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiRequest("/api/auth/logout", { method: "POST", token });
    } catch (error) {
      notify(
        `${getErrorMessage(error)} Your device has been signed out, but the server may not have revoked the session.`,
        "warning",
      );
    } finally {
      sessionStorage.removeItem(TOKEN_KEY);
      setToken("");
      setUser(null);
    }
  };

  const handleProfileSave = async ({
    fullName,
    username,
    picture,
    removePicture,
  }) => {
    setProfileBusy(true);
    try {
      const body = new FormData();
      body.set("fullName", fullName);
      body.set("username", username);
      if (picture) body.set("profilePicture", picture);
      if (removePicture) body.set("removeProfilePicture", "true");

      const result = await apiRequest("/api/users/me", {
        method: "PATCH",
        token,
        body,
      });
      setUser(result.user);
      setProfileOpen(false);
      notify("Profile updated.");
    } catch (error) {
      notify(getErrorMessage(error), "error");
    } finally {
      setProfileBusy(false);
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <LandingPage
        user={user}
        loadingSession={loadingSession}
        onOpenAuth={openAuth}
        onOpenProfile={() => setProfileOpen(true)}
        onLogout={handleLogout}
      />
      <AuthDialog
        key={authMode}
        mode={authMode}
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onModeChange={setAuthMode}
        onSubmit={handleAuthSubmit}
        busy={authBusy}
        resetEmail={resetEmail}
      />
      {profileOpen && user && (
        <ProfileDialog
          key={user.id}
          open={profileOpen}
          onClose={() => setProfileOpen(false)}
          user={user}
          onSave={handleProfileSave}
          busy={profileBusy}
        />
      )}
      <Snackbar
        open={toast.open}
        autoHideDuration={5500}
        onClose={() => setToast((current) => ({ ...current, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity={toast.severity}
          variant="filled"
          onClose={() => setToast((current) => ({ ...current, open: false }))}
          sx={{ width: "100%" }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </ThemeProvider>
  );
}

export default App;
