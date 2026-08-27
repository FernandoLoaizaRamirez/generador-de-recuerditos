import { describe, expect, it } from 'vitest'
import { missingContentWarnings, slotLabel } from './slots'
import { DEFAULT_SLOT_TRANSFORM, type PhotoSlot, type Project } from '../types'
import type { TemplateDef, TextField } from '../types'

const hueco = (id: string): PhotoSlot => ({
  id,
  x: 0,
  y: 0,
  width: 100,
  height: 100,
  clipShape: 'rect',
  defaultFit: 'cover',
})

const campo = (id: string, placeholder: string): TextField => ({
  id,
  x: 0,
  y: 0,
  width: 100,
  align: 'center',
  fontFamily: 'Arial',
  fontSize: 20,
  color: '#000',
  maxLines: 1,
  placeholder,
})

const plantilla = {
  photoSlots: [hueco('foto-1'), hueco('foto-2'), hueco('foto-retrato')],
  textFields: [campo('nombre', 'Nombre de la quinceañera')],
} as unknown as TemplateDef

const proyecto = (conFoto: string[], textos: Record<string, string>): Project =>
  ({
    slots: Object.fromEntries(
      plantilla.photoSlots.map((s) => [
        s.id,
        {
          transform: { ...DEFAULT_SLOT_TRANSFORM },
          ...(conFoto.includes(s.id) ? { imageBlobId: 'blob-' + s.id } : {}),
        },
      ]),
    ),
    texts: Object.fromEntries(
      plantilla.textFields.map((f) => [f.id, { value: textos[f.id] ?? '' }]),
    ),
  }) as unknown as Project

describe('slotLabel', () => {
  it('nombra el retrato por lo que es', () => {
    expect(slotLabel(hueco('foto-retrato'), 2)).toBe('Retrato')
  })

  it('numera las demás desde 1, no desde 0', () => {
    expect(slotLabel(hueco('foto-1'), 0)).toBe('Foto 1')
    expect(slotLabel(hueco('foto-2'), 1)).toBe('Foto 2')
  })
})

describe('missingContentWarnings', () => {
  it('no avisa de nada cuando está todo puesto', () => {
    const p = proyecto(['foto-1', 'foto-2', 'foto-retrato'], {
      nombre: 'Kimberly',
    })
    expect(missingContentWarnings(p, plantilla)).toEqual([])
  })

  it('nombra el hueco cuando falta uno solo', () => {
    const p = proyecto(['foto-1', 'foto-2'], { nombre: 'Kimberly' })
    const avisos = missingContentWarnings(p, plantilla)
    expect(avisos).toHaveLength(1)
    expect(avisos[0]).toContain('Retrato')
  })

  it('cuenta y lista los huecos cuando faltan varios', () => {
    const p = proyecto(['foto-1'], { nombre: 'Kimberly' })
    const avisos = missingContentWarnings(p, plantilla)
    expect(avisos[0]).toContain('(2)')
    expect(avisos[0]).toContain('Foto 2')
    expect(avisos[0]).toContain('Retrato')
  })

  it('avisa del texto sin escribir con su texto guía', () => {
    const p = proyecto(['foto-1', 'foto-2', 'foto-retrato'], {})
    const avisos = missingContentWarnings(p, plantilla)
    expect(avisos).toEqual(['Sin escribir: Nombre de la quinceañera.'])
  })

  it('un texto con solo espacios cuenta como vacío', () => {
    const p = proyecto(['foto-1', 'foto-2', 'foto-retrato'], { nombre: '   ' })
    expect(missingContentWarnings(p, plantilla)).toHaveLength(1)
  })
})
