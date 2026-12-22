import { createTheme } from "@mui/material";
import tokens from "./theme/tokens.ts";

const spacing = (...values) =>
  values
    .map((value) => {
      if (typeof value !== "number") return value;
      const sign = value < 0 ? -1 : 1;
      const absolute = Math.abs(value);
      const lower = Math.floor(absolute);
      const upper = Math.ceil(absolute);
      const lowerValue = tokens.spacing[lower] ?? lower * 8;
      const upperValue = tokens.spacing[upper] ?? upper * 8;
      const pixels = lowerValue + (upperValue - lowerValue) * (absolute - lower);
      return `${sign * pixels}px`;
    })
    .join(" ");

export function createAppTheme(mode) {
  const palette = tokens.color[mode];

  return createTheme({
    palette: {
      mode,
      primary: {
        main: palette.primary,
        dark: palette.primaryPressed,
        light: palette.primaryHover,
        contrastText: "#062A23",
      },
      error: { main: palette.danger },
      warning: { main: palette.warning },
      success: { main: palette.success },
      info: { main: palette.info },
      background: { default: palette.background, paper: palette.surface },
      divider: palette.border,
      text: {
        primary: palette.text,
        secondary: palette.secondaryText,
        disabled: palette.muted,
      },
    },
    spacing,
    shape: { borderRadius: tokens.radius.input },
    typography: {
      fontFamily: tokens.typography.fontFamily,
      h1: tokens.typography.h1,
      h2: tokens.typography.h2,
      h3: { fontSize: "1.125rem", lineHeight: 1.5, fontWeight: 600 },
      body1: tokens.typography.body,
      body2: { fontSize: "0.8125rem", lineHeight: 1.55, fontWeight: 400 },
      caption: tokens.typography.caption,
      button: { fontWeight: 600, textTransform: "none" },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: palette.background,
            color: palette.text,
            transition: "background-color 160ms ease, color 160ms ease",
          },
          "::selection": {
            backgroundColor: `${palette.primary}55`,
          },
          "@media (prefers-reduced-motion: reduce)": {
            "*, *::before, *::after": {
              animationDuration: "0.01ms !important",
              animationIterationCount: "1 !important",
              scrollBehavior: "auto !important",
              transitionDuration: "0.01ms !important",
            },
          },
          ":focus-visible": {
            outline: `2px solid ${palette.primary}`,
            outlineOffset: 2,
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: tokens.radius.input,
            minHeight: 44,
            boxShadow: "none",
            transitionDuration: "160ms",
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: { minWidth: 44, minHeight: 44 },
        },
      },
      MuiTextField: {
        defaultProps: { fullWidth: true, size: "small" },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: { borderRadius: tokens.radius.input },
        },
      },
      MuiPaper: {
        styleOverrides: {
          rounded: { borderRadius: tokens.radius.card },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: tokens.radius.card,
            backgroundImage: "none",
            boxShadow: tokens.shadow.raised,
          },
        },
      },
    },
  });
}

export default createAppTheme("light");
