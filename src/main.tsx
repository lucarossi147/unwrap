import '@fontsource-variable/familjen-grotesk'
import '@fontsource/mansalva'
import { render } from 'preact'
import './style.css'
import { App } from './ui/App.tsx'

render(<App />, document.getElementById('app')!)
