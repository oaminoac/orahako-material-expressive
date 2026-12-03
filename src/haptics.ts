import type { PluginNativeService } from "@orahako/sdk"

const NATIVE_HAPTICS_CAPABILITY = "native.haptics@1"
const IOS_HAPTIC_SWITCH_ID = "__m3e_ios_haptic_switch__"

export type NativeHapticEffect =
  | "tap"
  | "segmentTick"
  | "segmentFrequentTick"
  | "toggleOn"
  | "toggleOff"
  | "gestureThresholdActivate"
  | "gestureThresholdDeactivate"
  | "confirm"
  | "reject"

export interface ExpressiveHapticsController {
  perform(effect: NativeHapticEffect): Promise<boolean>
  isAvailable(): boolean
  dispose(): void
}

const WEB_VIBRATE_PATTERNS: Record<NativeHapticEffect, number | number[]> = {
  tap: 8,
  segmentTick: 6,
  segmentFrequentTick: 5,
  toggleOn: 12,
  toggleOff: 8,
  gestureThresholdActivate: 12,
  gestureThresholdDeactivate: 8,
  confirm: [10, 35, 14],
  reject: [18, 28, 18],
}

function detectWebHapticMode(): "ios-switch" | "vibrate" | null {
  if (typeof navigator === "undefined") return null
  if (
    /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  ) {
    return "ios-switch"
  }
  const isTouch =
    typeof window !== "undefined" &&
    (window.matchMedia?.("(pointer: coarse)")?.matches === true || navigator.maxTouchPoints > 0)
  if (typeof navigator.vibrate === "function" && isTouch) {
    return "vibrate"
  }
  return null
}

const IOS_HAPTIC_HOST_ATTR = "data-m3e-ios-haptic-host"

function cleanupIosHapticHost(): void {
  if (typeof document === "undefined") return
  document.querySelectorAll(`[${IOS_HAPTIC_HOST_ATTR}]`).forEach((node) => node.remove())
}

function performWebHaptic(effect: NativeHapticEffect): boolean {
  const mode = detectWebHapticMode()
  if (mode === "ios-switch") {
    if (typeof document === "undefined" || !document.body) return false
    let label = document.querySelector<HTMLLabelElement>(`label[for="${IOS_HAPTIC_SWITCH_ID}"]`)
    if (!label) {
      const host = document.createElement("div")
      host.setAttribute(IOS_HAPTIC_HOST_ATTR, "")
      host.setAttribute("aria-hidden", "true")
      host.style.cssText =
        "position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0.001;pointer-events:none;overflow:hidden;"
      const input = document.createElement("input")
      input.id = IOS_HAPTIC_SWITCH_ID
      input.type = "checkbox"
      input.setAttribute("switch", "")
      input.tabIndex = -1
      input.setAttribute("aria-hidden", "true")
      label = document.createElement("label")
      label.htmlFor = IOS_HAPTIC_SWITCH_ID
      label.setAttribute("aria-hidden", "true")
      host.append(input, label)
      document.body.append(host)
    }
    label.click()
    return true
  }
  if (mode === "vibrate") {
    return navigator.vibrate(WEB_VIBRATE_PATTERNS[effect]) === true
  }
  return false
}

export function createExpressiveHapticsController(
  native: PluginNativeService,
  isEnabled: () => boolean
): ExpressiveHapticsController {
  const hasNativeHaptics = () =>
    native.isNative && native.capabilities.has(NATIVE_HAPTICS_CAPABILITY)
  const isAvailable = () =>
    hasNativeHaptics() || (!native.isNative && detectWebHapticMode() !== null)

  return {
    isAvailable,
    dispose() {
      cleanupIosHapticHost()
    },
    async perform(effect) {
      if (!isEnabled() || !isAvailable()) return false
      if (!hasNativeHaptics()) {
        try {
          return performWebHaptic(effect)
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

