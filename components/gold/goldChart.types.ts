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
  tft: {
    close: number;
  } | null;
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
  | "historicalForecast"
  | "tft";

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

export const SERIES_COLORS = {
  actual: "#FACC15", // Gold
  naive: "#9CA3AF", // Slate gray
  randomForest: "#A78BFA", // Violet
  linearRegression: "#F97316", // Orange
  xgboost: "#2563EB", // Royal blue
  historicalForecast: "#2563EB", // Same XGBoost blue
  tft: "#10B981", // Emerald green
} as const;

export const SERIES: ChartSeries[] = [
  { key: "actual", label: "Actual Close", color: SERIES_COLORS.actual },
  { key: "naive", label: "Naive (Last Close)", color: SERIES_COLORS.naive },
  {
    key: "randomForest",
    label: "Random Forest",
    color: SERIES_COLORS.randomForest,
  },
  {
    key: "linearRegression",
    label: "Linear Regression",
    color: SERIES_COLORS.linearRegression,
  },
  { key: "xgboost", label: "XGBoost", color: SERIES_COLORS.xgboost },
  {
    key: "historicalForecast",
    label: "Saved XGBoost Forecasts",
    color: SERIES_COLORS.historicalForecast,
  },
  {
    key: "tft",
    label: "Temporal Fusion Transformer",
    color: SERIES_COLORS.tft,
  },
];

export const DEFAULT_VISIBILITY: ChartVisibility = {
  actual: true,
  naive: false,
  randomForest: true,
  linearRegression: true,
  xgboost: true,
  historicalForecast: true,
  tft: true,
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
  dashed?: boolean;
};

export type TooltipState = {
  visible: boolean;
  date: string;
  values: TooltipValue[];
  x: number;
  y: number;
};
