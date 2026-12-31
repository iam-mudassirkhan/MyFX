import { demoNotice, type ReportSnapshot } from './model'
export type ExportSnapshot = Omit<ReportSnapshot,'type'> & {type:string;reference?:string;filterSummary?:string[]}

const safeCell = (value: string) => {
  const text = /^[\s\t\r\n]*[=+@-]/.test(value) && !/^-?\d+(\.\d+)?$/.test(value) ? "'" + value : value
  return '"' + text.replaceAll('"', '""') + '"'
}
export function csvRows(rows:readonly (readonly string[])[]) {
  return '\uFEFF'+rows.map(row=>row.map(safeCell).join(',')).join('\r\n')
}
export function csvReport(s: ExportSnapshot) {
  if(s.reference) return csvRows([
    ['Report reference',s.reference],['Report',s.title],['From UTC',s.from,'To UTC',s.to],
    ['Generated UTC',s.generated],['Currency',s.currency],['Scope',s.scope],
    ['Filters',...(s.filterSummary??[])],['Notice',s.notice],['Summary',JSON.stringify(s.summary)],
    [],s.columns,...s.rows,
  ])
  const meta = [s.title, s.scope, s.from, s.to, s.generated, s.currency, s.notice, JSON.stringify(s.summary)]
  const rows = [
    ['Report', 'Scope', 'From UTC', 'To UTC', 'Generated UTC', 'Report currency', 'Notice', 'Summary', ...s.columns],
    ...(s.rows.length ? s.rows : [s.columns.map(() => '')]).map((row) => [...meta, ...row]),
  ]
  return '\uFEFF' + rows.map((row) => row.map(safeCell).join(',')).join('\r\n')
}
const ascii = (s: string) =>
  s
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^\x20-\x7e\u2022]/g, '?')
const escape = (s: string) =>
  s.split('—')
    .map((part) => ascii(part).replaceAll('\\', '\\\\').replaceAll('(', '\\(').replaceAll(')', '\\)').replaceAll('•', '\\225'))
    .join('\\227')
function wrap(s: string, width: number) {
  const result: string[] = []
  let rest = ascii(s)
  while (rest.length > width) {
    const space = rest.lastIndexOf(' ', width)
    const cut = space > width / 2 ? space : width
    result.push(rest.slice(0, cut))
    rest = rest.slice(cut).trimStart()
  }
  return [...result, rest]
}
async function logoHex() {
  const image = new Image()
  image.src = '/foxnance/brand.webp'
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = 580
  canvas.height = 192
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Logo rendering unavailable.')
  ctx.fillStyle = '#080808'
  ctx.fillRect(0, 0, 580, 192)
  ctx.drawImage(image, 0, 0, 580, 192)
  const data = atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1])
  return Array.from(data, (c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('') + '>'
}
export async function pdfReport(s: ExportSnapshot) {
  const logo = await logoHex().catch(()=>null)
  const pages: string[] = []
  let commands = '',
    y = 0,
    recordSection = false
  const text = (x: number, at: number, size: number, value: string) =>
    'BT /F1 ' + size + ' Tf 0.1 0.1 0.1 rg 1 0 0 1 ' + x + ' ' + at + ' Tm (' + escape(value) + ') Tj ET\n'
  function page() {
    if (commands) pages.push(commands)
    commands = (logo?'q 105 0 0 35 40 785 cm /Logo Do Q\n':text(40,800,18,'Foxnance'))+'0.93 0.12 0.21 rg 40 773 515 2 re f\n'
    commands += text(40, 751, 16, s.title)
    commands += text(40, 732, 9, demoNotice)
    commands += text(40, 716, 9, s.from + ' to ' + s.to + ' UTC | ' + s.scope + ' | ' + s.currency)
    commands += text(40, 702, 9, 'Generated UTC: ' + s.generated)
    y = 680
    if (recordSection) {
      commands += text(40, y, 10, 'Field') + text(235, y, 10, 'Value')
      y -= 20
    }
  }
  function line(value: string, x = 40, size = 10) {
    if (y < 45) page()
    commands += text(x, y, size, value)
    y -= 14
  }
  page()
  if(s.reference) line('Report reference: '+s.reference)
  for(const filter of s.filterSummary??[]) for(const l of wrap(filter,75)) line(l)
  for (const l of wrap(s.notice, 75)) line(l)
  for (const item of s.summary) for (const l of wrap(item.label + ': ' + item.value, 75)) line(l)
  y -= 8
  recordSection = true
  commands += text(40, y, 10, 'Field') + text(235, y, 10, 'Value')
  y -= 20
  if (!s.rows.length) line('No records in the selected period.')
  s.rows.forEach((row, index) => {
    if (y < 100) page()
    commands += '0.93 0.12 0.21 rg 40 ' + (y - 4) + ' 515 1 re f\n'
    y -= 15
    line('Record ' + (index + 1), 40, 11)
    row.forEach((value, i) => {
      const labels = wrap(s.columns[i] ?? '', 25),
        values = wrap(value, 34)
      for (let j = 0; j < Math.max(labels.length, values.length); j++) {
        if (y < 45) page()
        commands += text(48, y, 9, labels[j] ?? '') + text(235, y, 9, values[j] ?? '')
        y -= 14
      }
    })
    y -= 8
  })
  if (commands) pages.push(commands)
  const objects: string[] = []
  const add = (v: string) => {
    objects.push(v)
    return objects.length
  }
  add('<< /Type /Catalog /Pages 2 0 R >>')
  add('')
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
  add(logo?
    '<< /Type /XObject /Subtype /Image /Width 580 /Height 192 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode] /Length ' +
      logo.length +
      ' >>\nstream\n' +
      logo +
      '\nendstream':'<< >>',
  )
  const ids: number[] = []
  pages.forEach((content, i) => {
    const stream = content + text(480, 25, 9, 'Page ' + (i + 1) + ' of ' + pages.length)
    const id = add('')
    const streamId = add('<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream')
    objects[id - 1] =
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> /XObject << /Logo 4 0 R >> >> /Contents ' +
      streamId +
      ' 0 R >>'
    ids.push(id)
  })
  objects[1] =
    '<< /Type /Pages /Count ' + ids.length + ' /Kids [' + ids.map((id) => id + ' 0 R').join(' ') + '] >>'
  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  objects.forEach((o, i) => {
    offsets.push(pdf.length)
    pdf += i + 1 + ' 0 obj\n' + o + '\nendobj\n'
  })
  const xref = pdf.length
  pdf += 'xref\n0 ' + offsets.length + '\n0000000000 65535 f \n'
  for (const offset of offsets.slice(1)) pdf += String(offset).padStart(10, '0') + ' 00000 n \n'
  pdf += 'trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF'
  return new Blob([pdf], { type: 'application/pdf' })
}
export function downloadReport(blob: Blob, s: {type:string;from:string;to:string}, extension: 'pdf' | 'csv') {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'foxnance-' + s.type + '-demo-' + s.from + '-' + s.to + '.' + extension
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
