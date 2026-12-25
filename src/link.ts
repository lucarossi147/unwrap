import { type Present, validate } from './gift.ts'

/**
 * The whole gift travels in the URL fragment (`#1.…`), which browsers never send to the server.
 * Format: version, dot, base64url(deflate(JSON)).
 */
const version = '1.'

const pipe = async (bytes: Uint8Array<ArrayBuffer>, through: ReadableWritablePair<Uint8Array<ArrayBuffer>, BufferSource>) =>
  new Uint8Array(await new Response(new Response(bytes).body!.pipeThrough(through)).arrayBuffer())

const toBase64Url = (bytes: Uint8Array) =>
  btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''))
    .replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')

const fromBase64Url = (s: string) =>
  Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))

export const encode = async (present: Present): Promise<string> =>
  version + toBase64Url(await pipe(new TextEncoder().encode(JSON.stringify(present)), new CompressionStream('deflate-raw')))

/** `null` if the link is truncated, tampered with or of an unknown version. */
export const decode = async (fragment: string): Promise<Present | null> => {
  if (!fragment.startsWith(version)) return null
  try {
    const json = await pipe(fromBase64Url(fragment.slice(version.length)), new DecompressionStream('deflate-raw'))
    const result = validate(JSON.parse(new TextDecoder().decode(json)))
    return result.ok ? result.present : null
  } catch {
    return null
  }
}
