import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { TemplateDef } from '../types'
import { dominantColorOfFile, rankByDress, type Rgb } from '../lib/colorMatch'
import { featuredTemplates, templates, templatesByCategory } from '../templates'
import { rgbToHex } from '../lib/tint'

function TemplateCard({
  template,
  dress,
}: {
  template: TemplateDef
  /** Hex del vestido, si ya se eligió: la vista previa sale pintada. */
  dress?: string
}) {
  const navigate = useNavigate()
  const query = dress && template.tint ? `?vestido=${dress.slice(1)}` : ''
  return (
    <li>
      <button
        type="button"
        onClick={() => navigate(`/plantillas/${template.id}${query}`)}
        className="group block w-full overflow-hidden rounded-xl border border-brand-gold-soft bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
      >
        <div className="aspect-[2/3] w-full overflow-hidden bg-brand-pink-soft">
          <img
            src={template.thumbnail}
            alt={`Plantilla ${template.name}`}
            className="h-full w-full object-cover transition group-hover:scale-[1.02]"
            loading="lazy"
          />
        </div>
        <div className="px-3 py-2.5">
          <p className="truncate text-sm font-medium">{template.name}</p>
          <p className="text-xs text-brand-ink/50">
            4×6&quot; · 300 DPI
            {template.tint ? ' · toma el color del vestido' : ''}
          </p>
        </div>
      </button>
    </li>
  )
}

/**
 * Galería de plantillas (RF-01), agrupada por evento. El orden de las
 * secciones y su rótulo salen de `CATEGORIES`; dentro de cada sección manda
 * el orden del registro `templates`.
 *
 * Las destacadas van además en una sección propia al principio: son los
 * diseños nuevos y estaban repartidos entre categorías, así que había que
 * buscarlos entre los 21. Siguen apareciendo en su categoría porque es como
 * se navega cuando ya sabes qué evento tienes entre manos.
 */
export function GalleryPage() {
  const groups = templatesByCategory()
  const featured = featuredTemplates()
  const plural = (n: number) => (n === 1 ? '' : 's')
  const [dress, setDress] = useState<Rgb | null>(null)
  const [dressError, setDressError] = useState(false)
  const suggested = dress ? rankByDress(templates, dress).slice(0, 4) : []
  const dressHex = dress ? rgbToHex(dress.r, dress.g, dress.b) : undefined

  async function onDressPhoto(file: File | undefined) {
    if (!file) return
    setDressError(false)
    try {
      setDress(await dominantColorOfFile(file))
    } catch {
      setDress(null)
      setDressError(true)
    }
  }

  return (
    <section>
      <h2 className="mb-1 text-lg font-medium">Elige una plantilla</h2>
      <p className="mb-8 text-sm text-brand-ink/60">
        {templates.length} plantilla{plural(templates.length)} disponible
        {plural(templates.length)} en {groups.length} categoría
        {plural(groups.length)}.
      </p>

      <div className="mb-8 flex flex-col gap-3 rounded-xl border border-brand-gold-soft bg-white p-4 text-sm sm:flex-row sm:items-center">
        <div className="flex-1">
          <p className="font-medium">¿De qué color es el vestido?</p>
          <p className="text-xs text-brand-ink/50">
            Sube una foto y te sugerimos diseños; los que dicen «toma el color
            del vestido» se abren ya pintados de ese color. La foto no sale de
            tu equipo.
          </p>
          {dressError && (
            <p className="mt-1 text-xs text-red-600">
              No se pudo leer esa foto. Prueba con otra.
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          {dress && (
            <span
              className="h-8 w-8 shrink-0 rounded-full border border-brand-gold-soft"
              style={{
                backgroundColor: `rgb(${dress.r | 0},${dress.g | 0},${dress.b | 0})`,
              }}
              title="Color detectado"
              aria-label="Color detectado"
              role="img"
            />
          )}
          <label
            htmlFor="dress-photo"
            className="inline-flex flex-1 cursor-pointer items-center justify-center rounded-lg border border-brand-gold bg-brand-pink-soft/50 px-4 py-2.5 font-medium text-brand-ink transition hover:bg-brand-pink-soft focus-within:ring-2 focus-within:ring-brand-gold sm:flex-none"
          >
            {dress ? 'Cambiar foto del vestido' : 'Subir foto del vestido'}
            <input
              id="dress-photo"
              type="file"
              accept="image/*"
              onChange={(e) => {
                void onDressPhoto(e.target.files?.[0])
                e.target.value = ''
              }}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {suggested.length > 0 && (
        <section className="mb-10 rounded-xl border border-brand-gold-soft bg-brand-pink-soft/40 p-4 sm:p-5">
          <h3 className="mb-4 text-base font-semibold tracking-tight">
            Sugeridas para ese vestido
          </h3>
          <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {suggested.map((template) => (
              <TemplateCard
                key={template.id}
                template={template}
                dress={dressHex}
              />
            ))}
          </ul>
        </section>
      )}

      {featured.length > 0 && (
        <section className="mb-10 rounded-xl border border-brand-gold-soft bg-brand-pink-soft/40 p-4 sm:p-5">
          <div className="mb-4 flex items-baseline gap-3">
            <h3 className="text-base font-semibold tracking-tight">
              ✦ Diseños nuevos
            </h3>
            <span className="text-xs text-brand-ink/50">
              también están en su categoría
            </span>
          </div>
          <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {featured.map((template) => (
              <TemplateCard
                key={template.id}
                template={template}
                dress={dressHex}
              />
            ))}
          </ul>
        </section>
      )}

      <div className="space-y-10">
        {groups.map((group) => (
          <section key={group.id}>
            <div className="mb-4 flex items-baseline gap-3 border-b border-brand-gold-soft pb-2">
              <h3 className="text-base font-semibold tracking-tight">
                {group.label}
              </h3>
              <span className="text-xs text-brand-ink/50">
                {group.items.length} plantilla{plural(group.items.length)}
              </span>
            </div>
            <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
              {group.items.map((template) => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  dress={dressHex}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  )
}
