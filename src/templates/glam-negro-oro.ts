import { caballete } from './_caballete'

/**
 * «Glam Negro y Oro» — caballete plegable.
 *
 * El layout (dos mitades, 2 fotos arriba, retrato + textos abajo) lo define
 * `caballete()`, que es común a todo el catálogo; aquí solo va la identidad
 * visual. Los assets por mitad los genera
 * `scripts/build-caballete-assets.mjs` a partir de esta misma paleta.
 */
export const glamNegroOro = caballete({
  id: 'glam-negro-oro',
  name: 'Glam Negro y Oro',
  category: 'xv',
  kind: 'xv',
  premium: true,
  nameColor: '#d4af52',
  ink: '#ddd6c8',
  inkSoft: '#a9a294',
  business: '#d4af52',
  // Papel del hueco: la tarjeta de esta plantilla (#393939) un paso más
  // clara. Con el hueso de serie, una foto que no llena abriría bandas
  // blancas dentro del marco.
  paper: '#4a4a4a',
})
