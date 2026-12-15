import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HLM_CHART_THEME, HlmChartImports, hlmChartTooltip } from '@spartan-ng/helm/chart';
import type { ChartOptions } from '@tanstack/angular-charts';
import { areaY, defineChart, lineY } from '@tanstack/charts';
import { crosshair } from '@tanstack/charts/crosshair';
import { d3Curve } from '@tanstack/charts/d3/shape';
import { decorative } from '@tanstack/charts/mark/decorative';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { curveMonotoneX } from 'd3-shape';

/** One sparkline sample positioned by its sequence index. */
interface SparkSample {
  /** Zero-based sample index. */
  readonly index: number;
  /** Sample value. */
  readonly value: number;
}

/** Sparkline height in pixels. */
const HEIGHT = 48;

/** Monotone curve that smooths straight segments without overshooting samples. */
const CURVE = d3Curve(curveMonotoneX);

/** Tooltip classes keeping numeric values monospaced and tabular. */
const TOOLTIP_CLASSES =
  '[--ts-chart-tooltip-font:500_var(--text-xs)/var(--text-xs--line-height)_var(--font-mono)] tabular-nums';

/** Compact line chart with crosshair scrub tooltip and a stable empty box. */
@Component({
  selector: 'app-sparkline',
  imports: [HlmChartImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-12 w-full' },
  template: `
    @if (chartOptions(); as options) {
      <tanstack-chart hlmChart [options]="options" />
    } @else {
      <div class="h-12 w-full" role="img" [attr.aria-label]="label()"></div>
    }
  `,
})
export class SparklineComponent {
  /** Samples plotted in order. */
  readonly samples = input.required<readonly number[]>();
  /** Accessible chart label. */
  readonly label = input.required<string>();
  /** Formats a sample value for the tooltip. */
  readonly format = input<(value: number) => string>(String);

  /** Chart options for the current samples. */
  protected readonly chartOptions = computed<ChartOptions<SparkSample, number, number> | undefined>(
    () => {
      const samples = this.samples();
      if (samples.length === 0) return undefined;
      const rows = samples.map((value, index): SparkSample => ({ index, value }));
      const baseline = Math.min(...samples);
      const format = this.format();
      const definition = defineChart(
        {
          theme: HLM_CHART_THEME,
          guides: false,
          margin: 0,
          marks: [
            decorative(
              areaY(rows, {
                x: 'index',
                y: 'value',
                y1: baseline,
                curve: CURVE,
                fill: 'var(--chart-1)',
                fillOpacity: 0.18,
              }),
            ),
            lineY(rows, {
              x: 'index',
              y: 'value',
              curve: CURVE,
              stroke: 'var(--primary)',
              strokeWidth: 1.5,
            }),
            crosshair({ x: true, y: false, marker: true }),
          ],
          scales: {
            x: { scale: scaleLinear, axis: false, grid: false },
            y: { scale: scaleLinear, axis: false, grid: false },
          },
        },
        {
          focus: 'nearest-x',
          maxFocusDistance: Number.POSITIVE_INFINITY,
          tooltip: hlmChartTooltip<SparkSample, number, number>({
            format: (point) => format(point.datum.value),
            className: TOOLTIP_CLASSES,
            motion: false,
          }),
        },
      );
      return { definition, ariaLabel: this.label(), height: HEIGHT };
    },
  );
}
