import { asegurarResultado } from './validar'
import type { Resultado, ResumenEvento } from './tipos'

export type Fetch = (entrada: string, init?: RequestInit) => Promise<Response>

export interface OpcionesCliente {
  /** URL del proyecto Supabase, p. ej. https://xxxx.supabase.co */
  baseUrl: string
  /** Clave pública (anon/publishable) de Supabase. */
  apiKey: string
  /** Token del equipo (x-device-token), emitido al vincular el equipo. */
  deviceToken: string
  /** fetch inyectable; por omisión el global. */
  fetch?: Fetch
}

export class ErrorDeCentral extends Error {
  estado: number
  cuerpo: unknown
  constructor(estado: number, cuerpo: unknown) {
    super(
      `La central respondió ${estado}: ${typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)}`,
    )
    this.estado = estado
    this.cuerpo = cuerpo
    this.name = 'ErrorDeCentral'
  }
}

export class CentralClient {
  private readonly base: string
  private readonly f: Fetch
  private readonly o: OpcionesCliente

  constructor(o: OpcionesCliente) {
    this.o = o
    this.base = o.baseUrl.replace(/\/+$/, '')
    const f = o.fetch ?? (globalThis.fetch as Fetch | undefined)
    if (!f) throw new Error('No hay fetch disponible; pásalo en las opciones')
    this.f = f
  }

  private async rpc<T>(
    nombre: string,
    args: Record<string, unknown>,
  ): Promise<T> {
    const r = await this.f(`${this.base}/rest/v1/rpc/${nombre}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        apikey: this.o.apiKey,
        authorization: `Bearer ${this.o.apiKey}`,
        'x-device-token': this.o.deviceToken,
      },
      body: JSON.stringify(args),
    })
    const texto = await r.text()
    let cuerpo: unknown = texto
    try {
      cuerpo = texto ? JSON.parse(texto) : null
    } catch {
      /* queda como texto */
    }
    if (!r.ok) throw new ErrorDeCentral(r.status, cuerpo)
    return cuerpo as T
  }

  /** Resumen de solo lectura del evento (contract_event_summary). */
  getEventSummary(eventId: string): Promise<ResumenEvento> {
    return this.rpc<ResumenEvento>('contract_event_summary', {
      event_id: eventId,
    })
  }

  /** Resumen del evento a partir de la tarea con la que se abrió la app (?tarea=...). */
  getEventSummaryByTask(taskId: string): Promise<ResumenEvento> {
    return this.rpc<ResumenEvento>('contract_event_summary', {
      task_id: taskId,
    })
  }

  /** Reporta el resultado de una tarea (contract_report_result). Valida antes de enviar. */
  async reportResult(taskId: string, resultado: Resultado): Promise<unknown> {
    const r = asegurarResultado(resultado)
    return this.rpc('contract_report_result', {
      task_id: taskId,
      status: r.estado,
      files: r.archivos ?? [],
    })
  }
}
