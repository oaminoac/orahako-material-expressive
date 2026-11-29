import type { PluginNativeService } from "@orahako/sdk"
import { useEffect, useState } from "react"
import { composeNativeHaptic, getNativeHapticsCapabilities, performNativeHaptic } from "./native-haptics"
import type { NativeHapticEffect, NativeHapticPreset, NativeHapticsCapabilities } from "./native-haptics"

export type { NativeHapticEffect, NativeHapticPreset } from "./native-haptics"

const NATIVE_DYNAMIC_COLOR_ID = "native.dynamic-color@1"

export interface NativeDynamicColors {
  readonly supported: boolean
  readonly seed?: string
}

export interface ExpressiveHapticsController {
  perform(effect: NativeHapticEffect): Promise<boolean>
  compose(preset: NativeHapticPreset): Promise<boolean>
  getCapabilities(): Promise<NativeHapticsCapabilities | null>
}

export function createExpressiveHapticsController(
  native: PluginNativeService,
  readPreferences: () => { readonly hapticsEnabled: boolean; readonly hapticIntensity: number }
): ExpressiveHapticsController {
  return {
    async perform(effect: NativeHapticEffect): Promise<boolean> {
      const prefs = readPreferences()
      if (!prefs.hapticsEnabled) return false
      return performNativeHaptic(native, effect)
    },
    async compose(preset: NativeHapticPreset): Promise<boolean> {
      const prefs = readPreferences()
      if (!prefs.hapticsEnabled) return false
      return composeNativeHaptic(native, preset, prefs.hapticIntensity)
    },
    getCapabilities(): Promise<NativeHapticsCapabilities | null> {
      return getNativeHapticsCapabilities(native)
    },
  }
}

export function useHapticCapabilities(haptics: ExpressiveHapticsController) {
  const [capabilities, setCapabilities] = useState<NativeHapticsCapabilities | null>()
  useEffect(() => {
    let current = true
    void haptics.getCapabilities().then((value) => {
      if (current) setCapabilities(value)
    })
    return () => {
      current = false
    }
  }, [haptics])
  return capabilities
}

export async function getNativeDynamicColors(
  native: PluginNativeService
): Promise<NativeDynamicColors | null> {
  if (!native.isNative || !native.capabilities.has(NATIVE_DYNAMIC_COLOR_ID)) return null
  try {
    const result = await native.capabilities.invoke<NativeDynamicColors>(
      NATIVE_DYNAMIC_COLOR_ID,
      "getSystemColors",
      {}
    )
    return result?.supported ? result : null
  } catch {
    return null
  }
}

