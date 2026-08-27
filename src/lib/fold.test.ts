import { describe, expect, it } from 'vitest'
import { partitionByFold } from './fold'

const y = (v: number) => ({ y: v })

describe('partitionByFold', () => {
  it('sin doblez manda todo a la mitad de abajo', () => {
    const items = [y(10), y(1700)]
    const { top, bottom } = partitionByFold(items, (i) => i.y, undefined)
    expect(top).toEqual([])
    expect(bottom).toEqual(items)
  })

  it('reparte por la y de cada elemento', () => {
    const arriba = y(95)
    const abajo = y(1012)
    const { top, bottom } = partitionByFold([arriba, abajo], (i) => i.y, 900)
    expect(top).toEqual([arriba])
    expect(bottom).toEqual([abajo])
  })

  it('lo que empieza justo en el doblez cuenta como mitad de abajo', () => {
    // La tarjeta de todo el catálogo arranca en y=900 clavados. Si este caso
    // cayera del otro lado, se imprimiría girada y la pieza saldría al revés.
    const { top, bottom } = partitionByFold([y(900)], (i) => i.y, 900)
    expect(top).toEqual([])
    expect(bottom).toEqual([y(900)])
  })

  it('conserva el orden dentro de cada mitad', () => {
    const items = [y(0), y(100), y(950), y(1500)]
    const { top, bottom } = partitionByFold(items, (i) => i.y, 900)
    expect(top).toEqual([y(0), y(100)])
    expect(bottom).toEqual([y(950), y(1500)])
  })
})
