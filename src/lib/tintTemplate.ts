import type { OverlayLayer, TemplateDef } from '../types'
import { loadImage } from './layers'
import { resolveOverlay } from './overlay'
import { tintHex, tintParams, tintPixels, type TintParams } from './tint'

/**
 * Versión de una plantilla pintada con el color del vestido.
 *
 * Devuelve otro `TemplateDef` con las mismas medidas en el que cada capa
 * apunta a una copia repintada (URL de blob) y los colores de texto ya van
 * en el tono nuevo. Así el editor, la vista de impresión y el PDF lo dibujan
 * sin saber que existe el tinte: es la misma idea que la fábrica de
 * caballetes, el motor no cambia.
 *
 * Todo ocurre en el dispositivo, en un lienzo fuera de pantalla.
 */

/** Capas ya repintadas, por archivo + medidas + cuenta. */
const cache = new Map<string, Promise<string>>()

function key(src: string, w: number, h: number, p: TintParams) {
  const cuenta = [p.hueFrom, p.hueTo, p.shift, p.satK, p.gamma]
    .map((n) => n.toFixed(3))
    .join(',')
  return `${src}|${w}x${h}|${cuenta}`
}

/**
 * Repinta una imagen a `w`×`h` (las medidas con que se dibuja en el lienzo
 * de 300 DPI) y devuelve una URL de blob. Si algo falla, devuelve el
 * original: mejor un recuerdito en su color de siempre que uno sin fondo.
 */
export function tintImageUrl(
  src: string,
  w: number,
  h: number,
  p: TintParams,
): Promise<string> {
  const k = key(src, w, h, p)
  let hit = cache.get(k)
  if (!hit) {
    hit = (async () => {
      try {
        const img = await loadImage(src)
        // Un PNG más grande que su hueco conserva su detalle; un SVG se
        // rasteriza a la medida de impresión.
        const scale = Math.min(2, Math.max(1, (img.naturalWidth || 0) / w))
        const cw = Math.round(w * scale)
        const ch = Math.round(h * scale)
        const canvas = document.createElement('canvas')
        canvas.width = cw
        canvas.height = ch
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) return src
        ctx.drawImage(img, 0, 0, cw, ch)
        const data = ctx.getImageData(0, 0, cw, ch)
        tintPixels(p, data.data)
        ctx.putImageData(data, 0, 0)
        const blob = await new Promise<Blob | null>((r) =>
          canvas.toBlob(r, 'image/png'),
        )
        return blob ? URL.createObjectURL(blob) : src
      } catch {
        cache.delete(k)
        return src
      }
    })()
    cache.set(k, hit)
  }
  return hit
}

/**
 * Plantilla pintada con el vestido. Si la plantilla no admite tinte, el
 * vestido es neutro (blanco, negro, plata) o no hay vestido, devuelve la
 * misma plantilla.
 */
export async function tintTemplate(
  template: TemplateDef,
  dressColor: string | undefined,
): Promise<TemplateDef> {
  if (!template.tint || !dressColor) return template
  const p = tintParams(template.tint, dressColor)
  if (!p) return template

  const { canvas } = template
  const layer = async (l: OverlayLayer): Promise<OverlayLayer> => {
    const o = resolveOverlay(l, canvas)
    const src = await tintImageUrl(o.src, o.width, o.height, p)
    return { src, x: o.x, y: o.y, width: o.width, height: o.height }
  }

  const [background, underlays, overlays, frames] = await Promise.all([
    tintImageUrl(template.background, canvas.width, canvas.height, p),
    Promise.all((template.underlays ?? []).map(layer)),
    Promise.all(template.overlays.map(layer)),
    Promise.all(
      template.photoSlots.map((s) =>
        s.frameOverlay
          ? tintImageUrl(s.frameOverlay, s.width, s.height, p)
          : Promise.resolve(undefined),
      ),
    ),
  ])

  const tc = (c: string) => tintHex(p, c)
  return {
    ...template,
    background,
    ...(template.underlays ? { underlays } : {}),
    overlays,
    photoSlots: template.photoSlots.map((s, i) => ({
      ...s,
      ...(frames[i] ? { frameOverlay: frames[i] } : {}),
      ...(s.paper ? { paper: tc(s.paper) } : {}),
    })),
    textFields: template.textFields.map((f) => ({
      ...f,
      color: tc(f.color),
      ...(f.gradient
        ? {
            gradient: {
              ...f.gradient,
              colorStops: f.gradient.colorStops.map((c) =>
                typeof c === 'string' ? tc(c) : c,
              ),
            },
          }
        : {}),
      ...(f.stroke
        ? { stroke: { ...f.stroke, color: tc(f.stroke.color) } }
        : {}),
    })),
  }
}
