import {
  buildCandidateSummary,
  getMapScaleMultiplier,
  getMinGridSize,
  isGridDetectionEnabled,
  resolveGrid,
} from "../../src/lib/GridResolver";
import { setMockSettings } from "../_setup/foundryMocks";

function makeDetection(overrides: Partial<IGridDetectionResult> = {}): IGridDetectionResult {
  return {
    detected: true,
    size: 100,
    offsetX: 12,
    offsetY: 8,
    confidence: 0.75,
    ...overrides,
  };
}

describe("GridResolver settings helpers", () => {
  it("reads grid detection, scale multiplier, and min grid size from settings with safe defaults", () => {
    setMockSettings({
      "munching-policy-maps-detect-grid": false,
      "munching-policy-maps-double-scale": true,
      "munching-policy-maps-min-grid-size": 70.4,
    });
    expect(isGridDetectionEnabled()).toBe(false);
    expect(getMapScaleMultiplier()).toBe(2);
    expect(getMinGridSize()).toBe(70);

    setMockSettings({
      "munching-policy-maps-detect-grid": true,
      "munching-policy-maps-double-scale": false,
      "munching-policy-maps-min-grid-size": 0,
    });
    expect(isGridDetectionEnabled()).toBe(true);
    expect(getMapScaleMultiplier()).toBe(1);
    expect(getMinGridSize()).toBe(50);
  });
});

describe("resolveGrid", () => {
  it("uses detected period and offsets when autocorrelation succeeds cleanly", () => {
    const result = resolveGrid({
      detection: makeDetection({ size: 100, offsetX: 15, offsetY: 20, confidence: 0.8 }),
      tokenScale: null,
      width: 2000,
      multiplier: 1,
      minGridSize: 50,
    });
    expect(result).toEqual({
      size: 100,
      offsetX: 15,
      offsetY: 20,
      sceneScale: 1,
      source: "detected",
    });
  });

  it("divides painted period by multiplier for double-scale maps and preserves fractional sceneScale", () => {
    const result = resolveGrid({
      detection: makeDetection({ size: 141, offsetX: 10, offsetY: 20, confidence: 0.85 }),
      tokenScale: null,
      width: 2000,
      multiplier: 2,
      minGridSize: 50,
    });
    // round(141 / 2) = 71, sceneScale = (71 * 2) / 141
    const expectedScale = 142 / 141;
    expect(result.size).toBe(71);
    expect(result.sceneScale).toBeCloseTo(expectedScale, 6);
    expect(result.offsetX).toBeCloseTo(10 * expectedScale, 6);
    expect(result.offsetY).toBeCloseTo(20 * expectedScale, 6);
    expect(result.source).toBe("detected");
  });

  it("clamps small painted grids up to minGridSize and scales the scene proportionally", () => {
    const result = resolveGrid({
      detection: makeDetection({ size: 35, offsetX: 7, offsetY: 14, confidence: 0.9 }),
      tokenScale: null,
      width: 1400,
      multiplier: 1,
      minGridSize: 70,
    });
    expect(result).toEqual({
      size: 70,
      offsetX: 14,
      offsetY: 28,
      sceneScale: 2,
      source: "detected",
    });
  });

  it("prefers template via template-prior consensus when autocorrelation is the outlier", () => {
    // priorSize = 2000 * 0.05 = 100; template agrees (102, 2% off); autocorrelation is outlier (120, 20% off)
    const result = resolveGrid({
      detection: makeDetection({
        size: 120,
        offsetX: 5,
        offsetY: 5,
        confidence: 0.7,
        templateSize: 102,
        templateOffsetX: 11,
        templateOffsetY: 17,
      }),
      tokenScale: 0.05,
      width: 2000,
      multiplier: 1,
      minGridSize: 50,
    });
    expect(result).toEqual({
      size: 102,
      offsetX: 11,
      offsetY: 17,
      sceneScale: 1,
      source: "template",
    });
  });

  it("prefers template when autocorrelation confidence is below 0.40 and template agrees with prior", () => {
    const result = resolveGrid({
      detection: makeDetection({
        size: 100,
        offsetX: 4,
        offsetY: 4,
        confidence: 0.32,
        templateSize: 104,
        templateOffsetX: 9,
        templateOffsetY: 13,
      }),
      tokenScale: 0.05,
      width: 2000,
      multiplier: 1,
      minGridSize: 50,
    });
    expect(result.source).toBe("template");
    expect(result.size).toBe(104);
    expect(result.offsetX).toBe(9);
    expect(result.offsetY).toBe(13);
  });

  it("prefers template via phase consensus when periods agree within 3% but offsets diverge", () => {
    const result = resolveGrid({
      detection: makeDetection({
        size: 100,
        offsetX: 10,
        offsetY: 10,
        confidence: 0.85,
        templateSize: 101,
        templateOffsetX: 25,
        templateOffsetY: 10,
      }),
      tokenScale: null,
      width: 2000,
      multiplier: 1,
      minGridSize: 50,
    });
    expect(result.source).toBe("template");
    expect(result.size).toBe(101);
    expect(result.offsetX).toBe(25);
  });

  it("snaps to exact tokenScale prior when detected period and phase closely agree", () => {
    // priorSize = 2000 * 0.05 = 100; detected = 102 (2% <= 3%); offsets within 10% tolerance
    const result = resolveGrid({
      detection: makeDetection({
        size: 102,
        offsetX: 12,
        offsetY: 16,
        confidence: 0.6,
        priorOffsetX: 15,
        priorOffsetY: 14,
      }),
      tokenScale: 0.05,
      width: 2000,
      multiplier: 1,
      minGridSize: 50,
    });
    expect(result).toEqual({
      size: 100,
      offsetX: 15,
      offsetY: 14,
      sceneScale: 1,
      source: "tokenScale-snapped",
    });
  });

  it("falls back to template when detection fails but template matches prior within 15%", () => {
    const result = resolveGrid({
      detection: makeDetection({
        detected: false,
        size: 0,
        confidence: 0.1,
        templateSize: 108,
        templateOffsetX: 6,
        templateOffsetY: 9,
      }),
      tokenScale: 0.05,
      width: 2000,
      multiplier: 1,
      minGridSize: 50,
    });
    expect(result).toEqual({
      size: 108,
      offsetX: 6,
      offsetY: 9,
      sceneScale: 1,
      source: "template",
    });
  });

  it("falls back to tokenScale when detection fails and template diverges beyond 15% from prior", () => {
    const result = resolveGrid({
      detection: makeDetection({
        detected: false,
        templateSize: 120, // 50% off priorSize=80 (> 15%)
        templateOffsetX: 3,
        templateOffsetY: 3,
        priorOffsetX: 8,
        priorOffsetY: 12,
      }),
      tokenScale: 0.04,
      width: 2000,
      multiplier: 1,
      minGridSize: 50,
    });
    // priorSize = 80
    expect(result).toEqual({
      size: 80,
      offsetX: 8,
      offsetY: 12,
      sceneScale: 1,
      source: "tokenScale",
    });
  });

  it("ignores detected sizes outside 30..600 and priors above 400", () => {
    const tooSmall = resolveGrid({
      detection: makeDetection({ detected: true, size: 25 }),
      tokenScale: null,
      width: 2000,
      multiplier: 1,
      minGridSize: 50,
    });
    expect(tooSmall.source).toBe("default");

    const tooLarge = resolveGrid({
      detection: makeDetection({ detected: true, size: 650 }),
      tokenScale: 0.25, // priorSize = 500 (> 400, rejected)
      width: 2000,
      multiplier: 1,
      minGridSize: 50,
    });
    expect(tooLarge.source).toBe("default");
    expect(tooLarge.size).toBe(100);
  });

  it("handles multiplier=2 in template fallback and falls back to setting when minGridSize <= 0", () => {
    setMockSettings({ "munching-policy-maps-min-grid-size": 65 });
    // priorSize = 2000 * 0.04 = 80; expectedPainted = 80 * 2 = 160; templateSize = 160 matches
    const templateRes = resolveGrid({
      detection: makeDetection({
        detected: false,
        templateSize: 160,
        templateOffsetX: 10,
        templateOffsetY: 20,
      }),
      tokenScale: 0.04,
      width: 2000,
      multiplier: 2,
      minGridSize: 0,
    });
    expect(templateRes).toEqual({
      size: 80,
      offsetX: 10,
      offsetY: 20,
      sceneScale: 1,
      source: "template",
    });

    // tokenScale fallback with priorSize=50 gets clamped up to the setting minGridSize=65
    const tokenRes = resolveGrid({
      detection: null,
      tokenScale: 0.025, // priorSize = 50
      width: 2000,
      multiplier: 2,
      minGridSize: -5,
    });
    expect(tokenRes.source).toBe("tokenScale");
    expect(tokenRes.size).toBe(65);
    expect(tokenRes.sceneScale).toBeCloseTo(65 / 50, 6);
  });

  it("falls back to 100px default (or minGridSize if larger) when neither detection nor tokenScale is usable", () => {
    const standard = resolveGrid({
      detection: null,
      tokenScale: null,
      width: 2000,
      multiplier: 1,
      minGridSize: 50,
    });
    expect(standard).toEqual({
      size: 100,
      offsetX: 0,
      offsetY: 0,
      sceneScale: 1,
      source: "default",
    });

    const clamped = resolveGrid({
      detection: null,
      tokenScale: 1.5, // invalid (>= 1)
      width: 2000,
      multiplier: 1,
      minGridSize: 120,
    });
    expect(clamped).toEqual({
      size: 120,
      offsetX: 0,
      offsetY: 0,
      sceneScale: 1.2,
      source: "default",
    });
  });
});

describe("buildCandidateSummary", () => {
  it("summarises autocorrelation, template, priorPeriod, and tokenScale candidates with halved guard", () => {
    const summary = buildCandidateSummary({
      detection: makeDetection({
        size: 100,
        offsetX: 10.1234,
        offsetY: 5.5,
        templateSize: 100,
        templateOffsetX: 12,
        templateOffsetY: 6,
        priorSize: 100,
        priorOffsetX: 11,
        priorOffsetY: 5,
      }),
      tokenScale: 0.05,
      width: 2000,
      multiplier: 1,
      minGridSize: 50,
    });

    expect(summary.autocorrelation).toEqual({
      paintedSize: 100,
      gridSize: 100,
      sceneScale: 1,
      sceneWidth: 2000,
      offsetX: 10,
      offsetY: 6,
      rawPaintedOffsetX: 10.123,
      rawPaintedOffsetY: 5.5,
    });
    expect(summary.template?.offsetX).toBe(12);
    expect(summary.priorPeriod?.offsetX).toBe(11);
    expect(summary.tokenScale?.paintedSize).toBe(100);
    expect(summary.tokenScaleDoubled?.paintedSize).toBe(200);
    expect(summary.tokenScaleHalved?.paintedSize).toBe(50);

    // When priorSize / 2 < 20, tokenScaleHalved is omitted
    const tiny = buildCandidateSummary({
      detection: null,
      tokenScale: 0.03,
      width: 1000, // priorSize = 30, halved = 15 < 20
      multiplier: 1,
      minGridSize: 50,
    });
    expect(tiny.tokenScale?.paintedSize).toBe(30);
    expect(tiny.tokenScaleHalved).toBeNull();
  });
});
