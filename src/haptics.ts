import {
  NATIVE_HAPTICS_CAPABILITY,
  type HapticEffect,
  type PluginHapticsService,
  type PluginNativeService,
} from "@orahako/sdk"

export type NativeHapticEffect = HapticEffect

export interface ExpressiveHapticsController {
  perform(effect: NativeHapticEffect): Promise<boolean>
  isAvailable(): boolean
  dispose(): void
}

function isMobileTouchWeb(): boolean {
  if (typeof navigator === "undefined") return false
  if (
    /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  ) {
    return true
  }
  return (
    typeof window !== "undefined" &&
    (window.matchMedia?.("(pointer: coarse)")?.matches === true || navigator.maxTouchPoints > 0) &&
    typeof navigator.vibrate === "function"
  )
}

/**
 * Delegates native haptics through `native.haptics@1` (reporting exact system acceptance)
 * and reuses the host `ctx.haptics` service on Web (including iOS 17.4+ Safari fallback
 * managed and disposed by the host in Orahako 0.15.0-canary.9+).
 */
export function createExpressiveHapticsController(
  native: PluginNativeService,
  isEnabled: () => boolean,
  hostHaptics?: PluginHapticsService
): ExpressiveHapticsController {
  const hasNativeHaptics = () =>
    native.isNative && native.capabilities.has(NATIVE_HAPTICS_CAPABILITY)
  const hasHostWebHaptics = () =>
    !native.isNative && hostHaptics !== undefined && isMobileTouchWeb()
  const isAvailable = () => hasNativeHaptics() || hasHostWebHaptics()

  return {
    isAvailable,
    dispose() {
      // Host `ctx.haptics` owns lifecycle cleanup of any Web fallback controls.
    },
    async perform(effect) {
      if (!isEnabled() || !isAvailable()) return false
      if (!hasNativeHaptics()) {
        if (!hostHaptics || !hostHaptics.isEnabled()) return false
        try {
          hostHaptics.perform(effect)
          return true
        } catch {
          return false
        }
      }
      try {
        const result = await native.capabilities.invoke<{ performed?: boolean }>(
          NATIVE_HAPTICS_CAPABILITY,
          "perform",
          { effect }
        )
        return result?.performed === true
      } catch {
        return false
      }
    },
  }
}
