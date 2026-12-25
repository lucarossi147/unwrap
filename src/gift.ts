import * as v from 'valibot'
import { colors, patterns, ribbons } from './wrapping.ts'

/** The model is strings only, so the form, the link and the view share one type. */

const text = (max: number) => v.pipe(v.string(), v.trim(), v.maxLength(max, `Massimo ${max} caratteri`))
const required = (message: string, max = 120) => v.pipe(text(max), v.nonEmpty(message))

const hasScheme = /^[a-z][a-z\d+.-]*:/i
const isHttps = (s: string) => {
  try {
    return new URL(s).protocol === 'https:'
  } catch {
    return false
  }
}

/** https only: a gift made by someone else must never run `javascript:` and the like. */
const link = v.pipe(
  text(2000),
  v.transform(s => (s === '' || hasScheme.test(s) ? s : `https://${s}`)),
  v.check(s => s === '' || isHttps(s), 'Serve un indirizzo che inizi con https://'),
)
const requiredLink = v.pipe(link, v.nonEmpty('Incolla il link'))
const date = v.union([v.literal(''), v.pipe(v.string(), v.isoDate())], 'Data non valida')

const note = text(500)

export const Gift = v.variant('kind', [
  v.object({
    kind: v.literal('voucher'),
    title: required('Scrivi di che negozio è il buono'),
    amount: text(40),
    code: text(120),
    url: link,
    until: date,
    note,
  }),
  v.object({
    kind: v.literal('arriving'),
    title: required('Scrivi cosa sta arrivando'),
    photo: link,
    eta: date,
    url: link,
    note,
  }),
  v.object({
    kind: v.literal('promise'),
    title: required('Scrivi per cosa vale il buono'),
    until: date,
    note,
  }),
  v.object({
    kind: v.literal('media'),
    title: required('Dai un titolo'),
    url: requiredLink,
    note,
  }),
])

const keysOf = <T extends object>(o: T) => Object.keys(o) as (keyof T)[]

export const Wrapping = v.object({
  pattern: v.picklist(keysOf(patterns)),
  color: v.picklist(keysOf(colors)),
  ribbon: v.picklist(keysOf(ribbons)),
})

export const maxGifts = 12

export const Present = v.object({
  to: required('Scrivi per chi è', 60),
  from: text(60),
  message: text(2000),
  wrapping: Wrapping,
  gifts: v.pipe(v.array(Gift), v.minLength(1, 'Aggiungi almeno un pacchetto'), v.maxLength(maxGifts)),
})

export type Gift = v.InferOutput<typeof Gift>
export type Kind = Gift['kind']
export type Wrapping = v.InferOutput<typeof Wrapping>
export type Present = v.InferOutput<typeof Present>

const blanks: { [K in Kind]: Extract<Gift, { kind: K }> } = {
  voucher: { kind: 'voucher', title: '', amount: '', code: '', url: '', until: '', note: '' },
  arriving: { kind: 'arriving', title: '', photo: '', eta: '', url: '', note: '' },
  promise: { kind: 'promise', title: '', until: '', note: '' },
  media: { kind: 'media', title: '', url: '', note: '' },
}
export const blankGift = (kind: Kind): Gift => ({ ...blanks[kind] })

export const blankPresent: Present = {
  to: '',
  from: '',
  message: '',
  wrapping: { pattern: 'firs', color: 'fir', ribbon: 'red' },
  gifts: [blankGift('voucher')],
}

/** Errors keyed by field path, e.g. `gifts.0.code`. */
export type Errors = Readonly<Record<string, string>>
export type Validation = { ok: true; present: Present } | { ok: false; errors: Errors }

export const validate = (draft: unknown): Validation => {
  const result = v.safeParse(Present, draft)
  return result.success
    ? { ok: true, present: result.output }
    : { ok: false, errors: Object.fromEntries(result.issues.map(i => [v.getDotPath(i) ?? '', i.message])) }
}

/** Where to redeem a voucher: the given link or, for an Amazon code, its redeem page. */
export const redeemUrl = ({ title, code, url }: { title: string; code: string; url: string }) =>
  url || (code && /amazon/i.test(title) ? 'https://www.amazon.it/gc/redeem' : '')
