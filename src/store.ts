import { defineStore } from "@orahako/sdk"
import { DEFAULT_M3_THEME, normalizeHex, type M3ColorVariant, type M3ContrastLevel } from "./color-engine"
import type { M3MotionSchemeName } from "./motion"

export interface ExpressivePreferencesState {
  readonly seedHex: string
  readonly variant: M3ColorVariant
  readonly contrast: M3ContrastLevel
  readonly followSystemWallpaper: boolean
  readonly motionScheme: M3MotionSchemeName
  readonly hapticsEnabled: boolean
  readonly hapticIntensity: number
  readonly rippleEnabled: boolean
  readonly railExpanded: boolean
}

const DEFAULT_PREFERENCES: ExpressivePreferencesState = {
  ...DEFAULT_M3_THEME,
  followSystemWallpaper: false,
  motionScheme: "expressive",
  hapticsEnabled: true,
  hapticIntensity: 1,
  rippleEnabled: true,
  railExpanded: false,
}

export const expressiveStore = defineStore({
  init: () => DEFAULT_PREFERENCES,
  persist: {
    key: "preferences",
    mode: "local",
    version: 2,
    migrate(persisted, version) {
      if (version !== 1 || !persisted || typeof persisted !== "object") return DEFAULT_PREFERENCES
      const previous = { ...DEFAULT_PREFERENCES, ...persisted } as ExpressivePreferencesState
      if (
        previous.seedHex === "#4D8800" &&
        previous.variant === "expressive" &&
        previous.followSystemWallpaper
      ) {
        return {
          ...previous,
          seedHex: DEFAULT_M3_THEME.seedHex,
          variant: DEFAULT_M3_THEME.variant,
          followSystemWallpaper: false,
        }
      }
      return previous
    },
  },
  actions: {
    setSeedHex(ctx, seedHex: string) {
      ctx.set((prev) => ({ ...prev, seedHex: normalizeHex(seedHex, prev.seedHex) }))
    },
    setVariant(ctx, variant: M3ColorVariant) {
      ctx.set((prev) => ({ ...prev, variant }))
    },
    setContrast(ctx, contrast: M3ContrastLevel) {
      ctx.set((prev) => ({ ...prev, contrast }))
    },
    setFollowSystemWallpaper(ctx, followSystemWallpaper: boolean) {
      ctx.set((prev) => ({ ...prev, followSystemWallpaper }))
    },
    setMotionScheme(ctx, motionScheme: M3MotionSchemeName) {
      ctx.set((prev) => ({ ...prev, motionScheme }))
    },
    setHapticsEnabled(ctx, hapticsEnabled: boolean) {
      ctx.set((prev) => ({ ...prev, hapticsEnabled }))
    },
    setHapticIntensity(ctx, intensity: number) {
      const clamped = Math.min(1, Math.max(0.25, Math.round(intensity * 20) / 20))
      ctx.set((prev) => ({ ...prev, hapticIntensity: clamped }))
    },
    setRippleEnabled(ctx, rippleEnabled: boolean) {
      ctx.set((prev) => ({ ...prev, rippleEnabled }))
    },
    setRailExpanded(ctx, railExpanded: boolean) {
      ctx.set((prev) => ({ ...prev, railExpanded }))
    },
    applyPreset(ctx, payload: { seedHex: string; variant: M3ColorVariant }) {
      ctx.set((prev) => ({
        ...prev,
        seedHex: normalizeHex(payload.seedHex, prev.seedHex),
        variant: payload.variant,
        followSystemWallpaper: false,
      }))
    },
    resetDefaults(ctx) {
      ctx.reset()
    },
  },
})

export type ExpressiveStoreDefinition = typeof expressiveStore
export type ExpressiveStoreInstance = ReturnType<typeof expressiveStore.create>
