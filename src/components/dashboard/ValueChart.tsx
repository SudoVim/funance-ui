import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link as RouterLink } from "react-router";
import { Box, Button, Tooltip, Typography, useTheme } from "@mui/material";
import dayjs from "dayjs";
import { PortfolioVersion } from "features/week/types";
import { TermLabel } from "components/TermLabel";
import { terms } from "components/terms";
import { money, percent } from "components/week/format";
import {
  BandPoint,
  HoveredBand,
  VALUE_RANGES,
  ValueRange,
  bandAt,
  contributions,
  drawdown,
  fundSeries,
  portfolioValuePoints,
  tickerSeries,
  rangeChange,
  spacedLabelIndexes,
  valueLayers,
} from "./valueHistory";
import { Figure } from "./Figure";
import { FigureRow } from "./FigureRow";
import { layerColor } from "./palette";
import { FundLink } from "./paths";

const rangeTerms: Record<ValueRange, { label: string; hint: string }> = {
  "1m": terms.oneMonth,
  "3m": terms.threeMonths,
  ytd: terms.yearToDate,
  "1y": terms.oneYear,
  "2y": terms.twoYears,
  "5y": terms.fiveYears,
  all: terms.allHistory,
};

const WIDTH = 760;
const HEIGHT = 280;
const PAD_TOP = 16;
const PAD_BOTTOM = 36;
const PAD_LEFT = 108;
const PAD_RIGHT = 16;
const BAND_HALF = 18;
const NARROW_PAD_BOTTOM = 32;
const NARROW_PAD_LEFT = 48;
const NARROW_PAD_RIGHT = 8;
const MIN_CHART_WIDTH = 240;

export type ChartFrame = {
  width: number;
  height: number;
  padTop: number;
  padBottom: number;
  padLeft: number;
  padRight: number;
  compact: boolean;
  fontSize: number;
  labelGap: number;
};

export type Props = {
  versions: PortfolioVersion[];
  loading?: boolean;
  today?: string;
  fundId?: string | null;
  fundName?: string | null;
  fundLinks?: FundLink[];
  tickerSymbol?: string | null;
  range?: ValueRange;
  rangeHref?: (range: ValueRange) => string;
  width?: number;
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

function shortAmount(amount: number): string {
  if (amount >= 100) {
    return String(Math.round(amount));
  }
  const fixed = amount.toFixed(1);
  return fixed.endsWith(".0") ? fixed.slice(0, -2) : fixed;
}

export function axisMoney(value: number, compact: boolean): string {
  if (!compact) {
    return money(value);
  }
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000) {
    return `${sign}$${shortAmount(abs / 1_000_000)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}$${shortAmount(abs / 1_000)}k`;
  }
  if (abs === 0) {
    return "$0";
  }
  return `${sign}$${Math.round(abs)}`;
}

export function chartFrame(containerWidth: number): ChartFrame {
  const measured = containerWidth > 0 ? containerWidth : WIDTH;
  if (measured >= WIDTH) {
    return {
      width: WIDTH,
      height: HEIGHT,
      padTop: PAD_TOP,
      padBottom: PAD_BOTTOM,
      padLeft: PAD_LEFT,
      padRight: PAD_RIGHT,
      compact: false,
      fontSize: 12,
      labelGap: 88,
    };
  }
  return {
    width: Math.max(measured, MIN_CHART_WIDTH),
    height: HEIGHT,
    padTop: PAD_TOP,
    padBottom: NARROW_PAD_BOTTOM,
    padLeft: NARROW_PAD_LEFT,
    padRight: NARROW_PAD_RIGHT,
    compact: true,
    fontSize: 12,
    labelGap: 72,
  };
}

function readWidth(node: HTMLElement | null): number {
  if (!node) {
    return 0;
  }
  return node.getBoundingClientRect().width || node.clientWidth || 0;
}

export const ValueChart: React.FC<Props> = ({
  versions,
  loading,
  today = dayjs().format("YYYY-MM-DD"),
  fundId = null,
  fundName = null,
  fundLinks = [],
  tickerSymbol = null,
  range: rangeProp,
  rangeHref,
  width: widthProp,
}) => {
  const theme = useTheme();
  const [chosen, setChosen] = useState<ValueRange>("1y");
  const range = rangeProp ?? chosen;
  const [hovered, setHovered] = useState<HoveredBand | null>(null);
  const [measuredWidth, setMeasuredWidth] = useState(WIDTH);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pinned = useRef(false);
  const linkArm = useRef<string | null>(null);
  const blockLinkClick = useRef(false);
  const history = portfolioValuePoints(versions, range, today);
  const points =
    fundId && tickerSymbol
      ? tickerSeries(history, fundId, tickerSymbol)
      : fundId
        ? fundSeries(history, fundId)
        : history;
  const title = tickerSymbol || fundName || "Portfolio value";
  const hasPoints = points.length > 0;

  useLayoutEffect(() => {
    if (widthProp != null || !hasPoints) {
      return;
    }
    const node = containerRef.current;
    if (!node) {
      return;
    }
    const update = () => {
      const next = readWidth(node);
      if (next > 0) {
        setMeasuredWidth(next);
      }
    };
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasPoints, widthProp]);

  useEffect(() => {
    if (!hovered) {
      return;
    }
    const dismiss = (event: PointerEvent) => {
      const node = containerRef.current;
      if (node && event.target instanceof Node && node.contains(event.target)) {
        return;
      }
      pinned.current = false;
      linkArm.current = null;
      setHovered(null);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [hovered]);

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
        {title}
      </Typography>
      {VALUE_RANGES.map((choice) => {
        const term = rangeTerms[choice];
        return (
          <Tooltip
            key={choice}
            title={term.hint}
            arrow
            enterTouchDelay={0}
            leaveTouchDelay={5000}
          >
            {rangeHref ? (
              <Button
                component={RouterLink}
                to={rangeHref(choice)}
                replace
                size="small"
                variant={range === choice ? "contained" : "outlined"}
              >
                {term.label}
              </Button>
            ) : (
              <Button
                size="small"
                variant={range === choice ? "contained" : "outlined"}
                onClick={() => setChosen(choice)}
              >
                {term.label}
              </Button>
            )}
          </Tooltip>
        );
      })}
    </Box>
  );

  if (!hasPoints) {
    return (
      <Box>
        {controls}
        <Typography variant="body2">
          {loading
            ? "Loading portfolio value…"
            : range === "all"
              ? "No portfolio value recorded yet."
              : "No portfolio value in this range."}
        </Typography>
      </Box>
    );
  }

  const frame = chartFrame(widthProp ?? measuredWidth);
  const series = valueLayers(points).map((layer, index) => ({
    ...layer,
    color: layerColor(layer.id, index),
  }));
  const peak = Math.max(...points.map((point) => point.total), 0);
  const yMax = peak === 0 ? 1 : peak * 1.08;
  const yMin = 0;
  const plotWidth = frame.width - frame.padLeft - frame.padRight;
  const plotHeight = frame.height - frame.padTop - frame.padBottom;
  const firstTime = dayjs(points[0].date).valueOf();
  const lastTime = dayjs(points[points.length - 1].date).valueOf();
  const xFor = (date: string) => {
    if (points.length === 1 || firstTime === lastTime) {
      return frame.padLeft + plotWidth / 2;
    }
    const time = dayjs(date).valueOf();
    return (
      frame.padLeft + ((time - firstTime) / (lastTime - firstTime)) * plotWidth
    );
  };
  const yFor = (value: number) =>
    frame.padTop + ((yMax - value) / (yMax - yMin)) * plotHeight;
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
  const change = rangeChange(points);
  const high = drawdown(points);
  const moves = contributions(points);
  const directionWord =
    change?.direction === "up"
      ? "Up"
      : change?.direction === "down"
        ? "Down"
        : "Flat";
  const inspectAt = (event: {
    clientX: number;
    clientY: number;
    currentTarget: EventTarget | null;
  }) => {
    const target = event.currentTarget as SVGElement | null;
    const svg =
      target?.ownerSVGElement ??
      (target instanceof SVGSVGElement ? target : null);
    if (!svg) {
      return;
    }
    const bounds = svg.getBoundingClientRect();
    if (bounds.width === 0 || bounds.height === 0) {
      return;
    }
    const x = ((event.clientX - bounds.left) / bounds.width) * frame.width;
    const y = ((event.clientY - bounds.top) / bounds.height) * frame.height;
    setHovered(
      bandAt(
        bands.map((item) => ({ id: item.id, points: item.points })),
        { x, y },
      ),
    );
  };
  const onPlotMove = (event: React.MouseEvent<Element>) => {
    inspectAt(event);
  };
  const onPlotPointerDown = (event: React.PointerEvent<Element>) => {
    if (event.pointerType !== "mouse") {
      pinned.current = true;
    }
    inspectAt(event);
  };
  const onPlotPointerMove = (event: React.PointerEvent<Element>) => {
    if (event.pointerType === "mouse") {
      return;
    }
    pinned.current = true;
    inspectAt(event);
  };
  const onChartLeave = () => {
    if (pinned.current) {
      return;
    }
    setHovered(null);
  };
  const onLinkedPointerDown = (
    event: React.PointerEvent<Element>,
    id: string,
  ) => {
    onPlotPointerDown(event);
    if (event.pointerType === "mouse") {
      return;
    }
    if (linkArm.current === id) {
      blockLinkClick.current = false;
      linkArm.current = null;
      return;
    }
    blockLinkClick.current = true;
    linkArm.current = id;
  };
  const onLinkedClick = (event: React.MouseEvent<Element>) => {
    if (!blockLinkClick.current) {
      return;
    }
    event.preventDefault();
    blockLinkClick.current = false;
  };
  const overlayBelow = hovered != null && hovered.y < frame.height * 0.32;
  const overlayEdge = Math.min(120, frame.width * 0.34);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", rowGap: 1.25 }}>
      {controls}
      {(change || high) && (
        <FigureRow>
          {change && (
            <Figure
              {...terms.valueChange}
              marker="return"
              tone={change.direction}
              value={`${directionWord} ${money(change.amount)}`}
              detail={
                change.share == null
                  ? "In this range"
                  : `${percent(change.share)} in this range`
              }
            />
          )}
          {high && (
            <Figure
              {...terms.drawdown}
              marker="drawdown"
              tone={high.off === 0 ? "up" : "down"}
              value={high.off === 0 ? "At the high" : money(high.off)}
              detail={
                high.off === 0
                  ? money(high.peak)
                  : `${high.share == null ? "" : `${percent(high.share)} below `}${money(high.peak)}`
              }
            />
          )}
        </FigureRow>
      )}
      {moves.length > 0 && (
        <Box
          data-contributors=""
          sx={{ display: "flex", flexDirection: "column", rowGap: 0.5 }}
        >
          {moves.map((row) => {
            const href = fundLinks.find((fund) => fund.id === row.id)?.href;
            return (
              <Box
                key={row.id}
                data-contribution={row.id}
                sx={{ display: "flex", alignItems: "center", columnGap: 1 }}
              >
                <Box
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    bgcolor: layerColor(row.id, row.index),
                  }}
                />
                <Typography variant="body2" sx={{ flexGrow: 1 }}>
                  {href ? (
                    <RouterLink
                      to={href}
                      style={{ color: "inherit", textDecoration: "none" }}
                    >
                      {row.name}
                    </RouterLink>
                  ) : (
                    row.name
                  )}
                </Typography>
                <Typography
                  variant="body2"
                  data-change={row.id}
                  sx={{
                    fontWeight: 700,
                    color: row.change < 0 ? "secondary.dark" : "primary.dark",
                  }}
                >
                  {`${row.change > 0 ? "+" : ""}${money(row.change)}`}
                </Typography>
              </Box>
            );
          })}
        </Box>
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
            <Typography variant="caption">
              {item.name === terms.cash.label ||
              item.name === terms.other.label ? (
                <TermLabel
                  hint={
                    item.name === terms.cash.label
                      ? terms.cash.hint
                      : terms.other.hint
                  }
                >
                  {item.name}
                </TermLabel>
              ) : (
                item.name
              )}
            </Typography>
          </Box>
        ))}
      </Box>
      <Box ref={containerRef} sx={{ position: "relative" }}>
        <Box
          component="svg"
          viewBox={`0 0 ${frame.width} ${frame.height}`}
          data-count={points.length}
          data-compact={frame.compact ? "true" : "false"}
          onMouseLeave={onChartLeave}
          onPointerLeave={onChartLeave}
          aria-label={`${title} from ${dateLabel(points[0].date, true)} to ${dateLabel(points[points.length - 1].date, true)}. Latest total value ${money(points[points.length - 1].total)}.`}
          sx={{
            width: "100%",
            height: frame.compact ? frame.height : "auto",
            display: "block",
            touchAction: "pan-y",
          }}
        >
          {[...new Set([0, peak])].map((tick) => (
            <text
              key={tick}
              x={frame.padLeft - 8}
              y={yFor(tick)}
              textAnchor="end"
              dominantBaseline="middle"
              fill={theme.palette.text.secondary}
              fontSize={frame.fontSize}
            >
              {axisMoney(tick, frame.compact)}
            </text>
          ))}
          <rect
            data-plot="value"
            x={frame.padLeft}
            y={frame.padTop}
            width={plotWidth}
            height={plotHeight}
            fill="transparent"
            onMouseMove={onPlotMove}
            onPointerDown={onPlotPointerDown}
            onPointerMove={onPlotPointerMove}
          />
          {drawn.map((item) => {
            const href = fundLinks.find((fund) => fund.id === item.id)?.href;
            const path = (
              <path
                data-series={item.id}
                d={areaPath(item.points)}
                fill={item.color}
                fillOpacity={
                  hovered == null || hovered.id === item.id ? 0.92 : 0.35
                }
                stroke={hovered?.id === item.id ? item.color : "none"}
                strokeWidth={hovered?.id === item.id ? 1.5 : 0}
              />
            );
            if (!href) {
              return (
                <g
                  key={item.id}
                  onMouseMove={onPlotMove}
                  onPointerDown={onPlotPointerDown}
                  onPointerMove={onPlotPointerMove}
                >
                  {path}
                </g>
              );
            }
            return (
              <a
                key={item.id}
                href={href}
                data-fund-link={item.id}
                aria-label={item.name}
                onMouseMove={onPlotMove}
                onPointerDown={(event) => onLinkedPointerDown(event, item.id)}
                onPointerMove={onPlotPointerMove}
                onClick={onLinkedClick}
              >
                {path}
              </a>
            );
          })}
          <line
            data-axis="zero"
            x1={frame.padLeft}
            x2={frame.width - frame.padRight}
            y1={yFor(0)}
            y2={yFor(0)}
            stroke={theme.palette.divider}
            pointerEvents="none"
          />
          {spacedLabelIndexes(
            points.map((point) => xFor(point.date)),
            frame.labelGap,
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
                y={frame.height - 12}
                textAnchor={anchor}
                fill={theme.palette.text.secondary}
                fontSize={frame.fontSize}
                pointerEvents="none"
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
              left: `${(hovered.x / frame.width) * 100}%`,
              top: `${(hovered.y / frame.height) * 100}%`,
              transform: `translate(${
                hovered.x < frame.padLeft + overlayEdge
                  ? "8px"
                  : hovered.x > frame.width - frame.padRight - overlayEdge
                    ? "calc(-100% - 8px)"
                    : "-50%"
              }, ${overlayBelow ? "8px" : "calc(-100% - 8px)"})`,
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
            {`${dateLabel(hovered.date, true)}\n${hoveredName} ${money(
              hovered.value,
            )}${
              hoveredShare == null ? "" : ` (${percent(hoveredShare)})`
            }\nTotal value ${money(hoveredTotal)}`}
          </Box>
        )}
      </Box>
    </Box>
  );
};
