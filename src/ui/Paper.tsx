import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import type { Wrapping } from '../gift.ts'
import { drawPaper, ripPaper } from '../paper.ts'
import { type Point, type Torn, between, enough, intact, tear, tornRatio } from '../tear.ts'
import { tileUrl } from '../wrapping.ts'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** A scrap of paper falling from where the tear happened. */
const dropScrap = ({ x, y }: Point, wrapping: Wrapping) => {
  if (calm()) return
  const scrap = Object.assign(document.createElement('i'), { className: 'scrap' })
  const shift = () => Math.random() * 80
  scrap.style.cssText = `left:${x}px;top:${y}px;`
    + `background:url("${tileUrl(wrapping.pattern, wrapping.color)}") ${shift()}px ${shift()}px`
  document.body.append(scrap)
  const drift = (Math.random() - 0.5) * 160
  const pose = `scale(${0.6 + Math.random() * 0.9}) rotate(${shift() * 4}deg)`
  const spin = (Math.random() - 0.5) * 900
  scrap.animate(
    [{ transform: pose }, { transform: `translate(${drift}px, ${innerHeight - y + 60}px) rotate3d(1, .6, .4, ${spin}deg) ${pose}` }],
    { duration: 900 + Math.random() * 600, easing: 'cubic-bezier(.3, 0, .8, .6)' },
  ).onfinish = () => scrap.remove()
}

type Props = { wrapping: Wrapping; label: string; onOpen?: () => void; children?: ComponentChildren }

/** A parcel: its content covered by paper. Without `onOpen` it is just a preview. */
export const Paper = ({ wrapping, label, onOpen, children }: Props) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const torn = useRef<Torn>(intact)
  const last = useRef<Point | null>(null)
  const [open, setOpen] = useState(false)
  const { pattern, color, ribbon } = wrapping

  useEffect(() => {
    const element = canvas.current!
    let stale = false
    const draw = () => {
      if (!torn.current.size) void drawPaper(element, { pattern, color, ribbon }, label, () => stale || torn.current.size > 0)
    }
    const observer = new ResizeObserver(draw)
    observer.observe(element)
    return () => {
      stale = true
      observer.disconnect()
    }
  }, [pattern, color, ribbon, label])

  const finish = () => {
    setOpen(true)
    onOpen?.()
  }

  const rip = (e: PointerEvent) => {
    const ctx = canvas.current!.getContext('2d')
    if (!onOpen || open || !ctx) return
    const box = canvas.current!.getBoundingClientRect()
    const radius = box.width * 0.11
    const to = { x: e.clientX - box.left, y: e.clientY - box.top }
    const points = last.current ? between(last.current, to, radius / 2) : [to]
    last.current = to
    ripPaper(ctx, points, radius)
    const next = tear(torn.current, points, radius, box)
    if (next.size > torn.current.size + 2) dropScrap({ x: e.clientX, y: e.clientY }, wrapping)
    torn.current = next
    if (tornRatio(next) >= enough) finish()
  }

  return (
    <div class={`parcel ${open ? 'open' : ''}`}>
      <div class="inside" inert={!open}>{children}</div>
      <canvas
        ref={canvas}
        class={onOpen ? 'wrap tearable' : 'wrap'}
        role="img"
        aria-label={`Pacchetto. ${label}`}
        onPointerDown={e => {
          if (!onOpen) return
          last.current = null
          e.currentTarget.setPointerCapture(e.pointerId)
          rip(e)
        }}
        onPointerMove={e => e.buttons && rip(e)}
      />
      {onOpen && !open && <button type="button" class="quiet" onClick={finish}>Apri senza strappare</button>}
    </div>
  )
}
