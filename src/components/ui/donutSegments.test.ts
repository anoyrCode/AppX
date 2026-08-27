import { computeDonutSegments } from './donutSegments';

const CIRCUMFERENCE = 1000;

describe('computeDonutSegments', () => {
  it('splits the ring in proportion to each value', () => {
    const segments = computeDonutSegments(
      [
        { label: 'A', value: 75, color: '#111' },
        { label: 'B', value: 25, color: '#222' },
      ],
      CIRCUMFERENCE
    );

    expect(segments).toHaveLength(2);
    expect(segments[0].fraction).toBeCloseTo(0.75);
    expect(segments[1].fraction).toBeCloseTo(0.25);
  });

  it('lays each segment end to end around the ring', () => {
    const segments = computeDonutSegments(
      [
        { label: 'A', value: 50, color: '#111' },
        { label: 'B', value: 30, color: '#222' },
        { label: 'C', value: 20, color: '#333' },
      ],
      CIRCUMFERENCE
    );

    expect(segments[0].offset).toBeCloseTo(0);
    expect(segments[1].offset).toBeCloseTo(0.5);
    expect(segments[2].offset).toBeCloseTo(0.8);
  });

  it('leaves a hairline between neighbours so their colours do not touch', () => {
    const segments = computeDonutSegments(
      [
        { label: 'A', value: 50, color: '#111' },
        { label: 'B', value: 50, color: '#222' },
      ],
      CIRCUMFERENCE
    );

    expect(segments[0].gapLength).toBeGreaterThan(0);
  });

  it('draws a lone category as an unbroken ring', () => {
    // A gap needs two sides. Applying one to a single 100% segment slices a
    // notch out of a complete ring, which reads as a rendering fault.
    const segments = computeDonutSegments([{ label: 'A', value: 10, color: '#111' }], CIRCUMFERENCE);

    expect(segments).toHaveLength(1);
    expect(segments[0].fraction).toBeCloseTo(1);
    expect(segments[0].gapLength).toBe(0);
  });

  it('drops entries with nothing to show', () => {
    const segments = computeDonutSegments(
      [
        { label: 'A', value: 10, color: '#111' },
        { label: 'B', value: 0, color: '#222' },
      ],
      CIRCUMFERENCE
    );

    expect(segments).toHaveLength(1);
    expect(segments[0].datum.label).toBe('A');
    // One value left standing means one segment, so no gap either.
    expect(segments[0].gapLength).toBe(0);
  });

  it('returns nothing for an empty list', () => {
    expect(computeDonutSegments([], CIRCUMFERENCE)).toEqual([]);
  });

  it('returns nothing when every value is zero', () => {
    expect(
      computeDonutSegments([{ label: 'A', value: 0, color: '#111' }], CIRCUMFERENCE)
    ).toEqual([]);
  });
});
