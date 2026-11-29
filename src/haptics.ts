import type { PluginNativeService } from "@orahako/sdk"

const NATIVE_HAPTICS_CAPABILITY = "native.haptics@1"

export type NativeHapticEffect =
  | "tap"
  | "segment"
  | "segmentFrequent"
  | "toggleOn"
  | "toggleOff"
  | "gestureThresholdActivate"
  | "gestureThresholdDeactivate"
  | "confirm"
  | "reject"

export interface ExpressiveHapticsController {
  perform(effect: NativeHapticEffect): Promise<boolean>
  isAvailable(): boolean
}

export function createExpressiveHapticsController(
  native: PluginNativeService,
  isEnabled: () => boolean
): ExpressiveHapticsController {
  const isAvailable = () => native.isNative && native.capabilities.has(NATIVE_HAPTICS_CAPABILITY)

  return {
    isAvailable,
    async perform(effect) {
      if (!isEnabled() || !isAvailable()) return false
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

