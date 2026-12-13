"use client";

import { useEffect, useRef, useState } from "react";
import {
  LineSeries,
  type IChartApi,
  type ISeriesApi,
  type Time,
  type MouseEventParams,
} from "lightweight-charts";

import {
  alignForecastToActual,
  createActualData,
  createForecastData,
  createHistoricalForecastData,
  createTransitionData,
  createGoldChart,
  SERIES_NAMES,
} from "./goldChart.utils";
import {
  ChartVisibility,
  Props,
  TooltipState,
  TooltipValue,
} from "./goldChart.types";
import { VerticalLinePrimitive } from "./VerticalLinePrimitive";
import GoldChartTooltip from "./GoldChartTooltip";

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

    // Prepare actual price data.
    const actualPrices = forecastHistory?.prices?.length
      ? forecastHistory.prices
      : forecast.historical;

    const actualData = createActualData(actualPrices);

    actualSeries.setData(actualData);

    // Create current date marker and actual transition.
    const today = new Date().toISOString().slice(0, 10) as Time;

    actualTransitionSeries.setData(
      createTransitionData(actualData.at(-1), today),
    );

    const nowPrimitive = new VerticalLinePrimitive(today, "Today", "right");

    actualSeries.attachPrimitive(nowPrimitive);

    // Prepare and align future forecasts.
    const forecastPoints = forecast.forecasts.filter(day => day.date !== null);

    // Create forecast start marker.
    const forecastStartDate = forecastPoints[0]?.date;

    const forecastStartPrimitive = forecastStartDate
      ? new VerticalLinePrimitive(forecastStartDate as Time, "Forecast", "left")
      : null;

    if (forecastStartPrimitive) {
      actualSeries.attachPrimitive(forecastStartPrimitive);
    }

    const { naive, randomForest, xgboost } = createForecastData(
      forecast.forecasts,
    );

    const actualClose = actualData.at(-1)?.value;

    naiveSeries.setData(
      actualClose !== undefined
        ? alignForecastToActual(naive, actualClose)
        : naive,
    );

    rfSeries.setData(
      actualClose !== undefined
        ? alignForecastToActual(randomForest, actualClose)
        : randomForest,
    );

    xgbSeries.setData(
      actualClose !== undefined
        ? alignForecastToActual(xgboost, actualClose)
        : xgboost,
    );

    lrSeries.setData([]);

    // Prepare historical saved forecasts.
    const historicalForecastData = createHistoricalForecastData(
      forecastHistory?.historical_forecasts ?? [],
    );

    historicalForecastSeries.setData(historicalForecastData);

    historicalForecastTransitionSeries.setData(
      createTransitionData(historicalForecastData.at(-1), today),
    );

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

    // Chart navigation.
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

    const showAll = () => {
      chart.timeScale().fitContent();
    };

    const resetZoom = () => {
      showForecastFocus();

      chart.priceScale("right").applyOptions({
        autoScale: true,
      });
    };

    // Initial view.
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

      actualSeries.detachPrimitive(nowPrimitive);

      if (forecastStartPrimitive) {
        actualSeries.detachPrimitive(forecastStartPrimitive);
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
