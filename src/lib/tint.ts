/**
 * Pinta un diseño con el color del vestido.
 *
 * Cada plantilla que lo admite declara en `tint` qué color «manda» en su arte
 * (el rosa de las mariposas, el lila del fondo…) y el rango de tonos que
 * forma ese color. Aquí se mueve SOLO ese rango hacia el tono del vestido:
 * el oro, los blancos y los grises quedan como están, así que un marco
 * dorado sigue dorado aunque las flores pasen a azul.
 *
 * Es TypeScript puro (sin lienzo) para poder probarlo y para que el editor,
 * la vista de impresión y el PDF usen exactamente la misma cuenta.
 */

import type { TintSpec } from '../types'

/** Cuenta ya preparada para un vestido concreto. */
export interface TintParams {
  hueFrom: number
  hueTo: number
  /** Giro de tono en grados. */
  shift: number
  /** Factor de saturación. */
  satK: number
  /** Gamma sobre el brillo. */
  gamma: number
}

/** Grados de orilla suave a cada lado del rango. */
const FEATHER = 10
/**
 * Debajo de esta saturación el píxel cuenta como blanco o gris y no se toca.
 * Arriba de `SAT_FULL` se repinta completo; entre los dos, a medias.
 */
const SAT_MIN = 0.04
const SAT_FULL = 0.1
/**
 * Un vestido con menos saturación que esto (blanco, negro, plata) no tiene
 * un tono que copiar: el diseño se queda como viene.
 */
const DRESS_SAT_MIN = 0.14
const DRESS_VAL_MIN = 0.14

export interface Hsv {
  h: number
  s: number
  v: number
}

export function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  let h = m[1]
  if (h.length === 3) h = [...h].map((c) => c + c).join('')
  const n = parseInt(h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function rgbToHex(r: number, g: number, b: number): string {
  const c = (x: number) =>
    Math.max(0, Math.min(255, Math.round(x)))
      .toString(16)
      .padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`
}

/** RGB 0..255 → HSV con h en 0..360 y s, v en 0..1. */
export function rgbToHsv(r: number, g: number, b: number): Hsv {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  const v = max / 255
  const s = max === 0 ? 0 : d / max
  let h = 0
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h = (h * 60 + 360) % 360
  }
  return { h, s, v }
}

export function hsvToRgb(
  h: number,
  s: number,
  v: number,
): [number, number, number] {
  const hh = (((h % 360) + 360) % 360) / 60
  const c = v * s
  const x = c * (1 - Math.abs((hh % 2) - 1))
  const m = v - c
  let r = 0
  let g = 0
  let b = 0
  if (hh < 1) [r, g, b] = [c, x, 0]
  else if (hh < 2) [r, g, b] = [x, c, 0]
  else if (hh < 3) [r, g, b] = [0, c, x]
  else if (hh < 4) [r, g, b] = [0, x, c]
  else if (hh < 5) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
}

const clamp = (x: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, x))

/** Distancia (0..180) de `h` al arco [from, to], que puede cruzar el 0. */
export function hueDistanceToRange(
  h: number,
  from: number,
  to: number,
): number {
  const span = (((to - from) % 360) + 360) % 360
  const rel = (((h - from) % 360) + 360) % 360
  if (rel <= span) return 0
  return Math.min(rel - span, 360 - rel)
}

/** El vestido no tiene tono propio (blanco, negro, plata, gris). */
export function isNeutralDress(hex: string): boolean {
  const rgb = hexToRgb(hex)
  if (!rgb) return true
  const { s, v } = rgbToHsv(...rgb)
  return s < DRESS_SAT_MIN || v < DRESS_VAL_MIN
}

/**
 * Prepara la cuenta para un vestido. Devuelve `null` cuando no hay nada que
 * pintar: vestido neutro, color ilegible o casi igual al original.
 */
export function tintParams(
  spec: TintSpec,
  dressHex: string,
): TintParams | null {
  const base = hexToRgb(spec.base)
  const dress = hexToRgb(dressHex)
  if (!base || !dress || isNeutralDress(dressHex)) return null
  const b = rgbToHsv(...base)
  const d = rgbToHsv(...dress)
  let shift = d.h - b.h
  if (shift > 180) shift -= 360
  if (shift < -180) shift += 360
  const satK = clamp(d.s / Math.max(b.s, 0.05), 0.6, 1.4)
  // Gamma que lleva el brillo del original al del vestido. Acotada: un
  // vestido azul marino no debe volver negro un fondo pastel.
  const lb = Math.log(clamp(b.v, 0.05, 0.98))
  const ld = Math.log(clamp(d.v, 0.05, 0.98))
  const gamma = clamp(ld / lb, 0.7, 1.5)
  const casiIgual =
    Math.abs(shift) < 2 &&
    Math.abs(satK - 1) < 0.05 &&
    Math.abs(gamma - 1) < 0.05
  if (casiIgual) return null
  return { hueFrom: spec.hueFrom, hueTo: spec.hueTo, shift, satK, gamma }
}

/** Cuánto se repinta un color (0 = nada, 1 = completo). */
function weight(p: TintParams, hsv: Hsv): number {
  if (hsv.s <= SAT_MIN) return 0
  const dist = hueDistanceToRange(hsv.h, p.hueFrom, p.hueTo)
  if (dist >= FEATHER) return 0
  const wHue = 1 - dist / FEATHER
  const wSat = clamp((hsv.s - SAT_MIN) / (SAT_FULL - SAT_MIN), 0, 1)
  return wHue * wSat
}

function tintRgb(
  p: TintParams,
  r: number,
  g: number,
  b: number,
): [number, number, number] {
  const hsv = rgbToHsv(r, g, b)
  const w = weight(p, hsv)
  if (w === 0) return [r, g, b]
  const [nr, ng, nb] = hsvToRgb(
    hsv.h + p.shift,
    clamp(hsv.s * p.satK, 0, 1),
    Math.pow(hsv.v, p.gamma),
  )
  return [r + (nr - r) * w, g + (ng - g) * w, b + (nb - b) * w]
}

/** Repinta un color CSS hex. Lo que no sea hex se devuelve igual. */
export function tintHex(p: TintParams, hex: string): string {
  const rgb = hexToRgb(hex)
  if (!rgb) return hex
  const [r, g, b] = tintRgb(p, ...rgb)
  return rgbToHex(r, g, b)
}

/**
 * Repinta píxeles RGBA en su lugar (el `data` de un `ImageData`). Los
 * transparentes se saltan; el alfa no cambia.
 */
export function tintPixels(p: TintParams, data: Uint8ClampedArray): void {
  // Muchos píxeles repiten color (fondos planos, SVG): una caché pequeña
  // evita repetir la conversión.
  const cache = new Map<number, number>()
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue
    const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
    let out = cache.get(key)
    if (out === undefined) {
      const [r, g, b] = tintRgb(p, data[i], data[i + 1], data[i + 2])
      out =
        (Math.round(clamp(r, 0, 255)) << 16) |
        (Math.round(clamp(g, 0, 255)) << 8) |
        Math.round(clamp(b, 0, 255))
      if (cache.size < 65536) cache.set(key, out)
    }
    data[i] = (out >> 16) & 255
    data[i + 1] = (out >> 8) & 255
    data[i + 2] = out & 255
  }
}
