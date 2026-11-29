import {
  Palette,
  RefreshCw,
  Smartphone,
  Sparkles,
  Vibrate,
  Waves,
} from "lucide-react"
import { toast } from "sonner"
import type {
  DerivedComponentProps,
  ObservableSource,
  SlotComponent,
} from "@orahako/sdk"
import { Switch } from "@orahako/ui-primitives"
import {
  M3_SEED_PRESETS,
  type M3ColorVariant,
  type M3ContrastLevel,
} from "./color-engine"
import {
  ConnectedButtonGroup,
  ExpressiveButton,
  ExpressiveSegmentedList,
  MaterialShapeMorph,
} from "./components/expressive-kit"
import type { ExpressiveDictionary } from "./dictionary"
import { useHapticCapabilities, type ExpressiveHapticsController, type NativeDynamicColors } from "./haptics"
import type { M3MotionSchemeName } from "./motion"
import type { ExpressiveStoreInstance } from "./store"

export interface StudioSettingsInject {
  readonly hooks: {
    readonly wallpaperColors: ObservableSource<NativeDynamicColors | null>
  }
  readonly haptics: ExpressiveHapticsController
  readonly openLab: () => void
  readonly selectExpressiveShell: () => void
  readonly selectExpressiveTheme: () => void
}

export type StudioSettingsProps = DerivedComponentProps<
  Record<string, never>,
  ExpressiveDictionary,
  undefined,
  ExpressiveStoreInstance,
  StudioSettingsInject
>

const VARIANT_OPTIONS: readonly { readonly value: M3ColorVariant; readonly label: string }[] = [
  { value: "expressive", label: "Expressive" },
  { value: "vibrant", label: "Vibrant" },
  { value: "tonal-spot", label: "Tonal Spot" },
  { value: "fidelity", label: "Fidelity" },
  { value: "monochrome", label: "Monochrome" },
]

const CONTRAST_OPTIONS: readonly { readonly value: M3ContrastLevel; readonly label: string }[] = [
  { value: "standard", label: "标准" },
  { value: "medium", label: "中对比" },
  { value: "high", label: "高对比" },
]

const MOTION_OPTIONS: readonly { readonly value: M3MotionSchemeName; readonly label: string }[] = [
  { value: "expressive", label: "Expressive 物理弹簧" },
  { value: "standard", label: "Standard 克制阻尼" },
]

export const ExpressiveStudioSettings: SlotComponent<StudioSettingsProps> = ({
  t,
  locale,
  useStore,
  actions,
  useWallpaperColors,
  haptics,
  openLab,
  selectExpressiveShell,
  selectExpressiveTheme,
}: StudioSettingsProps) => {
  const seedHex = useStore((s) => s.seedHex)
  const variant = useStore((s) => s.variant)
  const contrast = useStore((s) => s.contrast)
  const followSystemWallpaper = useStore((s) => s.followSystemWallpaper)
  const motionScheme = useStore((s) => s.motionScheme)
  const hapticsEnabled = useStore((s) => s.hapticsEnabled)
  const hapticIntensity = useStore((s) => s.hapticIntensity)
  const rippleEnabled = useStore((s) => s.rippleEnabled)
  const wallpaper = useWallpaperColors()
  const caps = useHapticCapabilities(haptics)

  const hapticHooks = {
    perform: (effect: Parameters<ExpressiveHapticsController["perform"]>[0]) => {
      void haptics.perform(effect)
    },
    compose: (preset: Parameters<ExpressiveHapticsController["compose"]>[0]) => {
      void haptics.compose(preset)
    },
  }

  return (
    <div data-m3e-palette="" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Hero Banner */}
      <div
        style={{
          padding: 20,
          borderRadius: 28,
          background: "var(--md-sys-color-surface-container)",
          color: "var(--md-sys-color-on-surface)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <MaterialShapeMorph
            shape={motionScheme === "expressive" ? "Cookie9Sided" : "Circle"}
            size={56}
            fill="var(--md-sys-color-primary-container)"
            motionScheme={motionScheme}
          >
            <Sparkles size={24} color="var(--md-sys-color-on-primary-container)" />
          </MaterialShapeMorph>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: "-0.02em" }}>
              {t("settingsTitle")}
            </div>
            <div style={{ fontSize: 13, color: "var(--md-sys-color-on-surface-variant)", marginTop: 2 }}>{t("settingsDesc")}</div>
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <ExpressiveButton
            variant="filled"
            size="sm"
            motionScheme={motionScheme}
            haptics={hapticHooks}
            onClick={() => {
              selectExpressiveTheme()
              selectExpressiveShell()
              void haptics.perform("confirm")
              toast.success("已切换为 Material 3 Expressive 主题与界面")
            }}
          >
            一键启用完整 Expressive
          </ExpressiveButton>
          <ExpressiveButton
            variant="tonal"
            size="sm"
            motionScheme={motionScheme}
            haptics={hapticHooks}
            onClick={openLab}
          >
            {t("studio.openLabButton")}
          </ExpressiveButton>
        </div>
      </div>

      {/* 1. HCT 2025 Dynamic Color Section */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <ExpressiveSegmentedList
          header={t("studio.colorSection")}
          motionScheme={motionScheme}
          haptics={hapticHooks}
          items={[
            {
              id: "wallpaper",
              title: t("studio.wallpaperToggle"),
              supporting:
                wallpaper?.supported && wallpaper.seed
                  ? followSystemWallpaper
                    ? t("studio.wallpaperActive", { seed: wallpaper.seed })
                    : t("studio.wallpaperDesc")
                  : t("studio.wallpaperUnavailable"),
              leading: <Smartphone size={20} />,
              trailing: (
                <Switch
                  disabled={!wallpaper?.supported}
                  checked={followSystemWallpaper}
                  onCheckedChange={(checked) => {
                    void haptics.perform(checked ? "toggleOn" : "toggleOff")
                    actions.setFollowSystemWallpaper(checked)
                  }}
                />
              ),
            },
            {
              id: "seed-custom",
              title: t("studio.seedLabel"),
              supporting: `当前色值 ${seedHex} · 实时 HCT 2025 29 色角色生成`,
              leading: <Palette size={20} />,
              trailing: (
                <input
                  type="color"
                  value={seedHex}
                  aria-label={t("studio.seedLabel")}
                  onChange={(e) => {
                    actions.setFollowSystemWallpaper(false)
                    actions.setSeedHex(e.target.value)
                  }}
                  style={{
                    width: 42,
                    height: 32,
                    border: "none",
                    borderRadius: 999,
                    background: "transparent",
                    cursor: "pointer",
                  }}
                />
              ),
            },
          ]}
        />

        {/* Preset Swatches */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))",
            gap: 8,
          }}
        >
          {M3_SEED_PRESETS.map((preset) => {
            const active = !followSystemWallpaper && seedHex === preset.hex && variant === preset.variant
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                data-m3e-ripple=""
                onClick={() => {
                  void haptics.perform("segmentTick")
                  actions.applyPreset({ seedHex: preset.hex, variant: preset.variant })
                }}
                style={{
                  position: "relative",
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 12px",
                  borderRadius: active ? 20 : 14,
                  border: active
                    ? "2px solid var(--md-sys-color-primary)"
                    : "1px solid var(--md-sys-color-outline-variant)",
                  background: active
                    ? "var(--md-sys-color-secondary-container)"
                    : "var(--md-sys-color-surface-container-low)",
                  color: "var(--md-sys-color-on-surface)",
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 999,
                    background: preset.hex,
                    flexShrink: 0,
                    boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.35)",
                  }}
                />
                <span style={{ fontSize: 13, fontWeight: 600 }}>
                  {locale === "en" ? preset.nameEn : preset.name}
                </span>
              </button>
            )
          })}
        </div>

        {/* Variant & Contrast Connected Groups */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingInline: 4 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--md-sys-color-on-surface-variant)" }}>
            {t("studio.variantLabel")}
          </div>
          <div style={{ overflowX: "auto", paddingBottom: 4 }}>
            <ConnectedButtonGroup
              options={VARIANT_OPTIONS}
              value={variant}
              onChange={(v) => actions.setVariant(v)}
              motionScheme={motionScheme}
              haptics={hapticHooks}
            />
          </div>

          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--md-sys-color-on-surface-variant)" }}>
            {t("studio.contrastLabel")}
          </div>
          <ConnectedButtonGroup
            options={CONTRAST_OPTIONS}
            value={contrast}
            onChange={(c) => actions.setContrast(c)}
            motionScheme={motionScheme}
            haptics={hapticHooks}
          />
        </div>
      </div>

      {/* 2. Motion & Ripple Section */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <ExpressiveSegmentedList
          header={t("studio.motionSection")}
          motionScheme={motionScheme}
          haptics={hapticHooks}
          items={[
            {
              id: "ripple",
              title: t("studio.rippleToggle"),
              supporting: t("studio.rippleDesc"),
              leading: <Waves size={20} />,
              trailing: (
                <Switch
                  checked={rippleEnabled}
                  onCheckedChange={(checked) => {
                    void haptics.perform(checked ? "toggleOn" : "toggleOff")
                    actions.setRippleEnabled(checked)
                  }}
                />
              ),
            },
          ]}
        />
        <div style={{ paddingInline: 4 }}>
          <ConnectedButtonGroup
            options={MOTION_OPTIONS}
            value={motionScheme}
            onChange={(scheme) => actions.setMotionScheme(scheme)}
            motionScheme={motionScheme}
            haptics={hapticHooks}
          />
        </div>
      </div>

      {/* 3. Android Native Haptics Section */}
      <ExpressiveSegmentedList
        header={t("studio.hapticsSection")}
        motionScheme={motionScheme}
        haptics={hapticHooks}
        items={[
          {
            id: "haptics-enabled",
            title: t("studio.hapticsToggle"),
            supporting: t("studio.hapticsDesc"),
            leading: <Vibrate size={20} />,
            trailing: (
              <Switch
                checked={caps?.hasVibrator === true && hapticsEnabled}
                disabled={!caps?.hasVibrator}
                onCheckedChange={(checked) => {
                  actions.setHapticsEnabled(checked)
                  if (checked) void haptics.perform("toggleOn")
                }}
              />
            ),
          },
          {
            id: "haptics-intensity",
            title: `${t("studio.intensityLabel")} · ${Math.round(hapticIntensity * 100)}%`,
            supporting: "用于 Android Composition / API 36 包络波形触感强度",
            trailing: (
              <input
                type="range"
                disabled={!caps?.hasVibrator || !hapticsEnabled}
                min={25}
                max={100}
                step={5}
                value={Math.round(hapticIntensity * 100)}
                onChange={(e) => {
                  const next = Number(e.target.value) / 100
                  actions.setHapticIntensity(next)
                  void haptics.perform("segmentFrequentTick")
                }}
                style={{ width: 120, accentColor: "var(--md-sys-color-primary)" }}
              />
            ),
          },
          {
            id: "haptics-caps",
            title: t("studio.capabilitiesLabel"),
            supporting: caps === undefined
              ? t("studio.hapticsLoading")
              : caps === null
                ? t("studio.hapticsHostMissing")
                : !caps.hasVibrator
                  ? t("studio.hapticsDeviceMissing")
                  : `Android API ${caps.sdkInt} · 语义API34:${caps.supportsSemanticApi34 ? "✓" : "降级"} · 包络:${caps.supportsEnvelopes ? "✓" : "无"} · 原语:${caps.primitives.join(", ") || "基础"}`,
            trailing: (
              <ExpressiveButton
                variant="tonal"
                size="xs"
                disabled={!caps?.hasVibrator || !hapticsEnabled}
                motionScheme={motionScheme}
                onClick={async () => {
                  const played = await haptics.compose("celebration")
                  toast(
                    played
                      ? t("studio.hapticsAccepted", { effect: "Celebration" })
                      : t("studio.hapticsUnavailable"),
                    { id: "m3e-studio-haptic-test" }
                  )
                }}
              >
                {t("studio.hapticsTry")}
              </ExpressiveButton>
            ),
          },
        ]}
      />

      {/* Reset Row */}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <ExpressiveButton
          variant="outlined"
          size="sm"
          icon={<RefreshCw size={15} />}
          motionScheme={motionScheme}
          haptics={hapticHooks}
          onClick={() => {
            actions.resetDefaults()
            void haptics.perform("confirm")
            toast.success("已恢复默认 Material 3 Expressive 配置")
          }}
        >
          {t("studio.reset")}
        </ExpressiveButton>
      </div>
    </div>
  )
}
