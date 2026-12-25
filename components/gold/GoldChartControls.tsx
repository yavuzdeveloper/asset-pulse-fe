"use client";

export type ChartView = "forecast" | "all";

type Props = {
  readonly activeView: ChartView;
  readonly onForecastFocus: () => void;
  readonly onShowAll: () => void;
  readonly onReset: () => void;
};

const baseButton =
  "inline-flex items-center justify-center rounded-lg border px-3.5 py-2 text-xs font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900";

const activeButton =
  "border-blue-500/60 bg-blue-500/15 text-blue-300 shadow-sm shadow-blue-950/30";

const inactiveButton =
  "border-zinc-700 bg-zinc-800/40 text-zinc-400 hover:border-zinc-600 hover:bg-zinc-800 hover:text-zinc-100";

export default function GoldChartControls({
  activeView,
  onForecastFocus,
  onShowAll,
  onReset,
}: Props) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onForecastFocus}
          aria-pressed={activeView === "forecast"}
          className={`${baseButton} ${
            activeView === "forecast" ? activeButton : inactiveButton
          }`}
        >
          Forecast Focus
        </button>

        <button
          type="button"
          onClick={onShowAll}
          aria-pressed={activeView === "all"}
          className={`${baseButton} ${
            activeView === "all" ? activeButton : inactiveButton
          }`}
        >
          Show All
        </button>
      </div>

      <div className="mx-1 hidden h-6 w-px bg-zinc-700 sm:block" />

      <button
        type="button"
        onClick={onReset}
        className={`${baseButton} border-transparent bg-transparent text-zinc-500 hover:border-zinc-700 hover:bg-zinc-800/60 hover:text-zinc-200`}
        title="Reset chart to the default forecast view"
      >
        Reset Zoom
      </button>
    </div>
  );
}
