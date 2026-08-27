import { describe, expect, it } from 'vitest'
import { templates } from './index'

/**
 * Invariantes del CATÁLOGO. Todo esto se comprobaba a ojo, o con un
 * `console.error` que solo se ve en desarrollo y solo si alguien mira la
 * consola. Una plantilla mal montada no se nota hasta que está impresa, y
 * para entonces ya se pagó el papel.
 */
describe('catálogo', () => {
  it('no está vacío', () => {
    expect(templates.length).toBeGreaterThan(0)
  })

  it('no repite ids', () => {
    const ids = templates.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(templates.map((t) => [t.id, t] as const))(
    '%s es una hoja vertical de 4×6" que dobla por el centro',
    (_id, t) => {
      expect(t.canvas.width).toBe(1200)
      expect(t.canvas.height).toBe(1800)
      expect(t.fold?.atY).toBe(t.canvas.height / 2)
    },
  )

  it.each(templates.map((t) => [t.id, t] as const))(
    '%s no parte ninguna foto por el doblez',
    (_id, t) => {
      const foldY = t.fold!.atY
      for (const slot of t.photoSlots) {
        const cruza = slot.y < foldY && slot.y + slot.height > foldY
        expect(
          cruza,
          `«${slot.id}» va de y=${slot.y} a ${slot.y + slot.height} y el doblez está en ${foldY}: al imprimir, media foto sale girada`,
        ).toBe(false)
      }
    },
  )

  it.each(templates.map((t) => [t.id, t] as const))(
    '%s mantiene sus huecos dentro de la hoja',
    (_id, t) => {
      for (const slot of t.photoSlots) {
        expect(slot.x).toBeGreaterThanOrEqual(0)
        expect(slot.y).toBeGreaterThanOrEqual(0)
        expect(slot.x + slot.width).toBeLessThanOrEqual(t.canvas.width)
        expect(slot.y + slot.height).toBeLessThanOrEqual(t.canvas.height)
      }
    },
  )

  it.each(templates.map((t) => [t.id, t] as const))(
    '%s no repite ids de hueco ni de campo',
    (_id, t) => {
      const slots = t.photoSlots.map((s) => s.id)
      const fields = t.textFields.map((f) => f.id)
      expect(new Set(slots).size).toBe(slots.length)
      expect(new Set(fields).size).toBe(fields.length)
    },
  )

  it.each(templates.map((t) => [t.id, t] as const))(
    '%s marca el lettering del evento con su rol',
    (_id, t) => {
      // Sin el rol no se autocompleta, y un texto guía no se imprime: la
      // plantilla saldría sin el «Mis XV Años» y nadie se enteraría hasta
      // tener la hoja en la mano.
      const evento = t.textFields.find((f) => f.id === 'evento')
      if (evento) expect(evento.role).toBe('eventTitle')
    },
  )

  it.each(templates.map((t) => [t.id, t] as const))(
    '%s da texto guía a todos sus campos',
    (_id, t) => {
      for (const f of t.textFields) expect(f.placeholder.trim()).not.toBe('')
    },
  )
})
