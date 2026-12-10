import { detectGridFromGrayscale } from "../../src/lib/GridDetector";

/**
 * Synthesises a grayscale battle-map image with dark 1-pixel grid lines drawn at
 * `offsetX + k * periodX` and `offsetY + k * periodY` on a light background.
 */
function makeGridImage(options: {
  width: number;
  height: number;
  periodX: number;
  periodY?: number;
  offsetX?: number;
  offsetY?: number;
  background?: number;
  lineValue?: number;
}): Float32Array {
  const {
    width,
    height,
    periodX,
    periodY = periodX,
    offsetX = 0,
    offsetY = 0,
    background = 220,
    lineValue = 40,
  } = options;
  const gray = new Float32Array(width * height).fill(background);

  for (let x = offsetX; x < width; x += periodX) {
    const col = Math.round(x);
    if (col < 0 || col >= width) continue;
    for (let y = 0; y < height; y++) {
      gray[y * width + col] = lineValue;
    }
  }
  for (let y = offsetY; y < height; y += periodY) {
    const row = Math.round(y);
    if (row < 0 || row >= height) continue;
    const rowOffset = row * width;
    for (let x = 0; x < width; x++) {
      gray[rowOffset + x] = lineValue;
    }
  }
  return gray;
}

describe("detectGridFromGrayscale", () => {
  it("detects period and phase on a synthetic square grid", () => {
    const width = 600;
    const height = 600;
    const period = 50;
    const offsetX = 17;
    const offsetY = 23;
    const gray = makeGridImage({ width, height, periodX: period, offsetX, offsetY });

    const result = detectGridFromGrayscale(gray, width, height);

    expect(result.detected).toBe(true);
    expect(result.size).toBeCloseTo(period, 0);
    expect(result.offsetX).toBeCloseTo(offsetX, 0);
    expect(result.offsetY).toBeCloseTo(offsetY, 0);
    expect(result.confidence).toBeGreaterThan(0.5);
  });

  it("uses expectedScale prior to anchor detection and compute prior and template offsets", () => {
    const width = 640;
    const height = 640;
    const period = 64;
    const gray = makeGridImage({ width, height, periodX: period, offsetX: 12, offsetY: 28 });

    const result = detectGridFromGrayscale(gray, width, height, { expectedScale: period / width });

    expect(result.detected).toBe(true);
    expect(result.size).toBeCloseTo(64, 0);
    expect(result.priorSize).toBe(64);
    expect(result.priorOffsetX).toBeCloseTo(12, 0);
    expect(result.priorOffsetY).toBeCloseTo(28, 0);
    expect(result.templateSize).not.toBeNull();
    expect(result.templateSize!).toBeCloseTo(64, 0);
  });

  it("rejects a flat gridless image", () => {
    const width = 400;
    const height = 400;
    const flat = new Float32Array(width * height).fill(180);

    const result = detectGridFromGrayscale(flat, width, height);

    expect(result.detected).toBe(false);
    expect(result.confidence).toBe(0);
  });

  it("rejects a non-square grid when X and Y periods disagree beyond tolerance", () => {
    const width = 600;
    const height = 600;
    const gray = makeGridImage({ width, height, periodX: 50, periodY: 80, offsetX: 5, offsetY: 5 });

    const result = detectGridFromGrayscale(gray, width, height, { squareToleranceFraction: 0.05 });

    expect(result.detected).toBe(false);
    expect(result.diagnostics?.sizeX).toBeCloseTo(50, 0);
    expect(result.diagnostics?.sizeY).toBeCloseTo(80, 0);
    expect(result.size).toBe(result.diagnostics?.sizeX);
  });

  it("rejects detection when the detected period deviates more than 25% from expectedScale prior", () => {
    const width = 640;
    const height = 640;
    const gray = makeGridImage({ width, height, periodX: 50, offsetX: 5, offsetY: 5 });

    // expected = 72: both the 50px fundamental (30.6% off) and 100px 2x harmonic (38.9% off)
    // are well beyond the 25% prior-deviation cutoff.
    const result = detectGridFromGrayscale(gray, width, height, { expectedScale: 72 / width });
    expect(result.detected).toBe(false);
    expect(result.diagnostics?.expectedSize).toBe(72);
    expect(Math.abs(result.size - 72) / 72).toBeGreaterThan(0.25);
  });

  it("uses lowered adaptive threshold when expectedScale prior agrees with a low-prominence grid", () => {
    const width = 640;
    const height = 640;
    const period = 64;
    // A textured central room produces a broad positive boxcar in the Laplacian projections,
    // lifting the median autocorrelation above zero so the grid peak's prominence is modest
    // (rejected at threshold 0.95 without a prior, accepted with an agreeing prior).
    const gray = new Float32Array(width * height).fill(200);
    for (let y = 0; y < 320; y++) {
      for (let x = 0; x < 320; x++) {
        gray[y * width + x] = (((x >> 1) + (y >> 1)) & 1) ? 170 : 200;
      }
    }
    for (let x = 10; x < width; x += period) {
      for (let y = 0; y < height; y++) gray[y * width + x] -= 50;
    }
    for (let y = 14; y < height; y += period) {
      for (let x = 0; x < width; x++) gray[y * width + x] -= 50;
    }

    const withoutPrior = detectGridFromGrayscale(gray, width, height, {
      confidenceThreshold: 0.95,
    });
    expect(withoutPrior.detected).toBe(false);
    expect(withoutPrior.confidence).toBeGreaterThan(0.08);
    expect(withoutPrior.confidence).toBeLessThan(0.95);

    const withPrior = detectGridFromGrayscale(gray, width, height, {
      expectedScale: period / width,
      confidenceThreshold: 0.95,
    });
    expect(withPrior.detected).toBe(true);
    expect(withPrior.size).toBeCloseTo(period, 0);
  });

  it("recovers a grid via region voting when heavy clutter disrupts the single full-image pass", () => {
    const width = 800;
    const height = 800;
    const period = 50;
    // Paint the grid cleanly across the whole map, then overwrite the top half with strong
    // non-square stripes so the full-image pass fails but bottom tiles vote cleanly for period=50.
    const gray = makeGridImage({ width, height, periodX: period, offsetX: 10, offsetY: 10, background: 210, lineValue: 130 });
    for (let y = 0; y < 400; y++) {
      for (let x = 0; x < width; x++) {
        gray[y * width + x] = (x % 37 === 0 || y % 71 === 0) ? 10 : 240;
      }
    }

    const result = detectGridFromGrayscale(gray, width, height, { expectedScale: period / width });
    expect(result.detected).toBe(true);
    expect(result.size).toBeCloseTo(period, 0);
    // lagMin/lagMax === 0 proves the regional voting path produced the result rather than single-pass
    expect(result.diagnostics?.lagMin).toBe(0);
    expect(result.diagnostics?.lagMax).toBe(0);
  });

  it("returns detected=false safely when the image is too small for the search band", () => {
    const tiny = new Float32Array(20 * 20).fill(100);
    const result = detectGridFromGrayscale(tiny, 20, 20);

    expect(result.detected).toBe(false);
    expect(result.size).toBe(0);
  });
});
