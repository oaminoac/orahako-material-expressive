import {
  argbFromHex,
  Hct,
  hexFromArgb,
  MaterialDynamicColors,
  DynamicScheme,
  TonalPalette,
  Variant,
} from "@material/material-color-utilities"

export type M3ColorVariant =
  | "expressive"
  | "vibrant"
  | "tonal-spot"
  | "fidelity"
  | "content"
  | "neutral"
  | "monochrome"

export type M3ContrastLevel = "standard" | "medium" | "high"

export interface M3SeedPreset {
  readonly id: string
  readonly name: string
  readonly nameEn: string
  readonly hex: string
  readonly variant: M3ColorVariant
}

export const DEFAULT_M3_THEME = {
  seedHex: "#647E36",
  variant: "tonal-spot",
  contrast: "standard",
} as const

export const M3_SEED_PRESETS: readonly M3SeedPreset[] = [
  {
    id: "lime",
    name: "酸橙默认",
    nameEn: "Orahako Lime",
    hex: DEFAULT_M3_THEME.seedHex,
    variant: DEFAULT_M3_THEME.variant,
  },
  { id: "baseline", name: "Google 紫", nameEn: "Material Baseline", hex: "#6750A4", variant: "expressive" },
  { id: "pixel-blue", name: "Pixel 钴蓝", nameEn: "Pixel Cobalt", hex: "#1B6EF3", variant: "vibrant" },
  { id: "matcha", name: "抹茶青", nameEn: "Matcha Mint", hex: "#006D43", variant: "tonal-spot" },
  { id: "coral", name: "珊瑚橘", nameEn: "Sunset Coral", hex: "#D84A1B", variant: "expressive" },
  { id: "sakura", name: "樱花粉", nameEn: "Sakura Rose", hex: "#B83B68", variant: "vibrant" },
  { id: "amber", name: "琥珀金", nameEn: "Warm Amber", hex: "#9A6700", variant: "fidelity" },
  { id: "slate", name: "极简石墨", nameEn: "Monochrome Ink", hex: "#4A5568", variant: "monochrome" },
] as const

export interface M3SchemeTokens {
  readonly primary: string
  readonly onPrimary: string
  readonly primaryContainer: string
  readonly onPrimaryContainer: string
  readonly primaryFixed: string
  readonly primaryFixedDim: string
  readonly onPrimaryFixed: string
  readonly onPrimaryFixedVariant: string
  readonly inversePrimary: string
  readonly secondary: string
  readonly onSecondary: string
  readonly secondaryContainer: string
  readonly onSecondaryContainer: string
  readonly secondaryFixed: string
  readonly secondaryFixedDim: string
  readonly onSecondaryFixed: string
  readonly onSecondaryFixedVariant: string
  readonly tertiary: string
  readonly onTertiary: string
  readonly tertiaryContainer: string
  readonly onTertiaryContainer: string
  readonly tertiaryFixed: string
  readonly tertiaryFixedDim: string
  readonly onTertiaryFixed: string
  readonly onTertiaryFixedVariant: string
  readonly error: string
  readonly onError: string
  readonly errorContainer: string
  readonly onErrorContainer: string
  readonly surface: string
  readonly surfaceDim: string
  readonly surfaceBright: string
  readonly surfaceContainerLowest: string
  readonly surfaceContainerLow: string
  readonly surfaceContainer: string
  readonly surfaceContainerHigh: string
  readonly surfaceContainerHighest: string
  readonly onSurface: string
  readonly onSurfaceVariant: string
  readonly outline: string
  readonly outlineVariant: string
  readonly inverseSurface: string
  readonly inverseOnSurface: string
  readonly shadow: string
  readonly scrim: string
  readonly scheduleColors: readonly string[]
}

export interface M3ThemeOptions {
  readonly seedHex: string
  readonly variant: M3ColorVariant
  readonly contrast: M3ContrastLevel
}

const CONTRAST_MAP: Record<M3ContrastLevel, number> = {
  standard: 0,
  medium: 0.5,
  high: 1,
}

const dynamicColors = new MaterialDynamicColors()

const SCHEME_VARIANTS: Record<M3ColorVariant, Variant> = {
  expressive: Variant.EXPRESSIVE,
  vibrant: Variant.VIBRANT,
  "tonal-spot": Variant.TONAL_SPOT,
  fidelity: Variant.FIDELITY,
  content: Variant.CONTENT,
  neutral: Variant.NEUTRAL,
  monochrome: Variant.MONOCHROME,
}

// Keep surfaces low-chroma (always < 5) while inheriting a subtle seed hue tint,
// matching Material 3 Expressive's tinted neutral hierarchy instead of a fixed gray.
function buildSurfacePalettes(
  sourceHct: Hct,
  variant: M3ColorVariant
): { readonly neutral: TonalPalette; readonly neutralVariant: TonalPalette } {
  if (variant === "monochrome" || sourceHct.chroma <= 6) {
    return {
      neutral: TonalPalette.fromHueAndChroma(sourceHct.hue, 0),
      neutralVariant: TonalPalette.fromHueAndChroma(sourceHct.hue, 0),
    }
  }
  return {
    neutral: TonalPalette.fromHueAndChroma(sourceHct.hue, 2.6),
    neutralVariant: TonalPalette.fromHueAndChroma(sourceHct.hue, 3.8),
  }
}

export function normalizeHex(input: string, fallback: string = DEFAULT_M3_THEME.seedHex): string {
  const trimmed = input.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase()
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1]
    const g = trimmed[2]
    const b = trimmed[3]
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase()
  }
  return fallback
}

function buildDynamicScheme(
  seedHex: string,
  variant: M3ColorVariant,
  isDark: boolean,
  contrastLevel: number
): DynamicScheme {
  const sourceColorHct = Hct.fromInt(argbFromHex(normalizeHex(seedHex)))
  const { neutral, neutralVariant } = buildSurfacePalettes(sourceColorHct, variant)
  return new DynamicScheme({
    sourceColorHct,
    variant: SCHEME_VARIANTS[variant],
    isDark,
    contrastLevel,
    specVersion: "2025",
    neutralPalette: neutral,
    neutralVariantPalette: neutralVariant,
  })
}

function buildSchedulePalette(seedHex: string, isDark: boolean): readonly string[] {
  const baseHct = Hct.fromInt(argbFromHex(normalizeHex(seedHex)))
  const hueOffsets = [0, 42, 92, 148, 196, 244, 290, 326]
  const tone = isDark ? 28 : 90
  const chroma = isDark ? 34 : 30
  return hueOffsets.map((offset) => {
    const hue = (baseHct.hue + offset) % 360
    return hexFromArgb(Hct.from(hue, chroma, tone).toInt())
  })
}

export function generateM3Scheme(
  seedHex: string,
  variant: M3ColorVariant,
  isDark: boolean,
  contrast: M3ContrastLevel = "standard"
): M3SchemeTokens {
  const scheme = buildDynamicScheme(seedHex, variant, isDark, CONTRAST_MAP[contrast])
  const pick = (role: { getArgb(s: DynamicScheme): number }) => hexFromArgb(role.getArgb(scheme))

  return {
    primary: pick(dynamicColors.primary()),
    onPrimary: pick(dynamicColors.onPrimary()),
    primaryContainer: pick(dynamicColors.primaryContainer()),
    onPrimaryContainer: pick(dynamicColors.onPrimaryContainer()),
    primaryFixed: pick(dynamicColors.primaryFixed()),
    primaryFixedDim: pick(dynamicColors.primaryFixedDim()),
    onPrimaryFixed: pick(dynamicColors.onPrimaryFixed()),
    onPrimaryFixedVariant: pick(dynamicColors.onPrimaryFixedVariant()),
    inversePrimary: pick(dynamicColors.inversePrimary()),
    secondary: pick(dynamicColors.secondary()),
    onSecondary: pick(dynamicColors.onSecondary()),
    secondaryContainer: pick(dynamicColors.secondaryContainer()),
    onSecondaryContainer: pick(dynamicColors.onSecondaryContainer()),
    secondaryFixed: pick(dynamicColors.secondaryFixed()),
    secondaryFixedDim: pick(dynamicColors.secondaryFixedDim()),
    onSecondaryFixed: pick(dynamicColors.onSecondaryFixed()),
    onSecondaryFixedVariant: pick(dynamicColors.onSecondaryFixedVariant()),
    tertiary: pick(dynamicColors.tertiary()),
    onTertiary: pick(dynamicColors.onTertiary()),
    tertiaryContainer: pick(dynamicColors.tertiaryContainer()),
    onTertiaryContainer: pick(dynamicColors.onTertiaryContainer()),
    tertiaryFixed: pick(dynamicColors.tertiaryFixed()),
    tertiaryFixedDim: pick(dynamicColors.tertiaryFixedDim()),
    onTertiaryFixed: pick(dynamicColors.onTertiaryFixed()),
    onTertiaryFixedVariant: pick(dynamicColors.onTertiaryFixedVariant()),
    error: pick(dynamicColors.error()),
    onError: pick(dynamicColors.onError()),
    errorContainer: pick(dynamicColors.errorContainer()),
    onErrorContainer: pick(dynamicColors.onErrorContainer()),
    surface: isDark
      ? pick(dynamicColors.surface())
      : pick(dynamicColors.surfaceContainerLow()),
    surfaceDim: pick(dynamicColors.surfaceDim()),
    surfaceBright: pick(dynamicColors.surfaceBright()),
    surfaceContainerLowest: isDark ? pick(dynamicColors.surfaceContainerLowest()) : "#FFFFFF",
    surfaceContainerLow: pick(dynamicColors.surfaceContainerLow()),
    surfaceContainer: isDark ? pick(dynamicColors.surfaceContainer()) : "#FFFFFF",
    surfaceContainerHigh: pick(dynamicColors.surfaceContainerHigh()),
    surfaceContainerHighest: pick(dynamicColors.surfaceContainerHighest()),
    onSurface: pick(dynamicColors.onSurface()),
    onSurfaceVariant: pick(dynamicColors.onSurfaceVariant()),
    outline: pick(dynamicColors.outline()),
    outlineVariant: pick(dynamicColors.outlineVariant()),
    inverseSurface: pick(dynamicColors.inverseSurface()),
    inverseOnSurface: pick(dynamicColors.inverseOnSurface()),
    shadow: pick(dynamicColors.shadow()),
    scrim: pick(dynamicColors.scrim()),
    scheduleColors: buildSchedulePalette(seedHex, isDark),
  }
}

function schemeToCssVariables(tokens: M3SchemeTokens): string {
  const scheduleVars = tokens.scheduleColors
    .map((color, idx) => `  --schedule-${idx + 1}: ${color};`)
    .join("\n")

  return [
    `  /* Material 3 Expressive 2025 System Color Roles */`,
    `  --md-sys-color-primary: ${tokens.primary};`,
    `  --md-sys-color-on-primary: ${tokens.onPrimary};`,
    `  --md-sys-color-primary-container: ${tokens.primaryContainer};`,
    `  --md-sys-color-on-primary-container: ${tokens.onPrimaryContainer};`,
    `  --md-sys-color-primary-fixed: ${tokens.primaryFixed};`,
    `  --md-sys-color-primary-fixed-dim: ${tokens.primaryFixedDim};`,
    `  --md-sys-color-on-primary-fixed: ${tokens.onPrimaryFixed};`,
    `  --md-sys-color-on-primary-fixed-variant: ${tokens.onPrimaryFixedVariant};`,
    `  --md-sys-color-inverse-primary: ${tokens.inversePrimary};`,
    `  --md-sys-color-secondary: ${tokens.secondary};`,
    `  --md-sys-color-on-secondary: ${tokens.onSecondary};`,
    `  --md-sys-color-secondary-container: ${tokens.secondaryContainer};`,
    `  --md-sys-color-on-secondary-container: ${tokens.onSecondaryContainer};`,
    `  --md-sys-color-secondary-fixed: ${tokens.secondaryFixed};`,
    `  --md-sys-color-secondary-fixed-dim: ${tokens.secondaryFixedDim};`,
    `  --md-sys-color-on-secondary-fixed: ${tokens.onSecondaryFixed};`,
    `  --md-sys-color-on-secondary-fixed-variant: ${tokens.onSecondaryFixedVariant};`,
    `  --md-sys-color-tertiary: ${tokens.tertiary};`,
    `  --md-sys-color-on-tertiary: ${tokens.onTertiary};`,
    `  --md-sys-color-tertiary-container: ${tokens.tertiaryContainer};`,
    `  --md-sys-color-on-tertiary-container: ${tokens.onTertiaryContainer};`,
    `  --md-sys-color-tertiary-fixed: ${tokens.tertiaryFixed};`,
    `  --md-sys-color-tertiary-fixed-dim: ${tokens.tertiaryFixedDim};`,
    `  --md-sys-color-on-tertiary-fixed: ${tokens.onTertiaryFixed};`,
    `  --md-sys-color-on-tertiary-fixed-variant: ${tokens.onTertiaryFixedVariant};`,
    `  --md-sys-color-error: ${tokens.error};`,
    `  --md-sys-color-on-error: ${tokens.onError};`,
    `  --md-sys-color-error-container: ${tokens.errorContainer};`,
    `  --md-sys-color-on-error-container: ${tokens.onErrorContainer};`,
    `  --md-sys-color-surface: ${tokens.surface};`,
    `  --md-sys-color-surface-dim: ${tokens.surfaceDim};`,
    `  --md-sys-color-surface-bright: ${tokens.surfaceBright};`,
    `  --md-sys-color-surface-container-lowest: ${tokens.surfaceContainerLowest};`,
    `  --md-sys-color-surface-container-low: ${tokens.surfaceContainerLow};`,
    `  --md-sys-color-surface-container: ${tokens.surfaceContainer};`,
    `  --md-sys-color-surface-container-high: ${tokens.surfaceContainerHigh};`,
    `  --md-sys-color-surface-container-highest: ${tokens.surfaceContainerHighest};`,
    `  --md-sys-color-on-surface: ${tokens.onSurface};`,
    `  --md-sys-color-on-surface-variant: ${tokens.onSurfaceVariant};`,
    `  --md-sys-color-outline: ${tokens.outline};`,
    `  --md-sys-color-outline-variant: ${tokens.outlineVariant};`,
    `  --md-sys-color-inverse-surface: ${tokens.inverseSurface};`,
    `  --md-sys-color-inverse-on-surface: ${tokens.inverseOnSurface};`,
    `  --md-sys-color-shadow: ${tokens.shadow};`,
    `  --md-sys-color-scrim: ${tokens.scrim};`,
    ``,
    `  /* Orahako host Tailwind token bridge (every existing plugin inherits MD3 automatically) */`,
    `  --background: ${tokens.surface};`,
    `  --foreground: ${tokens.onSurface};`,
    `  --card: ${tokens.surfaceContainer};`,
    `  --card-foreground: ${tokens.onSurface};`,
    `  --popover: ${tokens.surfaceContainerHigh};`,
    `  --popover-foreground: ${tokens.onSurface};`,
    `  --primary: ${tokens.primary};`,
    `  --primary-foreground: ${tokens.onPrimary};`,
    `  --secondary: ${tokens.secondaryContainer};`,
    `  --secondary-foreground: ${tokens.onSecondaryContainer};`,
    `  --muted: ${tokens.surfaceContainer};`,
    `  --muted-foreground: ${tokens.onSurfaceVariant};`,
    `  --accent: ${tokens.tertiaryContainer};`,
    `  --accent-foreground: ${tokens.onTertiaryContainer};`,
    `  --destructive: ${tokens.error};`,
    `  --border: ${tokens.outlineVariant};`,
    `  --input: ${tokens.outline};`,
    `  --ring: ${tokens.secondary};`,
    `  --radius: 1rem;`,
    `  --sidebar: ${tokens.surfaceContainerLow};`,
    `  --sidebar-foreground: ${tokens.onSurface};`,
    `  --sidebar-primary: ${tokens.primary};`,
    `  --sidebar-primary-foreground: ${tokens.onPrimary};`,
    `  --sidebar-accent: ${tokens.secondaryContainer};`,
    `  --sidebar-accent-foreground: ${tokens.onSecondaryContainer};`,
    `  --sidebar-border: ${tokens.outlineVariant};`,
    `  --sidebar-ring: ${tokens.secondary};`,
    `  --chart-1: ${tokens.primary};`,
    `  --chart-2: ${tokens.tertiary};`,
    `  --chart-3: ${tokens.secondary};`,
    `  --chart-4: ${tokens.primaryContainer};`,
    `  --chart-5: ${tokens.tertiaryContainer};`,
    scheduleVars,
  ].join("\n")
}

export function buildM3DynamicPaletteCss(options: M3ThemeOptions, activeThemeId?: string): string {
  const light = generateM3Scheme(options.seedHex, options.variant, false, options.contrast)
  const dark = generateM3Scheme(options.seedHex, options.variant, true, options.contrast)
  if (activeThemeId) {
    const selected = `:has(style[data-plugin-theme=${JSON.stringify(activeThemeId)}])`
    const preview = "[data-m3e-palette]"
    return [
      `:root:not(.dark)${selected}, ${preview} {\n${schemeToCssVariables(light)}\n}`,
      `:root.dark${selected}, :where(.dark) ${preview} {\n${schemeToCssVariables(dark)}\n}`,
    ].join("\n\n")
  }

  return [
    `:root:not(.dark) {\n${schemeToCssVariables(light)}\n}`,
    `:root.dark, .dark {\n${schemeToCssVariables(dark)}\n}`,
  ].join("\n\n")
}
