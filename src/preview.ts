const parse = (url: string) => {
  try {
    return new URL(url)
  } catch {
    return null
  }
}

const drive = ({ pathname, searchParams }: URL) => {
  const id = /\/file\/d\/([\w-]+)/.exec(pathname)?.[1] ?? (/^\/(open|uc)$/.test(pathname) ? searchParams.get('id') : null)
  return id ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1000` : ''
}

const youtube = (id: string | null | undefined) =>
  id && /^[\w-]+$/.test(id) ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : ''

/** The image showing what a link leads to, or '' when there is none (folders, albums, web pages). */
export const previewUrl = (link: string): string => {
  const url = parse(link)
  if (url?.protocol !== 'https:') return ''
  switch (url.hostname.replace(/^(www|m)\./, '')) {
    case 'drive.google.com': return drive(url)
    case 'youtu.be': return youtube(url.pathname.slice(1))
    case 'youtube.com': return youtube(url.searchParams.get('v') ?? /^\/shorts\/([^/]+)/.exec(url.pathname)?.[1])
    default: return /\.(avif|gif|jpe?g|png|webp)$/i.test(url.pathname) ? link : ''
  }
}

/** A photo field may also hold an image address we cannot recognize by its shape. */
export const photoUrl = (link: string) =>
  previewUrl(link) || (parse(link)?.protocol === 'https:' && parse(link)?.hostname !== 'drive.google.com' ? link : '')
