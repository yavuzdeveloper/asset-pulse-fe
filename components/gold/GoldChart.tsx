"use client";

import { useEffect, useState } from "react";

import GoldPriceChart from "./GoldPriceChart";
import GoldChartControls, { ChartView } from "./GoldChartControls";
import GoldChartLegend from "./GoldChartLegend";

import {
  DEFAULT_VISIBILITY,
  type ForecastHistoryResponse,
  type ChartVisibility,
  type ForecastResponse,
  type SeriesKey,
} from "./goldChart.types";

import {
  GoldChartEmpty,
  GoldChartError,
  GoldChartLoading,
} from "./GoldChartStates";
import { fetchWithRetry } from "@/lib/api";
import type { GoldPrice } from "@/types/market";
import MetalToggle, { type Metal } from "../MetalToggle";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const REFRESH_INTERVAL = 5 * 60 * 1000;

type GoldChartProps = {
  goldPrices: GoldPrice[];
  silverPrices: GoldPrice[];
  metal: Metal;
  onMetalChange: (metal: Metal) => void;
};

function showForecastFocus() {
  window.dispatchEvent(new Event("gold-chart-forecast-focus"));
}

function showAll() {
  window.dispatchEvent(new Event("gold-chart-show-all"));
}

function resetZoom() {
  window.dispatchEvent(new Event("gold-chart-reset-zoom"));
}

export default function GoldChart({
  goldPrices,
  silverPrices,
  metal,
  onMetalChange,
}: GoldChartProps) {
  const [forecast, setForecast] = useState<ForecastResponse | null>(null);
  const [forecastHistory, setForecastHistory] =
    useState<ForecastHistoryResponse | null>(null);
  const [visibility, setVisibility] =
    useState<ChartVisibility>(DEFAULT_VISIBILITY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<ChartView>("forecast");

  const isGold = metal === "gold";
  const selectedPrices = isGold ? goldPrices : silverPrices;

  // Load and periodically refresh the 7-day forecast
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        const response = await fetchWithRetry(`${API_URL}/ml/forecast/7-days`, {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Unable to load 7-day forecast data.");
        }

        const data: ForecastResponse = await response.json();

        if (!isMounted) return;

        setForecast(data);
        setError("");

        console.log("=== LAST 7 DAYS (PAST) ===");

        console.table(
          [...(data.historical ?? [])]
            .sort((a, b) => a.date.localeCompare(b.date))
            .slice(-7)
            .map(item => ({
              date: item.date,
              close: item.close,
            })),
        );

        console.log("=== NEXT 7 DAYS (FUTURE) ===");

        console.table(
          [...data.forecasts]
            .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))
            .map(day => ({
              date: day.date,
              naive: day.naive?.close,
              randomForest: day.random_forest?.close,
              xgboost: day.xgboost?.close,
              tft: day.tft?.close,
            })),
        );
      } catch (err) {
        if (!isMounted) return;

        setError(
          err instanceof Error ? err.message : "An unexpected error occurred.",
        );
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void loadData();

    const intervalId = window.setInterval(() => {
      void loadData();
    }, REFRESH_INTERVAL);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  // Load and periodically refresh historical prices and saved forecasts
  useEffect(() => {
    let isMounted = true;

    async function loadForecastHistory() {
      try {
        const response = await fetchWithRetry(
          `${API_URL}/ml/forecasts/history`,
          { cache: "no-store" },
        );

        if (!response.ok) {
          throw new Error("Unable to load forecast history.");
        }

        const data: ForecastHistoryResponse = await response.json();

        if (!isMounted) return;

        console.log("FORECAST HISTORY::", data);

        setForecastHistory(data);
        setHistoryError(null);
      } catch (err) {
        if (!isMounted) return;

        setHistoryError(
          err instanceof Error ? err.message : "An unexpected error occurred.",
        );
      }
    }

    void loadForecastHistory();

    const intervalId = window.setInterval(() => {
      void loadForecastHistory();
    }, REFRESH_INTERVAL);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  function toggleLine(key: SeriesKey) {
    setVisibility(current => ({
      ...current,
      [key]: !current[key],
    }));
  }

  function handleForecastFocus() {
    setActiveView("forecast");
    showForecastFocus();
  }

  function handleShowAll() {
    setActiveView("all");
    showAll();
  }

  function handleReset() {
    setActiveView("forecast");
    resetZoom();
  }

  // Gold requires forecast data; Silver only requires historical prices.
  if (isGold && loading) return <GoldChartLoading />;
  if (isGold && error) return <GoldChartError message={error} />;
  if (isGold && !forecast) return <GoldChartEmpty />;

  const availableSeries: SeriesKey[] =
    isGold && forecast
      ? [
          ...(forecast.historical?.length ? (["actual"] as const) : []),
          ...(forecast.forecasts.some(day => day.naive?.close != null)
            ? (["naive"] as const)
            : []),
          ...(forecast.forecasts.some(day => day.random_forest?.close != null)
            ? (["randomForest"] as const)
            : []),
          ...(forecast.forecasts.some(day => day.xgboost?.close != null)
            ? (["xgboost"] as const)
            : []),
          ...(forecastHistory?.historical_forecasts?.length
            ? (["historicalForecast"] as const)
            : []),
          ...(forecast.forecasts.some(day => day.tft?.close != null)
            ? (["tft"] as const)
            : []),
        ]
      : ["actual"];

  return (
    <section className="w-full rounded-xl border border-zinc-800 bg-zinc-900 p-5 shadow-sm">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">
            {isGold ? "Gold" : "Silver"} Price
            {isGold ? " — 7 Day Forecast" : " — Historical Prices"}
          </h2>

          <p className="mt-1 text-sm text-zinc-400">
            {isGold
              ? "Historical Price vs. 7 Trading Day Forecast"
              : "Historical Price"}{" "}
            · {isGold ? "XAU / USD" : "XAG / USD"}
          </p>
        </div>

        <div className="shrink-0">
          <MetalToggle value={metal} onChange={onMetalChange} />
        </div>
      </div>

      {isGold && (
        <>
          <GoldChartControls
            activeView={activeView}
            onForecastFocus={handleForecastFocus}
            onShowAll={handleShowAll}
            onReset={handleReset}
          />

          <GoldChartLegend
            visibility={visibility}
            availableSeries={availableSeries}
            onToggle={toggleLine}
          />
        </>
      )}

      <GoldPriceChart
        prices={selectedPrices}
        metal={metal}
        forecast={forecast}
        forecastHistory={forecastHistory}
        visibility={visibility}
      />

      {isGold && historyError && (
        <p className="mt-3 text-sm text-red-400">
          Historical data: {historyError}
        </p>
      )}

      {isGold && forecastHistory && (
        <div className="mt-4 grid grid-cols-2 gap-4 border-t border-zinc-800 pt-4">
          <div>
            <p className="text-xs text-zinc-500">Historical Price Data</p>
            <p className="mt-1 text-xl font-semibold text-white">
              {forecastHistory.total_price_records.toLocaleString("en-US")}
            </p>
            <p className="text-xs text-zinc-500">Daily Records</p>
          </div>

          <div>
            <p className="text-xs text-zinc-500">Forecast Horizon</p>
            <p className="mt-1 text-xl font-semibold text-white">
              7 Trading Days
            </p>
            <p className="text-xs text-zinc-500">Future predictions</p>
          </div>
        </div>
      )}

      {isGold && (
        <p className="mt-3 text-xs text-zinc-500">
          Forecasts are experimental. ML predictions have not yet been validated
          as reliable. Not financial advice.
        </p>
      )}
    </section>
  );
}
