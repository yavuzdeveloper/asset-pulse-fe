"use client";

import { useMemo, useState } from "react";
import { formatDate, formatPrice } from "@/lib/format";
import type { GoldPrice } from "@/types/market";

type Props = {
  readonly prices: GoldPrice[];
  readonly silverPrices: GoldPrice[];
  readonly loading: boolean;
};

type Metal = "gold" | "silver";

const PERIODS = [
  { label: "1W", days: 7 },
  { label: "1M", months: 1 },
  { label: "3M", months: 3 },
  { label: "6M", months: 6 },
  { label: "1Y", months: 12 },
  { label: "ALL", months: null },
] as const;

export default function PriceChart({ prices, silverPrices, loading }: Props) {
  const [selectedMetal, setSelectedMetal] = useState<Metal>("gold");
  const [selectedPeriod, setSelectedPeriod] = useState("1W");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const activePrices = selectedMetal === "gold" ? prices : silverPrices;

  const chartData = useMemo(() => {
    const sortedPrices = [...activePrices].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );

    const selected = PERIODS.find(period => period.label === selectedPeriod);

    if (!selected || selected.label === "ALL") {
      return sortedPrices;
    }

    const latestDate = new Date(sortedPrices[sortedPrices.length - 1]?.date);

    if (Number.isNaN(latestDate.getTime())) {
      return [];
    }

    const startDate = new Date(latestDate);

    if ("days" in selected) {
      startDate.setDate(startDate.getDate() - selected.days);
    } else if (selected.months !== undefined && selected.months !== null) {
      startDate.setMonth(startDate.getMonth() - selected.months);
    }

    return sortedPrices.filter(item => new Date(item.date) >= startDate);
  }, [activePrices, selectedPeriod]);

  const chartStats = useMemo(() => {
    if (chartData.length < 2) return null;

    const firstPrice = chartData[0].close;
    const lastPrice = chartData[chartData.length - 1].close;
    const change = lastPrice - firstPrice;
    const changePercent = firstPrice !== 0 ? (change / firstPrice) * 100 : 0;

    const values = chartData.map(item => item.close);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;

    const points = values.map((value, index) => {
      const x = (index / (values.length - 1)) * 1000;
      const y = 250 - ((value - min) / range) * 220;

      return { x, y, value };
    });

    return {
      firstPrice,
      lastPrice,
      change,
      changePercent,
      min,
      max,
      points,
    };
  }, [chartData]);

  const latestHistory = chartData[chartData.length - 1];

  const hoveredPoint =
    hoveredIndex !== null && chartData[hoveredIndex]
      ? chartData[hoveredIndex]
      : null;

  const hoveredChartPoint =
    hoveredIndex !== null && chartStats?.points[hoveredIndex]
      ? chartStats.points[hoveredIndex]
      : null;

  const isPositive = (chartStats?.change ?? 0) >= 0;

  const metalLabel = selectedMetal === "gold" ? "Gold" : "Silver";
  const metalSymbol = selectedMetal === "gold" ? "XAU" : "XAG";
  const lineColor = selectedMetal === "gold" ? "#fbbf24" : "#a1a1aa";

  return (
    <div className="rounded-2xl border border-zinc-800 bg-[#111114] p-6 xl:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">
            {metalLabel} Price Performance
          </h3>
          <p className="mt-1 text-xs text-zinc-500">
            Historical daily closing prices · {metalSymbol} / USD
          </p>
        </div>

        <div className="flex gap-1 rounded-lg border border-zinc-800 bg-zinc-900 p-1">
          <button
            type="button"
            aria-pressed={selectedMetal === "gold"}
            onClick={() => {
              setSelectedMetal("gold");
              setHoveredIndex(null);
            }}
            className={`rounded-md px-3 py-2 text-xs font-medium transition ${
              selectedMetal === "gold"
                ? "bg-amber-500/15 text-amber-400"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Gold
          </button>

          <button
            type="button"
            aria-pressed={selectedMetal === "silver"}
            onClick={() => {
              setSelectedMetal("silver");
              setHoveredIndex(null);
            }}
            className={`rounded-md px-3 py-2 text-xs font-medium transition ${
              selectedMetal === "silver"
                ? "bg-zinc-700 text-white"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Silver
          </button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-lg bg-zinc-900 p-1">
          {PERIODS.map(period => (
            <button
              key={period.label}
              type="button"
              onClick={() => {
                setSelectedPeriod(period.label);
                setHoveredIndex(null);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                selectedPeriod === period.label
                  ? "bg-emerald-500 text-zinc-950"
                  : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
              }`}
            >
              {period.label}
            </button>
          ))}
        </div>

        {chartStats && (
          <div className="text-right">
            <p className="text-xl font-semibold text-white">
              {formatPrice(chartStats.lastPrice)}
            </p>

            <p
              className={`mt-1 text-xs font-medium ${
                isPositive ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {isPositive ? "+" : ""}
              {formatPrice(chartStats.change)} ({isPositive ? "+" : ""}
              {chartStats.changePercent.toFixed(2)}%)
            </p>
          </div>
        )}
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="h-64 animate-pulse rounded-xl bg-zinc-800/50" />
        ) : chartData.length > 1 && chartStats ? (
          <>
            <div className="relative">
              <svg
                viewBox="0 0 1000 280"
                className="h-64 w-full overflow-visible"
                preserveAspectRatio="none"
                onMouseLeave={() => setHoveredIndex(null)}
                onMouseMove={event => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  const mouseX = event.clientX - rect.left;
                  const ratio = Math.max(0, Math.min(1, mouseX / rect.width));

                  const index = Math.round(ratio * (chartData.length - 1));

                  setHoveredIndex(index);
                }}
              >
                {[50, 110, 170, 230].map(y => (
                  <line
                    key={y}
                    x1="0"
                    y1={y}
                    x2="1000"
                    y2={y}
                    stroke="#27272a"
                    strokeDasharray="5 7"
                  />
                ))}

                <polyline
                  points={chartStats.points
                    .map(point => `${point.x},${point.y}`)
                    .join(" ")}
                  fill="none"
                  stroke={lineColor}
                  strokeWidth="3"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />

                {hoveredChartPoint && (
                  <>
                    <line
                      x1={hoveredChartPoint.x}
                      y1="15"
                      x2={hoveredChartPoint.x}
                      y2="250"
                      stroke="#a1a1aa"
                      strokeDasharray="4 4"
                    />

                    <circle
                      cx={hoveredChartPoint.x}
                      cy={hoveredChartPoint.y}
                      r="6"
                      fill={lineColor}
                      stroke="#111114"
                      strokeWidth="3"
                      vectorEffect="non-scaling-stroke"
                    />
                  </>
                )}
              </svg>

              {hoveredPoint && hoveredChartPoint && (
                <div
                  className="pointer-events-none absolute top-2 z-10 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 shadow-xl"
                  style={{
                    left: `${Math.min(
                      85,
                      Math.max(0, (hoveredChartPoint.x / 1000) * 100),
                    )}%`,
                  }}
                >
                  <p className="text-xs text-zinc-400">
                    {formatDate(hoveredPoint.date)}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {formatPrice(hoveredPoint.close)}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-2 flex justify-between text-xs text-zinc-500">
              <span>{formatDate(chartData[0].date)}</span>
              <span>{formatDate(latestHistory.date)}</span>
            </div>
          </>
        ) : (
          <div className="flex h-64 items-center justify-center text-sm text-zinc-500">
            Historical chart data unavailable for this period
          </div>
        )}
      </div>

      {chartStats && latestHistory && (
        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-zinc-800 pt-4 sm:grid-cols-4">
          <div>
            <p className="text-xs text-zinc-500">Period start</p>
            <p className="mt-1 text-sm font-semibold text-white">
              {formatPrice(chartStats.firstPrice)}
            </p>
          </div>

          <div>
            <p className="text-xs text-zinc-500">Period end</p>
            <p className="mt-1 text-sm font-semibold text-white">
              {formatPrice(chartStats.lastPrice)}
            </p>
          </div>

          <div>
            <p className="text-xs text-zinc-500">Period change</p>
            <p
              className={`mt-1 text-sm font-semibold ${
                isPositive ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {isPositive ? "+" : ""}
              {chartStats.changePercent.toFixed(2)}%
            </p>
          </div>

          <div>
            <p className="text-xs text-zinc-500">Records</p>
            <p className="mt-1 text-sm font-semibold text-white">
              {chartData.length}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
