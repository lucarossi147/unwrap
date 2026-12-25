import { useState } from 'preact/hooks'
import type { Present } from '../gift.ts'
import { storage } from '../storage.ts'
import { GiftView } from './GiftView.tsx'
import { Paper } from './Paper.tsx'
import { themeStyle } from './theme.ts'

const Card = ({ to, from, message }: Present) => (
  <section class="card">
    <h1 class="hand">Per {to}</h1>
    {message && <p class="hand message">{message}</p>}
    {from && <p class="hand from">{from}</p>}
  </section>
)

/** Steps: card, one parcel at a time, summary. Whoever has opened everything lands on the summary. */
type Step = 'card' | number | 'all'

export const Receive = ({ present, id }: { present: Present; id: string }) => {
  const key = `opened:${id.slice(-32)}`
  const [step, setStep] = useState<Step>(storage.get(key) ? 'all' : 'card')
  const [opened, setOpened] = useState(false)
  const { gifts, wrapping, to } = present
  const gift = typeof step === 'number' ? gifts[step] : undefined

  const go = (next: Step) => {
    setOpened(false)
    setStep(next)
    scrollTo(0, 0)
  }
  const isLast = typeof step === 'number' && step === gifts.length - 1

  return (
    <main class="receive" style={themeStyle(wrapping)}>
      {step === 'card' && (
        <>
          <Card {...present} />
          <button type="button" class="primary" onClick={() => go(0)}>
            {gifts.length === 1 ? 'Vai al regalo' : `Vai ai ${gifts.length} regali`}
          </button>
        </>
      )}
      {typeof step === 'number' && gift && (
        <>
          <p class="hint" aria-live="polite">
            {opened ? '' : 'Strappa la carta con il dito'}
            {gifts.length > 1 && !opened && ` (${step + 1} di ${gifts.length})`}
          </p>
          <Paper key={step} wrapping={wrapping} label={`Per ${to}`} onOpen={() => {
            setOpened(true)
            if (isLast) storage.set(key, '1')
          }}>
            <GiftView gift={gift} />
          </Paper>
          {opened && (!isLast || gifts.length > 1) && (
            <button type="button" class="primary" onClick={() => go(isLast ? 'all' : step + 1)}>
              {isLast ? 'Rivedi tutto' : 'Prossimo pacchetto'}
            </button>
          )}
        </>
      )}
      {step === 'all' && (
        <>
          <Card {...present} />
          {gifts.map((g, i) => <GiftView key={i} gift={g} />)}
          <button type="button" onClick={() => go('card')}>Scarta di nuovo</button>
        </>
      )}
    </main>
  )
}
