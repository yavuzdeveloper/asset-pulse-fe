import type { Time } from "lightweight-charts";
import {
  alignForecastToActual,
  createActualData,
  createForecastData,
} from "./goldChart.utils";

type ForecastDay = {
  date: string | null;
  naive: { close: number };
  random_forest: { close: number } | null;
  xgboost: { close?: number };
  tft: { close: number } | null;
};

type ActualPrice = {
  date: string;
  close: number;
};

export function prepareChartData(
  prices: ActualPrice[],
  forecasts: ForecastDay[],
) {
  const actual = createActualData(prices).sort((a, b) =>
    String(a.time).localeCompare(String(b.time)),
  );

  const { naive, randomForest, xgboost } = createForecastData(forecasts);

  const tft = forecasts
    .filter(day => day.date !== null && day.tft?.close != null)
    .map(day => ({
      time: day.date as Time,
      value: day.tft!.close,
    }));

  const actualClose = actual.at(-1)?.value;

  const align = <T extends { time: Time; value: number }>(data: T[]) =>
    actualClose !== undefined ? alignForecastToActual(data, actualClose) : data;

  return {
    actual,
    naive: align(naive),
    randomForest: align(randomForest),
    xgboost: align(xgboost),
    tft: align(tft),
  };
}
