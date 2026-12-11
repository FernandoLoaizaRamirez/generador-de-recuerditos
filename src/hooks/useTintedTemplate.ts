import { useEffect, useState } from 'react'
import type { TemplateDef } from '../types'
import { tintTemplate } from '../lib/tintTemplate'

interface Loaded {
  template: TemplateDef
  dress: string | undefined
  tinted: TemplateDef
}

/**
 * La plantilla pintada con el color del vestido, y si todavía se está
 * repintando. Mientras tanto (la primera vez tarda un momento; luego sale de
 * la caché) devuelve la última versión lista de esa plantilla, o la original.
 */
export function useTintedTemplate(
  template: TemplateDef | null | undefined,
  dress: string | undefined,
): [TemplateDef | null, boolean] {
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    if (!template) return
    let cancelled = false
    void tintTemplate(template, dress).then((tinted) => {
      if (!cancelled) setLoaded({ template, dress, tinted })
    })
    return () => {
      cancelled = true
    }
  }, [template, dress])

  if (!template) return [null, false]
  if (loaded && loaded.template === template) {
    return [loaded.tinted, loaded.dress !== dress]
  }
  return [template, Boolean(template.tint && dress)]
}
