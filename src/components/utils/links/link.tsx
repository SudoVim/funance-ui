import React, { ReactNode } from "react";
import { Link as RouterLink } from "react-router";
import { useTheme } from "@mui/material";

export type Props = {
  link: string;
  children?: ReactNode | ReactNode[];
};

export function Link({ link, children }: Props) {
  const theme = useTheme();

  return (
    <RouterLink
      to={link}
      style={{
        textDecoration: "none",
        color: theme.palette.text.primary,
      }}
    >
      {children}
    </RouterLink>
  );
}
