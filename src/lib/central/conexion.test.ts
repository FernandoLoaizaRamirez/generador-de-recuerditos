import { describe, expect, it, vi } from 'vitest'
import {
  crearCliente,
  equipoVinculado,
  leerTareaDeUrl,
  reportarPdf,
  vincularEquipo,
} from './conexion'

function almacen(): Storage {
  const m = new Map<string, string>()
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
    key: () => null,
    length: 0,
  }
}

const cfg = { baseUrl: 'https://x.supabase.co/', apiKey: 'pk' }
const eq = { token: 'tok', nombre: 'PC-ESTUDIO' }
const ok = (b: unknown) =>
  Promise.resolve(new Response(JSON.stringify(b), { status: 200 }))

describe('leerTareaDeUrl', () => {
  it('lee tarea y evento de la query y los recuerda', () => {
    const s = almacen()
    expect(
      leerTareaDeUrl({ search: '?tarea=t1&evento=e1', hash: '#/' }, s),
    ).toEqual({ tarea: 't1', evento: 'e1' })
    expect(leerTareaDeUrl({ search: '', hash: '#/perfil' }, s)?.tarea).toBe(
      't1',
    )
  })
  it('también lee la query dentro del hash', () => {
    expect(
      leerTareaDeUrl({ search: '', hash: '#/?tarea=t2' }, almacen()),
    ).toEqual({ tarea: 't2', evento: undefined })
  })
  it('sin tarea devuelve null', () => {
    expect(leerTareaDeUrl({ search: '', hash: '' }, almacen())).toBeNull()
  })
})

describe('central', () => {
  it('canjea el código y guarda el equipo', async () => {
    const s = almacen()
    const f = vi.fn(() => ok({ token: 'tok' })) as unknown as typeof fetch
    await vincularEquipo(' ABCD-1234 ', 'PC-ESTUDIO', cfg, f, s)
    expect(equipoVinculado(s)).toEqual(eq)
    const [url, init] = (f as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0]!
    expect(url).toBe('https://x.supabase.co/rest/v1/rpc/redeem_device_code')
    expect(JSON.parse(init.body)).toEqual({
      p_code: 'ABCD-1234',
      p_device_name: 'PC-ESTUDIO',
    })
  })

  it('rechaza un código inválido', async () => {
    const f = (() =>
      Promise.resolve(
        new Response(JSON.stringify({ message: 'Código inválido o vencido' }), {
          status: 403,
        }),
      )) as unknown as typeof fetch
    await expect(vincularEquipo('x', 'n', cfg, f, almacen())).rejects.toThrow(
      /inválido/,
    )
  })

  it('lee el resumen con el token del equipo', async () => {
    const f = vi.fn(() =>
      ok({ festejada: 'Ana', fecha: '2027-01-10', tipo: 'XV años' }),
    ) as unknown as typeof fetch
    const r = await crearCliente(cfg, eq, f).getEventSummary('e1')
    expect(r.festejada).toBe('Ana')
    const [url, init] = (f as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0]!
    expect(url).toContain('/rpc/contract_event_summary')
    expect(init.headers['x-device-token']).toBe('tok')
    expect(JSON.parse(init.body)).toEqual({ event_id: 'e1' })
  })

  it('reporta en_revision con la ruta del PDF, nunca hecho', async () => {
    const f = vi.fn(() => ok({})) as unknown as typeof fetch
    await reportarPdf(crearCliente(cfg, eq, f), 't1', 'ana.pdf', eq)
    const [url, init] = (f as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0]!
    expect(url).toContain('/rpc/contract_report_result')
    expect(JSON.parse(init.body)).toEqual({
      task_id: 't1',
      status: 'en_revision',
      files: [
        {
          etiqueta: 'Recuerditos para imprenta',
          equipo: 'PC-ESTUDIO',
          ruta: 'Descargas/ana.pdf',
        },
      ],
    })
  })
})
