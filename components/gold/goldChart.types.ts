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

export const METAL_COLORS = {
  gold: "#F59E0B",
  silver: "#94A3B8",
} as const;

export type Metal = keyof typeof METAL_COLORS;

export const SERIES_COLORS = {
  actual: METAL_COLORS.gold,
  naive: "#9CA3AF",
  randomForest: "#A78BFA",
  linearRegression: "#F97316",
  xgboost: "#2563EB",
  historicalForecast: "#2563EB",
  tft: "#10B981",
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

import type { GoldPrice } from "@/types/market";

export type Props = {
  prices: GoldPrice[];
  metal: "gold" | "silver";
  forecast: ForecastResponse | null;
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

// Information about each series for display purposes
export const SERIES_INFO = {
  actual: {
    label: "Actual Price",
    model: "Market Data",
    description: "Observed market prices",
  },
  naive: {
    label: "Baseline Forecast",
    model: "Naive Forecast",
    description: "Uses the latest observed price as its prediction",
  },
  randomForest: {
    label: "Random Forest Forecast",
    model: "Random Forest",
    description: "Machine learning ensemble of decision trees",
  },
  linearRegression: {
    label: "Linear Trend",
    model: "Linear Regression",
    description: "Linear statistical prediction",
  },
  xgboost: {
    label: "XGBoost Forecast",
    model: "XGBoost",
    description: "Gradient-boosted decision trees",
  },
  historicalForecast: {
    label: "Historical Forecasts",
    model: "XGBoost",
    description: "Previously saved XGBoost predictions",
  },
  tft: {
    label: "Deep Learning Forecast",
    model: "Temporal Fusion Transformer (TFT)",
    description: "Attention-based deep learning forecasting model",
  },
} as const;
