import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link as RouterLink } from "react-router";
import {
  Alert,
  Box,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { actions, selectors } from "features";
import { getError } from "features/api/request";
import { DriftBasis, PortfolioDrift } from "features/week/types";
import { TermLabel } from "components/TermLabel";
import { percent } from "components/week/format";
import { terms } from "components/terms";
import { localCalendarDay } from "components/version/confidenceView";
import { shoppingListPath } from "components/shopping/paths";
import { portfolioVersionPath } from "components/version/paths";
import { tapTargetSx } from "components/utils/tapTarget";
import {
  DEFAULT_DRIFT_BASIS,
  DRIFT_BASIS_OPTIONS,
  bandDisplay,
  deltaFieldForBasis,
  hasNullTemplate,
  parseDriftBand,
  signedPercent,
  sortDriftRows,
} from "./driftView";

const BAND_DEBOUNCE_MS = 400;

export type Props = {
  portfolioId: string;
  activeVersionId?: string | null;
};

function deltaTone(delta: string | null | undefined, breach?: boolean | null) {
  if (breach) {
    return "error.main";
  }
  if (delta == null || delta === "" || Number(delta) === 0) {
    return "text.secondary";
  }
  return Number(delta) > 0 ? "success.main" : "warning.main";
}

export const PortfolioDriftPanel: React.FC<Props> = ({
  portfolioId,
  activeVersionId,
}) => {
  const dispatch = useDispatch();
  const as_of = useMemo(() => localCalendarDay(), []);
  const [basis, setBasis] = useState<DriftBasis>(DEFAULT_DRIFT_BASIS);
  const [bandInput, setBandInput] = useState("");
  const [bandQuery, setBandQuery] = useState("");
  const bandTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { valid: parsedBand, error: bandError } = parseDriftBand(bandInput);

  useEffect(() => {
    if (bandTimer.current) {
      clearTimeout(bandTimer.current);
    }
    if (parsedBand === null) {
      return;
    }
    bandTimer.current = setTimeout(() => {
      setBandQuery(parsedBand);
    }, BAND_DEBOUNCE_MS);
    return () => {
      if (bandTimer.current) {
        clearTimeout(bandTimer.current);
      }
    };
  }, [parsedBand]);

  const endpoint = useSelector(
    selectors.week.drift(portfolioId, basis, as_of, bandQuery),
  );

  useEffect(() => {
    if (parsedBand === null) {
      return;
    }
    dispatch(
      actions.week.drift.request({
        id: portfolioId,
        basis,
        as_of,
        absolute_band_pct: bandQuery,
      }),
    );
  }, [dispatch, portfolioId, basis, as_of, bandQuery, parsedBand]);

  const drift: PortfolioDrift | null =
    endpoint.isFilled && endpoint.success && endpoint.data
      ? endpoint.data
      : null;
  const rows = drift ? sortDriftRows(drift.tickers, basis) : [];
  const primaryDelta = deltaFieldForBasis(basis);
  const loading = !endpoint.isFilled;
  const error =
    endpoint.isFilled && !endpoint.success
      ? (getError(endpoint.errorData) ?? "Could not load weight drift.")
      : null;
  const bandLabel = bandDisplay(drift?.absolute_band_pct ?? null);
  const nullTemplate = drift ? hasNullTemplate(drift.tickers) : false;

  return (
    <Box
      sx={{ display: "flex", flexDirection: "column", gap: 1.5, width: "100%" }}
    >
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "baseline",
          justifyContent: "space-between",
          columnGap: 2,
          rowGap: 1,
        }}
      >
        <Typography variant="h6" component="h3">
          <TermLabel hint={terms.weightDrift.hint ?? ""}>
            {terms.weightDrift.label}
          </TermLabel>
        </Typography>
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            columnGap: 2,
            rowGap: 1,
          }}
        >
          {activeVersionId && (
            <Box
              component={RouterLink}
              to={portfolioVersionPath(portfolioId, activeVersionId)}
              sx={tapTargetSx}
            >
              Fund glide
            </Box>
          )}
          <Box
            component={RouterLink}
            to={shoppingListPath(portfolioId)}
            sx={tapTargetSx}
          >
            Shopping list
          </Box>
        </Box>
      </Box>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          gap: 2,
          alignItems: "flex-start",
        }}
      >
        <FormControl size="small" sx={{ minWidth: 220 }}>
          <InputLabel id={`drift-basis-${portfolioId}`}>Compare</InputLabel>
          <Select
            labelId={`drift-basis-${portfolioId}`}
            label="Compare"
            value={basis}
            onChange={(event) => setBasis(event.target.value as DriftBasis)}
          >
            {DRIFT_BASIS_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <TextField
          size="small"
          label="Breach band %"
          value={bandInput}
          onChange={(event) => setBandInput(event.target.value)}
          error={bandError != null}
          helperText={
            bandError ??
            (bandLabel
              ? `Flagging gaps wider than ${bandLabel}.`
              : "Optional percent points; leave blank to hide breach hints.")
          }
          sx={{ width: 200 }}
        />
      </Box>
      {error && (
        <Alert severity="error" sx={{ width: "100%" }}>
          {error}
        </Alert>
      )}
      {loading && !drift && (
        <Typography variant="body2" color="text.secondary">
          Loading weight drift…
        </Typography>
      )}
      {drift && rows.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          No actively allocated tickers on the active portfolio version.
        </Typography>
      )}
      {nullTemplate && (
        <Typography variant="body2" color="text.secondary">
          Template weight is blank when a fund allocating that ticker has no
          template link.
        </Typography>
      )}
      {rows.length > 0 && (
        <Box sx={{ overflowX: "auto" }}>
          <Table size="small" aria-label="Portfolio weight drift">
            <TableHead>
              <TableRow>
                <TableCell>Ticker</TableCell>
                <TableCell align="right">
                  <TermLabel hint={terms.templateWeight.hint ?? ""}>
                    {terms.templateWeight.label}
                  </TermLabel>
                </TableCell>
                <TableCell align="right">
                  <TermLabel hint={terms.planningWeight.hint ?? ""}>
                    {terms.planningWeight.label}
                  </TermLabel>
                </TableCell>
                <TableCell align="right">
                  <TermLabel hint={terms.holdingWeight.hint ?? ""}>
                    {terms.holdingWeight.label}
                  </TermLabel>
                </TableCell>
                <TableCell align="right">
                  <TermLabel hint={terms.planningVsTemplate.hint ?? ""}>
                    {terms.planningVsTemplate.label}
                  </TermLabel>
                </TableCell>
                <TableCell align="right">
                  <TermLabel hint={terms.holdingsVsPlanning.hint ?? ""}>
                    {terms.holdingsVsPlanning.label}
                  </TermLabel>
                </TableCell>
                <TableCell align="right">
                  <TermLabel hint={terms.holdingsVsTemplate.hint ?? ""}>
                    {terms.holdingsVsTemplate.label}
                  </TermLabel>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => {
                const highlight =
                  primaryDelta === "holdings_vs_planning"
                    ? "holdings_vs_planning"
                    : primaryDelta;
                return (
                  <TableRow key={row.ticker}>
                    <TableCell>{row.ticker}</TableCell>
                    <TableCell align="right">
                      {row.template_weight == null
                        ? "—"
                        : percent(row.template_weight)}
                    </TableCell>
                    <TableCell align="right">
                      {percent(row.planning_weight)}
                    </TableCell>
                    <TableCell align="right">
                      {percent(row.holding_weight)}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{
                        fontWeight:
                          highlight === "planning_vs_template" ? 600 : 400,
                      }}
                    >
                      <Box
                        component="span"
                        sx={{
                          color: deltaTone(
                            row.planning_vs_template,
                            row.planning_vs_template_breach,
                          ),
                        }}
                      >
                        {signedPercent(row.planning_vs_template)}
                      </Box>
                      {row.planning_vs_template_breach && (
                        <Chip
                          label="Breach"
                          size="small"
                          color="error"
                          sx={{ ml: 0.5 }}
                        />
                      )}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{
                        fontWeight:
                          highlight === "holdings_vs_planning" ? 600 : 400,
                      }}
                    >
                      <Box
                        component="span"
                        sx={{
                          color: deltaTone(
                            row.holdings_vs_planning,
                            row.holdings_vs_planning_breach,
                          ),
                        }}
                      >
                        {signedPercent(row.holdings_vs_planning)}
                      </Box>
                      {row.holdings_vs_planning_breach && (
                        <Chip
                          label="Breach"
                          size="small"
                          color="error"
                          sx={{ ml: 0.5 }}
                        />
                      )}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{
                        fontWeight:
                          highlight === "holdings_vs_template" ? 600 : 400,
                      }}
                    >
                      <Box
                        component="span"
                        sx={{
                          color: deltaTone(
                            row.holdings_vs_template,
                            row.holdings_vs_template_breach,
                          ),
                        }}
                      >
                        {signedPercent(row.holdings_vs_template)}
                      </Box>
                      {row.holdings_vs_template_breach && (
                        <Chip
                          label="Breach"
                          size="small"
                          color="error"
                          sx={{ ml: 0.5 }}
                        />
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Box>
      )}
    </Box>
  );
};
