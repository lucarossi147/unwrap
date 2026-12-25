/** Papers, colors and ribbons. Each pattern is a three-ink SVG tile, like block-printed paper. */

export type Palette = Readonly<{ name: string; paper: string; motif: string; accent: string; table: string; ink: string }>

export const colors = {
  fir: { name: 'Abete', paper: '#1f5b45', motif: '#f3c1c6', accent: '#ef5a3c', table: '#d5e6da', ink: '#123528' },
  pomegranate: { name: 'Melograno', paper: '#c42b3f', motif: '#ffd3cf', accent: '#5c0f2c', table: '#f6d3d8', ink: '#4d0c24' },
  night: { name: 'Notte', paper: '#26357a', motif: '#f8d35c', accent: '#8db4f5', table: '#d6dff6', ink: '#18214f' },
  citrus: { name: 'Agrumi', paper: '#f7ab1e', motif: '#d6431b', accent: '#256b4a', table: '#dcebc9', ink: '#17442f' },
  wisteria: { name: 'Glicine', paper: '#b7a1e8', motif: '#4a2889', accent: '#fff3b8', table: '#e8e0fa', ink: '#321a60' },
  sugar: { name: 'Confetto', paper: '#f8b3c9', motif: '#c01f58', accent: '#2a63b8', table: '#d9e8f8', ink: '#1c3a6b' },
} as const satisfies Record<string, Palette>

export const ribbons = {
  red: { name: 'Rosso', color: '#d9283f' },
  gold: { name: 'Oro', color: '#f0b32a' },
  white: { name: 'Bianco', color: '#ffffff' },
  green: { name: 'Verde', color: '#1f7a56' },
  blue: { name: 'Blu', color: '#3150c4' },
  pink: { name: 'Rosa', color: '#f58bb0' },
} as const satisfies Record<string, { name: string; color: string }>

type Tile = Readonly<{ name: string; size: number; draw: (p: Palette) => string }>

const at = (x: number, y: number, s: string, rotate = 0) => `<g transform="translate(${x} ${y}) rotate(${rotate})">${s}</g>`

const fir = (p: Palette) =>
  `<path fill="${p.motif}" d="M0-20 9-7H5L13 5H7L16 17H-16L-7 5H-13L-5-7H-9Z"/><path fill="${p.accent}" d="M-3 17H3V23H-3Z"/>`
const star = (fill: string, r: number) =>
  `<path fill="${fill}" d="M${Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8
    const k = i % 2 ? 0.34 : i % 4 ? 0.62 : 1
    return `${(Math.sin(a) * r * k).toFixed(1)} ${(-Math.cos(a) * r * k).toFixed(1)}`
  }).join('L')}Z"/>`
const heart = (fill: string) => `<path fill="${fill}" d="M0 13C-20-1-13-14-5-13-2-13 0-10 0-8 0-10 2-13 5-13 13-14 20-1 0 13Z"/>`
const orange = (p: Palette) =>
  `<circle r="15" fill="${p.motif}"/><circle r="12" fill="${p.paper}"/>${[0, 60, 120, 180, 240, 300]
    .map(a => `<path transform="rotate(${a})" fill="${p.motif}" d="M0-2 4.6-9.5Q0-12.5-4.6-9.5Z"/>`).join('')}`
const leaf = (fill: string) => `<path fill="${fill}" d="M-11 0Q0-10 11 0 0 10-11 0Z"/>`

export const patterns = {
  firs: { name: 'Abeti', size: 72, draw: p => at(18, 24, fir(p)) + at(54, 60, fir(p)) + at(54, 18, star(p.accent, 6)) + at(18, 58, star(p.accent, 6)) },
  stars: { name: 'Stelle', size: 72, draw: p => at(18, 18, star(p.motif, 16)) + at(54, 54, star(p.motif, 16)) + at(54, 18, star(p.accent, 7)) + at(18, 54, star(p.accent, 7)) },
  confetti: {
    name: 'Coriandoli', size: 80,
    draw: p => ([[12, 14, 20], [44, 10, 75], [68, 30, -30], [28, 40, 110], [56, 56, 10], [14, 66, -50], [40, 70, 50]] as const)
      .map(([x, y, a], i) => at(x, y, i % 3 === 2
        ? `<circle r="5" fill="${p.accent}"/>`
        : `<rect x="-8" y="-3" width="16" height="6" fill="${i % 2 ? p.accent : p.motif}"/>`, a)).join(''),
  },
  hearts: { name: 'Cuori', size: 64, draw: p => at(16, 16, heart(p.motif), -8) + at(48, 48, heart(p.motif), 8) + at(48, 16, `<circle r="3" fill="${p.accent}"/>`) + at(16, 48, `<circle r="3" fill="${p.accent}"/>`) },
  oranges: { name: 'Arance', size: 80, draw: p => at(20, 20, orange(p)) + at(60, 60, orange(p)) + at(58, 20, leaf(p.accent), -40) + at(20, 60, leaf(p.accent), 40) },
  stripes: { name: 'Righe', size: 48, draw: p => `<path fill="${p.motif}" d="M0 0H14V48H0Z"/><path fill="${p.accent}" d="M28 0H32V48H28Z"/>` },
} as const satisfies Record<string, Tile>

export type PatternId = keyof typeof patterns
export type ColorId = keyof typeof colors

export const tileUrl = (pattern: PatternId, color: ColorId) => {
  const { size, draw } = patterns[pattern]
  const palette = colors[color]
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    `<path fill="${palette.paper}" d="M0 0H${size}V${size}H0Z"/>${draw(palette)}</svg>`)}`
}
