import { argbFromHex, Contrast, Hct } from "@material/material-color-utilities"
import { describe, expect, it } from "vitest"
import {
  buildM3DynamicPaletteCss,
  DEFAULT_M3_THEME,
  generateM3Scheme,
  M3_SEED_PRESETS,
} from "../src/color-engine"
import { M3_MOTION_SCHEMES, m3Spring } from "../src/motion"
import {
  DEFAULT_LOADING_SHAPES,
  getMaterialShapePath,
  MATERIAL_SHAPE_NAMES,
  morphMaterialShapes,
} from "../src/shapes"

describe("@orahako/material-expressive", () => {
  it("generates complete HCT 2025 light & dark palettes across all color variants", () => {
    const light = generateM3Scheme("#4D8800", "expressive", false, "standard")
    const dark = generateM3Scheme("#4D8800", "expressive", true, "standard")

    expect(light.primary).toMatch(/^#[0-9a-f]{6}$/i)
    expect(dark.primary).toMatch(/^#[0-9a-f]{6}$/i)
    expect(light.surface).not.toBe(dark.surface)
    expect(light.surfaceContainerLowest).not.toBe(light.surfaceContainerHighest)
    expect(light.scheduleColors).toHaveLength(8)

    const css = buildM3DynamicPaletteCss({
      seedHex: "#6750A4",
      variant: "vibrant",
      contrast: "high",
    })
    expect(css).toContain("--md-sys-color-primary:")
    expect(css).toContain("--md-sys-color-surface-container-highest:")
    expect(css).toContain("--background:")
    expect(css).toContain("--schedule-8:")
    expect(M3_SEED_PRESETS.length).toBeGreaterThanOrEqual(8)
  })

  it.each([false, true])("keeps surfaces low-chroma, tinted by seed, and readable (dark: %s)", (dark) => {
    const { seedHex, variant, contrast } = DEFAULT_M3_THEME
    const palette = generateM3Scheme(seedHex, variant, dark, contrast)
    const cobalt = generateM3Scheme("#1B6EF3", "vibrant", dark, contrast)
    const cobaltTonalSpot = generateM3Scheme("#1B6EF3", variant, dark, contrast)
    const surfaces = [
      palette.surface,
      palette.surfaceContainerLow,
      palette.surfaceContainer,
      palette.surfaceContainerHigh,
      palette.surfaceContainerHighest,
    ]
    for (const surface of surfaces) {
      const background = Hct.fromInt(argbFromHex(surface))
      expect(background.chroma).toBeLessThan(5)
      for (const text of [palette.onSurface, palette.onSurfaceVariant]) {
        const foreground = Hct.fromInt(argbFromHex(text))
        expect(Contrast.ratioOfTones(background.tone, foreground.tone)).toBeGreaterThanOrEqual(4.5)
      }
    }
    expect(cobalt.primary).not.toBe(palette.primary)
    expect(cobaltTonalSpot.surface).not.toBe(palette.surface)
    if (!dark) {
      expect(palette.surfaceContainer).toBe("#FFFFFF")
      expect(palette.surface).not.toBe("#FFFFFF")
    } else {
      expect(palette.surface).not.toBe("#000000")
      expect(palette.surfaceContainer).not.toBe(palette.surface)
      expect(cobaltTonalSpot.surfaceContainer).not.toBe(palette.surfaceContainer)
    }
    expect(Hct.fromInt(argbFromHex(cobalt.surface)).chroma).toBeLessThan(5)
    expect(Hct.fromInt(argbFromHex(cobalt.surfaceContainer)).chroma).toBeLessThan(5)
    for (const [foreground, background] of [
      [palette.onPrimary, palette.primary],
      [palette.onSecondaryContainer, palette.secondaryContainer],
    ]) {
      expect(
        Contrast.ratioOfTones(
          Hct.fromInt(argbFromHex(foreground)).tone,
          Hct.fromInt(argbFromHex(background)).tone
        )
      ).toBeGreaterThanOrEqual(4.5)
    }
  })

  it("provides all 35 MaterialShapes with valid smooth SVG paths and seamless morphing", () => {
    expect(MATERIAL_SHAPE_NAMES).toHaveLength(35)
    expect(new Set(MATERIAL_SHAPE_NAMES).size).toBe(35)

    for (const shape of MATERIAL_SHAPE_NAMES) {
      const d = getMaterialShapePath(shape)
      expect(d.startsWith("M ")).toBe(true)
      expect(d.endsWith(" Z")).toBe(true)
      expect(d).not.toContain("NaN")
    }

    const mid = morphMaterialShapes("Cookie9Sided", "Heart", 0.5)
    expect(mid.startsWith("M ")).toBe(true)
    expect(mid.endsWith(" Z")).toBe(true)
    expect(mid).not.toContain("NaN")
    expect(mid).not.toBe(getMaterialShapePath("Cookie9Sided"))
    expect(mid).not.toBe(getMaterialShapePath("Heart"))
    expect(DEFAULT_LOADING_SHAPES).toHaveLength(7)
  })

  it("maps AndroidX Compose Expressive & Standard spring constants accurately", () => {
    expect(M3_MOTION_SCHEMES.expressive.fastSpatial).toEqual({
      dampingRatio: 0.6,
      stiffness: 800,
      damping: 33.94,
      mass: 1,
    })
    expect(M3_MOTION_SCHEMES.expressive.defaultSpatial.stiffness).toBe(380)
    expect(M3_MOTION_SCHEMES.expressive.defaultSpatial.damping).toBeCloseTo(31.19, 1)
    expect(M3_MOTION_SCHEMES.standard.fastSpatial.stiffness).toBe(1400)

    const spring = m3Spring("expressive", "fastSpatial")
    expect(spring).toMatchObject({ type: "spring", stiffness: 800, damping: 33.94, mass: 1 })
  })
})
