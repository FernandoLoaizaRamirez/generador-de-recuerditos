import { describe, expect, it } from 'vitest'
import { templates } from '../templates'
import {
  colorDistance,
  dominantColor,
  parseHex,
  rankByDress,
  rgbToHsl,
} from './colorMatch'

const px = (r: number, g: number, b: number, n: number) =>
  Array.from({ length: n }, () => [r, g, b, 255]).flat()

describe('colorMatch', () => {
  it('convierte a HSL', () => {
    expect(rgbToHsl({ r: 255, g: 0, b: 0 })[0]).toBe(0)
    expect(rgbToHsl({ r: 0, g: 0, b: 255 })[0]).toBe(240)
    expect(rgbToHsl({ r: 128, g: 128, b: 128 })[1]).toBe(0)
  })

  it('lee hex corto y largo, y rechaza lo demás', () => {
    expect(parseHex('#fff')).toEqual({ r: 255, g: 255, b: 255 })
    expect(parseHex('#c8a04a')).toEqual({ r: 200, g: 160, b: 74 })
    expect(parseHex('rgba(0,0,0,0.3)')).toBeNull()
  })

  it('el vestido de color gana al fondo gris y blanco', () => {
    const data = [
      ...px(200, 200, 200, 500),
      ...px(255, 255, 255, 300),
      ...px(30, 80, 200, 100),
    ]
    const c = dominantColor(data)!
    expect(c.b).toBeGreaterThan(c.r + 80)
  })

  it('si todo es neutro devuelve el promedio; sin píxeles, null', () => {
    expect(dominantColor(px(250, 250, 250, 10))).not.toBeNull()
    expect(dominantColor([])).toBeNull()
    expect(dominantColor([10, 20, 30, 0])).toBeNull()
  })

  it('distancia: mismo tono < tono opuesto', () => {
    const red = { r: 200, g: 30, b: 40 }
    expect(colorDistance(red, { r: 220, g: 50, b: 60 })).toBeLessThan(
      colorDistance(red, { r: 30, g: 60, b: 200 }),
    )
  })

  it('rankByDress conserva todas las plantillas sin repetir', () => {
    const ranked = rankByDress(templates, { r: 30, g: 80, b: 200 })
    expect(ranked).toHaveLength(templates.length)
    expect(new Set(ranked.map((t) => t.id)).size).toBe(templates.length)
  })
})
