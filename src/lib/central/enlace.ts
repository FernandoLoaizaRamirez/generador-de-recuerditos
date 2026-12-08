export const ESQUEMA_ESCRITORIO = 'yesenia:'

export interface EnlaceDeApertura {
  app: string
  tarea: string
}

/** Arma yesenia://abrir?app=...&tarea=... */
export function armarEnlace(app: string, tarea: string): string {
  if (!app || !tarea) throw new Error('app y tarea son obligatorios')
  return `yesenia://abrir?app=${encodeURIComponent(app)}&tarea=${encodeURIComponent(tarea)}`
}

/** Lee un enlace de apertura. Devuelve null si no es válido. */
export function leerEnlace(enlace: string): EnlaceDeApertura | null {
  const m = /^yesenia:\/\/abrir\?(.*)$/.exec(enlace.trim())
  if (!m) return null
  const p = new URLSearchParams(m[1])
  const app = p.get('app')
  const tarea = p.get('tarea')
  if (!app || !tarea) return null
  return { app, tarea }
}
