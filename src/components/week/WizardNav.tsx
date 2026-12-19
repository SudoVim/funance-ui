import React from "react";
import { Box, Link, Tab, Tabs } from "@mui/material";
import { Link as RouterLink } from "react-router";
import { tapTargetSx } from "components/utils/tapTarget";

export type WizardStep = {
  id: string;
  label: string;
  to: string;
};

export type Props = {
  steps: readonly WizardStep[];
  activeId: string;
};

export function StepLinks({ steps, activeId }: Props) {
  const index = steps.findIndex((step) => step.id === activeId);
  const prev = index > 0 ? steps[index - 1] : undefined;
  const next =
    index >= 0 && index < steps.length - 1 ? steps[index + 1] : undefined;

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        minHeight: { xs: 44, sm: 40 },
      }}
    >
      {prev ? (
        <Link
          component={RouterLink}
          to={prev.to}
          underline="hover"
          sx={tapTargetSx}
        >
          Prev
        </Link>
      ) : (
        <Box />
      )}
      {next ? (
        <Link
          component={RouterLink}
          to={next.to}
          underline="hover"
          sx={tapTargetSx}
        >
          Next
        </Link>
      ) : (
        <Box />
      )}
    </Box>
  );
}

export function WizardNav({ steps, activeId }: Props) {
  return (
    <Box
      sx={{
        position: "sticky",
        top: 56,
        zIndex: 2,
        backgroundColor: "background.paper",
      }}
    >
      <Tabs
        value={activeId}
        onChange={() => undefined}
        variant="scrollable"
        scrollButtons="auto"
        aria-label="This week steps"
      >
        {steps.map((step) => (
          <Tab
            key={step.id}
            label={step.label}
            value={step.id}
            component={RouterLink}
            to={step.to}
          />
        ))}
      </Tabs>
      <StepLinks steps={steps} activeId={activeId} />
    </Box>
  );
}
