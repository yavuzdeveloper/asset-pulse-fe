import type {
  IChartApi,
  IPrimitivePaneRenderer,
  ISeriesPrimitive,
  ISeriesPrimitivePaneView,
  SeriesAttachedParameter,
  Time,
} from "lightweight-charts";

import type { CanvasRenderingTarget2D } from "fancy-canvas";

class VerticalLineRenderer implements IPrimitivePaneRenderer {
  private x: number | null = null;
  private label = "";

  update(x: number | null, label: string) {
    this.x = x;
    this.label = label;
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

      // Date label
      ctx.setLineDash([]);
      ctx.fillStyle = "#ffffff";
      ctx.font = `bold ${11 * ratio}px Arial`;
      ctx.textAlign = "center";
      ctx.fillText(this.label, x, 16 * ratio);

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
  ) {}

  update() {
    const x = this.chart.timeScale().timeToCoordinate(this.time);
    this.lineRenderer.update(x, this.label);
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
  ) {}

  attached(param: SeriesAttachedParameter<Time>) {
    this.paneView = new VerticalLinePaneView(
      param.chart,
      this.time,
      this.label,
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
