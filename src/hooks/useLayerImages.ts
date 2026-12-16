import { useEffect, useState } from 'react'
import type { TemplateDef } from '../types'
import { prepareLayerImages, type LayerImages } from '../lib/layers'

interface Loaded {
  template: TemplateDef
  layers: LayerImages
}

/**
 * Fondo y adornos de la plantilla como HTMLImageElement, listos para el
 * lienzo de exportación. Devuelve `null` mientras cargan.
 *
 * Los archivos son los mismos que el editor acaba de dibujar, así que salen
 * de la caché del navegador: la vista de impresión aparece sin espera.
 *
 * Como en `useImage`, el estado solo se toca en el callback de carga y el
 * resultado se deriva comparando la plantilla cargada con la actual: así un
 * cambio de plantilla se "reinicia" solo, sin un setState de más por render.
 */
export function useLayerImages(
  template: TemplateDef | null,
): LayerImages | null {
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    if (!template) return
    let cancelled = false
    void prepareLayerImages(template).then((layers) => {
      if (!cancelled) setLoaded({ template, layers })
    })
    return () => {
      cancelled = true
    }
  }, [template])

  if (!template) return null
  // Se compara el objeto y no el id: la versión pintada con el color del
  // vestido comparte id con la original y trae otras capas.
  return loaded?.template === template ? loaded.layers : null
}
