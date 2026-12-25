import type { ComponentChildren } from 'preact'
import { useState } from 'preact/hooks'

/** An external image that gives way to `fallback` when it cannot be loaded. */
export const Picture = ({ src, fallback = null }: { src: string; fallback?: ComponentChildren }) => {
  const [failed, setFailed] = useState('')
  return src && failed !== src
    ? <img src={src} alt="" referrerpolicy="no-referrer" onError={() => setFailed(src)} />
    : <>{fallback}</>
}
