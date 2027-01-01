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
import { sourceFundLabel, templateForDerivedFund } from "./fundTemplateView";

const TEMPLATE_LIST_PAGE = { page: 1 };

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
  const syncTargets = useSelector(
    selectors.week.syncTemplateTargets(fundVersionId),
  );

  const [name, setName] = useState("");
  const [sourceFundId, setSourceFundId] = useState("");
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

  useEffect(() => {
    if (createTemplate.isFilled && createTemplate.success) {
      dispatch(actions.week.createFundTemplate.clear({ derived_fund: fundId }));
      dispatch(actions.week.fundTemplates.list.fetchPage(TEMPLATE_LIST_PAGE));
      onReloadFundVersion();
    }
  }, [createTemplate, dispatch, fundId, onReloadFundVersion]);

  useEffect(() => {
    if (syncTargets.isFilled && syncTargets.success) {
      dispatch(actions.week.syncTemplateTargets.clear({ id: fundVersionId }));
      onReloadFundVersion();
    }
  }, [dispatch, fundVersionId, onReloadFundVersion, syncTargets]);

  const createError =
    createTemplate.isFilled && !createTemplate.success
      ? (getError(createTemplate.errorData) ?? "Could not create the template.")
      : null;
  const syncError =
    syncTargets.isFilled && !syncTargets.success
      ? (getError(syncTargets.errorData) ?? "Could not sync template targets.")
      : null;

  const parsedGlide = Number.parseInt(glideStep, 10);
  const glideDirty =
    Number.isFinite(parsedGlide) &&
    parsedGlide !== (templateShiftPercentage ?? 20);
  const templateListPending = hasTemplate && !templatesPage.isFilled;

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
                template_shift_percentage: Number.isFinite(shift) ? shift : 20,
              }),
            );
          }}
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 1.5,
            maxWidth: 480,
          }}
        >
          <Typography variant="body2" color="text.secondary">
            Attach a template to derive target weights from another fund in this
            portfolio.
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
              disabled={
                createTemplate.isLoading === true ||
                !name.trim() ||
                !sourceFundId
              }
              sx={{ minHeight: { xs: 44, sm: 36 } }}
            >
              Attach template
            </Button>
          </Box>
          {createError && (
            <Typography variant="body2" color="error">
              {createError}
            </Typography>
          )}
        </Box>
      )}
      {!templateListPending && showAttached && attached && (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          <Typography variant="body1" sx={{ fontWeight: 600 }}>
            {attached.name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Source: {sourceFundLabel(attached, fundNameById)} (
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
