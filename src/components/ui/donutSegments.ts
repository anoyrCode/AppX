export interface DonutChartDatum {
  label: string;
  value: number;
  color: string;
}

export interface DonutSegment {
  datum: DonutChartDatum;
  /** Share of the whole ring, 0–1. */
  fraction: number;
  /** Where this segment starts, as a share of the ring. */
  offset: number;
  /** Stroke length to withhold so neighbouring colours do not touch. */
  gapLength: number;
}

/** Share of the circumference given up to separate one segment from the next. */
const GAP_RATIO = 0.004;

/**
 * Works out where each category sits on the ring.
 *
 * Kept apart from the drawing so the arithmetic can be checked directly — the
 * component's own values are mid-animation for most of their life, which makes
 * them awkward to assert against.
 */
export function computeDonutSegments(
  data: DonutChartDatum[],
  circumference: number
): DonutSegment[] {
  const present = data.filter((datum) => datum.value > 0);
  const total = present.reduce((sum, datum) => sum + datum.value, 0);

  if (total === 0) {
    return [];
  }

  // A gap separates one segment from another, so a lone segment needs none —
  // applying one would cut a notch out of an otherwise complete ring.
  const gapLength = present.length > 1 ? circumference * GAP_RATIO : 0;

  let running = 0;
  return present.map((datum) => {
    const fraction = datum.value / total;
    const segment: DonutSegment = { datum, fraction, offset: running, gapLength };
    running += fraction;
    return segment;
  });
}
