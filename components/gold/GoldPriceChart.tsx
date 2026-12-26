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
  createTransitionData,
  createGoldChart,
  SERIES_NAMES,
} from "./goldChart.utils";

import {
  type ChartVisibility,
  type Props,
  type TooltipState,
  type TooltipValue,
  SERIES_COLORS,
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
      visible: visibility[key],
      priceLineVisible: false,
      lastValueVisible: true,
      crosshairMarkerVisible: true,
    });

    seriesRef.current[key] = series;

    return series;
  };

    // Create main series.
    const historicalForecastSeries = createLine(
      "historicalForecast",
      SERIES_COLORS.historicalForecast,
      3,
      0,
    );

    const actualSeries = createLine("actual", SERIES_COLORS.actual, 2, 0);

    // Create transition lines.
    const actualTransitionSeries = chart.addSeries(LineSeries, {
      color: SERIES_COLORS.actual,
      lineWidth: 2,
      lineStyle: 0,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    const historicalForecastTransitionSeries = chart.addSeries(LineSeries, {
      color: SERIES_COLORS.historicalForecast,
      lineWidth: 3,
      lineStyle: 0,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    transitionSeriesRef.current.actual = actualTransitionSeries;
    transitionSeriesRef.current.historicalForecast =
      historicalForecastTransitionSeries;

    const naiveSeries = createLine("naive", SERIES_COLORS.naive, 2, 0);

    const rfSeries = createLine(
      "randomForest",
      SERIES_COLORS.randomForest,
      3,
      0,
    );

    const lrSeries = createLine(
      "linearRegression",
      SERIES_COLORS.linearRegression,
      2,
      0,
    );

    const xgbSeries = createLine("xgboost", SERIES_COLORS.xgboost, 3, 0);

    // TFT forecast series.
    const tftSeries = createLine("tft", SERIES_COLORS.tft, 3, 0);

    // Prepare actual price data.
    const actualPrices = forecastHistory?.prices?.length
      ? forecastHistory.prices
      : forecast.historical;

    const actualData = createActualData(actualPrices).sort((a, b) =>
      String(a.time).localeCompare(String(b.time)),
    );

    actualSeries.setData(actualData);

    // Calculate actual average from the latest 7 actual prices.
    const lastSevenActual = actualData.slice(-7);

    let actualAverageSeries: ISeriesApi<"Line"> | null = null;

    if (lastSevenActual.length > 0) {
      const actualAverage =
        lastSevenActual.reduce((sum, point) => sum + point.value, 0) /
        lastSevenActual.length;

      actualAverageSeries = chart.addSeries(LineSeries, {
        color: SERIES_COLORS.actual,
        lineWidth: 2,
        lineStyle: 2,
        visible: visibility.actual,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });

      actualAverageSeries.setData(
        lastSevenActual.map(point => ({
          time: point.time,
          value: actualAverage,
        })),
      );
    }

    // Create current date marker and actual transition.
    const today = new Date().toISOString().slice(0, 10) as Time;

    actualTransitionSeries.setData(
      createTransitionData(actualData.at(-1), today),
    );

    const nowPrimitive = new VerticalLinePrimitive(today, "Today", "right");

    actualSeries.attachPrimitive(nowPrimitive);

    // Prepare future forecasts.
    const forecastPoints = forecast.forecasts.filter(day => day.date !== null);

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

    // Prepare TFT forecast data.
    const tft = forecast.forecasts
      .filter(day => day.date !== null && day.tft?.close != null)
      .map(day => ({
        time: day.date as Time,
        value: day.tft!.close,
      }));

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

    // TFT uses its original model predictions.
    tftSeries.setData(tft);

    // Linear Regression is currently not available.
    lrSeries.setData([]);

    // Prepare historical saved XGBoost forecasts.
    const historicalForecasts = forecastHistory?.historical_forecasts ?? [];

    const xgboostHistoricalForecasts = historicalForecasts.filter(
      point =>
        point.target_metric === "close" &&
        point.model_name.startsWith("XGBoost_close_d"),
    );

    const historicalForecastsByDate = new Map<string, number[]>();

    xgboostHistoricalForecasts.forEach(point => {
      const values = historicalForecastsByDate.get(point.target_date) ?? [];

      values.push(point.predicted_value);
      historicalForecastsByDate.set(point.target_date, values);
    });

    const historicalForecastData = [...historicalForecastsByDate.entries()]
      .map(([date, values]) => ({
        time: date as Time,
        value: values.reduce((sum, value) => sum + value, 0) / values.length,
      }))
      .sort((a, b) => String(a.time).localeCompare(String(b.time)));

    historicalForecastSeries.setData(historicalForecastData);

    historicalForecastTransitionSeries.setData(
      createTransitionData(historicalForecastData.at(-1), today),
    );

    // Calculate forecast average from the latest 7 distinct dates.
    const dailyForecasts = new Map<string, number[]>();

    xgboostHistoricalForecasts.forEach(point => {
      const values = dailyForecasts.get(point.target_date) ?? [];

      values.push(point.predicted_value);
      dailyForecasts.set(point.target_date, values);
    });

    const lastSevenForecasts = [...dailyForecasts.entries()]
      .map(([date, values]) => ({
        time: date as Time,
        value: values.reduce((sum, value) => sum + value, 0) / values.length,
      }))
      .sort((a, b) => String(a.time).localeCompare(String(b.time)))
      .slice(-7);

    let forecastAverageSeries: ISeriesApi<"Line"> | null = null;

    if (lastSevenForecasts.length > 0) {
      const forecastAverage =
        lastSevenForecasts.reduce((sum, point) => sum + point.value, 0) /
        lastSevenForecasts.length;

      forecastAverageSeries = chart.addSeries(LineSeries, {
        color: SERIES_COLORS.historicalForecast,
        lineWidth: 2,
        lineStyle: 2,
        visible: visibility.historicalForecast,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });

      forecastAverageSeries.setData(
        lastSevenForecasts.map(point => ({
          time: point.time,
          value: forecastAverage,
        })),
      );
    }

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
          color: SERIES_COLORS.actual,
        },
        {
          key: "naive",
          series: naiveSeries,
          color: SERIES_COLORS.naive,
        },
        {
          key: "randomForest",
          series: rfSeries,
          color: SERIES_COLORS.randomForest,
        },
        {
          key: "linearRegression",
          series: lrSeries,
          color: SERIES_COLORS.linearRegression,
        },
        {
          key: "xgboost",
          series: xgbSeries,
          color: SERIES_COLORS.xgboost,
        },
        {
          key: "tft",
          series: tftSeries,
          color: SERIES_COLORS.tft,
        },
        {
          key: "historicalForecast",
          series: historicalForecastSeries,
          color: SERIES_COLORS.historicalForecast,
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

      // Add actual average to tooltip.
      if (actualAverageSeries) {
        const data = param.seriesData.get(actualAverageSeries);

        if (data && "value" in data) {
          values.push({
            series: "Actual Average (7 Days)",
            price: data.value,
            color: SERIES_COLORS.actual,
            dashed: true,
          });
        }
      }

      // Add forecast history average to tooltip.
      if (forecastAverageSeries) {
        const data = param.seriesData.get(forecastAverageSeries);

        if (data && "value" in data) {
          values.push({
            series: "XGBoost History Average (7 Days)",
            price: data.value,
            color: SERIES_COLORS.historicalForecast,
            dashed: true,
          });
        }
      }

      let date: string;

      if (typeof param.time === "string") {
        date = param.time;
      } else if (typeof param.time === "number") {
        date = new Date(param.time * 1000).toISOString().slice(0, 10);
      } else {
        date = `${param.time.year}-${String(param.time.month).padStart(
          2,
          "0",
        )}-${String(param.time.day).padStart(2, "0")}`;
      }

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
