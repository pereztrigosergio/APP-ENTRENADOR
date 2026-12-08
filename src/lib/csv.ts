export type Cell = string | number | boolean | null | undefined

/** CSV pensado para Excel en español: separador «;», decimales con coma y comillas cuando hace falta. */
export function toCsv(rows: Cell[][]): string {
  const cell = (c: Cell): string => {
    if (c === null || c === undefined) return ''
    const t = typeof c === 'number' ? String(c).replace('.', ',') : typeof c === 'boolean' ? (c ? 'Sí' : 'No') : c
    return /[;"\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t
  }
  return rows.map(r => r.map(cell).join(';')).join('\r\n')
}

/** Descarga el archivo; en móviles que lo permiten abre el menú de compartir/guardar. */
export async function downloadCsv(filename: string, rows: Cell[][]): Promise<void> {
  const blob = new Blob(['\uFEFF' + toCsv(rows)], { type: 'text/csv;charset=utf-8' })
  const file = new File([blob], filename, { type: 'text/csv' })
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (nav.canShare && nav.canShare({ files: [file] })) {
    try { await nav.share({ files: [file], title: filename }); return } catch { /* cancelado: se intenta la descarga normal */ }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
