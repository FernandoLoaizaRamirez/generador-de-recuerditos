import {
  ESTADOS_REPORTABLES,
  PLATAFORMAS,
  TIPOS_DE_SALIDA,
  TIPOS_DE_TAREA,
  type Manifiesto,
  type Resultado,
} from './tipos'

export interface ResultadoValidacion<T> {
  ok: boolean
  errores: string[]
  valor?: T
}

export class ErrorDeValidacion extends Error {
  errores: string[]
  constructor(errores: string[]) {
    super(`Validación fallida: ${errores.join('; ')}`)
    this.errores = errores
    this.name = 'ErrorDeValidacion'
  }
}

type Obj = Record<string, unknown>
const esObjeto = (v: unknown): v is Obj =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const esCadena = (v: unknown): v is string => typeof v === 'string'

function soloPermitidos(
  o: Obj,
  permitidos: readonly string[],
  ruta: string,
  e: string[],
) {
  for (const k of Object.keys(o))
    if (!permitidos.includes(k)) e.push(`${ruta}${k}: campo no permitido`)
}
function requeridos(
  o: Obj,
  campos: readonly string[],
  ruta: string,
  e: string[],
) {
  for (const c of campos) if (!(c in o)) e.push(`${ruta}${c}: campo requerido`)
}
function enumerado(
  v: unknown,
  valores: readonly string[],
  ruta: string,
  e: string[],
) {
  if (!esCadena(v) || !valores.includes(v))
    e.push(`${ruta}: debe ser uno de ${valores.join(', ')}`)
}
function cadena(o: Obj, c: string, ruta: string, e: string[]) {
  if (c in o && !esCadena(o[c])) e.push(`${ruta}${c}: debe ser texto`)
}
function listaDeCadenas(o: Obj, c: string, ruta: string, e: string[]) {
  if (!(c in o)) return
  const v = o[c]
  if (!Array.isArray(v) || !v.every(esCadena))
    e.push(`${ruta}${c}: debe ser una lista de textos`)
}

function resultadoDe<T>(e: string[], valor: unknown): ResultadoValidacion<T> {
  return e.length
    ? { ok: false, errores: e }
    : { ok: true, errores: [], valor: valor as T }
}

export function validarManifiesto(
  dato: unknown,
): ResultadoValidacion<Manifiesto> {
  const e: string[] = []
  if (!esObjeto(dato))
    return { ok: false, errores: ['el manifiesto debe ser un objeto'] }
  const campos = [
    'app',
    'nombre',
    'version',
    'contrato',
    'plataforma',
    'abrir',
    'tipos_de_tarea',
    'entradas',
    'salidas',
    'estado_final_automatico',
  ]
  requeridos(
    dato,
    [
      'app',
      'nombre',
      'version',
      'contrato',
      'plataforma',
      'abrir',
      'tipos_de_tarea',
      'estado_final_automatico',
    ],
    '',
    e,
  )
  soloPermitidos(dato, campos, '', e)
  for (const c of ['app', 'nombre', 'version', 'contrato', 'abrir'])
    cadena(dato, c, '', e)
  if (esCadena(dato.app) && !/^[a-z0-9-]+$/.test(dato.app))
    e.push('app: solo minúsculas, números y guiones')
  if ('plataforma' in dato)
    enumerado(dato.plataforma, PLATAFORMAS, 'plataforma', e)
  if ('estado_final_automatico' in dato) {
    enumerado(
      dato.estado_final_automatico,
      ESTADOS_REPORTABLES,
      'estado_final_automatico',
      e,
    )
  }
  if ('tipos_de_tarea' in dato) {
    const t = dato.tipos_de_tarea
    if (!Array.isArray(t) || t.length < 1)
      e.push('tipos_de_tarea: debe ser una lista con al menos un tipo')
    else
      t.forEach((x, i) =>
        enumerado(x, TIPOS_DE_TAREA, `tipos_de_tarea[${i}]`, e),
      )
  }
  listaDeCadenas(dato, 'entradas', '', e)
  if ('salidas' in dato) {
    if (!Array.isArray(dato.salidas)) e.push('salidas: debe ser una lista')
    else
      dato.salidas.forEach((s, i) => {
        const r = `salidas[${i}].`
        if (!esObjeto(s)) {
          e.push(`salidas[${i}]: debe ser un objeto`)
          return
        }
        requeridos(s, ['tipo', 'etiqueta'], r, e)
        if ('tipo' in s) enumerado(s.tipo, TIPOS_DE_SALIDA, `${r}tipo`, e)
        cadena(s, 'etiqueta', r, e)
        listaDeCadenas(s, 'formato', r, e)
      })
  }
  return resultadoDe<Manifiesto>(e, dato)
}

export function validarResultado(
  dato: unknown,
): ResultadoValidacion<Resultado> {
  const e: string[] = []
  if (!esObjeto(dato))
    return { ok: false, errores: ['el resultado debe ser un objeto'] }
  requeridos(dato, ['estado'], '', e)
  soloPermitidos(dato, ['estado', 'archivos', 'notas'], '', e)
  if ('estado' in dato) enumerado(dato.estado, ESTADOS_REPORTABLES, 'estado', e)
  cadena(dato, 'notas', '', e)
  if ('archivos' in dato) {
    if (!Array.isArray(dato.archivos)) e.push('archivos: debe ser una lista')
    else
      dato.archivos.forEach((a, i) => {
        const r = `archivos[${i}].`
        if (!esObjeto(a)) {
          e.push(`archivos[${i}]: debe ser un objeto`)
          return
        }
        requeridos(a, ['etiqueta', 'equipo', 'ruta'], r, e)
        for (const c of [
          'etiqueta',
          'equipo',
          'ruta',
          'miniatura_url',
          'enlace',
        ])
          cadena(a, c, r, e)
      })
  }
  return resultadoDe<Resultado>(e, dato)
}

export function asegurarManifiesto(dato: unknown): Manifiesto {
  const r = validarManifiesto(dato)
  if (!r.ok) throw new ErrorDeValidacion(r.errores)
  return r.valor as Manifiesto
}

export function asegurarResultado(dato: unknown): Resultado {
  const r = validarResultado(dato)
  if (!r.ok) throw new ErrorDeValidacion(r.errores)
  return r.valor as Resultado
}
