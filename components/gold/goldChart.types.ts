export type HistoryPoint = {
  date: string;
  close: number;
};

export type ForecastDay = {
  horizon: number;
  date: string | null;
  naive: {
    high: number;
    low: number;
    close: number;
  };
  random_forest: {
    close: number;
  } | null;
  xgboost: {
    high?: number;
    low?: number;
    close?: number;
  };
};

export type ActualPricePoint = {
  date: string;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number;
};

export type HistoricalForecastPoint = {
  target_date: string;
  horizon_days: number;
  target_metric: "high" | "low" | "close";
  predicted_value: number;
  actual_close: number;
  generated_at: string;
  model_name: string;
  model_version: string;
};

export type ForecastHistoryResponse = {
  symbol: string;
  currency: string;
  unit: string;
  prices: ActualPricePoint[];
  forecasts: HistoricalForecastPoint[];
  historical_forecasts: HistoricalForecastPoint[];
  total_price_records: number;
  total_forecast_records: number;
  total_historical_forecast_records: number;
};

export type ForecastResponse = {
  symbol?: string;
  currency?: string;
  unit?: string;
  status?: string;
  last_date: string;
  last_close: number;
  historical: HistoryPoint[];
  forecasts: ForecastDay[];
  warning: string;
};

export type SeriesKey =
  | "actual"
  | "naive"
  | "randomForest"
  | "linearRegression"
  | "xgboost"
  | "historicalForecast";

export type ChartSeries = {
  key: SeriesKey;
  label: string;
  color: string;
};

export type ChartVisibility = Record<SeriesKey, boolean>;

export type ChartRange = {
  from: string;
  to: string;
};

export const SERIES: ChartSeries[] = [
  { key: "actual", label: "Actual Close", color: "#16a34a" },
  { key: "naive", label: "Naive (Last Close)", color: "#3b82f6" },
  { key: "randomForest", label: "Random Forest", color: "#f59e0b" },
  { key: "linearRegression", label: "Linear Regression", color: "#a78bfa" },
  { key: "xgboost", label: "XGBoost", color: "#ef4444" },
  {
    key: "historicalForecast",
    label: "Saved XGBoost Forecasts",
    color: "#06b6d4",
  },
];

export const DEFAULT_VISIBILITY: ChartVisibility = {
  actual: true,
  naive: true,
  randomForest: true,
  linearRegression: true,
  xgboost: true,
  historicalForecast: true,
};

export type Props = {
  forecast: ForecastResponse;
  forecastHistory: ForecastHistoryResponse | null;
  visibility: ChartVisibility;
};

export type TooltipValue = {
  series: string;
  price: number | null;
  color: string;
};

export type TooltipState = {
  visible: boolean;
  date: string;
  values: TooltipValue[];
  x: number;
  y: number;
};
