import { createTheme } from "@mui/material";

const theme = createTheme({
  palette: {
    primary: { main: "#087f67", dark: "#066653", light: "#e5f4ef" },
    secondary: { main: "#e8a65b" },
    background: { default: "#f7f8f3", paper: "#ffffff" },
    text: { primary: "#172d29", secondary: "#73817c" },
    error: { main: "#bf4a45" },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: '"DM Sans", "Segoe UI", sans-serif',
    button: { fontWeight: 700, textTransform: "none" },
    h1: { fontFamily: '"Manrope", "DM Sans", sans-serif', fontWeight: 800 },
    h2: { fontFamily: '"Manrope", "DM Sans", sans-serif', fontWeight: 800 },
    h3: { fontFamily: '"Manrope", "DM Sans", sans-serif', fontWeight: 800 },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 12, minHeight: 46, boxShadow: "none" },
        containedPrimary: {
          "&:hover": { boxShadow: "0 8px 18px rgba(8, 127, 103, .18)" },
        },
      },
    },
    MuiTextField: {
      defaultProps: { fullWidth: true, size: "small" },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: 22, backgroundImage: "none" },
      },
    },
  },
});

export default theme;
