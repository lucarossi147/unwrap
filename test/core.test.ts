import { describe, expect, it } from 'vitest'
import { daysUntil, describeArrival } from '../src/dates.ts'
import { blankGift, blankPresent, redeemUrl, validate } from '../src/gift.ts'
import { decode, encode } from '../src/link.ts'
import { photoUrl, previewUrl } from '../src/preview.ts'
import { between, intact, jagged, tear, tornRatio } from '../src/tear.ts'
import { colors, patterns, tileUrl } from '../src/wrapping.ts'
import { present } from './fixtures.ts'

const media = (url: string) => validate({ ...present, gifts: [{ kind: 'media', title: 'x', url, note: '' }] })

describe('link', () => {
  it('round-trips a present, accents and emoji included', async () => {
    expect(await decode(await encode(present))).toEqual(present)
  })
  it('uses URL-safe characters only', async () => {
    expect(await encode(present)).toMatch(/^1\.[\w-]+$/)
  })
  it('rejects truncated, tampered or unknown links', async () => {
    const link = await encode(present)
    const bad = [link.slice(0, -20), link.slice(0, 10), '1.', '1.%%%', '2.abc', 'hello']
    expect(await Promise.all(bad.map(decode))).toEqual(bad.map(() => null))
  })
  it('rejects invalid content even when well encoded', async () => {
    const evil = { ...present, gifts: [{ kind: 'media', title: 'x', url: 'javascript:alert(1)', note: '' }] }
    expect(await decode(await encode(evil as typeof present))).toBeNull()
  })
})

describe('validate', () => {
  it('reports missing fields by path', () => {
    const result = validate(blankPresent)
    expect(result.ok ? [] : Object.keys(result.errors)).toEqual(['to', 'gifts.0.title'])
  })
  it('adds https:// when missing', () => {
    expect(media('amazon.it/x')).toMatchObject({ ok: true, present: { gifts: [{ url: 'https://amazon.it/x' }] } })
  })
  it.each(['http://a.it', 'javascript:alert(1)', 'data:text/html,x', 'https://', ''])('rejects the link "%s"', url => {
    expect(media(url).ok).toBe(false)
  })
  it('requires at least one gift', () => {
    expect(validate({ ...present, gifts: [] }).ok).toBe(false)
  })
  it('creates independent blank gifts', () => {
    expect(blankGift('promise')).not.toBe(blankGift('promise'))
  })
})

it('finds where to redeem a voucher', () => {
  expect(redeemUrl({ title: 'Buono AMAZON', code: 'X', url: '' })).toContain('amazon.it/gc/redeem')
  expect(redeemUrl({ title: 'Amazon', code: '', url: 'https://x.it' })).toBe('https://x.it')
  expect(redeemUrl({ title: 'Libreria', code: 'X', url: '' })).toBe('')
  expect(redeemUrl({ title: 'Amazon', code: '', url: '' })).toBe('')
})

describe('preview', () => {
  const thumbnail = 'https://drive.google.com/thumbnail?id=a-B_1&sz=w1000'
  it.each([
    ['https://drive.google.com/file/d/a-B_1/view?usp=drivesdk', thumbnail],
    ['https://drive.google.com/open?id=a-B_1', thumbnail],
    ['https://drive.google.com/drive/folders/a-B_1', ''],
    ['https://youtu.be/abc123?t=4', 'https://i.ytimg.com/vi/abc123/hqdefault.jpg'],
    ['https://www.youtube.com/watch?v=abc123', 'https://i.ytimg.com/vi/abc123/hqdefault.jpg'],
    ['https://youtube.com/shorts/abc123', 'https://i.ytimg.com/vi/abc123/hqdefault.jpg'],
    ['https://youtube.com/@someone', ''],
    ['https://example.com/a.JPG?x=1', 'https://example.com/a.JPG?x=1'],
    ['https://photos.app.goo.gl/x', ''],
    ['http://example.com/a.jpg', ''],
    ['not a link', ''],
  ])('%s -> %s', (link, image) => expect(previewUrl(link)).toBe(image))
  it('trusts unrecognized addresses only in photo fields', () => {
    expect(photoUrl('https://cdn.example.com/img?id=1')).toBe('https://cdn.example.com/img?id=1')
    expect(photoUrl('https://drive.google.com/drive/folders/a')).toBe('')
    expect(photoUrl('')).toBe('')
  })
})

describe('dates', () => {
  const today = new Date(2026, 11, 25, 23, 30)
  it('counts calendar days', () => {
    expect(daysUntil('2026-12-26', today)).toBe(1)
    expect(daysUntil('2027-01-01', today)).toBe(7)
  })
  it.each([
    ['2026-12-24', 'Dovrebbe essere già arrivato'],
    ['2026-12-25', 'Arriva oggi'],
    ['2026-12-26', 'Arriva domani'],
    ['2027-01-07', 'Arriva giovedì 7 gennaio, tra 13 giorni'],
  ])('%s: %s', (iso, text) => expect(describeArrival(iso, today)).toBe(text))
})

describe('tear', () => {
  const size = { width: 200, height: 240 }
  it('marks nearby cells only, never twice', () => {
    const once = tear(intact, [{ x: 100, y: 120 }], 20, size)
    expect(once.size).toBeGreaterThan(0)
    expect(tornRatio(once)).toBeLessThan(0.1)
    expect(tear(once, [{ x: 100, y: 120 }], 20, size)).toEqual(once)
  })
  it('can cover the whole sheet', () => {
    expect(tornRatio(tear(intact, [{ x: 100, y: 120 }], 500, size))).toBe(1)
  })
  it('joins two points without gaps, end included', () => {
    const points = between({ x: 0, y: 0 }, { x: 30, y: 40 }, 10)
    expect(points).toHaveLength(5)
    expect(points.at(-1)).toEqual({ x: 30, y: 40 })
    expect(between({ x: 1, y: 1 }, { x: 1, y: 1 }, 10)).toHaveLength(1)
  })
  it('keeps ragged edges within bounds', () => {
    const radii = jagged({ x: 0, y: 0 }, 10).map(p => Math.hypot(p.x, p.y))
    expect(Math.min(...radii)).toBeGreaterThanOrEqual(7.7)
    expect(Math.max(...radii)).toBeLessThanOrEqual(11.5)
  })
})

it('every paper is valid SVG in every color', () => {
  for (const pattern of Object.keys(patterns) as (keyof typeof patterns)[])
    for (const color of Object.keys(colors) as (keyof typeof colors)[]) {
      const svg = decodeURIComponent(tileUrl(pattern, color).split(',').slice(1).join(','))
      expect(new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror')).toBeNull()
      expect(svg).not.toMatch(/NaN|undefined/)
    }
})
