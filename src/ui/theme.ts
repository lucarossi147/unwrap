import type { Wrapping } from '../gift.ts'
import { colors, tileUrl } from '../wrapping.ts'

export const themeStyle = ({ pattern, color }: Wrapping) => ({
  '--table': colors[color].table,
  '--ink': colors[color].ink,
  '--tile': `url("${tileUrl(pattern, color)}")`,
})
