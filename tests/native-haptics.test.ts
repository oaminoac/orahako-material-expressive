import type { PluginNativeService } from "@orahako/sdk"
import { describe, expect, it, vi } from "vitest"
import { createExpressiveHapticsController } from "../src/haptics"
import { expressiveStore } from "../src/store"

const capability = "native.haptics@1"

function fixture(hasCapability = true, isNative = true) {
  const invoke = vi.fn<(id: string, method: string, payload?: Record<string, unknown>) => Promise<unknown>>()
  const noPermission = async () => false
  const native: PluginNativeService = {
    isNative,
    capabilities: {
      list: () => hasCapability ? [{ id: "native.haptics", version: 1, methods: ["perform"] }] : [],
      has: (id) => id === capability && hasCapability,
      acquire: async () => { throw new Error("Unexpected lease request") },
      invoke: <T>(id: string, method: string, payload?: Record<string, unknown>) =>
        invoke(id, method, payload) as Promise<T>,
    },
    saveImage: async () => ({ uri: "" }),
    requestNotificationPermission: noPermission,
    requestExactAlarmPermission: noPermission,
    requestBatteryOptimizationExemption: noPermission,
  }
  const preferences = { hapticsEnabled: true }
  const controller = createExpressiveHapticsController(native, () => preferences.hapticsEnabled)
  return { controller, invoke, preferences }
}

describe("Expressive Android haptics", () => {
  it("sends official semantic effects to the Android bridge", async () => {
    const { controller, invoke } = fixture()
    invoke.mockResolvedValue({ performed: true })
    expect(controller.isAvailable()).toBe(true)
    for (const effect of ["segmentTick", "segmentFrequentTick", "gestureThresholdActivate", "gestureThresholdDeactivate"] as const) {
      await expect(controller.perform(effect)).resolves.toBe(true)
    }
    expect(invoke.mock.calls).toEqual([
      [capability, "perform", { effect: "segmentTick" }],
      [capability, "perform", { effect: "segmentFrequentTick" }],
      [capability, "perform", { effect: "gestureThresholdActivate" }],
      [capability, "perform", { effect: "gestureThresholdDeactivate" }],
    ])
  })

  it("leaves the Web and old native hosts silent", async () => {
    for (const { controller, invoke } of [fixture(false), fixture(true, false)]) {
      expect(controller.isAvailable()).toBe(false)
      await expect(controller.perform("tap")).resolves.toBe(false)
      expect(invoke).not.toHaveBeenCalled()
    }
  })

  it("respects the app toggle and never bypasses system rejection", async () => {
    const { controller, invoke, preferences } = fixture()
    preferences.hapticsEnabled = false
    await expect(controller.perform("tap")).resolves.toBe(false)
    expect(invoke).not.toHaveBeenCalled()
    preferences.hapticsEnabled = true
    invoke.mockResolvedValueOnce({ performed: false }).mockRejectedValueOnce(new Error("No active view"))
    await expect(controller.perform("toggleOn")).resolves.toBe(false)
    await expect(controller.perform("toggleOff")).resolves.toBe(false)
    expect(invoke).toHaveBeenCalledTimes(2)
  })

  it("retains user appearance and haptics settings when updating from 1.0.9", async () => {
    const previous = {
      seedHex: "#AB2481",
      variant: "tonal-spot",
      contrast: "high",
      motionScheme: "standard",
      hapticsEnabled: false,
      rippleEnabled: false,
      railExpanded: true,
    }
    const disk = {
      getItem: async () => JSON.stringify({
        version: 2,
        state: { ...previous, hapticIntensity: 0.4, followSystemWallpaper: true },
      }),
      setItem: vi.fn(async () => {}),
      removeItem: async () => {},
    }
    const store = expressiveStore.create({ local: disk, secure: disk })
    try {
      await vi.waitFor(() => expect(store.hydrated.getSnapshot()).toBe(true))
      expect(store.source.getSnapshot()).toEqual(previous)
    } finally {
      store.dispose()
    }
  })

  it("removes the hidden iOS web haptic switch host on dispose", async () => {
    const origNavigator = globalThis.navigator
    const origDocument = globalThis.document
    const removed: unknown[] = []
    let appended: Record<string, unknown> | null = null
    const makeEl = (tag: string) => ({
      tag,
      attrs: new Map<string, string>(),
      style: { cssText: "" },
      setAttribute(k: string, v: string) {
        this.attrs.set(k, v)
      },
      append() {},
      click: vi.fn(),
      remove() {
        removed.push(this)
        if (appended === this) appended = null
      },
    })
    const fakeDoc = {
      body: {
        append(node: Record<string, unknown>) {
          appended = node
        },
      },
      createElement: (tag: string) => makeEl(tag),
      querySelector: () => null,
      querySelectorAll: (sel: string) =>
        sel === "[data-m3e-ios-haptic-host]" && appended ? [appended] : [],
    }
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: { userAgent: "iPhone", platform: "iPhone", maxTouchPoints: 5 },
    })
    Object.defineProperty(globalThis, "document", { configurable: true, value: fakeDoc })
    try {
      const { controller } = fixture(false, false)
      expect(controller.isAvailable()).toBe(true)
      await expect(controller.perform("tap")).resolves.toBe(true)
      expect(appended).not.toBeNull()
      controller.dispose()
      expect(removed).toHaveLength(1)
      expect(appended).toBeNull()
    } finally {
      Object.defineProperty(globalThis, "navigator", { configurable: true, value: origNavigator })
      Object.defineProperty(globalThis, "document", { configurable: true, value: origDocument })
    }
  })
})
