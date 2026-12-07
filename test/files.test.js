import { test } from 'node:test'
import assert from 'node:assert/strict'
import JSZip from 'jszip'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { parseFile, extractText } from '../src/index.js'

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"'
const r = (t, pr = '') => `<w:r><w:rPr>${pr}</w:rPr><w:t xml:space="preserve">${t}</w:t></w:r>`
const p = (inner, lvl) => `<w:p>${lvl == null ? '' : `<w:pPr><w:numPr><w:ilvl w:val="${lvl}"/><w:numId w:val="1"/></w:numPr></w:pPr>`}${inner}</w:p>`
async function docx(body) {
  const zip = new JSZip()
  zip.file('word/document.xml', `<w:document ${NS}><w:body>${body}</w:body></w:document>`)
  zip.file('word/numbering.xml', `<w:numbering ${NS}><w:abstractNum w:abstractNumId="0">
    <w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/></w:lvl>
    <w:lvl w:ilvl="1"><w:start w:val="1"/><w:numFmt w:val="upperLetter"/><w:lvlText w:val="%2)"/></w:lvl>
    </w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`)
  return zip.generateAsync({ type: 'uint8array' })
}

test('DOCX: automatic numbering, superscript, subscript and a bold answer', async () => {
  const file = await docx(
    p(r('x') + r('2', '<w:vertAlign w:val="superscript"/>') + r(' = 9, x = ?'), 0) + p(r('2'), 1) + p(r('3', '<w:b/>'), 1) +
    p(r('Water is'), 0) + p(r('H') + r('2', '<w:vertAlign w:val="subscript"/>') + r('O'), 1) + p(r('salt'), 1) + p(r('Answer: A')))
  assert.deepEqual(await parseFile(file), [
    { q: 'x² = 9, x = ?', opts: ['2', '3'], correct: 1 },
    { q: 'Water is', opts: ['H₂O', 'salt'], correct: 0 },
  ])
  assert.ok(!(await extractText(file)).includes('⁠'))
})

test('DOCX: Word equations', async () => {
  const mt = t => `<m:r><m:t>${t}</m:t></m:r>`
  const eq = `<m:oMath><m:f><m:num>${mt('a+b')}</m:num><m:den>${mt('2')}</m:den></m:f>${mt('=')}<m:rad><m:deg/><m:e>${mt('16')}</m:e></m:rad></m:oMath>`
  assert.equal(await extractText(await docx(p(eq))), '(a+b)/2=√16')
})

test('PDF: questions and superscripts, from bytes and from a Blob', async () => {
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const page = pdf.addPage([400, 400])
  const at = (t, x, y, size = 12) => page.drawText(t, { x, y, size, font })
  at('1. x', 40, 340); at('2', 40 + font.widthOfTextAtSize('1. x', 12), 345, 7); at(' = 16, x = ?', 62, 340)
  at('A) 2', 40, 320); at('B) 4', 40, 300); at('Answer: B', 40, 280)
  const bytes = await pdf.save()
  const expected = [{ q: 'x² = 16, x = ?', opts: ['2', '4'], correct: 1 }]
  assert.deepEqual(await parseFile(bytes), expected)
  assert.deepEqual(await parseFile(new Blob([bytes], { type: 'application/pdf' })), expected)
})

test('TXT, and clear errors for bad input', async () => {
  assert.equal((await parseFile(new TextEncoder().encode('? a\n+ b\n= c'), { type: 'txt' })).length, 1)
  await assert.rejects(parseFile(new Uint8Array([1, 2, 3])), /Unsupported file type/)
  await assert.rejects(parseFile('quiz.docx'), TypeError)
})
