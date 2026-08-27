import type { TemplateDef } from '../types'
import { resolveOverlay } from './overlay'

/**
 * Carga del fondo y los adornos de una plantilla.
 *
 * Vive fuera de `export.ts` porque la vista de impresión del editor necesita
 * justo esto, y `export.ts` arrastra jsPDF: importarlo desde el editor metería
 * medio megabyte de PDF en la pantalla donde nadie ha pedido todavía un PDF.
 */

/** Adorno ya cargado y posicionado, listo para dibujar. */
export interface ExportOverlay {
  img: HTMLImageElement
  x: number
  y: number
  width: number
  height: number
}

/**
 * Fondo y adornos ya cargados: la parte del render que depende de la
 * PLANTILLA y no del proyecto.
 */
export interface LayerImages {
  bg: HTMLImageElement
  underlays: ExportOverlay[]
  overlays: ExportOverlay[]
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`No se pudo cargar ${src}`))
    img.src = src
  })
}

/** Carga el fondo y los adornos de una plantilla, ya posicionados. */
export async function prepareLayerImages(
  template: TemplateDef,
): Promise<LayerImages> {
  const loadLayers = (layers: TemplateDef['overlays']) =>
    Promise.all(
      layers.map(async (layer): Promise<ExportOverlay> => {
        const o = resolveOverlay(layer, template.canvas)
        return {
          img: await loadImage(o.src),
          x: o.x,
          y: o.y,
          width: o.width,
          height: o.height,
        }
      }),
    )

  return {
    bg: await loadImage(template.background),
    underlays: await loadLayers(template.underlays ?? []),
    overlays: await loadLayers(template.overlays),
  }
}
