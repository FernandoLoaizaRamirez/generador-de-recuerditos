// Tipos escritos a mano a partir de schemas/*.json (contrato versión 1).

export const VERSION_CONTRATO = '1'

export const TIPOS_DE_TAREA = [
  'recuerditos',
  'album',
  'fotoclip',
  'video',
  'retoque',
  'seleccion_fotos',
  'manual',
] as const
export type TipoDeTarea = (typeof TIPOS_DE_TAREA)[number]

export const PLATAFORMAS = ['web', 'escritorio'] as const
export type Plataforma = (typeof PLATAFORMAS)[number]

/** Estados que una app puede reportar. Nunca `hecho`: eso lo hace una persona. */
export const ESTADOS_REPORTABLES = ['en_elaboracion', 'en_revision'] as const
export type EstadoReportable = (typeof ESTADOS_REPORTABLES)[number]

export const TIPOS_DE_SALIDA = ['archivo', 'carpeta', 'enlace'] as const
export type TipoDeSalida = (typeof TIPOS_DE_SALIDA)[number]

export interface Salida {
  tipo: TipoDeSalida
  formato?: string[]
  etiqueta: string
}

export interface Manifiesto {
  app: string
  nombre: string
  version: string
  contrato: string
  plataforma: Plataforma
  abrir: string
  tipos_de_tarea: TipoDeTarea[]
  entradas?: string[]
  salidas?: Salida[]
  estado_final_automatico: EstadoReportable
}

export interface Archivo {
  etiqueta: string
  equipo: string
  ruta: string
  miniatura_url?: string
  enlace?: string
}

export interface Resultado {
  estado: EstadoReportable
  archivos?: Archivo[]
  notas?: string
}

/** Resumen de evento (SUPUESTO: la forma exacta la define la central; ver kits/README.md). */
export interface ResumenEvento {
  festejada?: string
  tipo?: string
  fecha?: string
  paquete?: string
  ubicaciones?: unknown[]
  [campo: string]: unknown
}
