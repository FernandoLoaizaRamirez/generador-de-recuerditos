import { describe, expect, it } from 'vitest'
import { createProjectFromTemplate } from './project'
import type { PhotoSlot, TemplateDef, TextField } from '../types'

const hueco = (id: string, fit: PhotoSlot['defaultFit']): PhotoSlot => ({
  id,
  x: 0,
  y: 0,
  width: 100,
  height: 100,
  clipShape: 'rect',
  defaultFit: fit,
})

const campo = (
  id: string,
  placeholder: string,
  role?: TextField['role'],
): TextField => ({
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
  ...(role ? { role } : {}),
})

const plantilla = {
  id: 'prueba',
  photoSlots: [hueco('foto-1', 'cover'), hueco('foto-2', 'contain')],
  textFields: [
    campo('evento', 'Mis XV Años', 'eventTitle'),
    campo('nombre', 'Nombre de la quinceañera', 'quinceaneraName'),
    campo('negocio', 'Nombre del negocio', 'businessName'),
    campo('telefono', 'Cel. 0000 00 00 00', 'phone'),
  ],
} as unknown as TemplateDef

describe('createProjectFromTemplate', () => {
  it('escribe el lettering del evento, que como texto guía no se imprimía', () => {
    const p = createProjectFromTemplate(plantilla)
    expect(p.texts.evento.value).toBe('Mis XV Años')
  })

  it('deja en blanco lo que es del cliente', () => {
    const p = createProjectFromTemplate(plantilla)
    expect(p.texts.nombre.value).toBe('')
  })

  it('autocompleta la marca desde el Perfil', () => {
    const p = createProjectFromTemplate(plantilla, {
      name: 'Videofilmaciones Yesenia',
      phone: 'Cel. 667 221 62 83',
    })
    expect(p.texts.negocio.value).toBe('Videofilmaciones Yesenia')
    expect(p.texts.telefono.value).toBe('Cel. 667 221 62 83')
  })

  it('sin Perfil, la marca queda vacía en vez de romper', () => {
    const p = createProjectFromTemplate(plantilla)
    expect(p.texts.negocio.value).toBe('')
    expect(p.texts.telefono.value).toBe('')
  })

  it('cada hueco arranca con el ajuste que pide su plantilla', () => {
    const p = createProjectFromTemplate(plantilla)
    expect(p.slots['foto-1'].transform.fit).toBe('cover')
    expect(p.slots['foto-2'].transform.fit).toBe('contain')
  })

  it('los huecos arrancan vacíos y sin encuadrar', () => {
    const p = createProjectFromTemplate(plantilla)
    expect(p.slots['foto-1'].imageBlobId).toBeUndefined()
    expect(p.slots['foto-1'].transform).toMatchObject({
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      rotation: 0,
    })
  })
})
