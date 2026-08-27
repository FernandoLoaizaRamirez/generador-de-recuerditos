import { describe, expect, it } from 'vitest'
import { containScale, coverScale, fitScale, slotImageLayout } from './image'
import { DEFAULT_SLOT_TRANSFORM } from '../types'

// Hueco APAISADO con foto VERTICAL: el caso que recortaba cabezas y pies.
const W = 400
const H = 300
const IMG_W = 1000
const IMG_H = 1500

const t = (extra: Partial<typeof DEFAULT_SLOT_TRANSFORM> = {}) => ({
  ...DEFAULT_SLOT_TRANSFORM,
  ...extra,
})

describe('escalas base', () => {
  it('cover toma el lado que obliga a llenar', () => {
    expect(coverScale(W, H, IMG_W, IMG_H)).toBe(0.4)
  })

  it('contain toma el lado que obliga a caber', () => {
    expect(containScale(W, H, IMG_W, IMG_H)).toBe(0.2)
  })

  it('fitScale sin valor se comporta como cover', () => {
    // Los proyectos guardados antes de existir la opción no traen `fit`.
    expect(fitScale(undefined, W, H, IMG_W, IMG_H)).toBe(
      coverScale(W, H, IMG_W, IMG_H),
    )
  })

  it('una imagen sin dimensiones no rompe la cuenta', () => {
    expect(fitScale('cover', W, H, 0, 0)).toBe(1)
  })
})

describe('slotImageLayout', () => {
  it('cover cubre el hueco por los dos lados', () => {
    const g = slotImageLayout(W, H, IMG_W, IMG_H, t({ fit: 'cover' }))
    expect(g.drawW).toBe(400)
    expect(g.drawH).toBe(600)
    expect(g.drawW).toBeGreaterThanOrEqual(W)
    expect(g.drawH).toBeGreaterThanOrEqual(H)
  })

  it('contain mete la foto entera dentro del hueco', () => {
    const g = slotImageLayout(W, H, IMG_W, IMG_H, t({ fit: 'contain' }))
    expect(g.drawW).toBe(200)
    expect(g.drawH).toBe(300)
    expect(g.drawW).toBeLessThanOrEqual(W)
    expect(g.drawH).toBeLessThanOrEqual(H)
  })

  it('con la foto girada 90° mide con los lados intercambiados', () => {
    // Girada, lo que tiene que cubrir el ancho del hueco es el ALTO de la
    // imagen. Sin el intercambio salía una escala mayor de la necesaria, y de
    // ahí el DPI que anunciaba el aviso de resolución.
    const g = slotImageLayout(W, H, IMG_W, IMG_H, t({ rotation: 90 }))
    expect(g.rot).toBe(90)
    expect(g.drawW).toBe(300)
    expect(g.drawH).toBe(450)
    // Ya girada, el rectángulo ocupado sigue cubriendo el hueco.
    expect(g.drawH).toBeGreaterThanOrEqual(W)
    expect(g.drawW).toBeGreaterThanOrEqual(H)
  })

  it('normaliza rotaciones negativas o de más de una vuelta', () => {
    expect(slotImageLayout(W, H, IMG_W, IMG_H, t({ rotation: -90 })).rot).toBe(
      270,
    )
    expect(slotImageLayout(W, H, IMG_W, IMG_H, t({ rotation: 450 })).rot).toBe(
      90,
    )
  })

  it('en cover no deja panear más allá del borde de la foto', () => {
    const g = slotImageLayout(
      W,
      H,
      IMG_W,
      IMG_H,
      t({ fit: 'cover', offsetX: 9999, offsetY: 9999 }),
    )
    // Sobran 300 px de alto (600 dibujados contra 300 de hueco): 150 por lado.
    expect(g.maxOffY).toBe(150)
    expect(g.offY).toBe(150)
    // A lo ancho la foto entra justa, así que no hay dónde moverla.
    expect(g.maxOffX).toBe(0)
    expect(g.offX).toBe(0)
  })

  it('en contain la foto se queda centrada', () => {
    const g = slotImageLayout(
      W,
      H,
      IMG_W,
      IMG_H,
      t({ fit: 'contain', offsetX: 500, offsetY: 500 }),
    )
    expect(g.maxOffX).toBe(0)
    expect(g.maxOffY).toBe(0)
    expect(g.offX).toBe(0)
    expect(g.offY).toBe(0)
  })

  it('el zoom multiplica la escala base', () => {
    const base = slotImageLayout(W, H, IMG_W, IMG_H, t({ fit: 'contain' }))
    const zoom = slotImageLayout(
      W,
      H,
      IMG_W,
      IMG_H,
      t({ fit: 'contain', scale: 2 }),
    )
    expect(zoom.drawW).toBe(base.drawW * 2)
    expect(zoom.drawH).toBe(base.drawH * 2)
  })
})
