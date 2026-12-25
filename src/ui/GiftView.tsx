import type { ComponentChildren } from 'preact'
import { describeArrival, formatDate } from '../dates.ts'
import { type Gift, redeemUrl } from '../gift.ts'
import { photoUrl, previewUrl } from '../preview.ts'
import { Picture } from './Picture.tsx'
import { useCopy } from './useCopy.ts'

/** Always shows the domain: recipients should know where a link leads. */
const Go = ({ href, children }: { href: string; children: ComponentChildren }) =>
  href ? (
    <p class="go">
      <a class="button" href={href} target="_blank" rel="noopener noreferrer">{children}</a>
      <small>{new URL(href).hostname}</small>
    </p>
  ) : null

const Until = ({ date }: { date: string }) => (date ? <p>Vale fino a {formatDate(date)}</p> : null)

const Code = ({ code }: { code: string }) => {
  const [label, copy] = useCopy('Copia codice')
  return (
    <div class="code">
      <output>{code}</output>
      <button type="button" onClick={() => copy(code)}>{label}</button>
    </div>
  )
}

const Body = ({ gift, today }: { gift: Gift; today: Date }) => {
  switch (gift.kind) {
    case 'voucher': return (
      <>
        <p>Buono</p>
        <h2>{gift.title}</h2>
        {gift.amount && <p class="amount">{gift.amount}</p>}
        {gift.code && <Code code={gift.code} />}
        <Until date={gift.until} />
        <Go href={redeemUrl(gift)}>Riscatta il buono</Go>
      </>
    )
    case 'arriving': return (
      <>
        <Picture src={photoUrl(gift.photo)} />
        <h2>{gift.title}</h2>
        <p>{gift.eta ? describeArrival(gift.eta, today) : 'È in arrivo'}</p>
        <Go href={gift.url}>Segui la spedizione</Go>
      </>
    )
    case 'promise': return (
      <>
        <p>Questo buono vale</p>
        <h2>{gift.title}</h2>
        <Until date={gift.until} />
      </>
    )
    case 'media': return (
      <>
        <Picture src={previewUrl(gift.url)} />
        <h2>{gift.title}</h2>
        <Go href={gift.url}>Guarda</Go>
      </>
    )
  }
}

export const GiftView = ({ gift, today = new Date() }: { gift: Gift; today?: Date }) => (
  <article class={`gift ${gift.kind}`}>
    <Body gift={gift} today={today} />
    {gift.note && <p class="hand">{gift.note}</p>}
  </article>
)
