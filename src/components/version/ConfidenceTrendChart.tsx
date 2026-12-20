import React, { useLayoutEffect, useRef, useState } from "react";
import { Box, Typography, useTheme } from "@mui/material";
import dayjs from "dayjs";
import { TrendPoint, nearestIndex } from "./confidenceView";

const HEIGHT = 220;
const PAD_TOP = 12;
const PAD_BOTTOM = 32;
const PAD_LEFT = 36;
const PAD_RIGHT = 8;

export type Props = {
  points: TrendPoint[];
  width?: number;
};

function dateLabel(date: string): string {
  return dayjs(date).format("MMM D");
}

export const ConfidenceTrendChart: React.FC<Props> = ({ points, width }) => {
  const theme = useTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [measured, setMeasured] = useState(width ?? 360);
  const [selected, setSelected] = useState<number | null>(null);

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
  }, [points.length, width]);

  if (points.length === 0) {
    return (
      <Box ref={containerRef} sx={{ width: "100%" }}>
        <Typography variant="body2" color="text.secondary">
          No confidence history yet.
        </Typography>
      </Box>
    );
  }

  const frameWidth = Math.max(measured, 240);
  const plotWidth = frameWidth - PAD_LEFT - PAD_RIGHT;
  const plotHeight = HEIGHT - PAD_TOP - PAD_BOTTOM;
  const yFor = (value: number) => PAD_TOP + ((100 - value) / 100) * plotHeight;
  const xFor = (index: number) =>
    points.length === 1
      ? PAD_LEFT + plotWidth / 2
      : PAD_LEFT + (index / (points.length - 1)) * plotWidth;
  const series = [
    {
      id: "weekly",
      label: "Week",
      color: theme.palette.primary.main,
      value: (point: TrendPoint) => point.weekly,
    },
    {
      id: "monthly",
      label: "Month",
      color: theme.palette.secondary.main,
      value: (point: TrendPoint) => point.monthly,
    },
    {
      id: "quarterly",
      label: "Quarter",
      color: theme.palette.text.secondary,
      value: (point: TrendPoint) => point.quarterly,
    },
  ];
  const chosenIndex =
    selected ??
    Math.max(
      0,
      points.findIndex((point) => point.current),
    );
  const chosen = points[chosenIndex] ?? points[points.length - 1];

  const selectAt = (clientX: number, target: SVGSVGElement) => {
    const box = target.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * frameWidth;
    setSelected(nearestIndex(x, points.length, PAD_LEFT, plotWidth));
  };

  return (
    <Box ref={containerRef} sx={{ width: "100%" }}>
      <Box
        sx={{ display: "flex", flexWrap: "wrap", columnGap: 2, rowGap: 0.5 }}
      >
        {series.map((item) => (
          <Box
            key={item.id}
            sx={{ display: "flex", alignItems: "center", columnGap: 0.75 }}
          >
            <Box
              sx={{
                width: 12,
                height: 12,
                bgcolor: item.color,
                borderRadius: 0.5,
              }}
            />
            <Typography variant="caption">{item.label}</Typography>
          </Box>
        ))}
      </Box>
      <Box
        component="svg"
        viewBox={`0 0 ${frameWidth} ${HEIGHT}`}
        data-confidence-trend={points.length}
        aria-label="Confidence trend"
        sx={{
          width: "100%",
          height: "auto",
          display: "block",
          touchAction: "pan-y",
        }}
        onPointerDown={(event) => selectAt(event.clientX, event.currentTarget)}
      >
        {[100, 50, 0].map((tick) => (
          <text
            key={tick}
            x={PAD_LEFT - 6}
            y={yFor(tick)}
            textAnchor="end"
            dominantBaseline="middle"
            fill={theme.palette.text.secondary}
            fontSize={11}
          >
            {tick}
          </text>
        ))}
        {series.map((item) => (
          <path
            key={item.id}
            data-series={item.id}
            d={points
              .map(
                (point, index) =>
                  `${index === 0 ? "M" : "L"}${xFor(index)} ${yFor(item.value(point))}`,
              )
              .join(" ")}
            fill="none"
            stroke={item.color}
            strokeWidth={2}
          />
        ))}
        {points.map((point, index) => (
          <circle
            key={point.id}
            data-trend-point={point.id}
            cx={xFor(index)}
            cy={yFor(point.weekly)}
            r={point.current ? 4 : 2.5}
            fill={
              point.current
                ? theme.palette.primary.main
                : theme.palette.background.paper
            }
            stroke={theme.palette.primary.main}
          />
        ))}
        <text
          x={xFor(0)}
          y={HEIGHT - 8}
          textAnchor="start"
          fill={theme.palette.text.secondary}
          fontSize={11}
        >
          {dateLabel(points[0].date)}
        </text>
        {points.length > 1 && (
          <text
            x={xFor(points.length - 1)}
            y={HEIGHT - 8}
            textAnchor="end"
            fill={theme.palette.text.secondary}
            fontSize={11}
          >
            {dateLabel(points[points.length - 1].date)}
          </text>
        )}
      </Box>
      <Typography variant="caption" color="text.secondary">
        {chosen.date} · Week {chosen.weekly} · Month {chosen.monthly} · Quarter{" "}
        {chosen.quarterly}
      </Typography>
    </Box>
  );
};
