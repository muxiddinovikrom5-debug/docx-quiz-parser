// Extracts text from DOCX / PDF / TXT while keeping what matters in a test:
//  - DOCX: superscripts (x²), subscripts (H₂O), Word equations, automatic numbering (1. A) B) ...),
//    tables, text boxes, Symbol font characters, and an answer highlighted by bold or colour.
//  - PDF: superscripts, subscripts and stacked fractions stay on their line.
import { OPT_RE, WEAK_MARK } from './parse.js'

/* ===================== superscript / subscript characters ===================== */
const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', '−': '⁻', '–': '⁻', '=': '⁼', '(': '⁽', ')': '⁾',
  a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', f: 'ᶠ', g: 'ᵍ', h: 'ʰ', i: 'ⁱ', j: 'ʲ', k: 'ᵏ', l: 'ˡ', m: 'ᵐ', n: 'ⁿ', o: 'ᵒ', p: 'ᵖ', r: 'ʳ', s: 'ˢ', t: 'ᵗ', u: 'ᵘ', v: 'ᵛ', w: 'ʷ', x: 'ˣ', y: 'ʸ', z: 'ᶻ',
  A: 'ᴬ', B: 'ᴮ', D: 'ᴰ', E: 'ᴱ', G: 'ᴳ', H: 'ᴴ', I: 'ᴵ', J: 'ᴶ', K: 'ᴷ', L: 'ᴸ', M: 'ᴹ', N: 'ᴺ', O: 'ᴼ', P: 'ᴾ', R: 'ᴿ', T: 'ᵀ', U: 'ᵁ', V: 'ⱽ', W: 'ᵂ', '°': '°', ' ': '' }
const SUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋', '−': '₋', '–': '₋', '=': '₌', '(': '₍', ')': '₎',
  a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ', ' ': '' }
function script(s, map, mark) {
  const t = String(s || '').trim()
  if (!t) return ''
  if ([...t].every(ch => map[ch] !== undefined)) return [...t].map(ch => map[ch]).join('')
  return mark + ([...t].length === 1 ? t : '(' + t + ')')
}
export const toSup = s => script(s, SUP, '^')
export const toSub = s => script(s, SUB, '_')

/* ===================== Symbol / Wingdings fonts ===================== */
const SYMBOL = {
  0x22: '∀', 0x24: '∃', 0x27: '∋', 0x2A: '∗', 0x2D: '−', 0x40: '≅',
  0x41: 'Α', 0x42: 'Β', 0x43: 'Χ', 0x44: 'Δ', 0x45: 'Ε', 0x46: 'Φ', 0x47: 'Γ', 0x48: 'Η', 0x49: 'Ι', 0x4A: 'ϑ', 0x4B: 'Κ', 0x4C: 'Λ', 0x4D: 'Μ', 0x4E: 'Ν', 0x4F: 'Ο',
  0x50: 'Π', 0x51: 'Θ', 0x52: 'Ρ', 0x53: 'Σ', 0x54: 'Τ', 0x55: 'Υ', 0x56: 'ς', 0x57: 'Ω', 0x58: 'Ξ', 0x59: 'Ψ', 0x5A: 'Ζ', 0x5C: '∴', 0x5E: '⊥',
  0x61: 'α', 0x62: 'β', 0x63: 'χ', 0x64: 'δ', 0x65: 'ε', 0x66: 'φ', 0x67: 'γ', 0x68: 'η', 0x69: 'ι', 0x6A: 'ϕ', 0x6B: 'κ', 0x6C: 'λ', 0x6D: 'μ', 0x6E: 'ν', 0x6F: 'ο',
  0x70: 'π', 0x71: 'θ', 0x72: 'ρ', 0x73: 'σ', 0x74: 'τ', 0x75: 'υ', 0x76: 'ϖ', 0x77: 'ω', 0x78: 'ξ', 0x79: 'ψ', 0x7A: 'ζ', 0x7E: '∼',
  0xA2: '′', 0xA3: '≤', 0xA4: '⁄', 0xA5: '∞', 0xA6: 'ƒ', 0xAB: '↔', 0xAC: '←', 0xAD: '↑', 0xAE: '→', 0xAF: '↓', 0xB0: '°', 0xB1: '±', 0xB2: '″', 0xB3: '≥', 0xB4: '×',
  0xB5: '∝', 0xB6: '∂', 0xB7: '•', 0xB8: '÷', 0xB9: '≠', 0xBA: '≡', 0xBB: '≈', 0xBC: '…', 0xC6: '∅', 0xC7: '∩', 0xC8: '∪', 0xC9: '⊃', 0xCA: '⊇', 0xCB: '⊄', 0xCC: '⊂',
  0xCD: '⊆', 0xCE: '∈', 0xCF: '∉', 0xD0: '∠', 0xD1: '∇', 0xD5: '∏', 0xD6: '√', 0xD7: '⋅', 0xD8: '¬', 0xD9: '∧', 0xDA: '∨', 0xDB: '⇔', 0xDC: '⇐', 0xDE: '⇒', 0xE5: '∑', 0xF2: '∫',
}
const WINGDINGS = { 0x6C: '●', 0x6E: '■', 0x9F: '•', 0xA7: '▪', 0xA8: '◻', 0xFB: '✗', 0xFC: '✓', 0xFD: '☒', 0xFE: '☑' }
function symChar(font, hex) {
  let code = parseInt(hex, 16); if (!isFinite(code)) return ''
  if (code >= 0xF000) code -= 0xF000
  const f = String(font || '').toLowerCase()
  if (f.includes('wingding')) return WINGDINGS[code] || ''
  if (f.includes('symbol') || !f) return SYMBOL[code] || (code >= 0x20 && code < 0x7F ? String.fromCharCode(code) : '')
  return code >= 0x20 ? String.fromCharCode(code) : ''
}
// Symbol font characters in PDFs usually arrive in U+F020–F0FF
const fixPua = s => String(s).replace(/[\uF020-\uF0FF]/g, ch => SYMBOL[ch.charCodeAt(0) - 0xF000] || '')
// Math italic letters (𝐴, 𝑥, 𝜆 …) -> plain letters, so any font shows them and they can become super/subscripts
const mathAlpha = s => String(s).replace(/[\u{1D400}-\u{1D7FF}\u210E]/gu, ch => ch.normalize('NFKC'))
const normSpaces = s => String(s).replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, ' ').replace(/\u00AD/g, '')
  .replace(/ﬁ/g, 'fi').replace(/ﬂ/g, 'fl').replace(/ﬀ/g, 'ff')

/* ===================== DOCX ===================== */
const ln = el => el.localName || String(el.nodeName || '').replace(/^.*:/, '')
const kids = el => { const a = []; for (let c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1) a.push(c); return a }
const kid = (el, name) => kids(el).find(c => ln(c) === name) || null
function attr(el, name) {
  if (!el || !el.attributes) return null
  for (let i = 0; i < el.attributes.length; i++) { const a = el.attributes[i]; if ((a.localName || String(a.name).replace(/^.*:/, '')) === name) return a.value }
  return null
}
const isOn = el => { if (!el) return false; const v = attr(el, 'val'); return v == null || !/^(0|false|off|none)$/i.test(v) }

// --- Word equations (OMML) -> readable text ---
const needParens = s => s.length > 1 && /[+\-−=±·×÷/ ]/.test(s) && !/^[([{].*[)\]}]$/.test(s)
const wrap = s => (needParens(s) ? '(' + s + ')' : s)
function omml(el) {
  const name = ln(el)
  const part = n => { const c = kid(el, n); return c ? omml(c).trim() : '' }
  const all = () => kids(el).map(omml).join('')
  switch (name) {
    case 't': return el.textContent || ''
    case 'r': return kids(el).map(c => (ln(c) === 't' ? (c.textContent || '') : ln(c) === 'sym' ? symChar(attr(c, 'font'), attr(c, 'char')) : '')).join('')
    case 'oMathPara': return kids(el).filter(c => ln(c) === 'oMath').map(omml).join(' ')
    case 'sSup': return wrap(part('e')) + toSup(part('sup'))
    case 'sSub': return wrap(part('e')) + toSub(part('sub'))
    case 'sSubSup': return wrap(part('e')) + toSub(part('sub')) + toSup(part('sup'))
    case 'sPre': return toSub(part('sub')) + toSup(part('sup')) + part('e')
    case 'f': { const n = part('num'), d = part('den'); return wrap(n) + '/' + wrap(d) }
    case 'rad': {
      const deg = part('deg'), e = part('e'), body = e.length > 1 && !/^\d+$/.test(e) && !/^[([].*[)\]]$/.test(e) ? '(' + e + ')' : e
      if (!deg || deg === '2') return '√' + body
      if (deg === '3') return '∛' + body
      if (deg === '4') return '∜' + body
      return toSup(deg) + '√' + body
    }
    case 'd': {
      const pr = kid(el, 'dPr')
      const g = n => { const c = pr && kid(pr, n); return c ? attr(c, 'val') : null }
      const beg = g('begChr'), end = g('endChr'), sep = g('sepChr')
      const es = kids(el).filter(c => ln(c) === 'e').map(c => omml(c).trim())
      return (beg == null ? '(' : beg) + es.join(sep == null ? '|' : sep) + (end == null ? ')' : end)
    }
    case 'nary': {
      const pr = kid(el, 'naryPr'); const c = pr && kid(pr, 'chr'); const chr = (c && attr(c, 'val')) || '∫'
      const sub = part('sub'), sup = part('sup')
      return chr + (sub ? toSub(sub) : '') + (sup ? toSup(sup) : '') + ' ' + part('e')
    }
    case 'func': { const f = part('fName'), e = part('e'); return f + (/^[([]/.test(e) ? '' : ' ') + e }
    case 'limLow': return part('e') + ' (' + part('lim') + ') '
    case 'limUpp': return part('e') + toSup(part('lim'))
    case 'acc': {
      const pr = kid(el, 'accPr'); const c = pr && kid(pr, 'chr'); const chr = (c && attr(c, 'val')) || '\u0302'
      const e = part('e'); return /[\u0300-\u036F\u20D0-\u20FF]/.test(chr) ? e + chr : e
    }
    case 'bar': { const e = part('e'); return e.length <= 3 ? [...e].map(ch => ch + '\u0305').join('') : e }
    case 'eqArr': return kids(el).filter(c => ln(c) === 'e').map(c => omml(c).trim()).join('; ')
    case 'm': return '[' + kids(el).filter(c => ln(c) === 'mr').map(r => kids(r).filter(c => ln(c) === 'e').map(c => omml(c).trim()).join(' ')).join('; ') + ']'
    default:
      if (/Pr$/.test(name)) return '' // property elements (sSupPr, ctrlPr…)
      return all()
  }
}

// --- Automatic numbering (numbering.xml) ---
const ROMAN = n => { const v = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [k, r] of v) while (n >= k) { s += r; n -= k } return s }
const ALPHA = (n, abc) => { let s = ''; n = Math.max(1, n); while (n > 0) { n--; s = abc[n % abc.length] + s; n = Math.floor(n / abc.length) } return s }
const RU = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩЭЮЯ'
function fmtNum(n, fmt) {
  switch (fmt) {
    case 'upperLetter': return ALPHA(n, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')
    case 'lowerLetter': return ALPHA(n, 'abcdefghijklmnopqrstuvwxyz')
    case 'upperRoman': return ROMAN(n)
    case 'lowerRoman': return ROMAN(n).toLowerCase()
    case 'russianUpper': return ALPHA(n, RU)
    case 'russianLower': return ALPHA(n, RU.toLowerCase())
    case 'decimalZero': return (n < 10 ? '0' : '') + n
    case 'none': return ''
    default: return String(n)
  }
}
function numberingOf(numXml) {
  const abstract = {}, nums = {}
  if (!numXml) return { abstract, nums }
  for (const a of kids(numXml.documentElement).filter(e => ln(e) === 'abstractNum')) {
    const lv = {}
    for (const l of kids(a).filter(e => ln(e) === 'lvl')) {
      const g = n => { const c = kid(l, n); return c ? attr(c, 'val') : null }
      lv[+attr(l, 'ilvl') || 0] = { start: +(g('start') || 1), fmt: g('numFmt') || 'decimal', text: g('lvlText') == null ? '%1.' : g('lvlText') }
    }
    abstract[attr(a, 'abstractNumId')] = lv
  }
  for (const n of kids(numXml.documentElement).filter(e => ln(e) === 'num')) {
    const ab = kid(n, 'abstractNumId'); const over = {}
    for (const o of kids(n).filter(e => ln(e) === 'lvlOverride')) { const so = kid(o, 'startOverride'); if (so) over[+attr(o, 'ilvl') || 0] = +attr(so, 'val') }
    nums[attr(n, 'numId')] = { abs: ab ? attr(ab, 'val') : null, over }
  }
  return { abstract, nums }
}
function styleNumbering(stylesXml) {
  const map = {}
  if (!stylesXml) return map
  const raw = {}
  for (const s of kids(stylesXml.documentElement).filter(e => ln(e) === 'style')) {
    const id = attr(s, 'styleId'); const pPr = kid(s, 'pPr'); const np = pPr && kid(pPr, 'numPr'); const based = kid(s, 'basedOn')
    raw[id] = { numId: np && kid(np, 'numId') ? attr(kid(np, 'numId'), 'val') : null, ilvl: np && kid(np, 'ilvl') ? +attr(kid(np, 'ilvl'), 'val') : null, based: based ? attr(based, 'val') : null }
  }
  for (const id of Object.keys(raw)) {
    let cur = raw[id], guard = 0
    while (cur && cur.numId == null && cur.based && guard++ < 10) cur = raw[cur.based]
    if (cur && cur.numId != null) map[id] = { numId: cur.numId, ilvl: raw[id].ilvl != null ? raw[id].ilvl : (cur.ilvl || 0) }
  }
  return map
}

async function getDOMParser() {
  if (typeof DOMParser !== 'undefined') return DOMParser
  return (await import('@xmldom/xmldom')).DOMParser
}

async function docxLines(buf) {
  const Parser = await getDOMParser()
  const JSZip = (await import('jszip')).default
  const zip = await JSZip.loadAsync(buf)
  const read = async p => { const f = zip.file(p); return f ? new Parser().parseFromString(await f.async('string'), 'application/xml') : null }
  const doc = await read('word/document.xml')
  if (!doc) throw new Error('Not a valid DOCX file: word/document.xml is missing')
  const { abstract, nums } = numberingOf(await read('word/numbering.xml'))
  const styleNum = styleNumbering(await read('word/styles.xml'))
  const counters = {}, seenNum = {}

  function label(numId, ilvl) {
    const n = nums[numId]; if (!n || n.abs == null) return ''
    const lv = abstract[n.abs]; if (!lv || !lv[ilvl]) return ''
    const cnt = counters[n.abs] || (counters[n.abs] = {})
    if (!seenNum[numId]) { seenNum[numId] = true; for (const k of Object.keys(n.over)) delete cnt[k] }
    for (const k of Object.keys(cnt)) if (+k > ilvl) delete cnt[k]
    const startOf = l => (n.over[l] != null ? n.over[l] : (lv[l] ? lv[l].start : 1))
    cnt[ilvl] = cnt[ilvl] == null ? startOf(ilvl) : cnt[ilvl] + 1
    const L = lv[ilvl]
    if (L.fmt === 'bullet') return ''
    return L.text.replace(/%(\d)/g, (_, d) => { const l = +d - 1; const v = cnt[l] != null ? cnt[l] : startOf(l); return fmtNum(v, (lv[l] || L).fmt) }).trim()
  }

  const out = [] // { text, emph }
  function paragraph(p) {
    let segs = [], extra = []
    const flush = () => { if (segs.length) out.push(build(segs)); segs = [] }
    const add = (text, styled) => { if (text) segs.push({ text, styled }) }
    const pPr = kid(p, 'pPr')
    let np = pPr && kid(pPr, 'numPr')
    let numId = np && kid(np, 'numId') ? attr(kid(np, 'numId'), 'val') : null
    let ilvl = np && kid(np, 'ilvl') ? +attr(kid(np, 'ilvl'), 'val') : 0
    if (numId == null && pPr) { const ps = kid(pPr, 'pStyle'); const sn = ps && styleNum[attr(ps, 'val')]; if (sn) { numId = sn.numId; ilvl = sn.ilvl } }
    const lab = numId && numId !== '0' ? label(numId, ilvl) : ''
    if (lab) segs.push({ text: lab + ' ', styled: null })

    function run(r) {
      const rPr = kid(r, 'rPr')
      const g = n => rPr && kid(rPr, n)
      const va = g('vertAlign') ? attr(g('vertAlign'), 'val') : null
      const color = g('color') ? String(attr(g('color'), 'val') || '').toLowerCase() : ''
      const shd = g('shd') ? String(attr(g('shd'), 'fill') || '').toLowerCase() : ''
      const rs = g('rStyle') ? String(attr(g('rStyle'), 'val') || '').toLowerCase() : ''
      const styled = isOn(g('b')) || (g('highlight') && attr(g('highlight'), 'val') !== 'none') ||
        (color && color !== 'auto' && color !== '000000') || (shd && shd !== 'auto' && shd !== 'ffffff') ||
        (g('u') && attr(g('u'), 'val') !== 'none') || /strong|bold/.test(rs)
      let buf = ''
      const emit = () => { if (!buf) return; add(va === 'superscript' ? toSup(buf) : va === 'subscript' ? toSub(buf) : buf, styled); buf = '' }
      for (const c of kids(r)) {
        const n = ln(c)
        if (n === 't') buf += c.textContent || ''
        else if (n === 'tab' || n === 'ptab') buf += ' '
        else if (n === 'br' || n === 'cr') { emit(); flush() }
        else if (n === 'noBreakHyphen') buf += '-'
        else if (n === 'sym') buf += symChar(attr(c, 'font'), attr(c, 'char'))
        else if (n === 'AlternateContent') { const ch = kid(c, 'Choice') || kid(c, 'Fallback'); if (ch) for (const t of Array.from(ch.getElementsByTagNameNS('*', 'txbxContent'))) extra.push(t) }
        else if (n === 'drawing' || n === 'pict' || n === 'object') { for (const t of Array.from(c.getElementsByTagNameNS('*', 'txbxContent'))) extra.push(t) }
      }
      emit()
    }
    function inline(el) {
      for (const c of kids(el)) {
        const n = ln(c)
        if (n === 'r') run(c)
        else if (n === 'oMath' || n === 'oMathPara') add(omml(c).replace(/\s+/g, ' ').trim(), null)
        else if (n === 'del' || n === 'moveFrom' || n === 'pPr' || n === 'rPr' || n === 'bookmarkStart' || n === 'bookmarkEnd' || n === 'proofErr') continue
        else if (n === 'AlternateContent') { const ch = kid(c, 'Choice') || kid(c, 'Fallback'); if (ch) inline(ch) }
        else inline(c) // hyperlink, ins, smartTag, sdt, fldSimple, customXml...
      }
    }
    inline(p)
    flush()
    for (const t of extra) block(t)
  }
  function build(segs) {
    const text = segs.map(s => s.text).join('')
    let all = 0, sty = 0
    for (const s of segs) { if (s.styled === null) continue; const n = s.text.replace(/\s/g, '').length; all += n; if (s.styled) sty += n }
    return { text, emph: all > 0 && sty / all >= 0.6 }
  }
  function block(el) {
    for (const c of kids(el)) {
      const n = ln(c)
      if (n === 'p') paragraph(c)
      else if (n === 'tbl') { for (const tr of kids(c).filter(e => ln(e) === 'tr')) for (const tc of kids(tr).filter(e => ln(e) === 'tc')) block(tc) }
      else if (n === 'sectPr' || n === 'del') continue
      else if (n === 'AlternateContent') { const ch = kid(c, 'Choice') || kid(c, 'Fallback'); if (ch) block(ch) }
      else block(c) // sdt, sdtContent, customXml, ins, body...
    }
  }
  block(doc.documentElement)
  return out
}

// If exactly one option in a group is bold, coloured or underlined, mark it as "probably correct"
function markEmphasis(lines) {
  const res = lines.map(l => ({ ...l, text: mathAlpha(normSpaces(l.text)).replace(/[ \t]+/g, ' ').trim() }))
  let i = 0
  while (i < res.length) {
    if (!OPT_RE.test(res[i].text)) { i++; continue }
    let j = i; while (j < res.length && OPT_RE.test(res[j].text)) j++
    const grp = res.slice(i, j)
    const marked = grp.filter(l => l.emph)
    const explicit = grp.some(l => /^[*+✓✔]|(\*|✓|✔)\s*$/.test(l.text))
    if (grp.length >= 2 && marked.length === 1 && !explicit) marked[0].text = WEAK_MARK + marked[0].text
    i = j
  }
  return res.map(l => l.text).filter(Boolean).join('\n')
}

// Accepts a File/Blob, ArrayBuffer, Uint8Array or Node Buffer. Always returns a fresh copy,
// because pdf.js may detach the buffer it is given.
async function toBytes(input) {
  if (input && typeof input.arrayBuffer === 'function') return new Uint8Array(await input.arrayBuffer())
  if (input instanceof ArrayBuffer) return new Uint8Array(input.slice(0))
  if (ArrayBuffer.isView(input)) return new Uint8Array(new Uint8Array(input.buffer, input.byteOffset, input.byteLength))
  throw new TypeError('Expected a File, Blob, ArrayBuffer, Uint8Array or Buffer')
}

export async function extractDocx(input) {
  return markEmphasis(await docxLines(await toBytes(input)))
}

/* ===================== PDF ===================== */
const isNode = typeof process !== 'undefined' && !!(process.versions && process.versions.node) && typeof window === 'undefined'

// workerSrc: URL of pdf.worker.min.mjs (browser only). Without it, a matching build is loaded from jsDelivr.
export async function extractPdf(input, { workerSrc } = {}) {
  const data = await toBytes(input)
  const pdfjs = isNode ? await import('pdfjs-dist/legacy/build/pdf.mjs') : await import('pdfjs-dist')
  if (workerSrc) pdfjs.GlobalWorkerOptions.workerSrc = workerSrc
  else if (!isNode && !pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`
  }
  const task = pdfjs.getDocument({ data, isEvalSupported: false, verbosity: 0 })
  try {
    const pdf = await task.promise
    const pages = []
    for (let pn = 1; pn <= pdf.numPages; pn++) {
      const page = await pdf.getPage(pn)
      pages.push(pdfPageText((await page.getTextContent()).items))
    }
    return pages.join('\n\n')
  } finally { await task.destroy() }
}

// Build lines in content order (which also works for multi-column pages).
// Small pieces: raised = superscript, lowered = subscript, stacked = fraction (1/p) or a symbol like A₅³.
export function pdfPageText(items) {
  const lines = []; let L = null
  for (const it of items) {
    if (!it || typeof it.str !== 'string') continue
    const s = mathAlpha(fixPua(normSpaces(it.str)))
    if (!s.trim()) { if (L && L.items.length) L.items[L.items.length - 1].sp = true; continue }
    const t = it.transform || [1, 0, 0, 1, 0, 0]
    const h = Math.abs(t[3]) || Math.hypot(t[2], t[3]) || it.height || 10
    const o = { s, x: t[4], y: t[5], h, w: it.width || 0 }
    if (L) {
      const dy = Math.abs(o.y - L.y)
      const back = o.x < L.maxX - Math.max(L.h, h) * 2   // a sharp jump left usually means a new line
      const same = dy <= Math.max(L.h, h) * 0.6 && !(back && dy > L.h * 0.25)
      // small text (superscript, subscript, integral limit, small fraction) within the line height belongs to the line
      const script = h < L.h * 0.86 && dy <= L.h * 0.85 && o.x >= L.minX - L.h && o.x <= L.maxX + L.h * 2
      // superscript of a superscript: sticks to the previous small piece
      const last = L.items[L.items.length - 1]
      const chain = last && h < L.h * 0.86 && last.h < L.h * 0.86 && Math.abs(o.y - last.y) <= last.h * 0.6 &&
        o.x >= last.x - last.h && o.x <= last.x + last.w + last.h && dy <= L.h * 1.2
      if (same || script || chain) {
        L.items.push(o); L.minX = Math.min(L.minX, o.x); L.maxX = Math.max(L.maxX, o.x + o.w)
        if (h > L.h * 1.05) { L.h = h; L.y = o.y }
        continue
      }
    }
    L = { y: o.y, h, items: [o], minX: o.x, maxX: o.x + o.w }
    lines.push(L)
  }
  return mergeFractions(lines).map(lineText).filter(Boolean).join('\n')
}

const wrapF = s => (/[\s+\-−=±·×÷/,√]/.test(s) && !/^\(.*\)$/.test(s) ? '(' + s + ')' : s)
const spanOverlap = (a, b) => Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX)

// Tall fraction: numerator line, denominator line and the base line between them -> "num/den"
function mergeFractions(lines) {
  const out = [...lines]
  // A small orphan line (such as the numerator of a small fraction) joins the next line it belongs to
  for (let i = 0; i + 1 < out.length; i++) {
    const A = out[i], B = out[i + 1]
    if (A.h < B.h * 0.86 && A.y > B.y && A.y - B.y <= B.h * 1.0 && A.minX >= B.minX - B.h && A.minX <= B.maxX && spanOverlap(A, B) > -B.h * 0.3) {
      B.items.unshift(...A.items); B.minX = Math.min(B.minX, A.minX); B.maxX = Math.max(B.maxX, A.maxX)
      out.splice(i, 1); i--
    }
  }
  for (let i = 0; i + 1 < out.length; i++) {
    const A = out[i], B = out[i + 1]
    const C = out[i + 2], P = out[i - 1]
    const h = Math.max(A.h, B.h)
    if (!(A.y > B.y) || A.y - B.y > h * 2.1) continue
    const stacked = spanOverlap(A, B) > Math.min(A.maxX - A.minX, B.maxX - B.minX) * 0.5
    if (!stacked || A.maxX - A.minX > h * 14 || B.maxX - B.minX > h * 14) continue
    const between = X => X && X.y < A.y && X.y > B.y && A.y - X.y <= X.h * 0.95 && X.y - B.y <= X.h * 0.95
    // rows of a piecewise function { … are not fractions
    const ta = lineText(A), tb = lineText(B)
    if (ta.length > 14 || tb.length > 14 || /,\s|agar|if|если/i.test(ta + ' ' + tb)) continue
    if (P && /\{\s*$/.test(lineText(P))) continue
    const right = between(C) && C.minX >= Math.min(A.minX, B.minX) - h * 0.2
    const left = between(P) && P.maxX <= Math.max(A.minX, B.minX) + h * 0.3
    if (!right && !left) continue
    const base = right ? C : P
    const frac = { s: wrapF(ta) + '/' + wrapF(tb), x: Math.min(A.minX, B.minX), y: base.y, h: base.h, w: Math.max(A.maxX, B.maxX) - Math.min(A.minX, B.minX) }
    const items = [...(left ? P.items : []), frac, ...(right ? C.items : [])]
    const M = { y: base.y, h: base.h, items, minX: Math.min(...items.map(t => t.x)), maxX: Math.max(...items.map(t => t.x + t.w)) }
    const from = left ? i - 1 : i, cnt = (left ? 1 : 0) + 2 + (right ? 1 : 0)
    out.splice(from, cnt, M)
    i = from
  }
  return out
}

function groupText(arr) {
  const dom = arr.reduce((a, b) => (b.h > a.h * 1.05 ? b : a), arr[0])
  return lineText({ y: dom.y, h: dom.h, items: arr })
}

function lineText(L) {
  const items = [...L.items].sort((a, b) => a.x - b.x)
  for (const it of items) { it.rel = (it.y - L.y) / L.h; it.small = it.h < L.h * 0.86 && Math.abs(it.rel) > 0.08 }
  let s = '', prevEnd = null, prevSp = false
  const put = (txt, x, attach) => {
    if (prevEnd != null && !attach) {
      const gap = x - prevEnd
      if ((gap > L.h * 0.17 || prevSp) && !/\s$/.test(s) && !/^\s/.test(txt)) s += ' '
    }
    s += txt
  }
  for (let i = 0; i < items.length; i++) {
    const it = items[i]
    if (!it.small) { put(it.s, it.x, false); prevEnd = it.x + it.w; prevSp = !!it.sp; continue }
    // cluster of consecutive small pieces
    let j = i, end = it.x + it.w
    while (j + 1 < items.length && items[j + 1].small && items[j + 1].x <= end + L.h * 0.35) { j++; end = Math.max(end, items[j].x + items[j].w) }
    const cl = items.slice(i, j + 1)
    // split at the largest vertical gap into upper and lower parts
    const ys = [...cl].sort((a, b) => a.rel - b.rel); let cut = -1, best = 0.3
    for (let k = 0; k + 1 < ys.length; k++) { const g = ys[k + 1].rel - ys[k].rel; if (g > best) { best = g; cut = k } }
    const dn = cut >= 0 ? ys.slice(0, cut + 1) : (ys[0].rel <= 0 ? ys : [])
    const up = cut >= 0 ? ys.slice(cut + 1) : (ys[0].rel > 0 ? ys : [])
    const before = s.replace(/\s+$/, '')
    const gapBefore = prevEnd == null ? Infinity : cl[0].x - prevEnd
    let txt, attach = true
    if (up.length && dn.length) {
      const U = { minX: Math.min(...up.map(t => t.x)), maxX: Math.max(...up.map(t => t.x + t.w)) }
      const D = { minX: Math.min(...dn.map(t => t.x)), maxX: Math.max(...dn.map(t => t.x + t.w)) }
      const bigOp = /[∫∑∏∮∬∭⋂⋃]$/.test(before)   // integral/sum limits, not a fraction
      const fracCtx = !bigOp && (!before || gapBefore > L.h * 0.17 || prevSp || /[=+\-−×·÷(,:<>≤≥[{]$/.test(before))
      if (spanOverlap(U, D) > 0 && fracCtx) { txt = wrapF(groupText(up)) + '/' + wrapF(groupText(dn)); attach = false }
      else txt = toSub(groupText(dn)) + toSup(groupText(up))
    } else if (up.length) txt = toSup(groupText(up))
    else txt = toSub(groupText(dn))
    put(txt, cl[0].x, attach)
    prevEnd = end; prevSp = !!cl[cl.length - 1].sp || (up.length > 0 && dn.length > 0 && /[∫∑∏∮∬∭⋂⋃]$/.test(before))
    i = j
  }
  return s.replace(/[ \t]+/g, ' ').trim()
}

/* ===================== any supported file ===================== */
// The type is taken from options.type ('docx' | 'pdf' | 'txt'), then the file name or MIME type, then the content.
export async function extractText(input, options = {}) {
  const name = String((input && input.name) || '').toLowerCase()
  const mime = String((input && input.type) || '')
  let type = options.type
  if (!type) {
    if (name.endsWith('.docx') || mime.includes('wordprocessingml')) type = 'docx'
    else if (name.endsWith('.pdf') || mime === 'application/pdf') type = 'pdf'
    else if (name.endsWith('.txt') || mime.startsWith('text/')) type = 'txt'
  }
  const bytes = await toBytes(input)
  if (!type) {
    const head = String.fromCharCode(...bytes.slice(0, 5))
    if (head.startsWith('PK')) type = 'docx'
    else if (head === '%PDF-') type = 'pdf'
  }
  if (type === 'docx') return extractDocx(bytes)
  if (type === 'pdf') return extractPdf(bytes, options)
  if (type === 'txt') return normSpaces(new TextDecoder().decode(bytes))
  throw new Error('Unsupported file type: expected DOCX, PDF or TXT')
}
