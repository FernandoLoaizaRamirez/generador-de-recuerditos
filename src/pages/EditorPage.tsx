import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type Konva from 'konva'
import { useEditorStore } from '../store/editorStore'
import { getTemplate } from '../templates'
import {
  collectOrphanImages,
  deleteImage,
  getProject,
  putImage,
  saveProject,
} from '../lib/db'
import { EditorCanvas } from '../components/EditorCanvas'
import { PrintPreviewCanvas } from '../components/PrintPreviewCanvas'
import { SlotPanel } from '../components/editor/SlotPanel'
import { TextPanel } from '../components/editor/TextPanel'
import { DressColorPanel } from '../components/editor/DressColorPanel'
import { useTintedTemplate } from '../hooks/useTintedTemplate'

// El modal de exportación (incluye jsPDF) se carga solo al abrirlo.
const ExportModal = lazy(() =>
  import('../components/editor/ExportModal').then((m) => ({
    default: m.ExportModal,
  })),
)

export function EditorPage() {
  const { projectId } = useParams()
  const navigate = useNavigate()

  const init = useEditorStore((s) => s.init)
  const project = useEditorStore((s) => s.project)
  const template = useEditorStore((s) => s.template)
  const baseTemplate = useEditorStore((s) => s.baseTemplate)
  const dirty = useEditorStore((s) => s.dirty)
  const past = useEditorStore((s) => s.past)
  const future = useEditorStore((s) => s.future)
  const undo = useEditorStore((s) => s.undo)
  const redo = useEditorStore((s) => s.redo)
  const setName = useEditorStore((s) => s.setName)

  const [loadError, setLoadError] = useState(false)
  const [showExport, setShowExport] = useState(false)
  const [printView, setPrintView] = useState(false)
  const stageRef = useRef<Konva.Stage>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const pendingSlotRef = useRef<string | null>(null)

  // Cargar proyecto + plantilla en el store.
  useEffect(() => {
    let cancelled = false
    if (!projectId) return
    void (async () => {
      const loaded = await getProject(projectId)
      const tpl = loaded ? getTemplate(loaded.templateId) : undefined
      if (cancelled) return
      if (!loaded || !tpl) {
        setLoadError(true)
        return
      }
      init(tpl, loaded)
    })()
    return () => {
      cancelled = true
    }
  }, [projectId, init])

  // Pintar la plantilla con el color del vestido. La versión pintada pasa al
  // store como la plantilla que se dibuja; el resto del editor no se entera.
  const [tinted, tintPending] = useTintedTemplate(
    baseTemplate,
    project?.dressColor,
  )
  useEffect(() => {
    if (tinted) useEditorStore.getState().setShownTemplate(tinted)
  }, [tinted])

  // Limpiar el store al salir y barrer las fotos que quedaron huérfanas.
  //
  // Reemplazar o quitar la foto de un hueco solo cambia la referencia; el
  // archivo anterior se quedaba en IndexedDB para siempre. No se puede borrar
  // en el momento porque deshacer volvería a apuntar a él: este es el primer
  // instante seguro, con el historial ya descartado por `reset()`.
  useEffect(
    () => () => {
      useEditorStore.getState().reset()
      void collectOrphanImages()
    },
    [],
  )

  const save = useCallback(async () => {
    const current = useEditorStore.getState().project
    if (!current) return
    let thumbnailBlobId = current.thumbnailBlobId
    const stage = stageRef.current
    if (stage) {
      try {
        const dataUrl = stage.toDataURL({
          pixelRatio: 0.3,
          mimeType: 'image/jpeg',
          quality: 0.8,
        })
        const blob = await (await fetch(dataUrl)).blob()
        if (thumbnailBlobId) await deleteImage(thumbnailBlobId)
        thumbnailBlobId = await putImage(blob)
      } catch {
        // Si falla la miniatura, igual guardamos el proyecto.
      }
    }
    const updated = { ...current, thumbnailBlobId, updatedAt: Date.now() }
    await saveProject(updated)
    useEditorStore.getState().applySaved(updated)
  }, [])

  // Autoguardado con debounce tras cada cambio (RF-32).
  useEffect(() => {
    if (!dirty) return
    const t = setTimeout(() => void save(), 1200)
    return () => clearTimeout(t)
  }, [dirty, project, save])

  const requestUpload = (slotId: string) => {
    pendingSlotRef.current = slotId
    fileInputRef.current?.click()
  }

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    const slotId = pendingSlotRef.current
    e.target.value = ''
    if (!file || !slotId) return
    const id = await putImage(file)
    useEditorStore.getState().setSlotImage(slotId, id)
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-dashed border-brand-gold-soft bg-white/60 p-10 text-center">
        <p className="text-brand-ink/70">No se encontró el proyecto.</p>
        <Link
          to="/"
          className="mt-4 inline-block text-sm font-medium text-brand-gold underline"
        >
          ← Volver a Mis proyectos
        </Link>
      </div>
    )
  }

  if (!project || !template) {
    return <p className="text-center text-brand-ink/60">Cargando editor…</p>
  }

  return (
    <div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onFileChange}
      />

      {/* Barra superior */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="text-sm text-brand-ink/60 hover:text-brand-ink"
          >
            ← Mis proyectos
          </Link>
          <input
            value={project.name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-md border border-brand-gold-soft bg-white px-2 py-1 text-sm font-medium"
            aria-label="Nombre del proyecto"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={undo}
            disabled={past.length === 0}
            className="rounded-md border border-brand-gold-soft bg-white px-3 py-1.5 text-sm disabled:opacity-40"
          >
            ↶ Deshacer
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={future.length === 0}
            className="rounded-md border border-brand-gold-soft bg-white px-3 py-1.5 text-sm disabled:opacity-40"
          >
            ↷ Rehacer
          </button>
          <span className="text-xs text-brand-ink/50">
            {dirty ? 'Guardando…' : 'Guardado ✓'}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="mx-auto w-full max-w-[460px] lg:mx-0">
          {/* Editar / ver como se imprime. El editor enseña las dos mitades al
              derecho para poder encuadrar; el archivo lleva la de arriba
              girada. Sin este botón, la única forma de comprobar que la hoja
              sale bien era exportarla. */}
          <div className="mb-2 flex gap-1 rounded-lg border border-brand-gold-soft bg-white p-1">
            {(
              [
                { vista: false, label: '✏️ Editar' },
                { vista: true, label: '🖨️ Ver como se imprime' },
              ] as const
            ).map((op) => (
              <button
                key={op.label}
                type="button"
                onClick={() => setPrintView(op.vista)}
                aria-pressed={printView === op.vista}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  printView === op.vista
                    ? 'bg-brand-pink-soft text-brand-ink'
                    : 'text-brand-ink/60 hover:bg-brand-pink-soft/50'
                }`}
              >
                {op.label}
              </button>
            ))}
          </div>
          <div className="relative overflow-hidden rounded-xl shadow-lg ring-1 ring-brand-gold-soft">
            {/* El lienzo de edición no se desmonta al pasar a vista de
                impresión: se esconde. De ese Stage sale la miniatura del
                proyecto en cada autoguardado, y desmontarlo dejaba la lista de
                «Mis proyectos» con la miniatura vieja. Va `invisible` y no
                `hidden` porque un elemento sin caja mide 0 de ancho, y con 0
                el lienzo no se dibuja. */}
            <div className={printView ? 'invisible absolute inset-0' : ''}>
              <EditorCanvas
                stageRef={stageRef}
                onRequestUpload={requestUpload}
              />
            </div>
            {printView && (
              <PrintPreviewCanvas project={project} template={template} />
            )}
          </div>
          <p className="mt-2 text-center text-xs text-brand-ink/50">
            {printView
              ? 'Así sale el archivo: la mitad de arriba va girada 180° para que, al doblar la hoja por el centro, las dos caras queden derechas.'
              : 'Toca un hueco para subir una foto · arrastra para encuadrar · rueda para acercar'}
          </p>
        </div>

        <div className="space-y-6">
          <DressColorPanel pending={tintPending} />
          <SlotPanel onRequestUpload={requestUpload} />
          <TextPanel />
          <button
            type="button"
            onClick={() => setShowExport(true)}
            // No exportar a medio pintar: saldría el color anterior.
            disabled={tintPending}
            className="w-full rounded-lg bg-brand-gold px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-105 disabled:opacity-50"
          >
            🖨️ Exportar para imprimir
          </button>
          <button
            type="button"
            onClick={() => void save()}
            className="w-full rounded-lg border border-brand-gold-soft bg-white px-4 py-2 text-sm"
          >
            Guardar
          </button>
          <button
            type="button"
            onClick={() => navigate(`/plantillas/${template.id}`)}
            className="w-full rounded-lg border border-brand-gold-soft bg-white px-4 py-2 text-sm"
          >
            Ver plantilla original
          </button>
        </div>
      </div>

      {showExport && (
        <Suspense fallback={null}>
          <ExportModal
            project={project}
            template={template}
            onClose={() => setShowExport(false)}
          />
        </Suspense>
      )}
    </div>
  )
}
