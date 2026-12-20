import React, { useLayoutEffect, useRef, useState } from "react";
import { Box, Typography, useTheme } from "@mui/material";
import { TickerCandles } from "features/week/types";
import { candleBars, nearestIndex } from "./confidenceView";

const HEIGHT = 220;
const PAD_TOP = 12;
const PAD_BOTTOM = 28;
const PAD_LEFT = 48;
const PAD_RIGHT = 8;

export type Props = {
  candles: TickerCandles | null;
  label: string;
  width?: number;
};

function priceLabel(value: number): string {
  return Math.abs(value) >= 1 ? value.toFixed(2) : value.toFixed(4);
}

function breakLevel(value: string | number | null | undefined): number | null {
  if (value == null) {
    return null;
  }
  if (typeof value === "string" && value.trim() === "") {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export const CandleChart: React.FC<Props> = ({ candles, label, width }) => {
  const theme = useTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [measured, setMeasured] = useState(width ?? 360);
  const [selected, setSelected] = useState<number | null>(null);
  const bars = candleBars(candles);

  useLayoutEffect(() => {
    if (width != null) {
      setMeasured(width);
      return;
    }
    const node = containerRef.current;
    if (!node) {
      return;
    }
    const update = () => {
      const next = node.clientWidth;
      if (next > 0) {
        setMeasured(next);
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [bars.length, width]);

  if (bars.length === 0) {
    return (
      <Box ref={containerRef} sx={{ width: "100%" }}>
        <Typography variant="body2" color="text.secondary">
          No {label.toLowerCase()} candles yet.
        </Typography>
      </Box>
    );
  }

  const frameWidth = Math.max(measured, 240);
  const plotWidth = frameWidth - PAD_LEFT - PAD_RIGHT;
  const plotHeight = HEIGHT - PAD_TOP - PAD_BOTTOM;
  const highs = bars.map((bar) => bar.high);
  const lows = bars.map((bar) => bar.low);
  const breakHigh = breakLevel(candles?.break_levels.high);
  const breakLow = breakLevel(candles?.break_levels.low);
  const peak = Math.max(...highs, breakHigh == null ? -Infinity : breakHigh);
  const trough = Math.min(...lows, breakLow == null ? Infinity : breakLow);
  const spread = peak - trough || 1;
  const yMax = peak + spread * 0.08;
  const yMin = trough - spread * 0.08;
  const yFor = (value: number) =>
    PAD_TOP + ((yMax - value) / (yMax - yMin)) * plotHeight;
  const slot = plotWidth / bars.length;
  const bodyWidth = Math.max(3, Math.min(14, slot * 0.6));
  const xFor = (index: number) => PAD_LEFT + slot * index + slot / 2;
  const chosen = selected == null ? bars[bars.length - 1] : bars[selected];

  const selectAt = (clientX: number, target: SVGSVGElement) => {
    const box = target.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * frameWidth;
    setSelected(nearestIndex(x, bars.length, PAD_LEFT, plotWidth));
  };

  return (
    <Box ref={containerRef} sx={{ width: "100%" }}>
      <Box
        component="svg"
        viewBox={`0 0 ${frameWidth} ${HEIGHT}`}
        data-candle-chart={label}
        data-count={bars.length}
        aria-label={`${label} candles`}
        sx={{
          width: "100%",
          height: "auto",
          display: "block",
          touchAction: "pan-y",
        }}
        onPointerDown={(event) => selectAt(event.clientX, event.currentTarget)}
      >
        {[yMax, (yMax + yMin) / 2, yMin].map((tick) => (
          <text
            key={tick}
            x={PAD_LEFT - 6}
            y={yFor(tick)}
            textAnchor="end"
            dominantBaseline="middle"
            fill={theme.palette.text.secondary}
            fontSize={11}
          >
            {priceLabel(tick)}
          </text>
        ))}
        {breakHigh != null && (
          <line
            data-break="high"
            x1={PAD_LEFT}
            x2={frameWidth - PAD_RIGHT}
            y1={yFor(breakHigh)}
            y2={yFor(breakHigh)}
            stroke={theme.palette.secondary.main}
            strokeDasharray="4 3"
          />
        )}
        {breakLow != null && (
          <line
            data-break="low"
            x1={PAD_LEFT}
            x2={frameWidth - PAD_RIGHT}
            y1={yFor(breakLow)}
            y2={yFor(breakLow)}
            stroke={theme.palette.primary.main}
            strokeDasharray="4 3"
          />
        )}
        {bars.map((bar, index) => {
          const x = xFor(index);
          const up = bar.close >= bar.open;
          const color = up
            ? theme.palette.primary.main
            : theme.palette.secondary.main;
          const top = yFor(Math.max(bar.open, bar.close));
          const bottom = yFor(Math.min(bar.open, bar.close));
          return (
            <g
              key={`${bar.date}-${index}`}
              data-candle={bar.date}
              data-complete={bar.complete ? "true" : "false"}
              opacity={bar.complete ? 1 : 0.7}
            >
              <line
                x1={x}
                x2={x}
                y1={yFor(bar.high)}
                y2={yFor(bar.low)}
                stroke={color}
                strokeWidth={1.25}
              />
              <rect
                x={x - bodyWidth / 2}
                y={top}
                width={bodyWidth}
                height={Math.max(1, bottom - top)}
                fill={color}
                stroke={bar.complete ? color : theme.palette.text.primary}
                strokeDasharray={bar.complete ? undefined : "3 2"}
              />
            </g>
          );
        })}
      </Box>
      <Typography variant="caption" color="text.secondary">
        {chosen.date}
        {chosen.complete ? "" : " · open"} · O {priceLabel(chosen.open)} · H{" "}
        {priceLabel(chosen.high)} · L {priceLabel(chosen.low)} · C{" "}
        {priceLabel(chosen.close)}
      </Typography>
    </Box>
  );
};
