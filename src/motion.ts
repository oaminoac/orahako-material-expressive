import type { Transition } from "motion/react"

export type M3MotionSchemeName = "expressive" | "standard"

export type M3MotionTokenKey =
  | "fastSpatial"
  | "defaultSpatial"
  | "slowSpatial"
  | "fastEffects"
  | "defaultEffects"
  | "slowEffects"

export interface M3SpringConstants {
  readonly dampingRatio: number
  readonly stiffness: number
  /** Equivalent Motion damping coefficient for mass = 1: c = 2 * zeta * sqrt(k). */
  readonly damping: number
  readonly mass: number
}

function springSpec(dampingRatio: number, stiffness: number): M3SpringConstants {
  return {
    dampingRatio,
    stiffness,
    damping: Number((2 * dampingRatio * Math.sqrt(stiffness)).toFixed(2)),
    mass: 1,
  }
}

/**
 * Exact spring physics constants from AndroidX Compose Material 3:
 * - ExpressiveMotionTokens.kt
 * - StandardMotionTokens.kt
 */
export const M3_MOTION_SCHEMES: Readonly<
  Record<M3MotionSchemeName, Readonly<Record<M3MotionTokenKey, M3SpringConstants>>>
> = {
  expressive: {
    fastSpatial: springSpec(0.6, 800),
    defaultSpatial: springSpec(0.8, 380),
    slowSpatial: springSpec(0.8, 200),
    fastEffects: springSpec(1.0, 3800),
    defaultEffects: springSpec(1.0, 1600),
    slowEffects: springSpec(1.0, 800),
  },
  standard: {
    fastSpatial: springSpec(0.9, 1400),
    defaultSpatial: springSpec(0.9, 700),
    slowSpatial: springSpec(0.9, 300),
    fastEffects: springSpec(1.0, 3800),
    defaultEffects: springSpec(1.0, 1600),
    slowEffects: springSpec(1.0, 800),
  },
} as const

export function m3Spring(
  scheme: M3MotionSchemeName,
  token: M3MotionTokenKey
): Transition {
  const spec = M3_MOTION_SCHEMES[scheme][token]
  return {
    type: "spring",
    stiffness: spec.stiffness,
    damping: spec.damping,
    mass: spec.mass,
  }
}

/**
 * Exact Compose LoadingIndicator morph spring (dampingRatio 0.6, stiffness 200).
 */
export const M3_LOADING_MORPH_SPRING: Transition = {
  type: "spring",
  stiffness: 200,
  damping: Number((2 * 0.6 * Math.sqrt(200)).toFixed(2)),
  mass: 1,
}

/**
 * Shape corner scale matching AndroidX ShapeTokens.kt.
 */
export const M3_SHAPE_CORNERS = {
  none: 0,
  extraSmall: 4,
  small: 8,
  medium: 12,
  large: 16,
  largeIncreased: 20,
  extraLarge: 28,
  extraLargeIncreased: 32,
  extraExtraLarge: 48,
  full: 9999,
} as const

/**
 * State layer opacities matching AndroidX StateTokens.kt.
 */
export const M3_STATE_OPACITIES = {
  hover: 0.08,
  focus: 0.1,
  pressed: 0.1,
  dragged: 0.16,
} as const
