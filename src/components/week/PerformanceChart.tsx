import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Box, Button, Tooltip, Typography, useTheme } from "@mui/material";
import dayjs from "dayjs";
import { WeeklyResult } from "features/week/types";
import { TermLabel } from "components/TermLabel";
import { terms } from "components/terms";
import { money, percent } from "./format";

export type Props = {
  weeks: WeeklyResult[];
  loading?: boolean;
  width?: number;
};

const DESKTOP_WIDTH = 760;
const DESKTOP_HEIGHT = 300;
const NARROW_HEIGHT = 280;
const PAD_TOP = 16;
const PAD_BOTTOM = 44;
const DESKTOP_PAD_LEFT = 88;
const NARROW_PAD_LEFT = 56;
const AVERAGE_WEEKS = 4;
const FALLBACK_WIDTH = DESKTOP_WIDTH;

export type ChartFrame = {
  width: number;
  height: number;
  padLeft: number;
  padRight: number;
  fontSize: number;
  compact: boolean;
  maxLabels: number;
  pixelHeight: boolean;
};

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

function labelIndexes(count: number, maxLabels: number) {
  if (count <= maxLabels) {
    return Array.from({ length: count }, (_, index) => index);
  }
  const step = Math.ceil(count / maxLabels);
  const indexes: number[] = [];
  for (let index = 0; index < count; index += step) {
    indexes.push(index);
  }
  if (indexes[indexes.length - 1] !== count - 1) {
    indexes.push(count - 1);
  }
  return indexes;
}

export function compactMoney(value: number) {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000) {
    const scaled = abs / 1_000_000;
    return `${sign}$${scaled >= 10 ? scaled.toFixed(0) : scaled.toFixed(1)}M`;
  }
  if (abs >= 1000) {
    const scaled = abs / 1000;
    return `${sign}$${scaled >= 10 ? scaled.toFixed(0) : scaled.toFixed(1)}k`;
  }
  if (abs >= 10 || Number.isInteger(value)) {
    return `${sign}$${Math.round(abs)}`;
  }
  return money(value);
}

export function chartFrame(
  containerWidth: number,
  showInterest: boolean,
): ChartFrame {
  const measured = containerWidth > 0 ? containerWidth : FALLBACK_WIDTH;
  if (measured >= DESKTOP_WIDTH) {
    return {
      width: DESKTOP_WIDTH,
      height: DESKTOP_HEIGHT,
      padLeft: DESKTOP_PAD_LEFT,
      padRight: showInterest ? 84 : 16,
      fontSize: 12,
      compact: false,
      maxLabels: 6,
      pixelHeight: false,
    };
  }
  const plotGuess = measured - NARROW_PAD_LEFT - (showInterest ? 60 : 12);
  return {
    width: measured,
    height: NARROW_HEIGHT,
    padLeft: NARROW_PAD_LEFT,
    padRight: showInterest ? 60 : 12,
    fontSize: 12,
    compact: true,
    maxLabels: plotGuess < 280 ? 3 : plotGuess < 420 ? 4 : 6,
    pixelHeight: true,
  };
}

function readContainerWidth(node: HTMLElement | null) {
  if (!node) {
    return 0;
  }
  return node.getBoundingClientRect().width;
}

function useContainerWidth(
  ref: React.RefObject<HTMLDivElement | null>,
  override: number | undefined,
  active: boolean,
) {
  const [measured, setMeasured] = useState(FALLBACK_WIDTH);
  useLayoutEffect(() => {
    if (override != null || !active) {
      return;
    }
    const node = ref.current;
    const update = () => {
      const next = readContainerWidth(ref.current);
      if (next > 0) {
        setMeasured(next);
      }
    };
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const observer = new ResizeObserver(update);
    if (node) {
      observer.observe(node);
    }
    return () => observer.disconnect();
  }, [active, override, ref]);
  return override != null && override > 0 ? override : measured;
}

export const PerformanceChart: React.FC<Props> = ({
  weeks,
  loading,
  width,
}) => {
  const theme = useTheme();
  const retained = useRef(weeks);
  if (weeks.length > 0) {
    retained.current = weeks;
  }
  const shown = weeks.length > 0 ? weeks : retained.current;
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [showAverage, setShowAverage] = useState(true);
  const [showInterest, setShowInterest] = useState(false);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const pinned = useRef(false);
  const hasSeries = shown.some((week) => amount(week.total_profit) != null);
  const containerWidth = useContainerWidth(frameRef, width, hasSeries);

  useEffect(() => {
    if (hoveredId == null) {
      return;
    }
    const dismiss = (event: PointerEvent) => {
      const node = frameRef.current;
      if (node && event.target instanceof Node && node.contains(event.target)) {
        return;
      }
      pinned.current = false;
      setHoveredId(null);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [hoveredId]);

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

  const frame = chartFrame(containerWidth, showInterest);
  const WIDTH = frame.width;
  const HEIGHT = frame.height;
  const PAD_LEFT = frame.padLeft;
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
  const padRight = frame.padRight;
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
  const labeled = labelIndexes(series.length, frame.maxLabels);
  const first = series[0].week.date;
  const last = series[series.length - 1].week.date;
  const hoveredCenter = hovered ? PAD_LEFT + slot * hoveredIndex + slot / 2 : 0;
  const hoveredTop = hovered ? dollar.yFor(Math.max(hovered.profit, 0)) : 0;
  const hoveredBottom = hovered ? dollar.yFor(Math.min(hovered.profit, 0)) : 0;
  const placeBelow = hoveredTop < HEIGHT * 0.28;
  const edge = Math.min(150, WIDTH * 0.32);
  const translateX =
    hoveredCenter < edge
      ? "0"
      : hoveredCenter > WIDTH - edge
        ? "-100%"
        : "-50%";
  const translateY = placeBelow ? "8px" : "calc(-100% - 8px)";
  const axisMoney = (value: number) =>
    frame.compact ? compactMoney(value) : money(value);
  const selectWeek = (id: string, pointerType?: string) => {
    if (pointerType != null && pointerType !== "mouse") {
      pinned.current = true;
    }
    setHoveredId(id);
  };
  const clearWeek = () => {
    if (pinned.current) {
      return;
    }
    setHoveredId(null);
  };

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
      <Box ref={frameRef} sx={{ position: "relative" }}>
        <Box
          component="svg"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={`${terms.weeklyRealizedProfit.label} from ${weekLabel(first, true)} to ${weekLabel(last, true)}. Latest realized profit ${money(series[series.length - 1].profit)}.`}
          onMouseLeave={clearWeek}
          onPointerLeave={clearWeek}
          sx={{
            width: "100%",
            height: frame.pixelHeight ? `${HEIGHT}px` : "auto",
            display: "block",
            touchAction: "pan-y",
          }}
        >
          {dollar.ticks.map((tick) => (
            <text
              key={tick}
              x={PAD_LEFT - 8}
              y={dollar.yFor(tick)}
              textAnchor="end"
              dominantBaseline="middle"
              fill={theme.palette.text.secondary}
              fontSize={frame.fontSize}
            >
              {axisMoney(tick)}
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
                fontSize={frame.fontSize}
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
              onMouseEnter={() => selectWeek(point.week.id)}
              onMouseLeave={clearWeek}
              onPointerDown={(event) =>
                selectWeek(point.week.id, event.pointerType)
              }
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  selectWeek(point.week.id, event.pointerType);
                }
              }}
            />
          ))}
          {labeled.map((index) => {
            const date = series[index].week.date;
            const showYear =
              !frame.compact &&
              (index === 0 ||
                dayjs(date).year() !==
                  dayjs(series[index - 1].week.date).year());
            return (
              <text
                key={date}
                x={PAD_LEFT + slot * index + slot / 2}
                y={HEIGHT - 14}
                textAnchor="middle"
                fill={theme.palette.text.secondary}
                fontSize={frame.fontSize}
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
              whiteSpace: "pre-line",
              maxWidth: "min(16rem, calc(100% - 8px))",
              overflowWrap: "anywhere",
              boxSizing: "border-box",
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
