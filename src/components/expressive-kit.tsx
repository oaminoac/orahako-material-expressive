import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react"
import { AnimatePresence, motion, useAnimationFrame, useReducedMotion } from "motion/react"
import { Check, ChevronDown, Plus, Search, X } from "lucide-react"
import type { NativeHapticEffect, NativeHapticPreset } from "../haptics"
import { m3Spring, M3_LOADING_MORPH_SPRING, M3_SHAPE_CORNERS, type M3MotionSchemeName } from "../motion"
import {
  DEFAULT_LOADING_SHAPES,
  getMaterialShapePath,
  morphMaterialShapes,
  type MaterialShapeName,
} from "../shapes"

export interface ExpressiveHapticHooks {
  readonly perform?: (effect: NativeHapticEffect) => void
  readonly compose?: (preset: NativeHapticPreset) => void
}

// ============================================================================
// 1. MaterialShapeMorph — 35 形状矢量实时无缝形变组件
// ============================================================================

export interface MaterialShapeMorphProps {
  readonly shape: MaterialShapeName
  readonly size?: number
  readonly className?: string
  readonly fill?: string
  readonly stroke?: string
  readonly strokeWidth?: number
  readonly rotateDeg?: number
  readonly motionScheme?: M3MotionSchemeName
  readonly children?: ReactNode
}

export function MaterialShapeMorph({
  shape,
  size = 64,
  className,
  fill = "var(--md-sys-color-primary-container)",
  stroke,
  strokeWidth = 0,
  rotateDeg = 0,
  motionScheme = "expressive",
  children,
}: MaterialShapeMorphProps) {
  const prefersReduced = useReducedMotion()
  const path = getMaterialShapePath(shape)
  const transition = prefersReduced ? { duration: 0 } : m3Spring(motionScheme, "defaultSpatial")

  return (
    <motion.div
      className={className}
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
      }}
      initial={false}
      animate={{ rotate: prefersReduced ? 0 : rotateDeg }}
      transition={transition}
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        aria-hidden="true"
        style={{ display: "block", overflow: "visible" }}
      >
        <motion.path
          initial={false}
          animate={{ d: path }}
          transition={transition}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      </svg>
      {children ? (
        <span
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          {children}
        </span>
      ) : null}
    </motion.div>
  )
}

// ============================================================================
// 2. ExpressiveLoadingIndicator — Compose 1.5 同款 650ms 形变 + 4666ms 旋转
// ============================================================================

export interface ExpressiveLoadingIndicatorProps {
  readonly size?: number
  readonly contained?: boolean
  readonly shapes?: readonly MaterialShapeName[]
  readonly label?: string
}

export function ExpressiveLoadingIndicator({
  size = 48,
  contained = true,
  shapes = DEFAULT_LOADING_SHAPES,
  label = "Loading",
}: ExpressiveLoadingIndicatorProps) {
  const prefersReduced = useReducedMotion()
  const [step, setStep] = useState(0)
  const [pathD, setPathD] = useState(() => getMaterialShapePath(shapes[0] ?? "SoftBurst"))
  const [rotation, setRotation] = useState(0)
  const originRef = useRef(0)

  useEffect(() => {
    if (prefersReduced || shapes.length < 2) return
    const timer = window.setInterval(() => {
      setStep((prev) => (prev + 1) % shapes.length)
    }, 650)
    return () => window.clearInterval(timer)
  }, [prefersReduced, shapes.length])

  useAnimationFrame((time) => {
    if (prefersReduced || shapes.length < 2) return
    if (originRef.current === 0) originRef.current = time
    const elapsed = time - originRef.current
    const cyclePos = (elapsed % (shapes.length * 650)) / 650
    const idx = Math.floor(cyclePos) % shapes.length
    const nextIdx = (idx + 1) % shapes.length
    const local = cyclePos - Math.floor(cyclePos)
    const morphPhase = Math.min(1, local / 0.62)
    const eased =
      morphPhase >= 1
        ? 1
        : 1 - Math.exp(-5.2 * morphPhase) * Math.cos(Math.PI * 1.4 * morphPhase)
    setPathD(morphMaterialShapes(shapes[idx], shapes[nextIdx], Math.max(0, Math.min(1, eased))))
    setRotation(((elapsed % 4666) / 4666) * 360)
  })

  const innerSize = contained ? Math.round(size * 0.72) : size

  return (
    <motion.div
      role="progressbar"
      aria-label={label}
      data-step={step}
      transition={M3_LOADING_MORPH_SPRING}
      style={{
        width: size,
        height: size,
        borderRadius: 9999,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        background: contained ? "var(--md-sys-color-primary-container)" : "transparent",
        color: contained
          ? "var(--md-sys-color-on-primary-container)"
          : "var(--md-sys-color-primary)",
      }}
    >
      <svg
        viewBox="0 0 100 100"
        width={innerSize}
        height={innerSize}
        style={{
          transform: `rotate(${rotation.toFixed(1)}deg)`,
          willChange: "transform",
        }}
      >
        <path d={pathD} fill="currentColor" />
      </svg>
    </motion.div>
  )
}

// ============================================================================
// 3. WavyProgressIndicator — 线性 & 环形波浪进度条（动态相位流动 + 两端振幅衰减）
// ============================================================================

export interface LinearWavyProgressProps {
  readonly value: number // 0..1
  readonly width?: number
  readonly height?: number
  readonly amplitude?: number
  readonly wavelength?: number
  readonly thick?: boolean
  readonly label?: string
}

export function LinearWavyProgress({
  value,
  width = 280,
  height = 14,
  amplitude = 3.2,
  wavelength = 24,
  thick = false,
  label = "Progress",
}: LinearWavyProgressProps) {
  const prefersReduced = useReducedMotion()
  const clamped = Math.max(0, Math.min(1, value))
  const [phase, setPhase] = useState(0)

  useAnimationFrame((time) => {
    if (prefersReduced || clamped <= 0.01 || clamped >= 0.995) return
    // Wave speed = 1 wavelength per second, matching AndroidX LinearWavyProgressModifiers.kt
    setPhase((time / 1000) * Math.PI * 2)
  })

  const strokeWidth = thick ? 7 : 4
  const midY = height / 2
  const activeEnd = Math.max(strokeWidth, clamped * (width - 8))
  // Amplitude ramp matches WavyProgressIndicator.kt (ramps down near 0..0.1 and 0.95..1)
  const ramp =
    clamped < 0.1
      ? clamped / 0.1
      : clamped > 0.95
        ? Math.max(0, (1 - clamped) / 0.05)
        : 1
  const effAmp = prefersReduced ? 0 : amplitude * ramp

  const samples = Math.max(12, Math.round(activeEnd / 2.5))
  const waveParts: string[] = []
  for (let i = 0; i <= samples; i += 1) {
    const x = 4 + (i / samples) * (activeEnd - 4)
    const y = midY + Math.sin((x / wavelength) * Math.PI * 2 - phase) * effAmp
    waveParts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(2)}`)
  }
  const trackStart = Math.min(width - 4, activeEnd + 6)

  return (
    <svg
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(clamped * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: "100%", maxWidth: width, height, display: "block", overflow: "visible" }}
    >
      {trackStart < width - 6 ? (
        <line
          x1={trackStart}
          y1={midY}
          x2={width - 4}
          y2={midY}
          stroke="var(--md-sys-color-secondary-container)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      ) : null}
      {clamped < 0.99 ? (
        <circle
          cx={width - 4}
          cy={midY}
          r={strokeWidth / 2}
          fill="var(--md-sys-color-primary)"
        />
      ) : null}
      <path
        d={waveParts.join(" ")}
        fill="none"
        stroke="var(--md-sys-color-primary)"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export interface CircularWavyProgressProps {
  readonly value: number // 0..1
  readonly size?: number
  readonly thick?: boolean
  readonly label?: string
}

export function CircularWavyProgress({
  value,
  size = 56,
  thick = false,
  label = "Circular progress",
}: CircularWavyProgressProps) {
  const prefersReduced = useReducedMotion()
  const clamped = Math.max(0, Math.min(1, value))
  const [phase, setPhase] = useState(0)

  useAnimationFrame((time) => {
    if (prefersReduced || clamped <= 0.01 || clamped >= 0.995) return
    setPhase((time / 1200) * Math.PI * 2)
  })

  const strokeWidth = thick ? 6 : 4
  const center = size / 2
  const baseRadius = size / 2 - strokeWidth - 2.5
  const ramp = clamped < 0.1 ? clamped / 0.1 : clamped > 0.95 ? (1 - clamped) / 0.05 : 1
  const amp = prefersReduced ? 0 : 1.7 * ramp
  const waves = 10

  const sweep = Math.max(0.02, clamped) * Math.PI * 2
  const steps = Math.max(16, Math.round(96 * clamped))
  const activePts: string[] = []
  for (let i = 0; i <= steps; i += 1) {
    const theta = -Math.PI / 2 + (i / steps) * sweep
    const r = baseRadius + Math.sin(theta * waves - phase) * amp
    const x = center + Math.cos(theta) * r
    const y = center + Math.sin(theta) * r
    activePts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`)
  }

  return (
    <svg
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(clamped * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{ display: "block" }}
    >
      <circle
        cx={center}
        cy={center}
        r={baseRadius}
        fill="none"
        stroke="var(--md-sys-color-secondary-container)"
        strokeWidth={strokeWidth}
        opacity={0.7}
      />
      <path
        d={activePts.join(" ")}
        fill="none"
        stroke="var(--md-sys-color-primary)"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// ============================================================================
// 4. ExpressiveButton — 5 尺寸 × 5 样式 × Round/Square × 按压圆角形变 + 触觉
// ============================================================================

export type ExpressiveButtonVariant = "filled" | "tonal" | "elevated" | "outlined" | "text"
export type ExpressiveButtonSize = "xs" | "sm" | "md" | "lg" | "xl"
export type ExpressiveButtonShape = "round" | "square"

const BUTTON_METRICS: Record<
  ExpressiveButtonSize,
  { height: number; px: number; fontSize: number; restSquareRadius: number; pressedRadius: number }
> = {
  xs: { height: 32, px: 12, fontSize: 13, restSquareRadius: 12, pressedRadius: 8 },
  sm: { height: 40, px: 16, fontSize: 14, restSquareRadius: 12, pressedRadius: 8 },
  md: { height: 56, px: 24, fontSize: 16, restSquareRadius: 16, pressedRadius: 12 },
  lg: { height: 72, px: 32, fontSize: 20, restSquareRadius: 24, pressedRadius: 16 },
  xl: { height: 96, px: 40, fontSize: 24, restSquareRadius: 28, pressedRadius: 16 },
}

export interface ExpressiveButtonProps {
  readonly children: ReactNode
  readonly icon?: ReactNode
  readonly variant?: ExpressiveButtonVariant
  readonly size?: ExpressiveButtonSize
  readonly shape?: ExpressiveButtonShape
  readonly selected?: boolean
  readonly disabled?: boolean
  readonly motionScheme?: M3MotionSchemeName
  readonly haptics?: ExpressiveHapticHooks
  readonly hapticEffect?: NativeHapticEffect
  readonly onClick?: (event: MouseEvent<HTMLButtonElement>) => void
  readonly className?: string
  readonly style?: CSSProperties
  readonly ariaLabel?: string
}

export function ExpressiveButton({
  children,
  icon,
  variant = "filled",
  size = "sm",
  shape = "round",
  selected = false,
  disabled = false,
  motionScheme = "expressive",
  haptics,
  hapticEffect = "tap",
  onClick,
  className,
  style,
  ariaLabel,
}: ExpressiveButtonProps) {
  const [pressed, setPressed] = useState(false)
  const metrics = BUTTON_METRICS[size]
  const restRadius = selected
    ? shape === "round"
      ? metrics.restSquareRadius
      : 999
    : shape === "round"
      ? 999
      : metrics.restSquareRadius
  const targetRadius = pressed ? metrics.pressedRadius : restRadius

  const colors: CSSProperties =
    variant === "filled"
      ? {
          background: selected
            ? "var(--md-sys-color-tertiary)"
            : "var(--md-sys-color-primary)",
          color: selected
            ? "var(--md-sys-color-on-tertiary)"
            : "var(--md-sys-color-on-primary)",
          border: "none",
        }
      : variant === "tonal"
        ? {
            background: selected
              ? "var(--md-sys-color-secondary)"
              : "var(--md-sys-color-secondary-container)",
            color: selected
              ? "var(--md-sys-color-on-secondary)"
              : "var(--md-sys-color-on-secondary-container)",
            border: "none",
          }
        : variant === "elevated"
          ? {
              background: "var(--md-sys-color-surface-container-low)",
              color: "var(--md-sys-color-primary)",
              border: "1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 50%, transparent)",
              boxShadow: "0 2px 6px rgba(0, 0, 0, 0.14)",
            }
          : variant === "outlined"
            ? {
                background: selected ? "var(--md-sys-color-inverse-surface)" : "transparent",
                color: selected
                  ? "var(--md-sys-color-inverse-on-surface)"
                  : "var(--md-sys-color-on-surface-variant)",
                border: selected ? "1px solid transparent" : "1px solid var(--md-sys-color-outline-variant)",
              }
            : {
                background: "transparent",
                color: "var(--md-sys-color-primary)",
                border: "none",
              }

  return (
    <motion.button
      type="button"
      disabled={disabled}
      aria-label={ariaLabel}
      aria-pressed={selected || undefined}
      data-m3e-ripple=""
      className={className}
      onPointerDown={() => {
        if (disabled) return
        setPressed(true)
        haptics?.perform?.(hapticEffect)
      }}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onClick={onClick}
      animate={{
        borderRadius: targetRadius,
        scale: pressed ? 0.97 : 1,
      }}
      transition={m3Spring(motionScheme, "fastSpatial")}
      style={{
        position: "relative",
        overflow: "hidden",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        minHeight: metrics.height,
        maxWidth: "100%",
        paddingBlock: 6,
        paddingInline: metrics.px,
        fontSize: metrics.fontSize,
        fontWeight: 600,
        letterSpacing: "0.01em",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.38 : 1,
        userSelect: "none",
        ...colors,
        ...style,
      }}
    >
      {icon ? <span style={{ display: "inline-flex", flexShrink: 0 }}>{icon}</span> : null}
      <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{children}</span>
    </motion.button>
  )
}

// ============================================================================
// 5. ConnectedButtonGroup — 按下膨胀 15% + 邻居压缩 + 选中态圆角变全圆
// ============================================================================

export interface ConnectedButtonOption<T extends string = string> {
  readonly value: T
  readonly label: string
  readonly icon?: ReactNode
}

export interface ConnectedButtonGroupProps<T extends string = string> {
  readonly options: readonly ConnectedButtonOption<T>[]
  readonly value: T
  readonly onChange: (value: T) => void
  readonly motionScheme?: M3MotionSchemeName
  readonly haptics?: ExpressiveHapticHooks
  readonly size?: "sm" | "md"
  readonly wrap?: boolean
}

export function ConnectedButtonGroup<T extends string = string>({
  options,
  value,
  onChange,
  motionScheme = "expressive",
  haptics,
  size = "sm",
  wrap = false,
}: ConnectedButtonGroupProps<T>) {
  const [pressedIdx, setPressedIdx] = useState<number | null>(null)
  const height = size === "md" ? 48 : 40

  return (
    <div
      role="radiogroup"
      className="m3e-connected-group"
      data-wrap={wrap || undefined}
    >
      {options.map((opt, idx) => {
        const isSelected = opt.value === value
        const isPressed = pressedIdx === idx
        const isNeighborPressed = pressedIdx !== null && Math.abs(pressedIdx - idx) === 1

        // ButtonGroupDefaults.ExpandedRatio = 0.15
        const flexGrow = wrap ? 0 : isPressed ? 1.15 : isNeighborPressed ? 0.925 : 1

        return (
          <motion.button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            data-m3e-ripple=""
            onPointerDown={() => setPressedIdx(idx)}
            onPointerUp={() => setPressedIdx(null)}
            onPointerLeave={() => setPressedIdx(null)}
            onPointerCancel={() => setPressedIdx(null)}
            onClick={() => {
              if (!isSelected) {
                haptics?.perform?.("segmentTick")
                onChange(opt.value)
              }
            }}
            animate={{ flexGrow }}
            transition={m3Spring(motionScheme, "fastSpatial")}
            style={{
              position: "relative",
              overflow: "hidden",
              flexShrink: 0,
              minHeight: height,
              maxWidth: wrap ? "100%" : undefined,
              paddingBlock: 6,
              paddingInline: size === "md" ? 18 : 14,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              border: "none",
              cursor: "pointer",
              fontSize: "0.875rem",
              fontWeight: isSelected ? 700 : 500,
              whiteSpace: wrap ? "normal" : "nowrap",
              background: isSelected
                ? "var(--md-sys-color-primary)"
                : "var(--md-sys-color-surface-container-highest)",
              color: isSelected
                ? "var(--md-sys-color-on-primary)"
                : "var(--md-sys-color-on-surface-variant)",
            }}
          >
            {isSelected || opt.icon ? (
              <span style={{ display: "inline-flex", flexShrink: 0 }}>
                {isSelected ? <Check size={15} strokeWidth={2.6} /> : opt.icon}
              </span>
            ) : null}
            <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{opt.label}</span>
          </motion.button>
        )
      })}
    </div>
  )
}

// ============================================================================
// 6. SplitButton — 主操作 + 右侧 180° 旋转展开下拉菜单（内圆角形变）
// ============================================================================

export interface SplitButtonAction {
  readonly id: string
  readonly label: string
  readonly description?: string
  readonly icon?: ReactNode
  readonly onSelect: () => void
}

export interface SplitButtonProps {
  readonly label: string
  readonly icon?: ReactNode
  readonly onPrimaryClick: () => void
  readonly menuActions: readonly SplitButtonAction[]
  readonly motionScheme?: M3MotionSchemeName
  readonly haptics?: ExpressiveHapticHooks
}

export function SplitButton({
  label,
  icon,
  onPrimaryClick,
  menuActions,
  motionScheme = "expressive",
  haptics,
}: SplitButtonProps) {
  const [open, setOpen] = useState(false)
  const [leadingPressed, setLeadingPressed] = useState(false)
  const [trailingPressed, setTrailingPressed] = useState(false)

  return (
    <div style={{ position: "relative", display: "inline-flex", alignItems: "center", gap: 2 }}>
      <motion.button
        type="button"
        data-m3e-ripple=""
        onPointerDown={() => {
          setLeadingPressed(true)
          haptics?.perform?.("tap")
        }}
        onPointerUp={() => setLeadingPressed(false)}
        onPointerLeave={() => setLeadingPressed(false)}
        onClick={onPrimaryClick}
        animate={{
          borderTopLeftRadius: 999,
          borderBottomLeftRadius: 999,
          borderTopRightRadius: leadingPressed ? 4 : 6,
          borderBottomRightRadius: leadingPressed ? 4 : 6,
        }}
        transition={m3Spring(motionScheme, "fastSpatial")}
        style={{
          position: "relative",
          overflow: "hidden",
          height: 44,
          paddingInline: 18,
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          border: "none",
          cursor: "pointer",
          fontSize: 14,
          fontWeight: 600,
          background: "var(--md-sys-color-primary)",
          color: "var(--md-sys-color-on-primary)",
        }}
      >
        {icon}
        <span>{label}</span>
      </motion.button>

      <motion.button
        type="button"
        aria-expanded={open}
        aria-label="More options"
        data-m3e-ripple=""
        onPointerDown={() => {
          setTrailingPressed(true)
          haptics?.perform?.(open ? "toggleOff" : "toggleOn")
        }}
        onPointerUp={() => setTrailingPressed(false)}
        onPointerLeave={() => setTrailingPressed(false)}
        onClick={() => setOpen((v) => !v)}
        animate={{
          borderRadius: open ? 999 : undefined,
          borderTopLeftRadius: open ? 999 : trailingPressed ? 4 : 6,
          borderBottomLeftRadius: open ? 999 : trailingPressed ? 4 : 6,
          borderTopRightRadius: 999,
          borderBottomRightRadius: 999,
        }}
        transition={m3Spring(motionScheme, "fastSpatial")}
        style={{
          position: "relative",
          overflow: "hidden",
          width: 44,
          height: 44,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          border: "none",
          cursor: "pointer",
          background: "var(--md-sys-color-primary)",
          color: "var(--md-sys-color-on-primary)",
        }}
      >
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={m3Spring(motionScheme, "defaultSpatial")}
          style={{ display: "inline-flex" }}
        >
          <ChevronDown size={18} />
        </motion.span>
      </motion.button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: -4 }}
            transition={m3Spring(motionScheme, "fastSpatial")}
            style={{
              position: "absolute",
              top: "calc(100% + 8px)",
              right: 0,
              minWidth: 210,
              zIndex: 50,
              padding: 6,
              borderRadius: 20,
              background: "var(--md-sys-color-surface-container-high)",
              color: "var(--md-sys-color-on-surface)",
              boxShadow: "0 10px 28px rgba(0, 0, 0, 0.2)",
              border: "1px solid var(--md-sys-color-outline-variant)",
              display: "flex",
              flexDirection: "column",
              gap: 3,
              transformOrigin: "top right",
            }}
          >
            {menuActions.map((action) => (
              <button
                key={action.id}
                type="button"
                data-m3e-ripple=""
                onClick={() => {
                  haptics?.perform?.("segmentTick")
                  setOpen(false)
                  action.onSelect()
                }}
                style={{
                  position: "relative",
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 12px",
                  borderRadius: 12,
                  border: "none",
                  background: "transparent",
                  color: "inherit",
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                {action.icon}
                <span style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600 }}>{action.label}</span>
                  {action.description ? (
                    <span
                      style={{
                        fontSize: 11.5,
                        color: "var(--md-sys-color-on-surface-variant)",
                      }}
                    >
                      {action.description}
                    </span>
                  ) : null}
                </span>
              </button>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

// ============================================================================
// 7. ExpandableFabMenu — FAB 形变为关闭圆钮 + 交错弹出胶囊菜单
// ============================================================================

export interface FabMenuItem {
  readonly id: string
  readonly label: string
  readonly icon: ReactNode
  readonly onClick: () => void
}

export interface ExpandableFabMenuProps {
  readonly items: readonly FabMenuItem[]
  readonly motionScheme?: M3MotionSchemeName
  readonly haptics?: ExpressiveHapticHooks
  readonly label?: string
}

export function ExpandableFabMenu({
  items,
  motionScheme = "expressive",
  haptics,
  label = "Quick actions",
}: ExpandableFabMenuProps) {
  const [open, setOpen] = useState(false)

  return (
    <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "flex-end", gap: 10 }}>
      <AnimatePresence>
        {open ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
            {items.map((item, idx) => (
              <motion.button
                key={item.id}
                type="button"
                data-m3e-ripple=""
                initial={{ opacity: 0, scale: 0.72, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.8, y: 10 }}
                transition={{
                  ...m3Spring(motionScheme, "fastSpatial"),
                  delay: (items.length - 1 - idx) * 0.035,
                }}
                onClick={() => {
                  haptics?.perform?.("confirm")
                  setOpen(false)
                  item.onClick()
                }}
                style={{
                  position: "relative",
                  overflow: "hidden",
                  height: 48,
                  paddingInline: 20,
                  borderRadius: 999,
                  border: "none",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 10,
                  fontSize: 14,
                  fontWeight: 600,
                  background: "var(--md-sys-color-tertiary-container)",
                  color: "var(--md-sys-color-on-tertiary-container)",
                  boxShadow: "0 4px 14px rgba(0, 0, 0, 0.16)",
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </motion.button>
            ))}
          </div>
        ) : null}
      </AnimatePresence>

      <motion.button
        type="button"
        aria-label={label}
        aria-expanded={open}
        data-m3e-ripple=""
        onClick={() => {
          const next = !open
          haptics?.compose?.(next ? "expand" : "springBounce")
          setOpen(next)
        }}
        animate={{
          borderRadius: open ? 999 : 20,
          width: open ? 56 : 64,
          height: open ? 56 : 64,
        }}
        whileTap={{ scale: 0.92 }}
        transition={m3Spring(motionScheme, "fastSpatial")}
        style={{
          position: "relative",
          overflow: "hidden",
          border: "none",
          cursor: "pointer",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          background: open
            ? "var(--md-sys-color-primary)"
            : "var(--md-sys-color-primary-container)",
          color: open
            ? "var(--md-sys-color-on-primary)"
            : "var(--md-sys-color-on-primary-container)",
          boxShadow: "0 6px 20px rgba(0, 0, 0, 0.2)",
        }}
      >
        <motion.span
          animate={{ rotate: open ? 45 : 0 }}
          transition={m3Spring(motionScheme, "fastSpatial")}
          style={{ display: "inline-flex" }}
        >
          <Plus size={26} />
        </motion.span>
      </motion.button>
    </div>
  )
}

// ============================================================================
// 8. FloatingToolbar — Standard / Vibrant 双色套悬浮胶囊工具栏
// ============================================================================

export interface FloatingToolbarAction {
  readonly id: string
  readonly label: string
  readonly icon: ReactNode
  readonly active?: boolean
  readonly onClick: () => void
}

export interface FloatingToolbarProps {
  readonly actions: readonly FloatingToolbarAction[]
  readonly vibrant?: boolean
  readonly motionScheme?: M3MotionSchemeName
  readonly haptics?: ExpressiveHapticHooks
}

export function FloatingToolbar({
  actions,
  vibrant = false,
  motionScheme = "expressive",
  haptics,
}: FloatingToolbarProps) {
  return (
    <motion.div
      layout
      transition={m3Spring(motionScheme, "fastSpatial")}
      style={{
        display: "inline-flex",
        flexWrap: "wrap",
        maxWidth: "100%",
        alignItems: "center",
        gap: 4,
        minHeight: 64,
        padding: 8,
        borderRadius: 999,
        background: vibrant
          ? "var(--md-sys-color-primary-container)"
          : "var(--md-sys-color-surface-container-high)",
        color: vibrant
          ? "var(--md-sys-color-on-primary-container)"
          : "var(--md-sys-color-on-surface)",
        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.18)",
        border: "1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 55%, transparent)",
      }}
    >
      {actions.map((action) => (
        <motion.button
          key={action.id}
          type="button"
          title={action.label}
          aria-label={action.label}
          aria-pressed={action.active}
          data-m3e-ripple=""
          whileTap={{ scale: 0.92 }}
          transition={m3Spring(motionScheme, "fastSpatial")}
          onClick={() => {
            haptics?.perform?.("segmentTick")
            action.onClick()
          }}
          style={{
            position: "relative",
            overflow: "hidden",
            minHeight: 48,
            maxWidth: "100%",
            paddingBlock: 6,
            minWidth: 48,
            paddingInline: action.active ? 16 : 12,
            borderRadius: 999,
            border: "none",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            fontSize: 13.5,
            fontWeight: 600,
            background: action.active
              ? vibrant
                ? "var(--md-sys-color-primary)"
                : "var(--md-sys-color-secondary-container)"
              : "transparent",
            color: action.active
              ? vibrant
                ? "var(--md-sys-color-on-primary)"
                : "var(--md-sys-color-on-secondary-container)"
              : "inherit",
          }}
        >
          {action.icon}
          {action.active ? <span>{action.label}</span> : null}
        </motion.button>
      ))}
    </motion.div>
  )
}

// ============================================================================
// 9. ExpressiveSegmentedList — Gmail / Pixel Android 16 分组独立圆角列表
// ============================================================================

export interface ExpressiveListRow {
  readonly id: string
  readonly title: string
  readonly supporting?: string
  readonly overline?: string
  readonly leading?: ReactNode
  readonly trailing?: ReactNode
  readonly selected?: boolean
  readonly onClick?: () => void
}

export interface ExpressiveSegmentedListProps {
  readonly header?: string
  readonly items: readonly ExpressiveListRow[]
  readonly motionScheme?: M3MotionSchemeName
  readonly haptics?: ExpressiveHapticHooks
}

export function ExpressiveSegmentedList({
  header,
  items,
  motionScheme = "expressive",
  haptics,
}: ExpressiveSegmentedListProps) {
  const [pressedId, setPressedId] = useState<string | null>(null)

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {header ? (
        <div
          style={{
            paddingInline: 16,
            fontSize: "0.875rem",
            fontWeight: 500,
            color: "var(--md-sys-color-on-surface-variant)",
          }}
        >
          {header}
        </div>
      ) : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {items.map((item, idx) => {
          const isFirst = idx === 0
          const isLast = idx === items.length - 1
          const isPressed = pressedId === item.id
          const isSelected = item.selected === true
          const { large: outerCorner, extraSmall: innerCorner } = M3_SHAPE_CORNERS
          const topRadius = isFirst || isPressed || isSelected ? outerCorner : innerCorner
          const bottomRadius = isLast || isPressed || isSelected ? outerCorner : innerCorner
          const interactive = typeof item.onClick === "function"

          return (
            <motion.div
              key={item.id}
              role={interactive ? "button" : undefined}
              tabIndex={interactive ? 0 : undefined}
              data-m3e-ripple={interactive ? "" : undefined}
              onPointerDown={() => {
                if (!interactive) return
                setPressedId(item.id)
                haptics?.perform?.("tap")
              }}
              onPointerUp={() => setPressedId(null)}
              onPointerLeave={() => setPressedId(null)}
              onPointerCancel={() => setPressedId(null)}
              onClick={item.onClick}
              onKeyDown={(e) => {
                if (interactive && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault()
                  item.onClick?.()
                }
              }}
              animate={{
                borderTopLeftRadius: topRadius,
                borderTopRightRadius: topRadius,
                borderBottomLeftRadius: bottomRadius,
                borderBottomRightRadius: bottomRadius,
              }}
              transition={m3Spring(motionScheme, "fastSpatial")}
              style={{
                position: "relative",
                overflow: "hidden",
                display: "flex",
                alignItems: "center",
                gap: 14,
                minHeight: item.supporting ? 68 : 56,
                padding: "12px 16px",
                cursor: interactive ? "pointer" : "default",
                background: isSelected
                  ? "var(--md-sys-color-secondary-container)"
                  : "var(--md-sys-color-surface-container)",
                color: isSelected
                  ? "var(--md-sys-color-on-secondary-container)"
                  : "var(--md-sys-color-on-surface)",
              }}
            >
              {item.leading ? <span style={{ display: "inline-flex", flexShrink: 0 }}>{item.leading}</span> : null}
              <div style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
                {item.overline ? (
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      letterSpacing: "0.05em",
                      color: "var(--md-sys-color-on-surface-variant)",
                    }}
                  >
                    {item.overline}
                  </div>
                ) : null}
                <div style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.35 }}>{item.title}</div>
                {item.supporting ? (
                  <div
                    style={{
                      fontSize: 13,
                      lineHeight: 1.4,
                      color: "var(--md-sys-color-on-surface-variant)",
                      marginTop: 2,
                    }}
                  >
                    {item.supporting}
                  </div>
                ) : null}
              </div>
              {item.trailing ? <span style={{ display: "inline-flex", flexShrink: 0 }}>{item.trailing}</span> : null}
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

// ============================================================================
// 10. ExpressiveSearchBar — 胶囊搜索条（点击可展开搜索面板）
// ============================================================================

export interface ExpressiveSearchBarProps {
  readonly value: string
  readonly onChange: (value: string) => void
  readonly placeholder: string
  readonly leadingIcon?: ReactNode
  readonly trailing?: ReactNode
  readonly onFocus?: () => void
  readonly haptics?: ExpressiveHapticHooks
}

export function ExpressiveSearchBar({
  value,
  onChange,
  placeholder,
  leadingIcon,
  trailing,
  onFocus,
  haptics,
}: ExpressiveSearchBarProps) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        height: 48,
        paddingInline: 14,
        borderRadius: 999,
        background: "var(--md-sys-color-surface-container-high)",
        color: "var(--md-sys-color-on-surface)",
        border: "1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 50%, transparent)",
      }}
    >
      <span style={{ color: "var(--md-sys-color-on-surface-variant)", display: "inline-flex" }}>
        {leadingIcon ?? <Search size={18} />}
      </span>
      <input
        type="search"
        value={value}
        onFocus={onFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          flex: 1,
          minWidth: 0,
          border: "none",
          outline: "none",
          background: "transparent",
          color: "inherit",
          fontSize: 14.5,
        }}
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            haptics?.perform?.("tap")
            onChange("")
          }}
          style={{
            border: "none",
            background: "transparent",
            color: "var(--md-sys-color-on-surface-variant)",
            cursor: "pointer",
            display: "inline-flex",
            padding: 4,
            borderRadius: 999,
          }}
        >
          <X size={16} />
        </button>
      ) : null}
      {trailing}
    </div>
  )
}
