"use client";

import type { Props } from "./goldChart.types";
import GoldChartTooltip from "./GoldChartTooltip";
import { useGoldChart } from "./useGoldChart";

export default function GoldPriceChart(props: Readonly<Props>) {
  const { containerRef, tooltip } = useGoldChart(props);

  return (
    <div className="relative w-full">
      <div ref={containerRef} className="w-full" style={{ height: 440 }} />

      <GoldChartTooltip
        visible={tooltip.visible}
        date={tooltip.date}
        values={tooltip.values}
        x={tooltip.x}
        y={tooltip.y}
        metal={props.metal}
      />
    </div>
  );
}
