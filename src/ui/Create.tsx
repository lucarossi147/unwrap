import { useEffect, useRef, useState } from 'preact/hooks'
import { type Errors, type Gift, type Kind, type Present, blankGift, blankPresent, maxGifts, validate } from '../gift.ts'
import { encode } from '../link.ts'
import { storage } from '../storage.ts'
import { type ColorId, type PatternId, colors, patterns, ribbons, tileUrl } from '../wrapping.ts'
import { kinds } from './fields.ts'
import { Paper } from './Paper.tsx'
import { Picture } from './Picture.tsx'
import { themeStyle } from './theme.ts'
import { useCopy } from './useCopy.ts'

const draftKey = 'draft'

/** A draft may be incomplete, so only its shape is checked. */
const loadDraft = (): Present => {
  try {
    const draft = JSON.parse(storage.get(draftKey) ?? 'null') as Present | null
    return draft && draft.gifts.every(g => g.kind in kinds) && draft.wrapping.pattern in patterns
      && draft.wrapping.color in colors && draft.wrapping.ribbon in ribbons ? { ...blankPresent, ...draft } : blankPresent
  } catch {
    return blankPresent
  }
}

/** Lets the sender see right away whether the recipient will see the picture. */
const LinkPreview = ({ src }: { src: string }) => (
  <div class="link-preview" role="status">
    <Picture src={src} fallback={src
      ? 'L’immagine non si carica. Se è su Drive, condividila con «Chiunque abbia il link».'
      : 'Questo link si aprirà con un tocco, ma non ha un’anteprima. Per mostrarla, usa il link di una singola foto.'} />
  </div>
)

type InputProps = {
  path: string
  label: string
  value: string
  errors: Errors
  onInput: (value: string) => void
  type?: 'text' | 'url' | 'date' | 'area' | undefined
  hint?: string | undefined
  placeholder?: string | undefined
  preview?: ((link: string) => string) | undefined
}

const Input = ({ path, label, value, errors, onInput, type = 'text', hint, placeholder, preview }: InputProps) => {
  const error = errors[path]
  const shared = {
    id: path, value, placeholder, 'aria-invalid': !!error, 'aria-describedby': `${path}-help`,
    onInput: (e: { currentTarget: { value: string } }) => onInput(e.currentTarget.value),
  }
  return (
    <div class="field">
      <label for={path}>{label}</label>
      {type === 'area'
        ? <textarea {...shared} rows={path === 'message' ? 5 : 2} />
        : type === 'date'
          ? <input {...shared} type="date" />
          : <input {...shared} type="text" autocomplete="off" {...(type === 'url' && { inputMode: 'url', autocapitalize: 'off' })} />}
      <small id={`${path}-help`} class={error ? 'error' : ''}>{error ?? hint}</small>
      {preview && value.startsWith('https://') && <LinkPreview src={preview(value)} />}
    </div>
  )
}

type ChoiceProps<T extends string> = {
  legend: string
  options: Readonly<Record<T, { name: string }>>
  value: T
  background: (id: T) => string
  onPick: (id: T) => void
}

const Choice = <T extends string>({ legend, options, value, background, onPick }: ChoiceProps<T>) => (
  <fieldset class="choice">
    <legend>{legend}: {options[value].name}</legend>
    {(Object.keys(options) as T[]).map(id => (
      <label key={id} title={options[id].name} style={{ background: background(id) }}>
        <input type="radio" name={legend} checked={id === value} aria-label={options[id].name} onChange={() => onPick(id)} />
      </label>
    ))}
  </fieldset>
)

type GiftFormProps = { gift: Gift; index: number; errors: Errors; onChange: (gift: Gift) => void; onRemove: (() => void) | undefined }

const GiftForm = ({ gift, index, errors, onChange, onRemove }: GiftFormProps) => (
  <div class="gift-form" role="group" aria-labelledby={`gift-${index}`}>
    <header>
      <h3 id={`gift-${index}`}>Pacchetto {index + 1}</h3>
      {onRemove && <button type="button" aria-label={`Rimuovi pacchetto ${index + 1}`} onClick={onRemove}>Rimuovi</button>}
    </header>
    <div class="field">
      <label for={`kind-${index}`}>Cosa c’è dentro</label>
      <select id={`kind-${index}`} value={gift.kind} onChange={e => onChange({ ...blankGift(e.currentTarget.value as Kind), title: gift.title, note: gift.note })}>
        {Object.entries(kinds).map(([kind, { name }]) => <option key={kind} value={kind}>{name}</option>)}
      </select>
    </div>
    {Object.entries(kinds[gift.kind].fields).map(([name, field]) => (
      <Input key={name} {...field} path={`gifts.${index}.${name}`} errors={errors}
        value={(gift as Record<string, string>)[name] ?? ''}
        onInput={value => onChange({ ...gift, [name]: value })} />
    ))}
  </div>
)

const Share = ({ url, to }: { url: string; to: string }) => {
  const [label, copy] = useCopy('Copia il link')
  const box = useRef<HTMLElement>(null)
  useEffect(() => box.current?.scrollIntoView({ block: 'center' }), [url])
  return (
    <section class="share" ref={box} role="status">
      <h2>Il regalo per {to} è pronto</h2>
      <p>Il regalo è tutto dentro questo link: chi lo ha può aprirlo, quindi mandalo solo a {to}. Conservane una copia, perché non si può recuperare.</p>
      <div class="row">
        {'share' in navigator && (
          <button type="button" class="primary" onClick={() => navigator.share({ text: `${to}, c’è un regalo da scartare`, url }).catch(() => {})}>Invia</button>
        )}
        <button type="button" onClick={() => copy(url)}>{label}</button>
        <a class="button" href={url} target="_blank" rel="noopener">Provalo</a>
      </div>
    </section>
  )
}

export const Create = () => {
  const [draft, setDraft] = useState(loadDraft)
  const [errors, setErrors] = useState<Errors>({})
  const [url, setUrl] = useState('')
  const { wrapping, gifts } = draft

  const update = (change: Partial<Present>) => {
    const next = { ...draft, ...change }
    setDraft(next)
    setUrl('') // the old link no longer matches
    storage.set(draftKey, JSON.stringify(next))
  }
  const wrap = (change: Partial<Present['wrapping']>) => update({ wrapping: { ...wrapping, ...change } })
  const text = (key: 'to' | 'from' | 'message') => ({ path: key, value: draft[key], errors, onInput: (value: string) => update({ [key]: value }) })

  const submit = async (e: Event) => {
    e.preventDefault()
    const result = validate(draft)
    setErrors(result.ok ? {} : result.errors)
    if (result.ok) setUrl(`${location.href.split('#')[0]}#${await encode(result.present)}`)
    else requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
  }

  return (
    <main class="create" style={themeStyle(wrapping)}>
      <header>
        <h1>Impacchetta un regalo</h1>
        <p>Scegli la carta, scrivi il biglietto e manda il link. Chi lo riceve strappa la carta con il dito.</p>
      </header>
      <div class="preview"><Paper wrapping={wrapping} label={`Per ${draft.to || '…'}`} /></div>
      <form onSubmit={submit} noValidate>
        <section>
          <Choice<PatternId> legend="Carta" options={patterns} value={wrapping.pattern}
            background={id => `url("${tileUrl(id, wrapping.color)}") center / 40px`} onPick={pattern => wrap({ pattern })} />
          <Choice<ColorId> legend="Colori" options={colors} value={wrapping.color}
            background={id => `linear-gradient(135deg, ${colors[id].paper} 50%, ${colors[id].motif} 50% 75%, ${colors[id].accent} 75%)`}
            onPick={color => wrap({ color })} />
          <Choice legend="Nastro" options={ribbons} value={wrapping.ribbon}
            background={id => ribbons[id].color} onPick={ribbon => wrap({ ribbon })} />
        </section>
        <section>
          <h2>Biglietto</h2>
          <Input {...text('to')} label="Per" />
          <Input {...text('message')} label="Dedica (facoltativa)" type="area" />
          <Input {...text('from')} label="Firma (facoltativa)" />
        </section>
        <section>
          <h2>Regali</h2>
          {gifts.map((gift, i) => (
            <GiftForm key={i} gift={gift} index={i} errors={errors}
              onChange={g => update({ gifts: gifts.with(i, g) })}
              onRemove={gifts.length > 1 ? () => { setErrors({}); update({ gifts: gifts.toSpliced(i, 1) }) } : undefined} />
          ))}
          {gifts.length < maxGifts && (
            <button type="button" onClick={() => update({ gifts: [...gifts, blankGift('voucher')] })}>Aggiungi un pacchetto</button>
          )}
        </section>
        <button class="primary">Crea il link</button>
        {url && <Share url={url} to={draft.to} />}
        <div class="row foot">
          <small>La bozza resta su questo dispositivo.</small>
          <button type="button" class="quiet" onClick={() => { setErrors({}); update(blankPresent); storage.remove(draftKey) }}>Svuota tutto</button>
        </div>
      </form>
    </main>
  )
}
