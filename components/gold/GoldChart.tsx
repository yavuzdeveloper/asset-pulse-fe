"use client";

import { useEffect, useState } from "react";

import GoldPriceChart from "./GoldPriceChart";
import GoldChartControls from "./GoldChartControls";
import GoldChartLegend from "./GoldChartLegend";

import {
  DEFAULT_VISIBILITY,
  type ForecastHistoryResponse,
  type ChartVisibility,
  type ForecastResponse,
  type SeriesKey,
} from "./goldChart.types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

function showForecastFocus() {
  window.dispatchEvent(new Event("gold-chart-forecast-focus"));
}

function showAll() {
  window.dispatchEvent(new Event("gold-chart-show-all"));
}

function resetZoom() {
  window.dispatchEvent(new Event("gold-chart-reset-zoom"));
}

export default function GoldChart() {
  const [forecast, setForecast] = useState<ForecastResponse | null>(null);
  const [forecastHistory, setForecastHistory] =
    useState<ForecastHistoryResponse | null>(null);

  const [visibility, setVisibility] =
    useState<ChartVisibility>(DEFAULT_VISIBILITY);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [historyError, setHistoryError] = useState<string | null>(null);

  // Load the 7-day forecast
  useEffect(() => {
    async function loadData() {
      try {
        const response = await fetch(`${API_URL}/ml/forecast/7-days`);

        if (!response.ok) {
          throw new Error("Unable to load 7-day forecast data.");
        }

        const data: ForecastResponse = await response.json();

        setForecast(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "An unexpected error occurred.",
        );
      } finally {
        setLoading(false);
      }
    }

    void loadData();
  }, []);

  // Load historical prices and saved forecasts
  useEffect(() => {
    async function loadForecastHistory() {
      try {
        const response = await fetch(`${API_URL}/ml/forecasts/history`);

        if (!response.ok) {
          throw new Error("Unable to load forecast history.");
        }

        const data: ForecastHistoryResponse = await response.json();

        setForecastHistory(data);

        console.log("Forecast history:", data);
        console.log("Actual prices:", data.prices.length);
        console.log("Historical forecasts:", data.forecasts.length);
      } catch (err) {
        setHistoryError(
          err instanceof Error ? err.message : "An unexpected error occurred.",
        );
      }
    }

    void loadForecastHistory();
  }, []);

  function toggleLine(key: SeriesKey) {
    setVisibility(current => ({
      ...current,
      [key]: !current[key],
    }));
  }

  if (loading) return <p>Loading gold chart...</p>;
  if (error) return <p>{error}</p>;
  if (!forecast) return <p>No chart data available.</p>;

  const availableSeries: SeriesKey[] = [
    ...(forecast.historical?.length ? ["actual"] : []),
    ...(forecast.forecasts.some(day => day.naive?.close != null)
      ? ["naive"]
      : []),
    ...(forecast.forecasts.some(day => day.random_forest?.close != null)
      ? ["randomForest"]
      : []),
    ...(forecast.forecasts.some(day => day.xgboost?.close != null)
      ? ["xgboost"]
      : []),
    ...(forecastHistory?.historical_forecasts?.length
      ? ["historicalForecast"]
      : []),
  ];

  return (
    <section className="w-full rounded-xl border border-zinc-800 bg-zinc-900 p-5 shadow-sm">
      <div className="mb-5">
        <h2 className="text-xl font-semibold text-white">
          Gold Price — 7 Day Forecast
        </h2>

        <p className="text-sm text-zinc-400">
          Historical Price vs. 7 Trading Day Forecast · XAU / USD
        </p>
      </div>

      <GoldChartControls
        onForecastFocus={showForecastFocus}
        onShowAll={showAll}
        onReset={resetZoom}
      />

      <GoldChartLegend
        visibility={visibility}
        availableSeries={availableSeries}
        onToggle={toggleLine}
      />

      <GoldPriceChart
        forecast={forecast}
        forecastHistory={forecastHistory}
        visibility={visibility}
      />

      {historyError && (
        <p className="mt-3 text-sm text-red-400">
          Historical data: {historyError}
        </p>
      )}

      {forecastHistory && (
        <p className="mt-3 text-xs text-zinc-500">
          Actual records: {forecastHistory.total_price_records} · Historical
          forecast records: {forecastHistory.total_forecast_records}
        </p>
      )}

      <p className="mt-3 text-xs text-zinc-500">
        Experimental forecasts. ML predictions have not yet been validated as
        reliable. Not financial advice.
      </p>
    </section>
  );
}
