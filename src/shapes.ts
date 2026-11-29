/**
 * Complete catalog of all 35 Material 3 Expressive MaterialShapes.
 *
 * Every shape is sampled onto the same number of angularly aligned control points
 * around (50, 50) in a 0..100 viewBox and rendered via closed cubic Catmull-Rom
 * splines, enabling seamless morphing between ANY pair of the 35 shapes.
 */

export const MATERIAL_SHAPE_NAMES = [
  "Circle",
  "Square",
  "Slanted",
  "Arch",
  "Fan",
  "Arrow",
  "SemiCircle",
  "Oval",
  "Pill",
  "Triangle",
  "Diamond",
  "ClamShell",
  "Pentagon",
  "Gem",
  "VerySunny",
  "Sunny",
  "Cookie4Sided",
  "Cookie6Sided",
  "Cookie7Sided",
  "Cookie9Sided",
  "Cookie12Sided",
  "Ghostish",
  "Clover4Leaf",
  "Clover8Leaf",
  "Burst",
  "SoftBurst",
  "Boom",
  "SoftBoom",
  "Flower",
  "Puffy",
  "PuffyDiamond",
  "PixelCircle",
  "PixelTriangle",
  "Bun",
  "Heart",
] as const

export type MaterialShapeName = (typeof MATERIAL_SHAPE_NAMES)[number]

export interface ShapePoint {
  readonly x: number
  readonly y: number
}

const SAMPLE_COUNT = 72
const CENTER = 50
const RADIUS = 44

function superellipsePoint(
  theta: number,
  rx: number,
  ry: number,
  exponent: number,
  offsetX = 0,
  offsetY = 0
): ShapePoint {
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  const p = 2 / exponent
  return {
    x: CENTER + offsetX + Math.sign(c) * Math.pow(Math.abs(c), p) * rx,
    y: CENTER + offsetY + Math.sign(s) * Math.pow(Math.abs(s), p) * ry,
  }
}

function regularPolygonRadius(
  theta: number,
  sides: number,
  rounding: number,
  phase = -Math.PI / 2
): number {
  const sector = (2 * Math.PI) / sides
  const angle = ((((theta - phase) % sector) + sector) % sector) - sector / 2
  const sharp = Math.cos(sector / 2) / Math.max(0.25, Math.cos(angle))
  return sharp * (1 - rounding) + rounding
}

function starRadius(
  theta: number,
  points: number,
  innerRatio: number,
  softness: number,
  phase = -Math.PI / 2
): number {
  const wave = Math.cos(points * (theta - phase))
  const shaped =
    softness >= 0.85
      ? (wave + 1) / 2
      : Math.pow((wave + 1) / 2, 1 / Math.max(0.25, softness))
  return innerRatio + (1 - innerRatio) * shaped
}

function sampleShapePoint(name: MaterialShapeName, index: number): ShapePoint {
  const theta = (index / SAMPLE_COUNT) * Math.PI * 2 - Math.PI / 2
  const c = Math.cos(theta)
  const s = Math.sin(theta)

  switch (name) {
    case "Circle":
      return { x: CENTER + c * RADIUS, y: CENTER + s * RADIUS }
    case "Square":
      return superellipsePoint(theta, RADIUS * 0.94, RADIUS * 0.94, 5.2)
    case "Slanted": {
      const pt = superellipsePoint(theta, RADIUS * 0.86, RADIUS * 0.92, 5.0)
      return { x: pt.x - (pt.y - CENTER) * 0.22, y: pt.y }
    }
    case "Arch":
      return superellipsePoint(theta, RADIUS * 0.92, RADIUS * 0.94, s > 0 ? 7.5 : 2.1)
    case "Fan":
      return superellipsePoint(
        theta,
        c >= 0 ? RADIUS * 0.96 : RADIUS * 0.78,
        s <= 0 ? RADIUS * 0.96 : RADIUS * 0.78,
        c < 0 && s > 0 ? 8 : 2.3
      )
    case "Arrow": {
      const r = regularPolygonRadius(theta, 3, 0.26)
      const pinch = s > 0.35 ? 0.78 : 1
      return { x: CENTER + c * RADIUS * r * 0.94, y: CENTER + s * RADIUS * r * pinch }
    }
    case "SemiCircle":
      return superellipsePoint(
        theta,
        RADIUS * 0.98,
        s > 0 ? RADIUS * 0.42 : RADIUS * 0.96,
        s > 0 ? 7 : 2.0,
        0,
        10
      )
    case "Oval":
      return { x: CENTER + c * RADIUS, y: CENTER + s * RADIUS * 0.74 }
    case "Pill":
      return superellipsePoint(theta, RADIUS, RADIUS * 0.64, 3.6)
    case "Triangle": {
      const r = regularPolygonRadius(theta, 3, 0.32)
      return { x: CENTER + c * RADIUS * r * 0.92, y: CENTER + 6 + s * RADIUS * r * 0.92 }
    }
    case "Diamond": {
      const r = regularPolygonRadius(theta, 4, 0.24)
      return { x: CENTER + c * RADIUS * r * 0.88, y: CENTER + s * RADIUS * r }
    }
    case "ClamShell": {
      const topWave = s < 0 ? 1 + 0.08 * Math.cos(6 * theta) : 0.88
      return superellipsePoint(theta, RADIUS * 0.96 * topWave, RADIUS * 0.84 * topWave, 3.2)
    }
    case "Pentagon": {
      const r = regularPolygonRadius(theta, 5, 0.28)
      return { x: CENTER + c * RADIUS * r * 0.95, y: CENTER + 2 + s * RADIUS * r * 0.95 }
    }
    case "Gem": {
      const r = regularPolygonRadius(theta, 6, 0.2)
      return { x: CENTER + c * RADIUS * r * 0.96, y: CENTER + s * RADIUS * r * 0.92 }
    }
    case "VerySunny": {
      const r = starRadius(theta, 8, 0.78, 0.9)
      return { x: CENTER + c * RADIUS * r, y: CENTER + s * RADIUS * r }
    }
    case "Sunny": {
      const r = starRadius(theta, 8, 0.84, 0.95)
      return { x: CENTER + c * RADIUS * r, y: CENTER + s * RADIUS * r }
    }
    case "Cookie4Sided": {
      const r = starRadius(theta, 4, 0.76, 0.92, Math.PI / 4)
      return { x: CENTER + c * RADIUS * r, y: CENTER + s * RADIUS * r }
    }
    case "Cookie6Sided": {
      const r = starRadius(theta, 6, 0.82, 0.95)
      return { x: CENTER + c * RADIUS * r, y: CENTER + s * RADIUS * r }
    }
    case "Cookie7Sided": {
      const r = starRadius(theta, 7, 0.84, 0.95)
      return { x: CENTER + c * RADIUS * r, y: CENTER + s * RADIUS * r }
    }
    case "Cookie9Sided": {
      const r = starRadius(theta, 9, 0.86, 0.95)
      return { x: CENTER + c * RADIUS * r, y: CENTER + s * RADIUS * r }
    }
    case "Cookie12Sided": {
      const r = starRadius(theta, 12, 0.88, 0.96)
      return { x: CENTER + c * RADIUS * r, y: CENTER + s * RADIUS * r }
    }
    case "Ghostish": {
      const bottomRipple = s > 0.25 ? 0.9 + 0.1 * Math.cos(6 * theta) : 1
      return superellipsePoint(
        theta,
        RADIUS * 0.84,
        RADIUS * 0.96 * bottomRipple,
        s > 0.25 ? 3.5 : 2.3
      )
    }
    case "Clover4Leaf": {
      const r = starRadius(theta, 4, 0.56, 0.9, Math.PI / 4)
      return { x: CENTER + c * RADIUS * r, y: CENTER + s * RADIUS * r }
    }
    case "Clover8Leaf": {
      const r = starRadius(theta, 8, 0.68, 0.92)
      return { x: CENTER + c * RADIUS * r, y: CENTER + s * RADIUS * r }
    }
    case "Burst": {
      const r = starRadius(theta, 12, 0.68, 0.42)
      return { x: CENTER + c * RADIUS * r, y: CENTER + s * RADIUS * r }
    }
    case "SoftBurst": {
      const r = starRadius(theta, 10, 0.72, 0.88)
      return { x: CENTER + c * RADIUS * r, y: CENTER + s * RADIUS * r }
    }
    case "Boom": {
      const r = starRadius(theta, 15, 0.62, 0.35)
      return { x: CENTER + c * RADIUS * r, y: CENTER + s * RADIUS * r }
    }
    case "SoftBoom": {
      const r = starRadius(theta, 14, 0.74, 0.82)
      return { x: CENTER + c * RADIUS * r, y: CENTER + s * RADIUS * r }
    }
    case "Flower": {
      const r = starRadius(theta, 8, 0.72, 0.98)
      return { x: CENTER + c * RADIUS * r, y: CENTER + s * RADIUS * r }
    }
    case "Puffy": {
      const r = 0.88 + 0.12 * Math.cos(6 * theta) * (0.7 + 0.3 * Math.abs(c))
      return { x: CENTER + c * RADIUS * r, y: CENTER + s * RADIUS * r * 0.84 }
    }
    case "PuffyDiamond": {
      const r = 0.8 + 0.16 * Math.abs(Math.cos(2 * theta)) + 0.06 * Math.cos(8 * theta)
      return { x: CENTER + c * RADIUS * r, y: CENTER + s * RADIUS * r }
    }
    case "PixelCircle": {
      const steps = 6
      const px = Math.round(c * steps) / steps
      const py = Math.round(s * steps) / steps
      const len = Math.hypot(px, py) || 1
      const scale = RADIUS * (0.9 + 0.08 * Math.min(1, len))
      return { x: CENTER + px * scale, y: CENTER + py * scale }
    }
    case "PixelTriangle": {
      const r = regularPolygonRadius(theta, 3, 0.08)
      const qx = Math.round(c * r * 5) / 5
      const qy = Math.round(s * r * 5) / 5
      return { x: CENTER + qx * RADIUS * 0.92, y: CENTER + 6 + qy * RADIUS * 0.92 }
    }
    case "Bun": {
      const pinch = 1 - 0.16 * Math.exp(-Math.pow(s * 3.2, 2))
      return superellipsePoint(theta, RADIUS * 0.96 * pinch, RADIUS * 0.88, 3.0)
    }
    case "Heart": {
      const u = theta + Math.PI / 2
      const hx = 16 * Math.pow(Math.sin(u), 3)
      const hy = -(
        13 * Math.cos(u) -
        5 * Math.cos(2 * u) -
        2 * Math.cos(3 * u) -
        Math.cos(4 * u)
      )
      return { x: CENTER + hx * 2.55, y: CENTER - 2 + hy * 2.45 }
    }
  }
}

const SHAPE_POINTS_CACHE = new Map<MaterialShapeName, readonly ShapePoint[]>()
const SHAPE_PATH_CACHE = new Map<MaterialShapeName, string>()

export function getMaterialShapePoints(name: MaterialShapeName): readonly ShapePoint[] {
  const cached = SHAPE_POINTS_CACHE.get(name)
  if (cached) return cached
  const points: ShapePoint[] = []
  for (let i = 0; i < SAMPLE_COUNT; i += 1) {
    points.push(sampleShapePoint(name, i))
  }
  SHAPE_POINTS_CACHE.set(name, points)
  return points
}

export function pointsToSmoothSvgPath(points: readonly ShapePoint[]): string {
  const n = points.length
  if (n < 3) return ""
  const parts: string[] = [`M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`]

  for (let i = 0; i < n; i += 1) {
    const p0 = points[(i - 1 + n) % n]
    const p1 = points[i]
    const p2 = points[(i + 1) % n]
    const p3 = points[(i + 2) % n]

    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6

    parts.push(
      `C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
    )
  }
  parts.push("Z")
  return parts.join(" ")
}

export function getMaterialShapePath(name: MaterialShapeName): string {
  const cached = SHAPE_PATH_CACHE.get(name)
  if (cached) return cached
  const d = pointsToSmoothSvgPath(getMaterialShapePoints(name))
  SHAPE_PATH_CACHE.set(name, d)
  return d
}

export function morphMaterialShapes(
  from: MaterialShapeName,
  to: MaterialShapeName,
  progress: number
): string {
  const t = Math.max(0, Math.min(1, progress))
  if (t <= 0.001) return getMaterialShapePath(from)
  if (t >= 0.999) return getMaterialShapePath(to)
  const a = getMaterialShapePoints(from)
  const b = getMaterialShapePoints(to)
  const blended: ShapePoint[] = new Array(a.length)
  for (let i = 0; i < a.length; i += 1) {
    blended[i] = {
      x: a[i].x + (b[i].x - a[i].x) * t,
      y: a[i].y + (b[i].y - a[i].y) * t,
    }
  }
  return pointsToSmoothSvgPath(blended)
}

export const DEFAULT_LOADING_SHAPES: readonly MaterialShapeName[] = [
  "SoftBurst",
  "Cookie9Sided",
  "Pentagon",
  "Pill",
  "Sunny",
  "Cookie4Sided",
  "Oval",
] as const
