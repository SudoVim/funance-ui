import React, { ReactNode, useCallback } from "react";
import {
  Box,
  Table as MUITable,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from "@mui/material";
import { Link as RouterLink } from "react-router";
import { useTheme } from "@mui/material";
import { TermLabel } from "components/TermLabel";

export type Row = {
  key: string;
  link?: string;
  cells: Record<string, ReactNode>;
};

export type Header = {
  key: string;
  name: string;
  hint?: string;
};

export type Props<T> = {
  results: T[];
  headers: Header[];
  getRow: (result: T) => Row;
};

export const cellPaddingSx = {
  px: { xs: 1, sm: 2 },
  py: { xs: 0.75, sm: 2 },
};

const linkedCellSx = {
  p: 0,
  height: "1px",
};

export function Table<T>({ results, headers, getRow }: Props<T>) {
  const theme = useTheme();

  if (headers.length === 0) {
    throw new Error("unexpectedly received empty headers array");
  }

  const renderRow = useCallback(
    (result: T) => {
      const { key, link, cells } = getRow(result);
      const tableCells = headers.map(({ key: headerKey }) => {
        const cell = cells[headerKey] ?? undefined;
        if (!link) {
          return (
            <TableCell key={headerKey} sx={cellPaddingSx}>
              {cell}
            </TableCell>
          );
        }

        return (
          <TableCell key={headerKey} sx={linkedCellSx}>
            <RouterLink
              to={link}
              style={{
                display: "block",
                width: "100%",
                height: "100%",
                boxSizing: "border-box",
                textDecoration: "none",
                color: theme.palette.text.primary,
              }}
            >
              <Box sx={cellPaddingSx}>{cell}</Box>
            </RouterLink>
          </TableCell>
        );
      });

      return <TableRow key={key}>{tableCells}</TableRow>;
    },
    [getRow, headers, theme],
  );

  if (results.length === 0) {
    return <Box sx={{ typography: "body2" }}>No results</Box>;
  }

  return (
    <TableContainer component={Paper}>
      <MUITable>
        <TableHead>
          <TableRow>
            {headers.map(({ key, name, hint }) => (
              <TableCell key={key} sx={cellPaddingSx}>
                <Box sx={{ typography: "body2", fontWeight: "bold" }}>
                  {hint ? <TermLabel hint={hint}>{name}</TermLabel> : name}
                </Box>
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>{results.map(renderRow)}</TableBody>
      </MUITable>
    </TableContainer>
  );
}
