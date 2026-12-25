import { useEffect, useState } from 'preact/hooks'
import type { Present } from '../gift.ts'
import { decode } from '../link.ts'
import { Create } from './Create.tsx'
import { Receive } from './Receive.tsx'

type View =
  | { name: 'loading' }
  | { name: 'create' }
  | { name: 'broken' }
  | { name: 'receive'; id: string; present: Present }

const route = async (fragment: string): Promise<View> => {
  if (!fragment) return { name: 'create' }
  const present = await decode(fragment)
  return present ? { name: 'receive', id: fragment, present } : { name: 'broken' }
}

export const App = () => {
  const [view, setView] = useState<View>({ name: 'loading' })
  useEffect(() => {
    const follow = async () => setView(await route(location.hash.slice(1)))
    void follow()
    addEventListener('hashchange', follow)
    return () => removeEventListener('hashchange', follow)
  }, [])

  switch (view.name) {
    case 'loading': return null
    case 'create': return <Create />
    case 'receive': return <Receive key={view.id} id={view.id} present={view.present} />
    case 'broken': return (
      <main class="receive">
        <h1>Questo link è incompleto</h1>
        <p>Probabilmente è stato tagliato durante l’invio. Chiedi a chi te l’ha mandato di copiarlo e inviarlo di nuovo.</p>
        <a class="button" href="#">Crea un regalo</a>
      </main>
    )
  }
}
