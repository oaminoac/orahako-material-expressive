import { defineStore } from "@orahako/sdk"
import { DEFAULT_M3_THEME, normalizeHex, type M3ColorVariant, type M3ContrastLevel } from "./color-engine"
import type { M3MotionSchemeName } from "./motion"

export interface ExpressivePreferencesState {
  readonly seedHex: string
  readonly variant: M3ColorVariant
  readonly contrast: M3ContrastLevel
  readonly motionScheme: M3MotionSchemeName
  readonly hapticsEnabled: boolean
  readonly rippleEnabled: boolean
  readonly railExpanded: boolean
}

const DEFAULT_PREFERENCES: ExpressivePreferencesState = {
  ...DEFAULT_M3_THEME,
  motionScheme: "expressive",
  hapticsEnabled: true,
  rippleEnabled: true,
  railExpanded: false,
}

export const expressiveStore = defineStore({
  init: () => DEFAULT_PREFERENCES,
  persist: {
    key: "preferences",
    mode: "local",
    version: 3,
    migrate(persisted, version) {
      if ((version !== 1 && version !== 2) || !persisted || typeof persisted !== "object") {
        return DEFAULT_PREFERENCES
      }
      const previous = persisted as Partial<ExpressivePreferencesState> & {
        followSystemWallpaper?: boolean
      }
      const wasOldWallpaperDefault =
        version === 1 &&
        previous.seedHex === "#4D8800" &&
        previous.variant === "expressive" &&
        previous.followSystemWallpaper
      return {
        seedHex: (wasOldWallpaperDefault ? undefined : previous.seedHex) ?? DEFAULT_PREFERENCES.seedHex,
        variant: (wasOldWallpaperDefault ? undefined : previous.variant) ?? DEFAULT_PREFERENCES.variant,
        contrast: previous.contrast ?? DEFAULT_PREFERENCES.contrast,
        motionScheme: previous.motionScheme ?? DEFAULT_PREFERENCES.motionScheme,
        hapticsEnabled: previous.hapticsEnabled ?? DEFAULT_PREFERENCES.hapticsEnabled,
        rippleEnabled: previous.rippleEnabled ?? DEFAULT_PREFERENCES.rippleEnabled,
        railExpanded: previous.railExpanded ?? DEFAULT_PREFERENCES.railExpanded,
      }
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
    setMotionScheme(ctx, motionScheme: M3MotionSchemeName) {
      ctx.set((prev) => ({ ...prev, motionScheme }))
    },
    setHapticsEnabled(ctx, hapticsEnabled: boolean) {
      ctx.set((prev) => ({ ...prev, hapticsEnabled }))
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
      }))
    },
    resetDefaults(ctx) {
      ctx.reset()
    },
  },
})

export type ExpressiveStoreDefinition = typeof expressiveStore
export type ExpressiveStoreInstance = ReturnType<typeof expressiveStore.create>
