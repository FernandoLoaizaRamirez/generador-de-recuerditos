import { describe, expect, it } from 'vitest'
import { templates } from '../templates'
import {
  hexToRgb,
  hueDistanceToRange,
  isNeutralDress,
  rgbToHsv,
  tintHex,
  tintParams,
  tintPixels,
} from './tint'

const ROSA = { base: '#e07aa0', hueFrom: 300, hueTo: 8 }
const hue = (hex: string) => rgbToHsv(...hexToRgb(hex)!).h

describe('tint', () => {
  it('mide la distancia a un rango que cruza el 0', () => {
    expect(hueDistanceToRange(340, 300, 8)).toBe(0)
    expect(hueDistanceToRange(5, 300, 8)).toBe(0)
    expect(hueDistanceToRange(18, 300, 8)).toBe(10)
    expect(hueDistanceToRange(290, 300, 8)).toBe(10)
    expect(hueDistanceToRange(120, 300, 8)).toBe(112)
  })

  it('un vestido blanco, negro o plateado no pinta nada', () => {
    expect(isNeutralDress('#ffffff')).toBe(true)
    expect(isNeutralDress('#111111')).toBe(true)
    expect(isNeutralDress('#c0c4cc')).toBe(true)
    expect(isNeutralDress('#1f4fa8')).toBe(false)
    expect(tintParams(ROSA, '#f5f5f5')).toBeNull()
    expect(tintParams(ROSA, 'no es color')).toBeNull()
  })

  it('el rosa del diseño pasa al tono del vestido', () => {
    const p = tintParams(ROSA, '#1f4fa8')!
    const azul = hue(tintHex(p, '#d6336c'))
    expect(Math.abs(azul - hue('#1f4fa8'))).toBeLessThan(12)
  })

  it('el oro, el blanco y el gris se quedan igual', () => {
    const p = tintParams(ROSA, '#1f4fa8')!
    for (const c of ['#c8a04a', '#a9791f', '#ffffff', '#808080', '#fffdf4']) {
      expect(tintHex(p, c)).toBe(c)
    }
  })

  it('lo que no es hex no se toca', () => {
    const p = tintParams(ROSA, '#1f4fa8')!
    expect(tintHex(p, 'rgba(0,0,0,0.3)')).toBe('rgba(0,0,0,0.3)')
  })

  it('repinta píxeles sin tocar el alfa ni los transparentes', () => {
    const p = tintParams(ROSA, '#1f7a4d')!
    const data = new Uint8ClampedArray([
      214,
      51,
      108,
      200, // rosa
      200,
      160,
      74,
      255, // oro
      214,
      51,
      108,
      0, // rosa transparente
    ])
    tintPixels(p, data)
    expect(data[3]).toBe(200)
    expect(data[1]).toBeGreaterThan(data[0]) // ahora es verde
    expect([...data.slice(4, 8)]).toEqual([200, 160, 74, 255])
    expect([...data.slice(8, 12)]).toEqual([214, 51, 108, 0])
  })

  it('las plantillas que se pintan traen base y rango válidos', () => {
    const conTinte = templates.filter((t) => t.tint)
    expect(conTinte.length).toBeGreaterThan(0)
    for (const t of conTinte) {
      const spec = t.tint!
      expect(hexToRgb(spec.base), t.id).not.toBeNull()
      const { hueFrom, hueTo } = spec
      expect(hueDistanceToRange(hue(spec.base), hueFrom, hueTo), t.id).toBe(0)
      // El oro de los marcos (~40°) nunca entra en el rango.
      const oro = hueDistanceToRange(40, hueFrom, hueTo)
      expect(oro, t.id).toBeGreaterThanOrEqual(10)
    }
  })
})
