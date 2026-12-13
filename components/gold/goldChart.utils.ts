import { ColorType, createChart, type Time } from "lightweight-charts";

type ForecastDataPoint = {
  time: Time;
  value: number;
};

export function alignForecastToActual<T extends ForecastDataPoint>(
  data: T[],
  actualClose: number,
): T[] {
  if (data.length === 0) return data;

  const offset = actualClose - data[0].value;

  return data.map(point => ({
    ...point,
    value: point.value + offset,
  }));
}

export function createActualData(prices: { date: string; close: number }[]) {
  return prices.map(point => ({
    time: point.date as Time,
    value: point.close,
  }));
}

export function createForecastData(
  forecasts: {
    date: string | null;
    naive: { close: number };
    random_forest: { close: number } | null;
    xgboost: { close?: number };
  }[],
) {
  const points = forecasts.filter(day => day.date !== null);

  const naive = points.map(day => ({
    time: day.date as Time,
    value: day.naive.close,
  }));

  const randomForest = points
    .filter(day => day.random_forest !== null)
    .map(day => ({
      time: day.date as Time,
      value: day.random_forest!.close,
    }));

  const xgboost = points
    .filter(day => day.xgboost.close !== undefined)
    .map(day => ({
      time: day.date as Time,
      value: day.xgboost.close!,
    }));

  return { naive, randomForest, xgboost };
}

export function createHistoricalForecastData(
  forecasts: {
    target_date: string;
    target_metric: string;
    predicted_value: number;
  }[],
) {
  return forecasts
    .filter(point => point.target_metric === "close")
    .sort((a, b) => a.target_date.localeCompare(b.target_date))
    .map(point => ({
      time: point.target_date as Time,
      value: point.predicted_value,
    }));
}

export function createTransitionData(
  point: ForecastDataPoint | undefined,
  today: Time,
) {
  if (!point || point.time >= today) return [];

  return [
    { time: point.time, value: point.value },
    { time: today, value: point.value },
  ];
}

export const SERIES_NAMES: Record<string, string> = {
  actual: "Actual Close",
  naive: "Naive (Last Close)",
  randomForest: "Random Forest",
  linearRegression: "Linear Regression",
  xgboost: "XGBoost",
  historicalForecast: "Saved XGBoost Forecasts",
};

export const createGoldChart = (container: HTMLDivElement) =>
  createChart(container, {
    width: container.clientWidth,
    height: 440,
    layout: {
      background: {
        type: ColorType.Solid,
        color: "#18181b",
      },
      textColor: "#a1a1aa",
      attributionLogo: false,
    },
    localization: {
      timeFormatter: (time: Time) => {
        const date =
          typeof time === "number"
            ? new Date(time * 1000)
            : typeof time === "string"
              ? new Date(`${time}T00:00:00Z`)
              : new Date(Date.UTC(time.year, time.month - 1, time.day));

        return date.toLocaleDateString("en-GB", {
          weekday: "long",
          day: "2-digit",
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        });
      },
    },
    grid: {
      vertLines: { color: "#27272a" },
      horzLines: { color: "#27272a" },
    },
    rightPriceScale: {
      borderColor: "#3f3f46",
      autoScale: true,
    },
    timeScale: {
      borderColor: "#3f3f46",
      timeVisible: false,
      rightOffset: 2,
      fixLeftEdge: false,
      fixRightEdge: false,
      lockVisibleTimeRangeOnResize: true,
      rightBarStaysOnScroll: true,
    },
    crosshair: {
      mode: 1,
      vertLine: {
        color: "#71717a",
        width: 1,
        style: 2,
        labelBackgroundColor: "#3f3f46",
      },
      horzLine: {
        color: "#71717a",
        width: 1,
        style: 2,
        labelBackgroundColor: "#3f3f46",
      },
    },
    handleScroll: {
      mouseWheel: true,
      pressedMouseMove: true,
      horzTouchDrag: true,
      vertTouchDrag: false,
    },
    handleScale: {
      mouseWheel: true,
      pinch: true,
      axisPressedMouseMove: true,
      axisDoubleClickReset: true,
    },
  });
