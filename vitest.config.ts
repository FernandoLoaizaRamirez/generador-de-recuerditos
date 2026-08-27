import { defineConfig } from 'vitest/config'

/**
 * Config aparte de `vite.config.ts` a propósito.
 *
 * Lo que se prueba aquí es la lógica que decide QUÉ se imprime —la geometría
 * del encuadre, el reparto por el doblez, los avisos de lo que falta y las
 * invariantes del catálogo—: TypeScript puro, sin React ni lienzo. Cargar el
 * plugin de PWA y Tailwind para eso solo alargaría el arranque.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
