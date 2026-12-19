import { createTheme } from "@mui/material/styles";

const breakpoints = createTheme().breakpoints;

export const themeOptions = {
  palette: {
    mode: "light" as const,
    primary: {
      main: "#169231",
    },
    secondary: {
      main: "#d42769",
    },
  },
  typography: {
    h3: {
      fontSize: "3rem",
      [breakpoints.down("sm")]: {
        fontSize: "1.75rem",
      },
    },
  },
};
