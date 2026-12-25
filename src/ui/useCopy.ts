import { useState } from 'preact/hooks'

/** Copies to the clipboard and briefly reports how it went. */
export const useCopy = (label: string) => {
  const [text, setText] = useState(label)
  const copy = async (value: string) => {
    setText(await navigator.clipboard.writeText(value).then(() => 'Copiato', () => 'Copia non riuscita'))
    setTimeout(() => setText(label), 2000)
  }
  return [text, copy] as const
}
