import { Suspense } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { TareaBanner } from './central/TareaCentral'

/** Marco responsivo de la app: cabecera con marca + navegación, y contenido. */
export function AppShell() {
  const navigate = useNavigate()
  return (
    <div className="flex min-h-full flex-col bg-brand-pink-soft text-brand-ink">
      <header className="border-b border-brand-gold-soft bg-white/70 px-4 py-4 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <Link to="/" className="block">
            <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
              Generador de Recuerditos
            </h1>
            <p className="text-xs text-brand-ink/60 sm:text-sm">
              Caballetes de XV años · listos para imprimir en 4×6&quot;
            </p>
          </Link>
          <div className="flex shrink-0 items-center gap-3">
            <Link
              to="/perfil"
              className="py-2 text-sm text-brand-ink/60 hover:text-brand-ink"
            >
              Perfil
            </Link>
            <button
              type="button"
              onClick={() => navigate('/plantillas')}
              className="rounded-lg bg-brand-gold px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:brightness-105 sm:px-4"
            >
              + Nuevo<span className="hidden sm:inline"> recuerdo</span>
            </button>
          </div>
        </div>
      </header>
      <TareaBanner />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <Suspense
          fallback={<p className="text-center text-brand-ink/60">Cargando…</p>}
        >
          <Outlet />
        </Suspense>
      </main>

      <footer className="px-6 py-4 text-center text-xs text-brand-ink/40">
        Generador de Recuerditos · Vite + React + Konva + Dexie + PWA
      </footer>
    </div>
  )
}
