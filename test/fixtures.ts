import type { Present } from '../src/gift.ts'

export const present: Present = {
  to: 'Anna',
  from: 'Il tuo Luca',
  message: 'Così è più bello ❤️\nBuon Natale!',
  wrapping: { pattern: 'oranges', color: 'citrus', ribbon: 'green' },
  gifts: [
    { kind: 'voucher', title: 'Amazon', amount: '50 €', code: 'ABCD-EFGH', url: '', until: '2027-12-31', note: 'Per i libri' },
    { kind: 'arriving', title: 'Scarpette', photo: 'https://example.com/a.jpg', eta: '2027-01-07', url: 'https://example.com/track', note: '' },
    { kind: 'promise', title: 'Una cena', until: '', note: '' },
    { kind: 'media', title: 'Foto', url: 'https://photos.google.com/x', note: '' },
  ],
}
