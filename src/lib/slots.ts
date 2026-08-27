import type { PhotoSlot, Project, TemplateDef } from '../types'

/**
 * Nombre visible de un hueco: «Retrato», «Foto 1»… El id es interno y no se
 * le enseña a nadie, pero el aviso de exportación tiene que decir CUÁL falta.
 */
export function slotLabel(slot: PhotoSlot, index: number): string {
  return slot.id.includes('retrato') ? 'Retrato' : `Foto ${index + 1}`
}

/**
 * Lo que saldría vacío si se exporta ahora mismo: huecos sin foto y campos
 * sin escribir.
 *
 * El editor enseña los textos vacíos en gris y los huecos con un «＋ Toca
 * para agregar foto», y ninguna de las dos cosas se imprime. Quien manda 50
 * recuerditos a la imprenta sin fijarse, tira 50.
 */
export function missingContentWarnings(
  project: Project,
  template: TemplateDef,
): string[] {
  const avisos: string[] = []

  const sinFoto = template.photoSlots
    .map((slot, i) => ({ slot, i }))
    .filter(({ slot }) => !project.slots[slot.id]?.imageBlobId)
  if (sinFoto.length > 0) {
    const nombres = sinFoto.map(({ slot, i }) => slotLabel(slot, i)).join(', ')
    avisos.push(
      sinFoto.length === 1
        ? `${nombres}: sin foto, saldrá el papel vacío.`
        : `Sin foto (${sinFoto.length}): ${nombres}. Saldrán en blanco.`,
    )
  }

  const sinTexto = template.textFields.filter(
    (f) => !(project.texts[f.id]?.value ?? '').trim(),
  )
  if (sinTexto.length > 0) {
    avisos.push(
      `Sin escribir: ${sinTexto.map((f) => f.placeholder).join(', ')}.`,
    )
  }

  return avisos
}
