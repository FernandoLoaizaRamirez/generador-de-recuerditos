import { useEffect, useRef, useState } from 'react'
import { useEditorStore } from '../../store/editorStore'
import { dominantColorOfFile } from '../../lib/colorMatch'
import { isNeutralDress, rgbToHex } from '../../lib/tint'
import { DRESS_PRESETS } from '../../lib/dressPresets'

/**
 * Color del vestido: pinta las flores, mariposas y fondos de la plantilla en
 * ese tono. Solo aparece en las plantillas que lo admiten (`template.tint`).
 */
export function DressColorPanel({ pending }: { pending: boolean }) {
  const template = useEditorStore((s) => s.baseTemplate)
  const dress = useEditorStore((s) => s.project?.dressColor)
  const setDressColor = useEditorStore((s) => s.setDressColor)
  const [photoError, setPhotoError] = useState(false)
  // El selector libre dispara un cambio por cada paso al arrastrar: se
  // espera a que se detenga para no repintar ni llenar el deshacer.
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const [custom, setCustom] = useState<string | null>(null)
  const pickLater = (hex: string) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setDressColor(hex)
      setCustom(null)
    }, 350)
  }

  if (!template?.tint) return null

  async function onPhoto(file: File | undefined) {
    if (!file) return
    setPhotoError(false)
    try {
      const c = await dominantColorOfFile(file)
      if (!c) throw new Error('sin color')
      setDressColor(rgbToHex(c.r, c.g, c.b))
    } catch {
      setPhotoError(true)
    }
  }

  return (
    <section>
      <h3 className="mb-1 text-sm font-semibold tracking-wide text-brand-ink/70">
        COLOR DEL VESTIDO
      </h3>
      <p className="mb-3 text-xs text-brand-ink/50">
        Las flores, mariposas y fondos toman este color. El dorado se queda
        dorado.
      </p>
      <div className="flex flex-wrap gap-2">
        {DRESS_PRESETS.map((p) => (
          <button
            key={p.hex}
            type="button"
            onClick={() => setDressColor(p.hex)}
            title={p.name}
            aria-label={p.name}
            aria-pressed={dress === p.hex}
            className={`h-7 w-7 rounded-full border shadow-sm transition ${
              dress === p.hex
                ? 'border-brand-ink ring-2 ring-brand-gold'
                : 'border-brand-gold-soft'
            }`}
            style={{ backgroundColor: p.hex }}
          />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <label className="flex items-center gap-2 rounded-md border border-brand-gold-soft bg-white px-2 py-1">
          Otro
          <input
            type="color"
            value={custom ?? dress ?? '#e07aa0'}
            onChange={(e) => {
              setCustom(e.target.value)
              pickLater(e.target.value)
            }}
            className="h-6 w-8 cursor-pointer border-0 bg-transparent p-0"
          />
        </label>
        <label className="cursor-pointer rounded-md border border-brand-gold-soft bg-white px-2 py-1">
          Sacar de una foto
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void onPhoto(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </label>
        <button
          type="button"
          onClick={() => setDressColor(undefined)}
          disabled={!dress}
          className="rounded-md border border-brand-gold-soft bg-white px-2 py-1 disabled:opacity-40"
        >
          Original
        </button>
        {pending && <span className="text-brand-ink/50">Pintando…</span>}
      </div>
      {dress && isNeutralDress(dress) && (
        <p className="mt-2 text-xs text-brand-ink/60">
          Ese color es blanco, negro o plateado: el diseño se queda en su color
          original.
        </p>
      )}
      {photoError && (
        <p className="mt-2 text-xs text-red-600">
          No se pudo sacar el color de esa foto.
        </p>
      )}
    </section>
  )
}
