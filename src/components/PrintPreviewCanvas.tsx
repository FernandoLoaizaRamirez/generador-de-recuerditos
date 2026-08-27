import { useMemo, useRef } from 'react'
import type Konva from 'konva'
import type { Project, TemplateDef } from '../types'
import { useContainerSize } from '../hooks/useContainerSize'
import { useFontsReady } from '../hooks/useFontsReady'
import { useLayerImages } from '../hooks/useLayerImages'
import { useSlotImages } from '../hooks/useSlotImages'
import { ExportStage } from './ExportStage'
import { FoldGuide } from './canvas/FoldGuide'

interface Props {
  project: Project
  template: TemplateDef
}

/**
 * La hoja tal como sale del archivo: mitad superior girada 180°, sin
 * placeholders ni ayudas del editor.
 *
 * Monta el MISMO `ExportStage` que genera el PNG/PDF en vez de repintar la
 * escena por su cuenta. Una imitación propia se vería igual el primer día y
 * divergiría a la primera plantilla nueva, y el sentido de esta vista es
 * justo el contrario: que lo que se ve aquí sea lo que se imprime.
 *
 * Única diferencia con el archivo: las fotos son las reducidas de pantalla
 * (las mismas del editor), no las originales de IndexedDB. Cambia el grano,
 * no el encuadre ni la posición.
 */
export function PrintPreviewCanvas({ project, template }: Props) {
  const { ref, width } = useContainerSize<HTMLDivElement>()
  const layers = useLayerImages(template)
  const slotImages = useSlotImages(project)
  const stageRef = useRef<Konva.Stage>(null)

  const fontFamilies = useMemo(
    () => Array.from(new Set(template.textFields.map((t) => t.fontFamily))),
    [template],
  )
  const fontsReady = useFontsReady(fontFamilies)

  const W = template.canvas.width
  const H = template.canvas.height
  const scale = width > 0 ? width / W : 0
  const foldY = template.fold?.atY

  if (!layers || !fontsReady || scale === 0) {
    return (
      <div ref={ref} className="w-full">
        <div
          className="flex items-center justify-center bg-brand-pink-soft/40 text-xs text-brand-ink/50"
          style={{ aspectRatio: `${W} / ${H}` }}
        >
          Preparando la hoja…
        </div>
      </div>
    )
  }

  return (
    <div ref={ref} className="relative w-full">
      <div
        className="overflow-hidden"
        style={{ width: W * scale, height: H * scale }}
      >
        <div
          style={{
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            width: W,
            height: H,
          }}
        >
          <ExportStage
            project={project}
            template={template}
            images={{ ...layers, slotImages }}
            withBleed={false}
            cropMarks={false}
            stageRef={stageRef}
          />
        </div>
      </div>
      {foldY != null && (
        <FoldGuide top={foldY * scale} label="Aquí se dobla la hoja" />
      )}
    </div>
  )
}
