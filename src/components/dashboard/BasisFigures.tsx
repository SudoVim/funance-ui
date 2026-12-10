import React from "react";
import { money, percent } from "components/week/format";
import { Figure, Tone } from "./Figure";
import { valueGap } from "./valueHistory";

function toneOf(delta: number): Tone {
  if (delta > 0) {
    return "up";
  }
  if (delta < 0) {
    return "down";
  }
  return "flat";
}

export const BasisFigures: React.FC<{
  value: string | null;
  basis: string | null | undefined;
}> = ({ value, basis }) => {
  const gap = valueGap(value, basis);
  if (!gap) {
    return null;
  }
  const tone = toneOf(gap.delta);
  return (
    <>
      <Figure marker="cost-basis" label="Cost basis" value={money(gap.basis)} />
      <Figure
        marker="value-delta"
        tone={tone}
        label="Delta to value"
        value={money(gap.delta)}
      />
      <Figure
        marker="value-delta-share"
        tone={tone}
        label="Percent delta"
        value={gap.share == null ? "—" : percent(gap.share)}
      />
    </>
  );
};
