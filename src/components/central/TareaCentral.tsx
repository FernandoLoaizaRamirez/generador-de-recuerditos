import { useEffect, useState } from 'react'
import {
  configCentral,
  crearCliente,
  describirResumen,
  equipoVinculado,
  leerTareaDeUrl,
  reportarPdf,
  vincularEquipo,
  type EquipoVinculado,
  type ResumenEvento,
} from '../../lib/central/conexion'

/** Aviso de la tarea que abrió la central, con el resumen del evento. */
export function TareaBanner() {
  const tarea = leerTareaDeUrl()
  const cfg = configCentral()
  const [equipo, setEquipo] = useState<EquipoVinculado | null>(equipoVinculado)
  const [resumen, setResumen] = useState<ResumenEvento | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!tarea?.evento || !cfg || !equipo) return
    let cancelado = false
    crearCliente(cfg, equipo)
      .getEventSummary(tarea.evento)
      .then((r) => !cancelado && setResumen(r))
      .catch(
        () =>
          !cancelado && setError('No se pudo leer el evento de la central.'),
      )
    return () => {
      cancelado = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tarea?.evento, equipo])

  if (!tarea) return null
  return (
    <div className="border-b border-brand-gold-soft bg-brand-gold/10 px-4 py-2 text-sm">
      <div className="mx-auto max-w-5xl space-y-1">
        {resumen ? (
          <p>
            <strong>Tarea de la central:</strong> {describirResumen(resumen)}
          </p>
        ) : (
          <p>
            <strong>Tarea de la central</strong> abierta.
          </p>
        )}
        {!cfg && (
          <p className="text-xs text-brand-ink/60">
            La central no está configurada en esta app; la tarea se lleva a
            mano.
          </p>
        )}
        {cfg && !equipo && <Vincular cfg={cfg} onListo={setEquipo} />}
        {error && <p className="text-xs text-red-700">{error}</p>}
      </div>
    </div>
  )
}

function Vincular({
  cfg,
  onListo,
}: {
  cfg: NonNullable<ReturnType<typeof configCentral>>
  onListo: (e: EquipoVinculado) => void
}) {
  const [codigo, setCodigo] = useState('')
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState<string | null>(null)
  return (
    <form
      className="flex flex-wrap items-center gap-2 text-xs"
      onSubmit={(e) => {
        e.preventDefault()
        setError(null)
        vincularEquipo(codigo, nombre.trim(), cfg).then(onListo, (err: Error) =>
          setError(err.message),
        )
      }}
    >
      <span>Vincula este equipo con el código de la central:</span>
      <input
        value={codigo}
        onChange={(e) => setCodigo(e.target.value)}
        placeholder="XXXX-XXXX-XXXX"
        aria-label="Código de vinculación"
        className="rounded border border-brand-gold-soft bg-white px-2 py-1"
      />
      <input
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        placeholder="Nombre del equipo"
        aria-label="Nombre del equipo"
        className="rounded border border-brand-gold-soft bg-white px-2 py-1"
      />
      <button
        type="submit"
        disabled={!codigo.trim() || !nombre.trim()}
        className="rounded bg-brand-gold px-2.5 py-1 font-medium text-white disabled:opacity-50"
      >
        Vincular
      </button>
      {error && <span className="text-red-700">{error}</span>}
    </form>
  )
}

/** En el modal de exportar: avisa a la central con el PDF ya descargado. */
export function ReportarACentral({ pdf }: { pdf: string | null }) {
  const tarea = leerTareaDeUrl()
  const cfg = configCentral()
  const equipo = equipoVinculado()
  const [estado, setEstado] = useState<'idle' | 'enviando' | 'listo'>('idle')
  const [error, setError] = useState<string | null>(null)
  if (!tarea || !cfg || !equipo) return null
  return (
    <div className="space-y-1 rounded-lg border border-brand-gold-soft bg-brand-gold/10 p-3 text-xs">
      <button
        type="button"
        disabled={!pdf || estado !== 'idle'}
        onClick={() => {
          if (!pdf) return
          setEstado('enviando')
          setError(null)
          reportarPdf(crearCliente(cfg, equipo), tarea.tarea, pdf, equipo).then(
            () => setEstado('listo'),
            () => {
              setEstado('idle')
              setError('La central no respondió; avisa la tarea a mano.')
            },
          )
        }}
        className="w-full rounded-lg bg-brand-gold px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {estado === 'listo'
          ? 'Enviada a revisión ✓'
          : estado === 'enviando'
            ? 'Avisando a la central…'
            : 'Enviar a revisión en la central'}
      </button>
      {!pdf && <p>Primero descarga el PDF.</p>}
      {error && <p className="text-red-700">{error}</p>}
    </div>
  )
}
