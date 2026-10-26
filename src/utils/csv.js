// CSV export without a library. Names and emails are typed by students, so a
// cell that a spreadsheet would run as a formula gets a leading apostrophe.
export function csvCell(v) {
  if (v == null) return ''
  let s = String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\r\n]|^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(columns, rows) {
  return [columns.map(c => csvCell(c.label)), ...rows.map(r => columns.map(c => csvCell(r[c.key])))]
    .map(cells => cells.join(','))
    .join('\r\n')
}

export function downloadCsv(filename, csv) {
  // BOM so Excel reads UTF-8 (Hindi names) correctly.
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
