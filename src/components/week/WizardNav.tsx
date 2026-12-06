import React from "react";
import { Box, Link, Tab, Tabs } from "@mui/material";

export type WizardStep = {
  id: string;
  label: string;
};

export type Props = {
  steps: WizardStep[];
  activeId: string;
  onSelect: (id: string) => void;
};

export function StepLinks({ steps, activeId, onSelect }: Props) {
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
        minHeight: 40,
      }}
    >
      {prev ? (
        <Link
          component="button"
          type="button"
          underline="hover"
          onClick={() => onSelect(prev.id)}
        >
          Prev
        </Link>
      ) : (
        <Box />
      )}
      {next ? (
        <Link
          component="button"
          type="button"
          underline="hover"
          onClick={() => onSelect(next.id)}
        >
          Next
        </Link>
      ) : (
        <Box />
      )}
    </Box>
  );
}

export function WizardNav({ steps, activeId, onSelect }: Props) {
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
        onChange={(_, value: string) => onSelect(value)}
        variant="scrollable"
        scrollButtons="auto"
        aria-label="This week steps"
      >
        {steps.map((step) => (
          <Tab key={step.id} label={step.label} value={step.id} />
        ))}
      </Tabs>
      <StepLinks steps={steps} activeId={activeId} onSelect={onSelect} />
    </Box>
  );
}
