"use client";

import type { Metal } from "./goldChart.types";

type TooltipValue = {
  series: string;
  price: number | null;
  color: string;
  dashed?: boolean;
};

type GoldChartTooltipProps = {
  readonly visible: boolean;
  readonly date: string;
  readonly values: readonly TooltipValue[];
  readonly x: number;
  readonly y: number;
  readonly metal: Metal;
};

export default function GoldChartTooltip({
  visible,
  date,
  values,
  x,
  y,
  metal,
}: GoldChartTooltipProps) {
  if (!visible) return null;

  const metalLabel = metal === "gold" ? "Gold" : "Silver";

  const formattedDate = new Date(`${date}T00:00:00`).toLocaleDateString(
    "en-GB",
    {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    },
  );

  const validValues = values.filter(item => item.price !== null);

  return (
    <div
      className="pointer-events-none absolute z-20 min-w-56 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-3 shadow-xl"
      style={{
        left: x + 12,
        top: y + 12,
      }}
    >
      <div className="mb-2 border-b border-zinc-800 pb-2">
        <p className="text-xs font-medium text-white">{metalLabel} Price</p>

        <p className="mt-1 text-xs text-zinc-400">{formattedDate}</p>
      </div>

      <div className="space-y-2">
        {validValues.map((item, index) => (
          <div
            key={`${item.series}-${index}`}
            className="flex items-center justify-between gap-5"
          >
            <div className="flex items-center gap-2">
              <span
                className={`w-5 border-t-2 ${
                  item.dashed ? "border-dashed" : "border-solid"
                }`}
                style={{ borderColor: item.color }}
              />

              <span className="text-xs text-zinc-300">{item.series}</span>
            </div>

            <span className="text-sm font-medium tabular-nums text-white">
              {`$${item.price!.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
