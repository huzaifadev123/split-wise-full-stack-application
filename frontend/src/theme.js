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
        text: palette.primaryText,
      },
      error: {
        main: palette.danger,
        dark: palette.dangerText,
        contrastText: "#0F172A",
      },
      warning: {
        main: palette.warning,
        dark: palette.warningText,
        contrastText: "#0F172A",
      },
      success: {
        main: palette.success,
        dark: palette.successText,
        contrastText: "#0F172A",
      },
      info: {
        main: palette.info,
        dark: palette.infoText,
        contrastText: "#0F172A",
      },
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
      h3: tokens.typography.display,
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
            outline: `2px solid ${palette.primaryPressed}`,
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
            "&.MuiButton-textPrimary, &.MuiButton-outlinedPrimary": {
              color: palette.primaryText,
            },
            "&.MuiButton-textError, &.MuiButton-outlinedError": {
              color: palette.dangerText,
            },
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
          root: {
            borderRadius: tokens.radius.input,
            minHeight: 44,
            "& .MuiOutlinedInput-notchedOutline": {
              borderColor: palette.controlBorder,
            },
            "&:hover .MuiOutlinedInput-notchedOutline": {
              borderColor: palette.primaryPressed,
            },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderColor: palette.primaryPressed,
              borderWidth: 2,
            },
            "&.Mui-error .MuiOutlinedInput-notchedOutline": {
              borderColor: palette.danger,
            },
          },
        },
      },
      MuiFormHelperText: {
        styleOverrides: {
          root: { "&.Mui-error": { color: palette.dangerText } },
        },
      },
      MuiInputLabel: {
        styleOverrides: {
          root: { "&.Mui-error": { color: palette.dangerText } },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            minHeight: 48,
            "&.Mui-selected": { color: palette.primaryText },
          },
        },
      },
      MuiTabs: {
        styleOverrides: {
          indicator: { backgroundColor: palette.primaryPressed },
        },
      },
      MuiLinearProgress: {
        styleOverrides: {
          bar: { backgroundColor: palette.primaryPressed },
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
