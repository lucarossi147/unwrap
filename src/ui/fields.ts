import type { Gift, Kind } from '../gift.ts'
import { photoUrl, previewUrl } from '../preview.ts'

type Field = Readonly<{ label: string; type?: 'text' | 'url' | 'date' | 'area'; hint?: string; placeholder?: string; preview?: (link: string) => string }>
type FieldsOf<K extends Kind> = Readonly<Record<Exclude<keyof Extract<Gift, { kind: K }>, 'kind'>, Field>>

const note: Field = { label: 'Due righe su questo regalo (facoltativo)', type: 'area' }

/** A field added to the model and forgotten here is a compile error. */
export const kinds: { readonly [K in Kind]: { name: string; fields: FieldsOf<K> } } = {
  voucher: {
    name: 'Buono acquisto',
    fields: {
      title: { label: 'Negozio', placeholder: 'Amazon' },
      amount: { label: 'Valore (facoltativo)', placeholder: '50 €' },
      code: { label: 'Codice (facoltativo)' },
      url: { label: 'Link per riscattarlo (facoltativo)', type: 'url', hint: 'Se c’è un codice Amazon, lo aggiungo io.' },
      until: { label: 'Scadenza (facoltativa)', type: 'date' },
      note,
    },
  },
  arriving: {
    name: 'Acquisto in arrivo',
    fields: {
      title: { label: 'Cosa sta arrivando', placeholder: 'Un paio di scarpette da arrampicata' },
      photo: { label: 'Link a una foto (facoltativo)', type: 'url', hint: 'Una foto su Drive o l’indirizzo di un’immagine, non la pagina del prodotto.', preview: photoUrl },
      eta: { label: 'Arrivo previsto (facoltativo)', type: 'date' },
      url: { label: 'Link per seguire la spedizione (facoltativo)', type: 'url' },
      note,
    },
  },
  promise: {
    name: 'Buono fatto da te',
    fields: {
      title: { label: 'Vale per', placeholder: 'Una cena cucinata da me' },
      until: { label: 'Scadenza (facoltativa)', type: 'date' },
      note,
    },
  },
  media: {
    name: 'Foto, video o file',
    fields: {
      title: { label: 'Titolo', placeholder: 'Le foto della nostra estate' },
      url: { label: 'Link', type: 'url', hint: 'Google Foto, Drive, YouTube… Controlla che chi ha il link possa aprirlo.', preview: previewUrl },
      note,
    },
  },
}
