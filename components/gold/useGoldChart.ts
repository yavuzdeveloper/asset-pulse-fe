"use client";

import { useEffect, useRef, useState } from "react";
import {
  LineSeries,
  type ISeriesApi,
  type Time,
  type MouseEventParams,
} from "lightweight-charts";

import {
  createTransitionData,
  createGoldChart,
  SERIES_NAMES,
} from "./goldChart.utils";

import { prepareChartData } from "./goldChart.data";

import {
  type ChartVisibility,
  type Props,
  type TooltipState,
  type TooltipValue,
  SERIES_COLORS,
} from "./goldChart.types";

import { VerticalLinePrimitive } from "./VerticalLinePrimitive";

export function useGoldChart({
  prices,
  metal,
  forecast,
  visibility,
  forecastHistory,
}: Readonly<Props>) {
  const containerRef = useRef<HTMLDivElement>(null);

  const visibilityRef = useRef(visibility);
  visibilityRef.current = visibility;

  const seriesRef = useRef<
    Partial<Record<keyof ChartVisibility, ISeriesApi<"Line">>>
  >({});

  const auxiliarySeriesRef = useRef<{
    actualTransition: ISeriesApi<"Line"> | null;
    historicalTransition: ISeriesApi<"Line"> | null;
    actualAverage: ISeriesApi<"Line"> | null;
    forecastAverage: ISeriesApi<"Line"> | null;
  }>({
    actualTransition: null,
    historicalTransition: null,
    actualAverage: null,
    forecastAverage: null,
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
        visible:
          metal === "gold" && key !== "actual"
            ? visibilityRef.current[key]
            : key === "actual" || visibilityRef.current[key],
        priceLineVisible: false,
        lastValueVisible: true,
        crosshairMarkerVisible: true,
      });

      seriesRef.current[key] = series;

      return series;
    };

    const historicalForecastSeries = createLine(
      "historicalForecast",
      SERIES_COLORS.historicalForecast,
      3,
    );

    const actualSeries = createLine("actual", SERIES_COLORS.actual, 2);

    const naiveSeries = createLine("naive", SERIES_COLORS.naive, 2);
    const rfSeries = createLine("randomForest", SERIES_COLORS.randomForest, 3);

    const lrSeries = createLine(
      "linearRegression",
      SERIES_COLORS.linearRegression,
      2,
    );

    const xgbSeries = createLine("xgboost", SERIES_COLORS.xgboost, 3);
    const tftSeries = createLine("tft", SERIES_COLORS.tft, 3);

    // Prepare historical prices and forecast data.
    const chartData = prepareChartData(
      prices,
      metal === "gold" ? (forecast?.forecasts ?? []) : [],
    );

    actualSeries.applyOptions({
      color: metal === "gold" ? SERIES_COLORS.actual : "#94A3B8",
    });

    actualSeries.setData(chartData.actual);

    naiveSeries.setData(chartData.naive);
    rfSeries.setData(chartData.randomForest);
    xgbSeries.setData(chartData.xgboost);
    tftSeries.setData(chartData.tft);
    lrSeries.setData([]);

    // Actual average.
    const lastSevenActual = chartData.actual.slice(-7);

    let actualAverageSeries: ISeriesApi<"Line"> | null = null;

    if (lastSevenActual.length > 0) {
      const actualAverage =
        lastSevenActual.reduce((sum, point) => sum + point.value, 0) /
        lastSevenActual.length;

      actualAverageSeries = chart.addSeries(LineSeries, {
        color: metal === "gold" ? SERIES_COLORS.actual : "#94A3B8",
        lineWidth: 2,
        lineStyle: 2,
        visible: visibilityRef.current.actual,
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

    auxiliarySeriesRef.current.actualAverage = actualAverageSeries;

    // Today marker and actual transition.
    const today = new Date().toISOString().slice(0, 10) as Time;

    const actualTransitionSeries = chart.addSeries(LineSeries, {
      color: metal === "gold" ? SERIES_COLORS.actual : "#94A3B8",
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
      visible: visibilityRef.current.actual,
    });

    actualTransitionSeries.setData(
      createTransitionData(chartData.actual.at(-1), today),
    );

    auxiliarySeriesRef.current.actualTransition = actualTransitionSeries;

    const nowPrimitive = new VerticalLinePrimitive(today, "Today", "right");
    actualSeries.attachPrimitive(nowPrimitive);

    // Forecast-related series are Gold-only.
    const forecastPoints =
      metal === "gold"
        ? (forecast?.forecasts ?? []).filter(day => day.date !== null)
        : [];

    const forecastStartDate = forecastPoints[0]?.date;

    const forecastStartPrimitive =
      forecastStartDate && metal === "gold"
        ? new VerticalLinePrimitive(
            forecastStartDate as Time,
            "Forecast",
            "left",
          )
        : null;

    if (forecastStartPrimitive) {
      actualSeries.attachPrimitive(forecastStartPrimitive);
    }

    // Historical XGBoost forecasts.
    const historicalForecasts =
      metal === "gold" ? (forecastHistory?.historical_forecasts ?? []) : [];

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

    // Historical forecast transition.
    const historicalTransitionSeries = chart.addSeries(LineSeries, {
      color: SERIES_COLORS.historicalForecast,
      lineWidth: 3,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
      visible: metal === "gold" && visibilityRef.current.historicalForecast,
    });

    historicalTransitionSeries.setData(
      createTransitionData(historicalForecastData.at(-1), today),
    );

    auxiliarySeriesRef.current.historicalTransition =
      historicalTransitionSeries;

    // Historical forecast average.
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
        visible: metal === "gold" && visibilityRef.current.historicalForecast,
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

    auxiliarySeriesRef.current.forecastAverage = forecastAverageSeries;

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
          color: metal === "gold" ? SERIES_COLORS.actual : "#94A3B8",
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
        .filter(
          item =>
            visibilityRef.current[item.key] &&
            (metal === "gold" || item.key === "actual"),
        )
        .map(item => {
          const data = param.seriesData.get(item.series);

          return {
            series: SERIES_NAMES[item.key],
            price: data && "value" in data ? data.value : null,
            color: item.color,
          };
        });

      // Actual average.
      if (actualAverageSeries) {
        const data = param.seriesData.get(actualAverageSeries);

        if (data && "value" in data) {
          values.push({
            series: "Actual Average (7 Days)",
            price: data.value,
            color: metal === "gold" ? SERIES_COLORS.actual : "#94A3B8",
            dashed: true,
          });
        }
      }

      // Historical forecast average.
      if (metal === "gold" && forecastAverageSeries) {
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
      if (metal !== "gold") {
        chart.timeScale().fitContent();
        return;
      }

      const history = chartData.actual.slice(-7);
      const last = forecastPoints.at(-1);

      if (history.length > 0 && last?.date) {
        chart.timeScale().setVisibleRange({
          from: history[0].time,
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

    // Cleanup.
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

      seriesRef.current = {};

      auxiliarySeriesRef.current = {
        actualTransition: null,
        historicalTransition: null,
        actualAverage: null,
        forecastAverage: null,
      };
    };
  }, [prices, metal, forecast, forecastHistory]);

  // Update visibility without recreating the chart.
  useEffect(() => {
    Object.entries(visibility).forEach(([key, visible]) => {
      const series = seriesRef.current[key as keyof ChartVisibility];

      series?.applyOptions({
        visible: metal === "gold" ? visible : key === "actual" && visible,
      });
    });

    auxiliarySeriesRef.current.actualTransition?.applyOptions({
      visible: visibility.actual,
    });

    auxiliarySeriesRef.current.actualAverage?.applyOptions({
      visible: visibility.actual,
    });

    auxiliarySeriesRef.current.historicalTransition?.applyOptions({
      visible: metal === "gold" && visibility.historicalForecast,
    });

    auxiliarySeriesRef.current.forecastAverage?.applyOptions({
      visible: metal === "gold" && visibility.historicalForecast,
    });
  }, [visibility, metal]);

  return {
    containerRef,
    tooltip,
  };
}
