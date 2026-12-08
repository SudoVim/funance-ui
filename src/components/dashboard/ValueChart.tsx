import React, { useState } from "react";
import { Box, Button, Typography, useTheme } from "@mui/material";
import dayjs from "dayjs";
import { PortfolioVersion } from "features/week/types";
import { money, percent } from "components/week/format";
import {
  BandPoint,
  HoveredBand,
  ValueRange,
  bandAt,
  contributionLines,
  drawdownLabel,
  portfolioValuePoints,
  rangeChangeLabel,
  spacedLabelIndexes,
  valueLayers,
} from "./valueHistory";
import { layerColor } from "./palette";

const WIDTH = 760;
const HEIGHT = 280;
const PAD_TOP = 16;
const PAD_BOTTOM = 36;
const PAD_LEFT = 108;
const PAD_RIGHT = 16;
const BAND_HALF = 18;

export type Props = {
  versions: PortfolioVersion[];
  loading?: boolean;
  today?: string;
};

function dateLabel(date: string, showYear: boolean) {
  const parsed = dayjs(date);
  return showYear ? parsed.format("MMM D, YY") : parsed.format("MMM D");
}

function areaPath(points: BandPoint[]) {
  if (points.length === 1) {
    const point = points[0];
    return `M${point.x0} ${point.top} L${point.x1} ${point.top} L${point.x1} ${point.bottom} L${point.x0} ${point.bottom} Z`;
  }
  const top = points
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.top}`)
    .join(" ");
  const bottom = [...points]
    .reverse()
    .map((point) => `L${point.x} ${point.bottom}`)
    .join(" ");
  return `${top} ${bottom} Z`;
}

export const ValueChart: React.FC<Props> = ({
  versions,
  loading,
  today = dayjs().format("YYYY-MM-DD"),
}) => {
  const theme = useTheme();
  const [range, setRange] = useState<ValueRange>("1y");
  const [hovered, setHovered] = useState<HoveredBand | null>(null);
  const points = portfolioValuePoints(versions, range, today);

  const controls = (
    <Box
      sx={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        columnGap: 1,
        rowGap: 1,
      }}
    >
      <Typography variant="body2" sx={{ flexGrow: 1 }}>
        Portfolio value
      </Typography>
      {(["1y", "all"] as const).map((choice) => (
        <Button
          key={choice}
          size="small"
          variant={range === choice ? "contained" : "outlined"}
          onClick={() => setRange(choice)}
        >
          {choice === "1y" ? "1Y" : "All"}
        </Button>
      ))}
    </Box>
  );

  if (points.length === 0) {
    return (
      <Box>
        {controls}
        <Typography variant="body2">
          {loading
            ? "Loading portfolio value…"
            : range === "1y"
              ? "No portfolio value in the last year."
              : "No portfolio value recorded yet."}
        </Typography>
      </Box>
    );
  }

  const series = valueLayers(points).map((layer, index) => ({
    ...layer,
    color: layerColor(layer.id, index),
  }));
  const peak = Math.max(...points.map((point) => point.total), 0);
  const yMax = peak === 0 ? 1 : peak * 1.08;
  const yMin = 0;
  const plotWidth = WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = HEIGHT - PAD_TOP - PAD_BOTTOM;
  const firstTime = dayjs(points[0].date).valueOf();
  const lastTime = dayjs(points[points.length - 1].date).valueOf();
  const xFor = (date: string) => {
    if (points.length === 1 || firstTime === lastTime) {
      return PAD_LEFT + plotWidth / 2;
    }
    const time = dayjs(date).valueOf();
    return PAD_LEFT + ((time - firstTime) / (lastTime - firstTime)) * plotWidth;
  };
  const yFor = (value: number) =>
    PAD_TOP + ((yMax - value) / (yMax - yMin)) * plotHeight;
  const bands = series.map((item) => {
    let baseline = points.map(() => 0);
    for (const layer of series) {
      if (layer.id === item.id) {
        break;
      }
      baseline = baseline.map((value, index) => value + layer.amounts[index]);
    }
    const vertices: BandPoint[] = points.map((point, index) => {
      const value = item.amounts[index];
      const x = xFor(point.date);
      return {
        x,
        x0: x - BAND_HALF,
        x1: x + BAND_HALF,
        bottom: yFor(baseline[index]),
        top: yFor(baseline[index] + value),
        date: point.date,
        value,
      };
    });
    return { ...item, points: vertices };
  });
  const drawn = hovered
    ? [
        ...bands.filter((item) => item.id !== hovered.id),
        ...bands.filter((item) => item.id === hovered.id),
      ]
    : bands;
  const hoveredTotal = hovered
    ? points.find((point) => point.date === hovered.date)?.total
    : null;
  const hoveredShare =
    hovered && hoveredTotal != null && hoveredTotal !== 0
      ? hovered.value / hoveredTotal
      : null;
  const hoveredName = hovered
    ? (series.find((item) => item.id === hovered.id)?.name ?? hovered.id)
    : "";
  const changeLabel = rangeChangeLabel(points);
  const highLabel = drawdownLabel(points);
  const contributions = contributionLines(points);

  return (
    <Box>
      {controls}
      {changeLabel && (
        <Typography variant="body2" data-return="">
          {changeLabel}
        </Typography>
      )}
      {highLabel && (
        <Typography variant="body2" data-drawdown="">
          {highLabel}
        </Typography>
      )}
      {contributions.length > 0 && (
        <Typography variant="body2" data-contributors="">
          {contributions.join(" · ")}
        </Typography>
      )}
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
            <Typography variant="caption">{item.name}</Typography>
          </Box>
        ))}
      </Box>
      <Box sx={{ position: "relative" }}>
        <Box
          component="svg"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          data-count={points.length}
          aria-label={`Portfolio value from ${dateLabel(points[0].date, true)} to ${dateLabel(points[points.length - 1].date, true)}. Latest total ${money(points[points.length - 1].total)}.`}
          sx={{ width: "100%", height: "auto", display: "block" }}
        >
          {[...new Set([0, peak])].map((tick) => (
            <text
              key={tick}
              x={PAD_LEFT - 8}
              y={yFor(tick)}
              textAnchor="end"
              dominantBaseline="middle"
              fill={theme.palette.text.secondary}
              fontSize="12"
            >
              {money(tick)}
            </text>
          ))}
          {drawn.map((item) => (
            <path
              key={item.id}
              data-series={item.id}
              d={areaPath(item.points)}
              fill={item.color}
              fillOpacity={
                hovered == null || hovered.id === item.id ? 0.92 : 0.35
              }
              stroke={hovered?.id === item.id ? item.color : "none"}
              strokeWidth={hovered?.id === item.id ? 1.5 : 0}
              pointerEvents="none"
            />
          ))}
          <line
            data-axis="zero"
            x1={PAD_LEFT}
            x2={WIDTH - PAD_RIGHT}
            y1={yFor(0)}
            y2={yFor(0)}
            stroke={theme.palette.divider}
          />
          <rect
            data-plot="value"
            x={PAD_LEFT}
            y={PAD_TOP}
            width={plotWidth}
            height={plotHeight}
            fill="transparent"
            onMouseMove={(event) => {
              const svg = event.currentTarget.ownerSVGElement;
              if (!svg) {
                return;
              }
              const bounds = svg.getBoundingClientRect();
              if (bounds.width === 0 || bounds.height === 0) {
                return;
              }
              const x = ((event.clientX - bounds.left) / bounds.width) * WIDTH;
              const y = ((event.clientY - bounds.top) / bounds.height) * HEIGHT;
              setHovered(
                bandAt(
                  bands.map((item) => ({ id: item.id, points: item.points })),
                  { x, y },
                ),
              );
            }}
            onMouseLeave={() => setHovered(null)}
          />
          {spacedLabelIndexes(
            points.map((point) => xFor(point.date)),
            88,
          ).map((index, labelIndex, labeled) => {
            const point = points[index];
            const previous =
              labelIndex === 0 ? null : points[labeled[labelIndex - 1]];
            const showYear =
              previous == null ||
              dayjs(point.date).year() !== dayjs(previous.date).year();
            const anchor =
              points.length === 1
                ? "middle"
                : index === 0
                  ? "start"
                  : index === points.length - 1
                    ? "end"
                    : "middle";
            return (
              <text
                key={point.date}
                data-label={point.date}
                x={xFor(point.date)}
                y={HEIGHT - 12}
                textAnchor={anchor}
                fill={theme.palette.text.secondary}
                fontSize="12"
              >
                {dateLabel(point.date, showYear)}
              </text>
            );
          })}
        </Box>
        {hovered && (
          <Box
            data-overlay={hovered.id}
            sx={{
              position: "absolute",
              left: `${(hovered.x / WIDTH) * 100}%`,
              top: `${(hovered.y / HEIGHT) * 100}%`,
              transform: `translate(${
                hovered.x < PAD_LEFT + 120
                  ? "8px"
                  : hovered.x > WIDTH - PAD_RIGHT - 120
                    ? "calc(-100% - 8px)"
                    : "-50%"
              }, calc(-100% - 8px))`,
              pointerEvents: "none",
              bgcolor: "background.paper",
              border: 1,
              borderColor: "divider",
              borderRadius: 1,
              boxShadow: 2,
              px: 1,
              py: 0.5,
              typography: "body2",
              whiteSpace: "pre",
              zIndex: 1,
            }}
          >
            {`${dateLabel(hovered.date, true)}\n${hoveredName} ${money(
              hovered.value,
            )}${
              hoveredShare == null ? "" : ` (${percent(hoveredShare)})`
            }\nTotal ${money(hoveredTotal)}`}
          </Box>
        )}
      </Box>
    </Box>
  );
};
