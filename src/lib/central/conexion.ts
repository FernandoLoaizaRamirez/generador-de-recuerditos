import { CentralClient, type ResumenEvento } from './index'

/**
 * Conexión de Recuerditos con la central (videofilmaciones-yesenia-system).
 *
 * La central abre esta app con `?tarea=<id>` (y, si puede, `&evento=<id>`).
 * Con eso se lee el resumen del evento y, al terminar, se reporta la tarea en
 * `en_revision` con la ruta del PDF. Si la central no está configurada o no
 * responde, la app sigue igual: la tarea se lleva a mano.
 */

const CLAVE_TAREA = 'central.tarea'
const CLAVE_EQUIPO = 'central.equipo'

export interface TareaAbierta {
  tarea: string
  /** El resumen se pide por evento; la URL de apertura debe traerlo. */
  evento?: string
}

export interface EquipoVinculado {
  token: string
  nombre: string
}

export interface ConfigCentral {
  baseUrl: string
  apiKey: string
}

export function configCentral(): ConfigCentral | null {
  const baseUrl = import.meta.env.VITE_CENTRAL_URL as string | undefined
  const apiKey = import.meta.env.VITE_CENTRAL_KEY as string | undefined
  return baseUrl && apiKey ? { baseUrl, apiKey } : null
}

/** Lee `tarea`/`evento` de la URL (antes o dentro del hash) y los recuerda. */
export function leerTareaDeUrl(
  loc: Pick<Location, 'search' | 'hash'> = window.location,
  almacen: Storage = sessionStorage,
): TareaAbierta | null {
  const enHash = loc.hash.includes('?') ? loc.hash.split('?')[1] : ''
  for (const q of [loc.search, enHash]) {
    const p = new URLSearchParams(q)
    const tarea = p.get('tarea')?.trim()
    if (tarea) {
      const abierta: TareaAbierta = {
        tarea,
        evento: p.get('evento')?.trim() || undefined,
      }
      almacen.setItem(CLAVE_TAREA, JSON.stringify(abierta))
      return abierta
    }
  }
  try {
    const guardada = almacen.getItem(CLAVE_TAREA)
    return guardada ? (JSON.parse(guardada) as TareaAbierta) : null
  } catch {
    return null
  }
}

export function olvidarTarea(almacen: Storage = sessionStorage) {
  almacen.removeItem(CLAVE_TAREA)
}

export function equipoVinculado(
  almacen: Storage = localStorage,
): EquipoVinculado | null {
  try {
    const e = JSON.parse(almacen.getItem(CLAVE_EQUIPO) ?? 'null')
    return e?.token && e?.nombre ? (e as EquipoVinculado) : null
  } catch {
    return null
  }
}

/** Canjea el código de un solo uso que da la central (redeem_device_code). */
export async function vincularEquipo(
  codigo: string,
  nombre: string,
  cfg: ConfigCentral,
  f: typeof fetch = fetch,
  almacen: Storage = localStorage,
): Promise<EquipoVinculado> {
  const r = await f(
    `${cfg.baseUrl.replace(/\/+$/, '')}/rest/v1/rpc/redeem_device_code`,
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        apikey: cfg.apiKey,
        authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({ p_code: codigo.trim(), p_device_name: nombre }),
    },
  )
  const cuerpo = await r.json().catch(() => null)
  if (!r.ok || !cuerpo?.token) {
    throw new Error(cuerpo?.message ?? 'Código inválido o vencido')
  }
  const equipo = { token: cuerpo.token as string, nombre }
  almacen.setItem(CLAVE_EQUIPO, JSON.stringify(equipo))
  return equipo
}

export function olvidarEquipo(almacen: Storage = localStorage) {
  almacen.removeItem(CLAVE_EQUIPO)
}

export function crearCliente(
  cfg: ConfigCentral,
  equipo: EquipoVinculado,
  f?: typeof fetch,
): CentralClient {
  return new CentralClient({
    baseUrl: cfg.baseUrl,
    apiKey: cfg.apiKey,
    deviceToken: equipo.token,
    fetch: f,
  })
}

export type { ResumenEvento }

/** Resumen listo para mostrar. */
export function describirResumen(r: ResumenEvento): string {
  return [r.festejada, r.tipo, r.fecha].filter(Boolean).join(' · ')
}

/**
 * Reporta la tarea en revisión con el PDF. El navegador no conoce la ruta
 * real, así que se informa la carpeta de descargas y el nombre del archivo.
 */
export function reportarPdf(
  cliente: CentralClient,
  tareaId: string,
  nombreArchivo: string,
  equipo: EquipoVinculado,
) {
  return cliente.reportResult(tareaId, {
    estado: 'en_revision',
    archivos: [
      {
        etiqueta: 'Recuerditos para imprenta',
        equipo: equipo.nombre,
        ruta: `Descargas/${nombreArchivo}`,
      },
    ],
  })
}
