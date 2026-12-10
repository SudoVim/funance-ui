import React, { useRef, useState } from "react";
import { Box, Button, Tooltip, Typography, useTheme } from "@mui/material";
import dayjs from "dayjs";
import { WeeklyResult } from "features/week/types";
import { TermLabel } from "components/TermLabel";
import { terms } from "components/terms";
import { money, percent } from "./format";

export type Props = {
  weeks: WeeklyResult[];
  loading?: boolean;
};

const WIDTH = 760;
const HEIGHT = 300;
const PAD_TOP = 16;
const PAD_BOTTOM = 44;
const PAD_LEFT = 88;
const AVERAGE_WEEKS = 4;

function amount(value: string | null): number | null {
  if (value == null || value === "") {
    return null;
  }
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function weekLabel(date: string, showYear: boolean) {
  const parsed = dayjs(date);
  return showYear ? parsed.format("MMM D, YY") : parsed.format("MMM D");
}

function rollingAverage(values: Array<number | null>, window: number) {
  return values.map((_, index) => {
    if (index + 1 < window) {
      return null;
    }
    const sample = values.slice(index + 1 - window, index + 1);
    let total = 0;
    for (const value of sample) {
      if (value == null) {
        return null;
      }
      total += value;
    }
    return total / window;
  });
}

function axisScale(values: number[], plotHeight: number) {
  const peak = Math.max(...values, 0);
  const trough = Math.min(...values, 0);
  const spread = peak - trough || 1;
  const yMax = peak + spread * 0.1;
  const yMin = trough - spread * 0.1;
  return {
    yFor: (value: number) =>
      PAD_TOP + ((yMax - value) / (yMax - yMin)) * plotHeight,
    ticks: Array.from(new Set(trough < 0 ? [peak, 0, trough] : [peak, 0])),
  };
}

function segments(
  values: Array<number | null>,
  xFor: (index: number) => number,
  yFor: (value: number) => number,
) {
  const paths: Array<Array<{ x: number; y: number }>> = [];
  let current: Array<{ x: number; y: number }> = [];
  values.forEach((value, index) => {
    if (value == null) {
      if (current.length > 0) {
        paths.push(current);
      }
      current = [];
      return;
    }
    current.push({ x: xFor(index), y: yFor(value) });
  });
  if (current.length > 0) {
    paths.push(current);
  }
  return paths;
}

function linePath(points: Array<{ x: number; y: number }>) {
  return points
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.y}`)
    .join(" ");
}

function overlayLines(
  point: { week: WeeklyResult; profit: number },
  index: number,
  layers: {
    showAverage: boolean;
    showInterest: boolean;
    profitAverage: Array<number | null>;
    interestAverage: Array<number | null>;
  },
) {
  const lines = [
    weekLabel(point.week.date, true),
    `${terms.realizedProfit.label} ${money(point.profit)}`,
    `${terms.realizedGain.label} ${money(point.week.sale_profit)}`,
    `${terms.weekYield.label} ${percent(point.week.sale_interest)}`,
  ];
  if (layers.showAverage && layers.profitAverage[index] != null) {
    lines.push(`4-week average ${money(layers.profitAverage[index])}`);
  }
  if (
    layers.showInterest &&
    layers.showAverage &&
    layers.interestAverage[index] != null
  ) {
    lines.push(`4-week yield ${percent(layers.interestAverage[index])}`);
  }
  return lines.join("\n");
}

function labelIndexes(count: number) {
  if (count <= 6) {
    return Array.from({ length: count }, (_, index) => index);
  }
  const step = Math.ceil(count / 6);
  const indexes: number[] = [];
  for (let index = 0; index < count; index += step) {
    indexes.push(index);
  }
  if (indexes[indexes.length - 1] !== count - 1) {
    indexes.push(count - 1);
  }
  return indexes;
}

export const PerformanceChart: React.FC<Props> = ({ weeks, loading }) => {
  const theme = useTheme();
  const retained = useRef(weeks);
  if (weeks.length > 0) {
    retained.current = weeks;
  }
  const shown = weeks.length > 0 ? weeks : retained.current;
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [showAverage, setShowAverage] = useState(true);
  const [showInterest, setShowInterest] = useState(false);

  const series = shown
    .map((week) => ({
      week,
      profit: amount(week.total_profit),
      interest: amount(week.sale_interest),
    }))
    .filter(
      (
        point,
      ): point is {
        week: WeeklyResult;
        profit: number;
        interest: number | null;
      } => point.profit != null,
    )
    .sort((left, right) => left.week.date.localeCompare(right.week.date));

  if (series.length === 0) {
    const message = loading
      ? "Loading performance…"
      : shown.length === 0
        ? "No weekly performance yet."
        : "No realized profit recorded yet.";
    return <Typography variant="body2">{message}</Typography>;
  }

  const profits = series.map((point) => point.profit);
  const interests = series.map((point) => point.interest);
  const profitAverage = rollingAverage(profits, AVERAGE_WEEKS);
  const interestAverage = rollingAverage(interests, AVERAGE_WEEKS);
  const profitSpread = [
    ...profits,
    ...(showAverage
      ? profitAverage.filter((value): value is number => value != null)
      : []),
    0,
  ];
  const interestSpread = [
    ...interests.filter((value): value is number => value != null),
    ...(showAverage
      ? interestAverage.filter((value): value is number => value != null)
      : []),
    0,
  ];
  const padRight = showInterest ? 84 : 16;
  const plotWidth = WIDTH - PAD_LEFT - padRight;
  const plotHeight = HEIGHT - PAD_TOP - PAD_BOTTOM;
  const dollar = axisScale(profitSpread, plotHeight);
  const yieldScale = axisScale(interestSpread, plotHeight);
  const zero = dollar.yFor(0);
  const slot = plotWidth / series.length;
  const barWidth = Math.min(28, slot * 0.62);
  const xFor = (index: number) => PAD_LEFT + slot * index + slot / 2;
  const profitLine = showAverage
    ? segments(profitAverage, xFor, dollar.yFor)
    : [];
  const interestLine = showInterest
    ? segments(interests, xFor, yieldScale.yFor)
    : [];
  const interestLineAverage =
    showInterest && showAverage
      ? segments(interestAverage, xFor, yieldScale.yFor)
      : [];
  const hoveredIndex = series.findIndex((point) => point.week.id === hoveredId);
  const hovered = hoveredIndex >= 0 ? series[hoveredIndex] : undefined;
  const labeled = labelIndexes(series.length);
  const first = series[0].week.date;
  const last = series[series.length - 1].week.date;
  const hoveredCenter = hovered ? PAD_LEFT + slot * hoveredIndex + slot / 2 : 0;
  const hoveredTop = hovered ? dollar.yFor(Math.max(hovered.profit, 0)) : 0;
  const hoveredBottom = hovered ? dollar.yFor(Math.min(hovered.profit, 0)) : 0;
  const placeBelow = hoveredTop < HEIGHT * 0.28;
  const translateX =
    hoveredCenter < 150 ? "0" : hoveredCenter > WIDTH - 150 ? "-100%" : "-50%";
  const translateY = placeBelow ? "8px" : "calc(-100% - 8px)";

  return (
    <Box>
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
          <TermLabel hint={terms.weeklyRealizedProfit.hint}>
            {terms.weeklyRealizedProfit.label}
          </TermLabel>
        </Typography>
        <Tooltip
          title={terms.fourWeekAverage.hint}
          arrow
          enterTouchDelay={0}
          leaveTouchDelay={5000}
        >
          <Button
            size="small"
            variant={showAverage ? "contained" : "outlined"}
            onClick={() => setShowAverage((current) => !current)}
          >
            {terms.fourWeekAverage.label}
          </Button>
        </Tooltip>
        <Tooltip
          title={terms.yieldToggle.hint}
          arrow
          enterTouchDelay={0}
          leaveTouchDelay={5000}
        >
          <Button
            size="small"
            variant={showInterest ? "contained" : "outlined"}
            onClick={() => setShowInterest((current) => !current)}
          >
            {terms.yieldToggle.label}
          </Button>
        </Tooltip>
      </Box>
      <Box sx={{ position: "relative" }}>
        <Box
          component="svg"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={`${terms.weeklyRealizedProfit.label} from ${weekLabel(first, true)} to ${weekLabel(last, true)}. Latest realized profit ${money(series[series.length - 1].profit)}.`}
          sx={{ width: "100%", height: "auto", display: "block" }}
        >
          {dollar.ticks.map((tick) => (
            <text
              key={tick}
              x={PAD_LEFT - 8}
              y={dollar.yFor(tick)}
              textAnchor="end"
              dominantBaseline="middle"
              fill={theme.palette.text.secondary}
              fontSize="12"
            >
              {money(tick)}
            </text>
          ))}
          {showInterest &&
            yieldScale.ticks.map((tick) => (
              <text
                key={`yield-${tick}`}
                x={WIDTH - padRight + 8}
                y={yieldScale.yFor(tick)}
                textAnchor="start"
                dominantBaseline="middle"
                fill={theme.palette.info.main}
                fontSize="12"
              >
                {percent(tick)}
              </text>
            ))}
          <line
            data-axis="zero"
            x1={PAD_LEFT}
            x2={WIDTH - padRight}
            y1={zero}
            y2={zero}
            stroke={theme.palette.divider}
          />
          {series.map((point, index) => {
            const top = dollar.yFor(Math.max(point.profit, 0));
            const bottom = dollar.yFor(Math.min(point.profit, 0));
            const selected = point.week.id === hoveredId;
            return (
              <rect
                key={point.week.id}
                data-date={point.week.date}
                data-selected={selected ? "true" : "false"}
                x={PAD_LEFT + slot * index + (slot - barWidth) / 2}
                y={top}
                width={barWidth}
                height={Math.max(bottom - top, 1)}
                fill={
                  point.profit < 0
                    ? theme.palette.secondary.main
                    : theme.palette.primary.main
                }
                stroke={
                  selected
                    ? point.profit < 0
                      ? theme.palette.secondary.dark
                      : theme.palette.primary.dark
                    : "none"
                }
                strokeWidth={selected ? 2 : 0}
                opacity={hoveredId == null || selected ? 1 : 0.35}
                pointerEvents="none"
              />
            );
          })}
          {[
            ...profitLine.map((points) => ({
              name: "profit-average",
              points,
              color: theme.palette.primary.dark,
              dash: undefined,
            })),
            ...interestLine.map((points) => ({
              name: "interest",
              points,
              color: theme.palette.info.main,
              dash: undefined,
            })),
            ...interestLineAverage.map((points) => ({
              name: "interest-average",
              points,
              color: theme.palette.info.main,
              dash: "5 4",
            })),
          ].map((line) =>
            line.points.length === 1 ? (
              <circle
                key={`${line.name}-${line.points[0].x}`}
                data-series={line.name}
                cx={line.points[0].x}
                cy={line.points[0].y}
                r={3.5}
                fill={line.color}
                pointerEvents="none"
              />
            ) : (
              <path
                key={`${line.name}-${line.points[0].x}`}
                data-series={line.name}
                d={linePath(line.points)}
                fill="none"
                stroke={line.color}
                strokeWidth={2}
                strokeDasharray={line.dash}
                pointerEvents="none"
              />
            ),
          )}
          {series.map((point, index) => (
            <rect
              key={`hit-${point.week.id}`}
              data-hit={point.week.date}
              x={PAD_LEFT + slot * index}
              y={PAD_TOP}
              width={slot}
              height={plotHeight}
              fill="transparent"
              onMouseEnter={() => setHoveredId(point.week.id)}
              onMouseLeave={() => setHoveredId(null)}
            />
          ))}
          {labeled.map((index) => {
            const date = series[index].week.date;
            const showYear =
              index === 0 ||
              dayjs(date).year() !== dayjs(series[index - 1].week.date).year();
            return (
              <text
                key={date}
                x={PAD_LEFT + slot * index + slot / 2}
                y={HEIGHT - 14}
                textAnchor="middle"
                fill={theme.palette.text.secondary}
                fontSize="12"
              >
                {weekLabel(date, showYear)}
              </text>
            );
          })}
        </Box>
        {hovered && (
          <Box
            data-overlay={hovered.week.date}
            sx={{
              position: "absolute",
              left: `${(hoveredCenter / WIDTH) * 100}%`,
              top: `${((placeBelow ? hoveredBottom : hoveredTop) / HEIGHT) * 100}%`,
              transform: `translate(${translateX}, ${translateY})`,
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
            {overlayLines(hovered, hoveredIndex, {
              showAverage,
              showInterest,
              profitAverage,
              interestAverage,
            })}
          </Box>
        )}
      </Box>
    </Box>
  );
};
