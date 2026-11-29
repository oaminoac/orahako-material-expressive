import type { PluginNativeService } from "@orahako/sdk"

export const NATIVE_HAPTICS_CAPABILITY = "native.haptics@1"

export type NativeHapticEffect =
  | "tap"
  | "press"
  | "release"
  | "toggleOn"
  | "toggleOff"
  | "segmentTick"
  | "segmentFrequentTick"
  | "thresholdActivate"
  | "thresholdDeactivate"
  | "dragStart"
  | "gestureStart"
  | "gestureEnd"
  | "confirm"
  | "reject"
  | "longPress"
  | "clockTick"
  | "contextClick"

export type NativeHapticPreset =
  | "springBounce"
  | "expand"
  | "resist"
  | "wobble"
  | "thud"
  | "celebration"

export interface NativeHapticsCapabilities {
  readonly sdkInt: number
  readonly hasVibrator: boolean
  readonly hasAmplitudeControl: boolean
  readonly supportsSemanticApi34: boolean
  readonly supportsEnvelopes: boolean
  readonly primitives: readonly string[]
}

async function invokeHaptics<T>(
  native: PluginNativeService,
  method: string,
  payload?: Record<string, unknown>
): Promise<T | null> {
  if (!native.isNative || !native.capabilities.has(NATIVE_HAPTICS_CAPABILITY)) return null
  try {
    return await native.capabilities.invoke<T>(NATIVE_HAPTICS_CAPABILITY, method, payload)
  } catch {
    return null
  }
}

/** Returns whether the host accepted the effect, not whether the user felt it. */
export async function performNativeHaptic(
  native: PluginNativeService,
  effect: NativeHapticEffect
): Promise<boolean> {
  const result = await invokeHaptics<{ performed: boolean }>(native, "perform", { effect })
  return result?.performed === true
}

export async function composeNativeHaptic(
  native: PluginNativeService,
  preset: NativeHapticPreset,
  intensity = 1
): Promise<boolean> {
  const result = await invokeHaptics<{ performed: boolean }>(native, "compose", { preset, intensity })
  return result?.performed === true
}

/** Null means this host did not provide a capability response. */
export function getNativeHapticsCapabilities(
  native: PluginNativeService
): Promise<NativeHapticsCapabilities | null> {
  return invokeHaptics(native, "getCapabilities")
}
