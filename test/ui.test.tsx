import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { decode, encode } from '../src/link.ts'
import { App } from '../src/ui/App.tsx'
import { GiftView } from '../src/ui/GiftView.tsx'
import { present } from './fixtures.ts'

const box = { left: 0, top: 0, width: 300, height: 360 }

/** A 2D context that accepts any call: behavior matters here, not pixels. */
const context = () => new Proxy({} as Record<string, unknown>, {
  get: (t, k: string) => t[k] ?? (k === 'measureText' ? () => ({ width: 50 }) : () => {}),
  set: (t, k: string, value) => { t[k] = value; return true },
})

const animations: { onfinish?: () => void }[] = []

beforeEach(() => {
  localStorage.clear()
  location.hash = ''
  vi.stubGlobal('ResizeObserver', class { constructor(private f: () => void) {} observe() { this.f() } disconnect() {} })
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('Path2D', class {})
  vi.stubGlobal('scrollTo', () => {})
  vi.stubGlobal('PointerEvent', MouseEvent)
  Object.defineProperty(document, 'fonts', { configurable: true, value: { load: async () => [] } })
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn(async () => {}) } })
  Object.assign(HTMLImageElement.prototype, { decode: async () => {} })
  Object.assign(Element.prototype, {
    setPointerCapture() {}, scrollIntoView() {},
    animate: () => { const a = {}; animations.push(a); return a },
  })
  const ctx = context()
  HTMLCanvasElement.prototype.getContext = (() => ctx) as never
  HTMLCanvasElement.prototype.getBoundingClientRect = () => box as DOMRect
})
afterEach(cleanup)

const type = (label: string | RegExp, value: string) => fireEvent.input(screen.getByLabelText(label), { target: { value } })
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const openLink = async (p = present) => {
  location.hash = await encode(p)
  render(<App />)
}

it('creates a link holding exactly the present written', async () => {
  render(<App />)
  await screen.findByText('Impacchetta un regalo')
  type('Per', 'Anna')
  type(/Dedica/, 'Auguri')
  type('Negozio', 'Amazon')
  type(/^Codice/, 'XYZ')
  fireEvent.click(screen.getByLabelText('Cuori'))
  fireEvent.click(screen.getByLabelText('Notte'))
  fireEvent.click(screen.getByLabelText('Oro'))
  click('Aggiungi un pacchetto')
  fireEvent.change(screen.getAllByLabelText('Cosa c’è dentro')[1]!, { target: { value: 'promise' } })
  type('Vale per', 'Una cena')
  click('Crea il link')
  await screen.findByText('Il regalo per Anna è pronto')
  const href = screen.getByRole('link', { name: 'Provalo' }).getAttribute('href')!
  expect(await decode(href.split('#')[1]!)).toMatchObject({
    to: 'Anna', message: 'Auguri', wrapping: { pattern: 'hearts', color: 'night', ribbon: 'gold' },
    gifts: [{ kind: 'voucher', code: 'XYZ' }, { kind: 'promise', title: 'Una cena' }],
  })
  click('Copia il link')
  await screen.findByText('Copiato')
  expect(navigator.clipboard.writeText).toHaveBeenCalledWith(href)
  type('Per', 'Marco')
  expect(screen.queryByText(/è pronto/)).toBeNull()
})

it('reports missing fields and creates no link', async () => {
  render(<App />)
  await screen.findByText('Impacchetta un regalo')
  click('Crea il link')
  await screen.findByText('Scrivi per chi è')
  expect(screen.queryByText(/è pronto/)).toBeNull()
  await waitFor(() => expect(document.activeElement?.id).toBe('to'))
})

it('keeps the draft, removes gifts and clears', async () => {
  const first = render(<App />)
  await screen.findByText('Impacchetta un regalo')
  type('Per', 'Anna')
  click('Aggiungi un pacchetto')
  first.unmount()
  render(<App />)
  expect((await screen.findByLabelText<HTMLInputElement>('Per')).value).toBe('Anna')
  fireEvent.input(screen.getAllByLabelText('Negozio')[0]!, { target: { value: 'Amazon' } })
  click('Rimuovi pacchetto 2')
  expect(screen.queryByText('Pacchetto 2')).toBeNull()
  expect(screen.getByLabelText<HTMLInputElement>('Negozio').value).toBe('Amazon')
  expect(screen.queryByText('Rimuovi')).toBeNull()
  click('Svuota tutto')
  expect(screen.getByLabelText<HTMLInputElement>('Per').value).toBe('')
  expect(localStorage.length).toBe(0)
})

it.each(['{', '{"gifts":[{"kind":"unknown"}]}', '{}'])('ignores a corrupt draft: %s', async draft => {
  localStorage.setItem('draft', draft)
  render(<App />)
  await screen.findByText('Impacchetta un regalo')
})

it('unwraps by tearing, then moves to the next parcel', async () => {
  await openLink()
  await screen.findByText('Per Anna')
  click('Vai ai 4 regali')
  const paper = screen.getByRole('img', { name: /Pacchetto/ })
  expect(document.querySelector('.inside')!.hasAttribute('inert')).toBe(true)
  fireEvent(paper, new MouseEvent('pointerdown', { bubbles: true, clientX: 20, clientY: 20 }))
  expect(document.querySelector('.scrap')).not.toBeNull()
  animations.forEach(a => a.onfinish?.())
  expect(document.querySelector('.scrap')).toBeNull()
  expect(screen.queryByText('Prossimo pacchetto')).toBeNull()
  for (let y = 20; y < 360; y += 40)
    for (const x of [10, 290]) fireEvent(paper, new MouseEvent('pointermove', { bubbles: true, buttons: 1, clientX: x, clientY: y }))
  click(await screen.findByText('Prossimo pacchetto').then(e => e.textContent!))
  await screen.findByText(/2 di 4/)
})

it('opens without tearing; shows everything on return', async () => {
  const gifts = present.gifts.slice(0, 1)
  await openLink({ ...present, gifts })
  fireEvent.click(await screen.findByText('Vai al regalo'))
  click('Apri senza strappare')
  await screen.findByText('ABCD-EFGH')
  cleanup()
  render(<App />)
  await screen.findByText('Scarta di nuovo')
  click('Scarta di nuovo')
  await screen.findByText('Vai al regalo')
})

it('explains what to do with a broken link', async () => {
  location.hash = '1.broken'
  render(<App />)
  await screen.findByText('Questo link è incompleto')
})

it('shows every gift kind and link domains', () => {
  render(<>{present.gifts.map(g => <GiftView key={g.kind} gift={g} today={new Date(2027, 0, 6)} />)}</>)
  for (const t of ['50 €', 'Arriva domani', 'Una cena', 'photos.google.com', 'www.amazon.it']) screen.getByText(t)
  screen.getByText(/31 dicembre/)
})

it('shows a voucher without a code', () => {
  render(<GiftView gift={{ kind: 'voucher', title: 'Amazon', amount: '50 €', code: '', url: '', until: '', note: '' }} />)
  screen.getByText('50 €')
  expect(screen.queryByRole('button')).toBeNull()
  expect(screen.queryByRole('link')).toBeNull()
})

it('previews a Drive photo while writing and explains when it cannot', async () => {
  render(<App />)
  fireEvent.change(await screen.findByLabelText('Cosa c’è dentro'), { target: { value: 'media' } })
  type('Link', 'https://drive.google.com/file/d/abc/view')
  const image = document.querySelector('.link-preview img')!
  expect(image.getAttribute('src')).toContain('thumbnail?id=abc')
  fireEvent.error(image)
  await screen.findByText(/Chiunque abbia il link/)
  type('Link', 'https://drive.google.com/drive/folders/abc')
  await screen.findByText(/non ha un’anteprima/)
})

it('reports a failed copy', async () => {
  vi.mocked(navigator.clipboard.writeText).mockRejectedValue(new Error())
  render(<GiftView gift={present.gifts[0]!} />)
  click('Copia codice')
  await screen.findByText('Copia non riuscita')
})
