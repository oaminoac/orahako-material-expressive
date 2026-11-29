import { useEffect, useRef } from "react"
import { toast, useSonner, type ToastT } from "sonner"
import type { DerivedComponentProps, ObservableSource } from "@orahako/sdk"
import { buildM3DynamicPaletteCss } from "./color-engine"
import type { ExpressiveHapticsController, NativeDynamicColors } from "./haptics"
import type { ExpressiveStoreInstance } from "./store"

export interface ExpressiveOverlayInject {
  readonly hooks: {
    readonly wallpaperColors: ObservableSource<NativeDynamicColors | null>
  }
  readonly haptics: ExpressiveHapticsController
  readonly activeThemeId: string
}

export type ExpressiveOverlayProps = DerivedComponentProps<
  Record<string, never>,
  undefined,
  undefined,
  ExpressiveStoreInstance,
  ExpressiveOverlayInject
>

function spawnRipple(target: HTMLElement, clientX: number, clientY: number): void {
  const rect = target.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return
  const maxDim = Math.hypot(
    Math.max(clientX - rect.left, rect.right - clientX),
    Math.max(clientY - rect.top, rect.bottom - clientY)
  )
  const diameter = Math.max(24, maxDim * 2)
  const ripple = document.createElement("span")
  ripple.className = "m3e-ripple-wave"
  ripple.setAttribute("aria-hidden", "true")
  ripple.style.width = `${diameter}px`
  ripple.style.height = `${diameter}px`
  ripple.style.left = `${clientX - rect.left - diameter / 2}px`
  ripple.style.top = `${clientY - rect.top - diameter / 2}px`

  const computedPos = window.getComputedStyle(target).position
  if (computedPos === "static") {
    target.dataset.m3ePosAdjusted = "1"
    target.style.position = "relative"
  }
  if (window.getComputedStyle(target).overflow === "visible") {
    target.dataset.m3eOverflowAdjusted = "1"
    target.style.overflow = "hidden"
  }

  target.appendChild(ripple)
  window.setTimeout(() => ripple.remove(), 560)
}

export function ExpressiveRuntimeOverlay({
  useStore,
  useWallpaperColors,
  haptics,
  activeThemeId,
}: ExpressiveOverlayProps) {
  const seedHex = useStore((s) => s.seedHex)
  const variant = useStore((s) => s.variant)
  const contrast = useStore((s) => s.contrast)
  const followSystemWallpaper = useStore((s) => s.followSystemWallpaper)
  const hapticsEnabled = useStore((s) => s.hapticsEnabled)
  const rippleEnabled = useStore((s) => s.rippleEnabled)
  const wallpaperColors = useWallpaperColors()
  const { toasts } = useSonner()
  const seenToastsRef = useRef<Set<string | number>>(new Set())

  const effectiveSeed =
    followSystemWallpaper && wallpaperColors?.supported && wallpaperColors.seed
      ? wallpaperColors.seed
      : seedHex

  // Live colors preview locally; only the selected theme can recolor the app.
  useEffect(() => {
    const css = buildM3DynamicPaletteCss(
      { seedHex: effectiveSeed, variant, contrast },
      activeThemeId
    )
    let styleEl = document.querySelector<HTMLStyleElement>("style[data-m3e-dynamic-palette]")
    if (!styleEl) {
      styleEl = document.createElement("style")
      styleEl.dataset.m3eDynamicPalette = "1"
      document.head.appendChild(styleEl)
    }
    styleEl.textContent = css
    return () => {
      styleEl?.remove()
    }
  }, [effectiveSeed, variant, contrast, activeThemeId])

  // 2. Global MD3 Pointer-Origin Ripple & Semantic Haptics on interactive controls
  useEffect(() => {
    if (!rippleEnabled && !hapticsEnabled) return

    const reducedMotion = () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return
      const origin = event.target
      if (!(origin instanceof Element)) return

      const interactive = origin.closest(
        "[data-m3e-ripple], [data-slot='button'], [data-slot='tabs-trigger'], [data-slot='sidebar-menu-button'], [data-slot='dropdown-menu-item'], [role='switch'], [role='checkbox'], [role='radio'], nav[aria-label='Primary'] a"
      )
      if (
        !(interactive instanceof HTMLElement) ||
        interactive.hasAttribute("disabled") ||
        interactive.getAttribute("aria-disabled") === "true"
      ) {
        return
      }

      if (rippleEnabled && !reducedMotion()) {
        spawnRipple(interactive, event.clientX, event.clientY)
      }

      if (!hapticsEnabled) return
      // Avoid double-triggering components that already call haptics explicitly via React handlers
      if (interactive.hasAttribute("data-m3e-ripple")) return

      const role = interactive.getAttribute("role")
      if (role === "switch" || role === "checkbox") {
        const checked = interactive.getAttribute("aria-checked") === "true"
        void haptics.perform(checked ? "toggleOff" : "toggleOn")
      } else if (
        role === "tab" ||
        role === "radio" ||
        interactive.matches("[data-slot='tabs-trigger'], [data-slot='sidebar-menu-button'], nav[aria-label='Primary'] a")
      ) {
        void haptics.perform("segmentTick")
      } else {
        void haptics.perform("tap")
      }
    }

    document.addEventListener("pointerdown", onPointerDown, true)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true)
    }
  }, [rippleEnabled, hapticsEnabled, haptics])

  // 3. Toast Outcome Haptics (CONFIRM / REJECT)
  useEffect(() => {
    const initial = toast.getToasts().filter((item): item is ToastT => "id" in item)
    for (const item of initial) {
      seenToastsRef.current.add(item.id)
    }
  }, [])

  useEffect(() => {
    if (!hapticsEnabled) return
    for (const item of toasts) {
      if (!("id" in item) || seenToastsRef.current.has(item.id)) continue
      seenToastsRef.current.add(item.id)
      if (item.type === "success") {
        void haptics.perform("confirm")
      } else if (item.type === "error") {
        void haptics.perform("reject")
      }
    }
  }, [toasts, hapticsEnabled, haptics])

  return null
}
