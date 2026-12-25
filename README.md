# Unwrap

Digital gifts to unwrap: pick the paper, write the card, send the link. The recipient tears the paper off with a finger.

It handles voucher codes, purchases still on their way, homemade vouchers, and links to photos, videos or files. The interface is in Italian.

## How it works

There is no server. The whole gift is compressed into the link, after the `#`, which browsers never send to the host. So:

- anyone with the link can open the gift: send it only to its recipient;
- the content is compressed, **not encrypted**;
- a lost link cannot be recovered, and a sent one cannot be edited or revoked.

## Development

```sh
npm ci
npm run dev     # dev server
npm test        # tests, 80% minimum coverage
npm run build   # type check and build into dist/
```

## Deployment

Every push to `main` runs the tests and deploys. First time only: Settings, Pages, Source: **GitHub Actions**.

If you rename the repository, update `og:image` in `index.html`.
