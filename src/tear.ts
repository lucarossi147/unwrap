/** Tear geometry: pure functions, no DOM. */

export type Point = Readonly<{ x: number; y: number }>
export type Size = Readonly<{ width: number; height: number }>

const cols = 20
const rows = 24

/** Grid cells (cols × rows) already torn. */
export type Torn = ReadonlySet<number>
export const intact: Torn = new Set()
export const tornRatio = (torn: Torn) => torn.size / (cols * rows)

/** Past this ratio the remaining paper falls off by itself. */
export const enough = 0.5

const cells = Array.from({ length: cols * rows }, (_, i) => ({ x: (i % cols) + 0.5, y: Math.floor(i / cols) + 0.5 }))

export const tear = (torn: Torn, points: readonly Point[], radius: number, { width, height }: Size): Torn =>
  new Set([...torn, ...cells.flatMap((c, i) =>
    points.some(p => Math.hypot((c.x * width) / cols - p.x, (c.y * height) / rows - p.y) <= radius) ? [i] : [])])

/** Evenly spaced points from `a` (excluded) to `b` (included). */
export const between = (a: Point, b: Point, step: number): Point[] => {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step))
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 1) / n
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
  })
}

/** Irregular polygon: the ragged edge of a tear. */
export const jagged = (center: Point, radius: number, random: () => number = Math.random, sides = 13): Point[] =>
  Array.from({ length: sides }, (_, i) => {
    const angle = ((i + random() * 0.6) / sides) * 2 * Math.PI
    const r = radius * (0.78 + random() * 0.36)
    return { x: center.x + Math.cos(angle) * r, y: center.y + Math.sin(angle) * r }
  })
