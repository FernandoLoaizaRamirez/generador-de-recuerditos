import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getTemplate } from '../templates'
import { useTintedTemplate } from '../hooks/useTintedTemplate'
import { hexToRgb } from '../lib/tint'
import { TemplateCanvas } from '../components/TemplateCanvas'
import { getProfile, saveProject } from '../lib/db'
import { createProjectFromTemplate } from '../lib/project'

/**
 * Vista previa de una plantilla renderizada a medidas reales en el lienzo
 * (modo solo lectura en la Fase 1). El botón "Usar esta plantilla" abrirá
 * el editor en la Fase 2.
 */
export function TemplatePreviewPage() {
  const { templateId } = useParams()
  const navigate = useNavigate()
  const template = templateId ? getTemplate(templateId) : undefined
  // `?vestido=rrggbb` llega desde la galería cuando ya se eligió el color del
  // vestido: la vista previa sale pintada y el proyecto nace con ese color.
  const [params] = useSearchParams()
  const raw = params.get('vestido')
  const dress = raw && hexToRgb(raw) ? `#${raw.replace(/^#/, '')}` : undefined
  const [shown] = useTintedTemplate(template, dress)

  const handleUse = async () => {
    if (!template) return
    const profile = await getProfile()
    const project = createProjectFromTemplate(template, profile)
    if (dress && template.tint) project.dressColor = dress
    await saveProject(project)
    navigate(`/editor/${project.id}`)
  }

  if (!template) {
    return (
      <div className="rounded-xl border border-dashed border-brand-gold-soft bg-white/60 p-10 text-center">
        <p className="text-brand-ink/70">No se encontró la plantilla.</p>
        <Link
          to="/plantillas"
          className="mt-4 inline-block text-sm font-medium text-brand-gold underline"
        >
          ← Volver a la galería
        </Link>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <Link
            to="/plantillas"
            className="text-sm text-brand-ink/60 hover:text-brand-ink"
          >
            ← Galería
          </Link>
          <h2 className="text-lg font-medium">{template.name}</h2>
        </div>
        <button
          type="button"
          onClick={() => void handleUse()}
          className="rounded-lg bg-brand-gold px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:brightness-105"
        >
          Usar esta plantilla
        </button>
      </div>

      <div className="mx-auto max-w-[460px]">
        <div className="overflow-hidden rounded-xl shadow-lg ring-1 ring-brand-gold-soft">
          <TemplateCanvas template={shown ?? template} />
        </div>
        <p className="mt-3 text-center text-xs text-brand-ink/50">
          {dress && template.tint
            ? 'Pintada con el color del vestido; en el editor se puede cambiar. '
            : ''}
          {template.fold
            ? 'Caballete plegable: se imprime en una hoja, se dobla por el centro y se para solo. '
            : ''}
          Tamaño real {template.canvas.width}×{template.canvas.height} px
          (4×6&quot; @ 300 DPI)
        </p>
      </div>
    </div>
  )
}
