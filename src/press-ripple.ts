const GROW_MS = 450
const MIN_PRESS_MS = 225
const TOUCH_DELAY_MS = 150
const FADE_IN_MS = 105
const FADE_OUT_MS = 375
const PRESSED_OPACITY = 0.1

const CONTROLS = "[data-m3e-ripple], [data-slot='button'], [data-slot='tabs-trigger'], [data-slot='toggle-group-item'], [data-slot='sidebar-menu-button'], [data-slot='dropdown-menu-item'], [role='switch'], [role='checkbox'], [role='radio'], nav[aria-label='Primary'] a"

export function feedbackControl(event: Event): HTMLElement | undefined {
  if (!(event.target instanceof Element)) return
  const target = event.target.closest(CONTROLS)
  if (target instanceof HTMLElement && !target.matches(':disabled, [aria-disabled="true"]')) {
    return target
  }
}

interface Ripple {
  readonly remove: () => void
  readonly release: () => void
}

interface PointerPress {
  readonly event: PointerEvent
  readonly target: HTMLElement
  timer?: number
  ripple?: Ripple
}

// Material Web separates expansion from state-layer opacity: a held press stays
// visible, and a quick tap still gets the minimum visible interval.
export function bindPressRipple(): () => void {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')
  const layers = new Map<HTMLElement, Ripple>()
  let active: PointerPress | undefined

  function begin(target: HTMLElement, point?: PointerEvent): Ripple | undefined {
    if (motion.matches || !target.isConnected || target.matches(':disabled, [aria-disabled="true"]')) {
      return
    }
    const { offsetWidth, offsetHeight } = target
    if (!offsetWidth || !offsetHeight) return
    const rect = target.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const scaleX = rect.width / offsetWidth
    const scaleY = rect.height / offsetHeight
    const width = target.clientWidth
    const height = target.clientHeight
    const dx = point ? (point.clientX - rect.left) / scaleX - target.clientLeft - width / 2 : 0
    const dy = point ? (point.clientY - rect.top) / scaleY - target.clientTop - height / 2 : 0
    const diameter = Math.hypot(width, height) + 20
    layers.get(target)?.remove()
    const anchor = getComputedStyle(target).position === "static"
    if (anchor) target.classList.add("m3e-ripple-anchor")

    const clip = document.createElement("span")
    const wave = document.createElement("span")
    clip.className = "m3e-ripple-layer"
    clip.setAttribute("aria-hidden", "true")
    wave.className = "m3e-ripple-wave"
    wave.style.width = wave.style.height = `${diameter}px`
    clip.append(wave)
    target.append(clip)

    const grow = wave.animate([
      { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(0.2)` },
      { transform: "translate(-50%, -50%) scale(1)" },
    ], { duration: GROW_MS, easing: "cubic-bezier(0.2, 0, 0, 1)", fill: "forwards" })
    const fadeIn = wave.animate({ opacity: [0, PRESSED_OPACITY] }, { duration: FADE_IN_MS, fill: "forwards" })
    let fadeOut: Animation | undefined
    const started = performance.now()
    const ripple: Ripple = {
      remove() {
        grow.cancel()
        fadeIn.cancel()
        if (fadeOut) {
          fadeOut.onfinish = null
          fadeOut.cancel()
        }
        clip.remove()
        if (anchor) target.classList.remove("m3e-ripple-anchor")
        layers.delete(target)
      },
      release() {
        fadeOut = wave.animate({ opacity: [PRESSED_OPACITY, 0] }, {
          delay: Math.max(0, MIN_PRESS_MS - (performance.now() - started)),
          duration: FADE_OUT_MS,
          fill: "forwards",
        })
        fadeOut.onfinish = ripple.remove
      },
    }
    layers.set(target, ripple)
    return ripple
  }

  function end(reason: "release" | "leave" | "cancel", event?: PointerEvent) {
    const press = active
    if (!press || (event && press.event.pointerId !== event.pointerId)) return
    active = undefined
    window.clearTimeout(press.timer)
    if (reason === "cancel") {
      press.ripple?.remove()
    } else {
      const ripple = press.ripple ?? (reason === "release" ? begin(press.target, press.event) : undefined)
      ripple?.release()
    }
  }

  const listeners = new AbortController()
  const options = { capture: true, signal: listeners.signal }
  document.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || motion.matches) return
    const target = feedbackControl(event)
    if (!target) return
    end("cancel")
    const press: PointerPress = { target, event }
    active = press
    if (event.pointerType === "touch") {
      press.timer = window.setTimeout(() => { press.ripple = begin(target, event) }, TOUCH_DELAY_MS)
    } else {
      press.ripple = begin(target, event)
    }
  }, options)
  document.addEventListener("pointerup", (event) => end("release", event), options)
  document.addEventListener("pointercancel", (event) => end("cancel", event), options)
  document.addEventListener("pointerout", (event) => {
    if (active && event.pointerType !== "touch" &&
      (!(event.relatedTarget instanceof Node) || !active.target.contains(event.relatedTarget))) {
      end("leave", event)
    }
  }, options)
  document.addEventListener("click", (event) => {
    if (event.detail !== 0) return
    const target = feedbackControl(event)
    if (target) begin(target)?.release()
  }, options)
  window.addEventListener("blur", () => end("cancel"), options)
  return () => {
    listeners.abort()
    end("cancel")
    for (const ripple of layers.values()) ripple.remove()
  }
}
