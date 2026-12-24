import { createTheme } from "@mui/material/styles";

export const tokens = {
  ink: "#1c1915",
  paper: "#f3eadc",
  card: "#fffaf2",
  line: "#d7c7b0",
  signal: "#b5471d",
  ok: "#2b6a4a",
  muted: "#6b5e50",
  focus: "#1f4e79",
};

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: tokens.signal, contrastText: "#fffaf2" },
    secondary: { main: tokens.ok },
    error: { main: "#7a2410" },
    background: { default: tokens.paper, paper: tokens.card },
    text: { primary: tokens.ink, secondary: tokens.muted },
    divider: tokens.line,
  },
  typography: {
    fontFamily: '"Avenir Next", "Segoe UI", sans-serif',
    h1: {
      fontFamily: '"Palatino Linotype", Palatino, "Times New Roman", serif',
      fontSize: "2rem",
      fontWeight: 600,
    },
    h2: {
      fontFamily: '"Palatino Linotype", Palatino, "Times New Roman", serif',
      fontSize: "1.25rem",
      fontWeight: 600,
    },
  },
  shape: { borderRadius: 4 },
  spacing: 8,
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: tokens.paper },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          textTransform: "none",
          "&:focus-visible": {
            outline: `3px solid ${tokens.focus}`,
            outlineOffset: 2,
          },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: "#fff",
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: tokens.focus,
            borderWidth: 2,
          },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          "&:focus-visible": {
            outline: `3px solid ${tokens.focus}`,
            outlineOffset: 2,
          },
        },
      },
    },
  },
});
