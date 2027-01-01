import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Box,
  Button,
  MenuItem,
  Skeleton,
  TextField,
  Typography,
} from "@mui/material";
import { actions, selectors } from "features";
import { getError } from "features/api/request";
import { FundTemplate, VersionFund } from "features/week/types";
import { terms } from "components/terms";
import { Figure } from "components/dashboard/Figure";
import { FigureRow } from "components/dashboard/FigureRow";
import { pageResults } from "components/week/format";
import { localCalendarDay } from "./confidenceView";
import { parseHoldingsJson } from "./externalSnapshotHoldings";
import { sourceFundLabel, templateForDerivedFund } from "./fundTemplateView";

const TEMPLATE_LIST_PAGE = { page: 1 };

type AttachSourceType = FundTemplate["source_type"];

export type Props = {
  fundId: string;
  fundVersionId: string;
  fundVersionActive: boolean;
  hasTemplate: boolean;
  templateShiftPercentage: number | null | undefined;
  portfolioFunds: VersionFund[];
  planningEditable: boolean;
  templateBusy: boolean;
  onTemplateShiftSave: (value: number) => void;
  onReloadFundVersion: () => void;
};

export const FundTemplatePanel: React.FC<Props> = ({
  fundId,
  fundVersionId,
  fundVersionActive,
  hasTemplate,
  templateShiftPercentage,
  portfolioFunds,
  planningEditable,
  templateBusy,
  onTemplateShiftSave,
  onReloadFundVersion,
}) => {
  const dispatch = useDispatch();
  const templatesPage = useSelector(
    selectors.week.fundTemplates(TEMPLATE_LIST_PAGE),
  );
  const createTemplate = useSelector(selectors.week.createFundTemplate(fundId));
  const createSnapshot = useSelector(
    selectors.week.createFundHoldingsSnapshot(fundId),
  );
  const syncTargets = useSelector(
    selectors.week.syncTemplateTargets(fundVersionId),
  );

  const [attachSourceType, setAttachSourceType] =
    useState<AttachSourceType>("internal_fund");
  const [name, setName] = useState("");
  const [sourceFundId, setSourceFundId] = useState("");
  const [snapshotName, setSnapshotName] = useState("");
  const [asOfDate, setAsOfDate] = useState(() => localCalendarDay());
  const [holdingsJson, setHoldingsJson] = useState("");
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [holdingsParseError, setHoldingsParseError] = useState<string | null>(
    null,
  );
  const [glideStep, setGlideStep] = useState(
    String(templateShiftPercentage ?? 20),
  );
  const [createShift, setCreateShift] = useState("20");

  const fundNameById = useMemo(
    () =>
      new Map(portfolioFunds.map((row) => [row.fund, row.fund_name] as const)),
    [portfolioFunds],
  );

  const sourceOptions = portfolioFunds.filter((row) => row.fund !== fundId);

  useEffect(() => {
    setGlideStep(String(templateShiftPercentage ?? 20));
  }, [templateShiftPercentage]);

  useEffect(() => {
    if (hasTemplate && !templatesPage.isFilled) {
      dispatch(actions.week.fundTemplates.list.fetchPage(TEMPLATE_LIST_PAGE));
    }
  }, [dispatch, hasTemplate, templatesPage.isFilled]);

  const listedTemplates = pageResults<FundTemplate>(templatesPage);
  const attached =
    hasTemplate || listedTemplates.length > 0
      ? templateForDerivedFund(listedTemplates, fundId)
      : undefined;
  const showAttached = Boolean(hasTemplate || attached);

  const snapshotId = attached?.holdings_snapshot ?? null;
  const snapshotDetail = useSelector(
    selectors.week.fundHoldingsSnapshot(snapshotId ?? ""),
  );

  useEffect(() => {
    if (
      attached?.source_type === "external_snapshot" &&
      snapshotId &&
      !snapshotDetail.isFilled
    ) {
      dispatch(
        actions.week.fundHoldingsSnapshots.retrieve.request({ id: snapshotId }),
      );
    }
  }, [attached?.source_type, dispatch, snapshotDetail.isFilled, snapshotId]);

  const holdingsSnapshotName =
    snapshotDetail.isFilled && snapshotDetail.success
      ? snapshotDetail.data.name
      : null;

  useEffect(() => {
    if (createTemplate.isFilled && createTemplate.success) {
      dispatch(actions.week.createFundTemplate.clear({ derived_fund: fundId }));
      dispatch(
        actions.week.createFundHoldingsSnapshot.clear({ derived_fund: fundId }),
      );
      dispatch(actions.week.fundTemplates.list.fetchPage(TEMPLATE_LIST_PAGE));
      onReloadFundVersion();
    }
  }, [createTemplate, dispatch, fundId, onReloadFundVersion]);

  useEffect(() => {
    if (syncTargets.isFilled && syncTargets.success) {
      dispatch(actions.week.syncTemplateTargets.clear({ id: fundVersionId }));
      dispatch(actions.week.fundTemplates.list.fetchPage(TEMPLATE_LIST_PAGE));
      onReloadFundVersion();
    }
  }, [dispatch, fundVersionId, onReloadFundVersion, syncTargets]);

  const createError =
    createTemplate.isFilled && !createTemplate.success
      ? (getError(createTemplate.errorData) ?? "Could not create the template.")
      : null;
  const snapshotError =
    createSnapshot.isFilled && !createSnapshot.success
      ? (getError(createSnapshot.errorData) ??
        "Could not create the holdings snapshot.")
      : null;
  const attachFormError = snapshotError ?? createError;
  const syncError =
    syncTargets.isFilled && !syncTargets.success
      ? (getError(syncTargets.errorData) ?? "Could not sync template targets.")
      : null;

  const parsedGlide = Number.parseInt(glideStep, 10);
  const glideDirty =
    Number.isFinite(parsedGlide) &&
    parsedGlide !== (templateShiftPercentage ?? 20);
  const templateListPending = hasTemplate && !templatesPage.isFilled;
  const attachBusy =
    createTemplate.isLoading === true || createSnapshot.isLoading === true;

  const submitExternal = (event: React.FormEvent) => {
    event.preventDefault();
    setHoldingsParseError(null);
    const templateName = name.trim();
    const snapName = snapshotName.trim();
    if (!templateName || !snapName || !asOfDate) {
      return;
    }
    const shift = Number.parseInt(createShift, 10);
    const templateShift = Number.isFinite(shift) ? shift : 20;
    if (csvFile) {
      dispatch(
        actions.week.createFundHoldingsSnapshot.request({
          derived_fund: fundId,
          name: snapName,
          as_of_date: asOfDate,
          csvFile,
          attachTemplate: {
            templateName,
            template_shift_percentage: templateShift,
          },
        }),
      );
      return;
    }
    const parsed = parseHoldingsJson(holdingsJson);
    if (!parsed.ok) {
      setHoldingsParseError(parsed.error);
      return;
    }
    dispatch(
      actions.week.createFundHoldingsSnapshot.request({
        derived_fund: fundId,
        name: snapName,
        as_of_date: asOfDate,
        holdings: parsed.holdings,
        attachTemplate: {
          templateName,
          template_shift_percentage: templateShift,
        },
      }),
    );
  };

  return (
    <Box sx={{ mb: 2 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>
        Fund template
      </Typography>
      {templateListPending && (
        <Box data-template-list-loading="true">
          <Skeleton variant="text" width="40%" sx={{ mb: 1 }} />
          <Skeleton variant="text" width="70%" />
          <Skeleton
            variant="rounded"
            height={36}
            sx={{ mt: 1.5, maxWidth: 200 }}
          />
        </Box>
      )}
      {!templateListPending && !showAttached && (
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 1.5,
            maxWidth: 480,
          }}
        >
          <TextField
            select
            label="Template source"
            value={attachSourceType}
            onChange={(event) =>
              setAttachSourceType(event.target.value as AttachSourceType)
            }
            size="small"
          >
            <MenuItem value="internal_fund">Another fund in portfolio</MenuItem>
            <MenuItem value="external_snapshot">
              External holdings snapshot
            </MenuItem>
          </TextField>
          {attachSourceType === "internal_fund" && (
            <Box
              component="form"
              onSubmit={(event) => {
                event.preventDefault();
                if (!name.trim() || !sourceFundId) {
                  return;
                }
                const shift = Number.parseInt(createShift, 10);
                dispatch(
                  actions.week.createFundTemplate.request({
                    name: name.trim(),
                    derived_fund: fundId,
                    source_type: "internal_fund",
                    source_fund: sourceFundId,
                    template_shift_percentage: Number.isFinite(shift)
                      ? shift
                      : 20,
                  }),
                );
              }}
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 1.5,
              }}
            >
              <Typography variant="body2" color="text.secondary">
                Attach a template to derive target weights from another fund in
                this portfolio.
              </Typography>
              <TextField
                label="Template name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                size="small"
                required
              />
              <TextField
                select
                label="Source fund"
                value={sourceFundId}
                onChange={(event) => setSourceFundId(event.target.value)}
                size="small"
                required
                helperText={
                  sourceOptions.length === 0
                    ? "Add another fund to this portfolio to use as a source."
                    : undefined
                }
              >
                {sourceOptions.map((row) => (
                  <MenuItem key={row.fund} value={row.fund}>
                    {row.fund_name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Glide step %"
                value={createShift}
                onChange={(event) => setCreateShift(event.target.value)}
                size="small"
                slotProps={{ htmlInput: { inputMode: "numeric" } }}
              />
              <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={attachBusy || !name.trim() || !sourceFundId}
                  sx={{ minHeight: { xs: 44, sm: 36 } }}
                >
                  Attach template
                </Button>
              </Box>
              {attachFormError && (
                <Typography variant="body2" color="error">
                  {attachFormError}
                </Typography>
              )}
            </Box>
          )}
          {attachSourceType === "external_snapshot" && (
            <Box
              component="form"
              onSubmit={submitExternal}
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 1.5,
              }}
            >
              <Typography variant="body2" color="text.secondary">
                Create a holdings snapshot from pasted JSON or a CSV upload,
                then attach it as the template source.
              </Typography>
              <TextField
                label="Template name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                size="small"
                required
              />
              <TextField
                label="Snapshot name"
                value={snapshotName}
                onChange={(event) => setSnapshotName(event.target.value)}
                size="small"
                required
              />
              <TextField
                label="As of date"
                type="date"
                value={asOfDate}
                onChange={(event) => setAsOfDate(event.target.value)}
                size="small"
                required
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                label="Holdings JSON"
                value={holdingsJson}
                onChange={(event) => {
                  setHoldingsJson(event.target.value);
                  setHoldingsParseError(null);
                }}
                size="small"
                multiline
                minRows={4}
                placeholder={'[{"symbol":"AAPL","weight":"0.6"}]'}
                helperText={
                  csvFile
                    ? "CSV file selected; upload wins over JSON."
                    : "Optional when a CSV file is selected."
                }
                disabled={csvFile != null}
              />
              <Button variant="outlined" component="label" size="small">
                {csvFile ? `CSV: ${csvFile.name}` : "Upload CSV"}
                <input
                  type="file"
                  accept=".csv,text/csv"
                  hidden
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    setCsvFile(file);
                    setHoldingsParseError(null);
                  }}
                />
              </Button>
              {csvFile && (
                <Button
                  size="small"
                  onClick={() => setCsvFile(null)}
                  sx={{ alignSelf: "flex-start" }}
                >
                  Clear CSV
                </Button>
              )}
              <TextField
                label="Glide step %"
                value={createShift}
                onChange={(event) => setCreateShift(event.target.value)}
                size="small"
                slotProps={{ htmlInput: { inputMode: "numeric" } }}
              />
              <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={
                    attachBusy ||
                    !name.trim() ||
                    !snapshotName.trim() ||
                    !asOfDate ||
                    (!csvFile && !holdingsJson.trim())
                  }
                  sx={{ minHeight: { xs: 44, sm: 36 } }}
                >
                  Attach template
                </Button>
              </Box>
              {(holdingsParseError || attachFormError) && (
                <Typography variant="body2" color="error">
                  {holdingsParseError ?? attachFormError}
                </Typography>
              )}
            </Box>
          )}
        </Box>
      )}
      {!templateListPending && showAttached && attached && (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          <Typography variant="body1" sx={{ fontWeight: 600 }}>
            {attached.name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Source:{" "}
            {sourceFundLabel(attached, fundNameById, holdingsSnapshotName)} (
            {attached.source_type.replace("_", " ")})
            {attached.last_targets_synced_at
              ? ` · Targets synced ${attached.last_targets_synced_at.slice(0, 10)}`
              : ""}
          </Typography>
          <FigureRow>
            <Figure
              {...terms.templateShiftPercentage}
              value={`${templateShiftPercentage ?? attached.template_shift_percentage}%`}
              marker="fund-template-shift"
            />
          </FigureRow>
          {planningEditable && (
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                gap: 1,
                alignItems: "center",
                maxWidth: 480,
              }}
            >
              <TextField
                label="Glide step %"
                value={glideStep}
                onChange={(event) => setGlideStep(event.target.value)}
                size="small"
                sx={{ width: 120 }}
                slotProps={{ htmlInput: { inputMode: "numeric" } }}
              />
              <Button
                variant="outlined"
                disabled={
                  templateBusy || !glideDirty || !Number.isFinite(parsedGlide)
                }
                onClick={() => {
                  if (!Number.isFinite(parsedGlide)) {
                    return;
                  }
                  onTemplateShiftSave(parsedGlide);
                }}
                sx={{ minHeight: { xs: 44, sm: 36 } }}
              >
                Save glide step
              </Button>
            </Box>
          )}
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
            <Button
              variant="outlined"
              disabled={
                !fundVersionActive ||
                syncTargets.isLoading === true ||
                templateBusy
              }
              onClick={() =>
                dispatch(
                  actions.week.syncTemplateTargets.request({
                    id: fundVersionId,
                  }),
                )
              }
              sx={{ minHeight: { xs: 44, sm: 36 } }}
            >
              {terms.syncTemplateTargets.label}
            </Button>
          </Box>
          <Typography variant="body2" color="text.secondary">
            {terms.syncTemplateTargets.hint}
          </Typography>
          {syncError && (
            <Typography variant="body2" color="error">
              {syncError}
            </Typography>
          )}
        </Box>
      )}
      {!templateListPending &&
        showAttached &&
        !attached &&
        templatesPage.isFilled &&
        templatesPage.success && (
          <Typography variant="body2" color="text.secondary">
            Template is linked; reload if details do not appear.
          </Typography>
        )}
    </Box>
  );
};
