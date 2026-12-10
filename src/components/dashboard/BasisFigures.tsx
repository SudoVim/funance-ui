import React from "react";
import { terms } from "components/terms";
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
      <Figure
        {...terms.costBasis}
        marker="cost-basis"
        value={money(gap.basis)}
      />
      <Figure
        {...terms.unrealizedGain}
        marker="value-delta"
        tone={tone}
        value={money(gap.delta)}
      />
      <Figure
        {...terms.unrealizedReturn}
        marker="value-delta-share"
        tone={tone}
        value={gap.share == null ? "—" : percent(gap.share)}
      />
    </>
  );
};
