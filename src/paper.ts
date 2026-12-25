import type { Wrapping } from './gift.ts'
import { type Point, type Size, jagged } from './tear.ts'
import { patterns, ribbons, tileUrl } from './wrapping.ts'

/** Draws the paper on a canvas. All measures are in CSS pixels. */
type Ctx = CanvasRenderingContext2D

const band = 26
const bowLoop = 'M0 0C-18-46-74-44-66-10-62 12-22 12 0 0Z'
const bowTail = 'M-3 4C-14 24-22 40-40 58L-24 58-20 72C-6 48 2 26 5 6Z'
const mirror = (ctx: Ctx, draw: () => void) => {
  draw()
  ctx.save()
  ctx.scale(-1, 1)
  draw()
  ctx.restore()
}

const drawRibbon = (ctx: Ctx, { width, height }: Size, color: string) => {
  const x = width * 0.38
  const y = height * 0.4
  const shade = 'rgb(0 0 0 / .16)'
  ctx.fillStyle = color
  ctx.fillRect(x - band / 2, 0, band, height)
  ctx.fillRect(0, y - band / 2, width, band)
  ctx.fillStyle = shade
  for (const o of [-band / 2, band / 2 - 2]) {
    ctx.fillRect(x + o, 0, 2, height)
    ctx.fillRect(0, y + o, width, 2)
  }
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = shade
  ctx.lineWidth = 2
  for (const d of [bowTail, bowLoop]) mirror(ctx, () => {
    ctx.fillStyle = color
    ctx.fill(new Path2D(d))
    ctx.stroke(new Path2D(d))
  })
  mirror(ctx, () => {
    ctx.fillStyle = shade
    ctx.fill(new Path2D('M-8-4C-24-28-54-32-54-13-50 0-24 2-8-4Z'))
  })
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(-11, -11, 22, 22, 6)
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

const drawTag = (ctx: Ctx, { width, height }: Size, label: string) => {
  ctx.save()
  ctx.translate(width * 0.38 + 12, height * 0.4 + 10)
  ctx.rotate(0.34)
  ctx.font = '22px Mansalva'
  const w = Math.min(ctx.measureText(label).width + 52, width * 0.56)
  ctx.shadowColor = 'rgb(0 0 0 / .3)'
  ctx.shadowBlur = 6
  ctx.shadowOffsetY = 2
  ctx.fillStyle = '#fff'
  ctx.fill(new Path2D(`M14 0H${w}V44H14L0 32V12Z`))
  ctx.shadowColor = 'transparent'
  ctx.fillStyle = '#333'
  ctx.beginPath()
  ctx.arc(14, 22, 3.5, 0, 7)
  ctx.fill()
  ctx.textBaseline = 'middle'
  ctx.fillText(label, 28, 23, w - 40)
  ctx.restore()
}

const loadImage = async (src: string) => {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

export const drawPaper = async (canvas: HTMLCanvasElement, wrapping: Wrapping, label: string, isStale: () => boolean) => {
  const [tile] = await Promise.all([loadImage(tileUrl(wrapping.pattern, wrapping.color)), document.fonts.load('22px Mansalva', label)])
  const ctx = canvas.getContext('2d')
  if (!ctx || isStale()) return
  const size = { width: canvas.clientWidth, height: canvas.clientHeight }
  const ratio = Math.min(devicePixelRatio, 3)
  canvas.width = size.width * ratio
  canvas.height = size.height * ratio
  ctx.scale(ratio, ratio)
  const step = patterns[wrapping.pattern].size
  for (let x = 0; x < size.width; x += step)
    for (let y = 0; y < size.height; y += step) ctx.drawImage(tile, x, y, step, step)
  drawRibbon(ctx, size, ribbons[wrapping.ribbon].color)
  drawTag(ctx, size, label)
}

const fillShape = (ctx: Ctx, points: readonly Point[]) => {
  ctx.beginPath()
  points.forEach(p => ctx.lineTo(p.x, p.y))
  ctx.fill()
}

/** First the white fibre edge, only where paper is left; then the hole. */
export const ripPaper = (ctx: Ctx, points: readonly Point[], radius: number) => {
  ctx.fillStyle = '#fff'
  ctx.globalCompositeOperation = 'source-atop'
  points.forEach(p => fillShape(ctx, jagged(p, radius + 7)))
  ctx.globalCompositeOperation = 'destination-out'
  points.forEach(p => fillShape(ctx, jagged(p, radius)))
}
