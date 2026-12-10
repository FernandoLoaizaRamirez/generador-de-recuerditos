/**
 * Sugerencia de plantilla según el color del vestido.
 *
 * Todo ocurre en el dispositivo: la foto se reduce en un canvas, se saca su
 * color dominante y se ordenan las plantillas por cercanía de tono con su
 * color de acento (el del lettering). Es una sugerencia, no una regla.
 */
import type { TemplateDef } from '../types'

export interface Rgb {
  r: number
  g: number
  b: number
}

/** [h 0..360, s 0..1, l 0..1] */
export function rgbToHsl({ r, g, b }: Rgb): [number, number, number] {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1))
  let h: number
  if (max === rn) h = ((gn - bn) / d) % 6
  else if (max === gn) h = (bn - rn) / d + 2
  else h = (rn - gn) / d + 4
  return [(h * 60 + 360) % 360, s, l]
}

export function parseHex(color: string): Rgb | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim())
  if (!m) return null
  let hex = m[1]
  if (hex.length === 3) hex = [...hex].map((c) => c + c).join('')
  const n = parseInt(hex, 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

/**
 * Color dominante de unos píxeles RGBA. Agrupa por tono (24 sectores) y pesa
 * por saturación, así el fondo gris/blanco/negro no le gana al vestido; solo
 * si casi todo es neutro devuelve el promedio de los neutros.
 */
export function dominantColor(data: ArrayLike<number>): Rgb | null {
  const bins = new Array(24).fill(0)
  const sums = Array.from({ length: 24 }, () => ({ r: 0, g: 0, b: 0, w: 0 }))
  let nr = 0
  let ng = 0
  let nb = 0
  let nn = 0
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (data[i + 3] < 128) continue
    const px = { r: data[i], g: data[i + 1], b: data[i + 2] }
    const [h, s, l] = rgbToHsl(px)
    if (s < 0.18 || l < 0.08 || l > 0.95) {
      nr += px.r
      ng += px.g
      nb += px.b
      nn++
      continue
    }
    const k = Math.floor(h / 15) % 24
    const w = s * (1 - Math.abs(2 * l - 1))
    bins[k] += w
    sums[k].r += px.r * w
    sums[k].g += px.g * w
    sums[k].b += px.b * w
    sums[k].w += w
  }
  let best = -1
  let bestW = 0
  bins.forEach((w, k) => {
    if (w > bestW) {
      bestW = w
      best = k
    }
  })
  if (best >= 0 && sums[best].w > 0) {
    const s = sums[best]
    return { r: s.r / s.w, g: s.g / s.w, b: s.b / s.w }
  }
  if (nn > 0) return { r: nr / nn, g: ng / nn, b: nb / nn }
  return null
}

function hueDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 360
  return Math.min(d, 360 - d)
}

/** Color de acento de la plantilla: el primer campo de texto con color hex. */
export function templateAccent(template: TemplateDef): Rgb | null {
  for (const field of template.textFields) {
    const rgb = parseHex(field.color)
    if (rgb) return rgb
  }
  return null
}

/**
 * Distancia entre el vestido y una plantilla (menor = más afín). Para un
 * vestido neutro (blanco, negro, gris) compara luminosidad; para uno de color,
 * el tono, con un pequeño peso a la saturación.
 */
export function colorDistance(dress: Rgb, accent: Rgb): number {
  const [dh, ds, dl] = rgbToHsl(dress)
  const [ah, as, al] = rgbToHsl(accent)
  if (ds < 0.18) return Math.abs(dl - al) * 180
  const hue = as < 0.12 ? 90 : hueDistance(dh, ah)
  return hue + Math.abs(ds - as) * 30
}

/** Plantillas ordenadas de más a menos afines al color del vestido. */
export function rankByDress(
  templates: TemplateDef[],
  dress: Rgb,
): TemplateDef[] {
  return templates
    .map((t, index) => {
      const accent = templateAccent(t)
      return { t, index, d: accent ? colorDistance(dress, accent) : Infinity }
    })
    .sort((a, b) => a.d - b.d || a.index - b.index)
    .map((x) => x.t)
}

/** Lee el color dominante de un archivo de imagen, reducido a ~64 px. */
export async function dominantColorOfFile(file: File): Promise<Rgb | null> {
  const bitmap = await createImageBitmap(file)
  try {
    const scale = 64 / Math.max(bitmap.width, bitmap.height)
    const w = Math.max(1, Math.round(bitmap.width * scale))
    const h = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(bitmap, 0, 0, w, h)
    return dominantColor(ctx.getImageData(0, 0, w, h).data)
  } finally {
    bitmap.close()
  }
}
