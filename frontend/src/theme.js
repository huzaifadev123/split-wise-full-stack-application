import { createTheme } from "@mui/material";

const theme = createTheme({
  palette: {
    primary: { main: "#087f67", dark: "#066653", light: "#e5f4ef" },
    background: { default: "#ffffff", paper: "#ffffff" },
    text: { primary: "#25332e", secondary: "#66736d" },
    error: { main: "#bf4a45" },
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: '"Segoe UI", Arial, sans-serif',
    button: { fontWeight: 700, textTransform: "none" },
    h1: { fontWeight: 700 },
    h2: { fontWeight: 700 },
    h3: { fontWeight: 700 },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 8, minHeight: 40, boxShadow: "none" },
      },
    },
    MuiTextField: {
      defaultProps: { fullWidth: true, size: "small" },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: 12, backgroundImage: "none" },
      },
    },
  },
});

export default theme;
