import { useCallback, useState } from "react";
import { Alert, Box, IconButton } from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { ToastContext } from "./toast-context.js";

// Provide global, four-second notifications with a maximum of three visible.
export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);
  const notify = useCallback(
    (message, severity = "success") => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((current) => [...current.slice(-2), { id, message, severity }]);
      window.setTimeout(() => dismiss(id), 4000);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <Box
        role="region"
        aria-label="Notifications"
        aria-live="polite"
        aria-relevant="additions removals"
        sx={{
          position: "fixed",
          zIndex: (theme) => theme.zIndex.snackbar + 1,
          right: { xs: 2, sm: 3 },
          bottom: { xs: 10, sm: 3 },
          display: "grid",
          gap: 1,
          width: "min(420px, calc(100vw - 32px))",
          pointerEvents: "none",
        }}
      >
        {toasts.map((toast) => (
          <Alert
            key={toast.id}
            severity={toast.severity}
            variant="filled"
            action={
              <IconButton
                color="inherit"
                aria-label="Dismiss notification"
                onClick={() => dismiss(toast.id)}
              >
                <CloseRoundedIcon aria-hidden="true" />
              </IconButton>
            }
            sx={{ pointerEvents: "auto", boxShadow: "0 8px 24px rgba(15,23,42,.16)" }}
          >
            {toast.message}
          </Alert>
        ))}
      </Box>
    </ToastContext.Provider>
  );
}
