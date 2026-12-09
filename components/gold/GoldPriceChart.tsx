"use client";

import { useEffect, useRef, useState } from "react";
import {
  createChart,
  ColorType,
  LineSeries,
  type IChartApi,
  type ISeriesApi,
  type Time,
  type MouseEventParams,
} from "lightweight-charts";

import GoldChartTooltip from "./GoldChartTooltip";

import type {
  ForecastResponse,
  ChartVisibility,
  ForecastHistoryResponse,
} from "./goldChart.types";
import { VerticalLinePrimitive } from "./VerticalLinePrimitive";

type Props = {
  forecast: ForecastResponse;
  forecastHistory: ForecastHistoryResponse | null;
  visibility: ChartVisibility;
};

type TooltipValue = {
  series: string;
  price: number | null;
  color: string;
};

type TooltipState = {
  visible: boolean;
  date: string;
  values: TooltipValue[];
  x: number;
  y: number;
};

const SERIES_NAMES: Record<string, string> = {
  actual: "Actual Close",
  naive: "Naive (Last Close)",
  randomForest: "Random Forest",
  linearRegression: "Linear Regression",
  xgboost: "XGBoost",
  historicalForecast: "Saved XGBoost Forecasts",
};

const createGoldChart = (container: HTMLDivElement) =>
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
      timeVisible: true,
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

export default function GoldPriceChart({
  forecast,
  visibility,
  forecastHistory,
}: Readonly<Props>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  const seriesRef = useRef<
    Partial<Record<keyof ChartVisibility, ISeriesApi<"Line">>>
  >({});

  const transitionSeriesRef = useRef<{
    actual: ISeriesApi<"Line"> | null;
    historicalForecast: ISeriesApi<"Line"> | null;
  }>({
    actual: null,
    historicalForecast: null,
  });

  const [tooltip, setTooltip] = useState<TooltipState>({
    visible: false,
    date: "",
    values: [],
    x: 0,
    y: 0,
  });

  useEffect(() => {
    const container = containerRef.current;

    if (!container) return;

    const chart = createGoldChart(container);
    chartRef.current = chart;

    const createLine = (
      key: keyof ChartVisibility,
      color: string,
      lineWidth: 2 | 3,
      lineStyle: 0 | 2 = 0,
    ) => {
      const series = chart.addSeries(LineSeries, {
        color,
        lineWidth,
        lineStyle,
        priceLineVisible: false,
        lastValueVisible: true,
        crosshairMarkerVisible: true,
      });

      seriesRef.current[key] = series;

      return series;
    };

    const historicalForecastSeries = createLine(
      "historicalForecast",
      "#06b6d4",
      2,
      2,
    );

    const actualSeries = createLine("actual", "#16a34a", 2);
    const actualTransitionSeries = chart.addSeries(LineSeries, {
      color: "#4ade80",
      lineWidth: 2,
      lineStyle: 2,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    const historicalForecastTransitionSeries = chart.addSeries(LineSeries, {
      color: "#22d3ee",
      lineWidth: 2,
      lineStyle: 2,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    transitionSeriesRef.current.actual = actualTransitionSeries;
    transitionSeriesRef.current.historicalForecast =
      historicalForecastTransitionSeries;
    const naiveSeries = createLine("naive", "#3b82f6", 2, 2);
    const rfSeries = createLine("randomForest", "#f59e0b", 3);
    const lrSeries = createLine("linearRegression", "#a78bfa", 2);
    const xgbSeries = createLine("xgboost", "#ef4444", 3);

    // Use the same actual price source for both the historical
    // price series and the forecast starting point.
    const actualPrices = forecastHistory?.prices?.length
      ? forecastHistory.prices
      : forecast.historical;

    const lastActualPoint = actualPrices[actualPrices.length - 1];

    const actualData = actualPrices.map(point => ({
      time: point.date as Time,
      value: point.close,
    }));

    actualSeries.setData(actualData);

    const today = new Date().toISOString().slice(0, 10);

    if (actualData.length > 0) {
      const lastActual = actualData[actualData.length - 1];

      if (lastActual.time < (today as Time)) {
        actualTransitionSeries.setData([
          {
            time: lastActual.time,
            value: lastActual.value,
          },
          {
            time: today as Time,
            value: lastActual.value,
          },
        ]);
      }
    }

    const nowPrimitive = new VerticalLinePrimitive(
      today as Time,
      new Date(`${today}T00:00:00`).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        weekday: "long",
        timeZone: "UTC",
      }),
    );

    if (nowPrimitive) {
      actualSeries.attachPrimitive(nowPrimitive);
    }

    const forecastPoints = forecast.forecasts.filter(day => day.date !== null);

    const naiveData = forecastPoints.map(day => ({
      time: day.date as Time,
      value: day.naive.close,
    }));

    const rfData = forecastPoints
      .filter(day => day.random_forest !== null)
      .map(day => ({
        time: day.date as Time,
        value: day.random_forest!.close,
      }));

    const xgbData = forecastPoints
      .filter(day => day.xgboost.close !== undefined)
      .map(day => ({
        time: day.date as Time,
        value: day.xgboost.close!,
      }));

    const historicalForecastData = (forecastHistory?.historical_forecasts ?? [])
      .filter(point => point.target_metric === "close")
      .sort((a, b) => a.target_date.localeCompare(b.target_date))
      .map(point => ({
        time: point.target_date as Time,
        value: point.predicted_value,
      }));

    console.log("Current forecast response:::", forecast);
    console.log("Actual prices:::", actualPrices);
    console.log("Last actual point:::", lastActualPoint);
    console.log("Future forecast points:::", forecastPoints);

    console.log("Forecast history response::", forecastHistory);

    naiveSeries.setData(naiveData);
    rfSeries.setData(rfData);
    lrSeries.setData([]);
    xgbSeries.setData(xgbData);

    historicalForecastSeries.setData(historicalForecastData);
    if (historicalForecastData.length > 0) {
      const lastHistoricalForecast =
        historicalForecastData[historicalForecastData.length - 1];

      if (lastHistoricalForecast.time < (today as Time)) {
        historicalForecastTransitionSeries.setData([
          {
            time: lastHistoricalForecast.time,
            value: lastHistoricalForecast.value,
          },
          {
            time: today as Time,
            value: lastHistoricalForecast.value,
          },
        ]);
      }
    }

    // console.log("Forecast history response::", forecastHistory);
    // console.log("Historical forecast chart data::", historicalForecastData);
    // console.log("Historical forecast count::", historicalForecastData.length);

    console.log({
      forecastLastDate: forecast.last_date,
      forecastHistoricalLast: forecast.historical.at(-1),
      actualPricesLast: actualPrices.at(-1),
      futureForecasts: forecast.forecasts.map(x => x.date),
    });

    // Tooltip interaction.
    const handleCrosshairMove = (param: MouseEventParams<Time>) => {
      if (
        !param.point ||
        param.point.x < 0 ||
        param.point.y < 0 ||
        param.point.x > container.clientWidth ||
        param.point.y > 440 ||
        !param.time
      ) {
        setTooltip(current => ({
          ...current,
          visible: false,
        }));
        return;
      }

      const seriesList = [
        {
          key: "actual",
          series: actualSeries,
          color: "#16a34a",
        },
        {
          key: "naive",
          series: naiveSeries,
          color: "#3b82f6",
        },
        {
          key: "randomForest",
          series: rfSeries,
          color: "#f59e0b",
        },
        {
          key: "linearRegression",
          series: lrSeries,
          color: "#a78bfa",
        },
        {
          key: "xgboost",
          series: xgbSeries,
          color: "#ef4444",
        },
        {
          key: "historicalForecast",
          series: historicalForecastSeries,
          color: "#06b6d4",
        },
      ] as const;

      const values: TooltipValue[] = seriesList
        .filter(item => visibility[item.key])
        .map(item => {
          const data = param.seriesData.get(item.series);

          return {
            series: SERIES_NAMES[item.key],
            price: data && "value" in data ? data.value : null,
            color: item.color,
          };
        });

      const date =
        typeof param.time === "string"
          ? param.time
          : `${param.time.year}-${String(param.time.month).padStart(2, "0")}-${String(param.time.day).padStart(2, "0")}`;

      setTooltip({
        visible: true,
        date,
        values,
        x: param.point.x,
        y: param.point.y,
      });
    };

    chart.subscribeCrosshairMove(handleCrosshairMove);

    // Resize chart.
    const resizeObserver = new ResizeObserver(entries => {
      const entry = entries[0];

      if (!entry) return;

      chart.applyOptions({
        width: entry.contentRect.width,
      });
    });

    resizeObserver.observe(container);

    // Forecast Focus.
    const showForecastFocus = () => {
      const history = forecast.historical.slice(-7);
      const last = forecastPoints[forecastPoints.length - 1];

      if (history.length > 0 && last?.date) {
        chart.timeScale().setVisibleRange({
          from: history[0].date as Time,
          to: last.date as Time,
        });
      }
    };

    // Show All.
    const showAll = () => {
      chart.timeScale().fitContent();
    };

    // Reset Zoom.
    const resetZoom = () => {
      showForecastFocus();

      chart.priceScale("right").applyOptions({
        autoScale: true,
      });
    };

    // Initial view: same position as Reset Zoom.
    resetZoom();

    window.addEventListener("gold-chart-forecast-focus", showForecastFocus);

    window.addEventListener("gold-chart-show-all", showAll);
    window.addEventListener("gold-chart-reset-zoom", resetZoom);

    return () => {
      window.removeEventListener(
        "gold-chart-forecast-focus",
        showForecastFocus,
      );

      window.removeEventListener("gold-chart-show-all", showAll);

      window.removeEventListener("gold-chart-reset-zoom", resetZoom);

      chart.unsubscribeCrosshairMove(handleCrosshairMove);

      resizeObserver.disconnect();
      if (nowPrimitive) {
        actualSeries.detachPrimitive(nowPrimitive);
      }
      chart.remove();

      chartRef.current = null;
      seriesRef.current = {};
      transitionSeriesRef.current = {
        actual: null,
        historicalForecast: null,
      };
    };
  }, [forecast, forecastHistory, visibility]);

  // Update series visibility.
  useEffect(() => {
    Object.entries(visibility).forEach(([key, visible]) => {
      const series = seriesRef.current[key as keyof ChartVisibility];
      series?.applyOptions({ visible });
    });

    transitionSeriesRef.current.actual?.applyOptions({
      visible: visibility.actual,
    });

    transitionSeriesRef.current.historicalForecast?.applyOptions({
      visible: visibility.historicalForecast,
    });
  }, [visibility]);

  return (
    <div className="relative w-full">
      <div ref={containerRef} className="w-full" style={{ height: 440 }} />

      <GoldChartTooltip
        visible={tooltip.visible}
        date={tooltip.date}
        values={tooltip.values}
        x={tooltip.x}
        y={tooltip.y}
      />
    </div>
  );
}
