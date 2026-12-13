import type {
  IChartApi,
  IPrimitivePaneRenderer,
  ISeriesPrimitive,
  ISeriesPrimitivePaneView,
  SeriesAttachedParameter,
  Time,
} from "lightweight-charts";

import type { CanvasRenderingTarget2D } from "fancy-canvas";

type LabelAlign = "left" | "right" | "center";

class VerticalLineRenderer implements IPrimitivePaneRenderer {
  private x: number | null = null;
  private label = "";
  private labelAlign: LabelAlign = "center";
  private date = "";

  update(
    x: number | null,
    label: string,
    labelAlign: LabelAlign,
    date: string,
  ) {
    this.x = x;
    this.label = label;
    this.labelAlign = labelAlign;
    this.date = date;
  }

  draw(target: CanvasRenderingTarget2D) {
    if (this.x === null) return;

    target.useBitmapCoordinateSpace(scope => {
      const ctx = scope.context;
      const ratio = scope.horizontalPixelRatio;
      const x = Math.round(this.x! * ratio);

      ctx.save();

      // Vertical line
      ctx.beginPath();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1 * ratio;
      ctx.setLineDash([4 * ratio, 4 * ratio]);

      ctx.moveTo(x, 0);
      ctx.lineTo(x, scope.bitmapSize.height);
      ctx.stroke();

      // Two-line label
      ctx.setLineDash([]);
      ctx.textAlign = this.labelAlign;

      const labelX =
        x +
        (this.labelAlign === "left"
          ? 8 * ratio
          : this.labelAlign === "right"
            ? -8 * ratio
            : 0);

      ctx.fillStyle = "#ffffff";
      ctx.font = `bold ${11 * ratio}px Arial`;
      ctx.fillText(this.label, labelX, 16 * ratio);

      ctx.fillStyle = "#a1a1aa";
      ctx.font = `${10 * ratio}px Arial`;
      ctx.fillText(this.date, labelX, 30 * ratio);

      ctx.restore();
    });
  }
}

class VerticalLinePaneView implements ISeriesPrimitivePaneView {
  private lineRenderer = new VerticalLineRenderer();

  constructor(
    private chart: IChartApi,
    private time: Time,
    private label: string,
    private labelAlign: LabelAlign,
  ) {}

  update() {
    const x = this.chart.timeScale().timeToCoordinate(this.time);

    const date =
      typeof this.time === "string"
        ? this.time
        : typeof this.time === "number"
          ? new Date(this.time * 1000).toISOString().slice(0, 10)
          : `${this.time.year}-${String(this.time.month).padStart(2, "0")}-${String(this.time.day).padStart(2, "0")}`;

    const formattedDate = new Date(`${date}T00:00:00Z`).toLocaleDateString(
      "en-GB",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      },
    );

    this.lineRenderer.update(x, this.label, this.labelAlign, formattedDate);
  }

  renderer() {
    return this.lineRenderer;
  }

  zOrder() {
    return "top" as const;
  }
}

class VerticalLinePrimitive implements ISeriesPrimitive<Time> {
  private paneView: VerticalLinePaneView | null = null;

  constructor(
    private time: Time,
    private label: string,
    private labelAlign: LabelAlign = "center",
  ) {}

  attached(param: SeriesAttachedParameter<Time>) {
    this.paneView = new VerticalLinePaneView(
      param.chart,
      this.time,
      this.label,
      this.labelAlign,
    );
  }

  detached() {
    this.paneView = null;
  }

  updateAllViews() {
    this.paneView?.update();
  }

  paneViews() {
    return this.paneView ? [this.paneView] : [];
  }
}

export { VerticalLinePrimitive };
