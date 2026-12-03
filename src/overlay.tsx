import { useEffect, useRef } from "react"
import { toast, useSonner, type ToastT } from "sonner"
import type { DerivedComponentProps } from "@orahako/sdk"
import { buildM3DynamicPaletteCss } from "./color-engine"
import type { ExpressiveHapticsController } from "./haptics"
import { bindPressRipple, feedbackControl } from "./press-ripple"
import type { ExpressiveStoreInstance } from "./store"

export interface ExpressiveOverlayInject {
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

export function ExpressiveRuntimeOverlay({
  useStore,
  haptics,
  activeThemeId,
}: ExpressiveOverlayProps) {
  const seedHex = useStore((s) => s.seedHex)
  const variant = useStore((s) => s.variant)
  const contrast = useStore((s) => s.contrast)
  const hapticsEnabled = useStore((s) => s.hapticsEnabled)
  const rippleEnabled = useStore((s) => s.rippleEnabled)
  const { toasts } = useSonner()
  const seenToastsRef = useRef<Set<string | number>>(new Set())

  // Live colors preview locally; only the selected theme can recolor the app.
  useEffect(() => {
    const css = buildM3DynamicPaletteCss(
      { seedHex, variant, contrast },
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
  }, [seedHex, variant, contrast, activeThemeId])

  useEffect(() => {
    if (rippleEnabled) return bindPressRipple()
  }, [rippleEnabled])

  useEffect(() => {
    if (!hapticsEnabled || !haptics.isAvailable()) return
    const onClick = (event: MouseEvent) => {
      const control = feedbackControl(event)
      // Plugin controls and host selection primitives already own their haptics.
      if (control?.matches("[data-slot='button']:not([data-m3e-ripple])")) {
        void haptics.perform("tap")
      }
    }
    document.addEventListener("click", onClick)
    return () => document.removeEventListener("click", onClick)
  }, [hapticsEnabled, haptics])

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
