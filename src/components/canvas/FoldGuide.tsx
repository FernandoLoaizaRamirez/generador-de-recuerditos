interface Props {
  /** Distancia en px, desde el borde superior del lienzo ya escalado. */
  top: number
  label: string
}

/**
 * Marca del doblez sobre el lienzo: por dónde se dobla la hoja.
 *
 * Va en DOM y no dentro del Stage a propósito. Konva escala todo con la hoja
 * (1200 px de ancho dibujados en 460, o en 343 en un celular), así que un
 * rótulo de 22 px acabaría en 7 y no se leería justo donde más falta hace.
 * El contenedor tiene que ser `relative`.
 */
export function FoldGuide({ top, label }: Props) {
  return (
    <div className="pointer-events-none absolute inset-x-0" style={{ top }}>
      {/* Dos punteados, uno oscuro y otro claro: el catálogo va del
          marfil al negro y ninguna tinta sola se ve en las dos. */}
      <div className="border-t border-dashed border-brand-ink/50" />
      <div className="border-t border-dashed border-white/60" />
      <div className="flex -translate-y-1/2 justify-center">
        <span className="rounded-full border border-brand-gold-soft bg-white/95 px-2 py-px text-[10px] font-medium whitespace-nowrap text-brand-ink/75 shadow-sm">
          {label}
        </span>
      </div>
    </div>
  )
}
