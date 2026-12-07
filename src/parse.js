// Extracts multiple-choice questions from plain text.
// Two layouts are supported:
//   1) "? question / + correct / = wrong"
//   2) "1. Question / A) ... B) ... / Answer: B" (or a *, +, ✓ mark, or an answer key "1-A 2-C ...")
// Math in questions and options (3.5, 2-3, x², __, **) is left untouched.

// Invisible mark for a "probably correct" option, detected from Word formatting (bold, colour, ...)
export const WEAK_MARK = '\u2060'

const LET_RE = '[A-Fa-fА-Да-д]'
export const OPT_RE = new RegExp('^' + WEAK_MARK + '?([*+✓✔]\\s*)?\\(?(' + LET_RE + ')\\s*[).:]\\s*(.+)$')
const KEY_RE = new RegExp('^(?:to[\'‘’`ʻ]?g[\'‘’`ʻ]?ri\\s+javob|javobi?|ответ|правильный\\s+ответ|answer|correct(?:\\s+answer)?)\\s*[:\\-–—]\\s*\\(?(' + LET_RE + ')\\)?(?![A-Za-zА-Яа-яЁё])', 'i')
const LETTERS = { a: 0, b: 1, c: 2, d: 3, e: 4, f: 5, 'а': 0, 'б': 1, 'в': 2, 'г': 3, 'д': 4 }
const MARK_TAIL = /\s*(?:\*+|\(\s*(?:to['‘’`ʻ]?g['‘’`ʻ]?ri|верно|правильно|correct)\s*\)|[✓✔])\s*$/i
// Question number: "1.", "1)", "(1)", "1-savol", "Question 1:" — but not "3.5 + 2" or "2-3 = ?"
const NUM_RE = /^(?:\(\d{1,3}\)\s*|\d{1,3}\s*\)\s*|\d{1,3}\s*\.(?!\d)\s*|\d{1,3}\s*-\s*(?:savol|вопрос|question)\s*[.:)]?\s*|(?:savol|вопрос|question)\s*\d{1,3}\s*[.:)\-–]\s*)/i
// Answer key at the end: "1-A 2-C 3-B" / "1) b, 2) a" / "1.А 2.В"
const PAIR_RE = new RegExp('(\\d{1,3})\\s*[-–.):]\\s*(' + LET_RE + ')(?![A-Za-zА-Яа-яЁё])', 'g')
const KEY_HEAD_RE = /^(?:javoblar|kalitlar?|to['‘’`ʻ]?g['‘’`ʻ]?ri\s+javoblar|ответы|ключи?|answers?|answer\s+key)\s*[:.]?\s*$/i

const tidy = s => String(s)
  .replace(/\*\*(.+?)\*\*/g, '$1')       // **bold** -> bold (a lone **, as in 2**3, is kept)
  .replace(/`([^`]+)`/g, '$1')
  .replace(new RegExp(WEAK_MARK, 'g'), '')
  .replace(/[ \t]+/g, ' ')
  .trim()

export function stripNum(line) { return String(line).replace(NUM_RE, '') }
export function numOf(line) {
  const m = String(line).match(/^\(?(\d{1,3})/) || String(line).match(/(?:savol|вопрос|question)\s*(\d{1,3})/i)
  return m ? +m[1] : null
}
const isNumbered = line => NUM_RE.test(line) && stripNum(line).trim().length > 0

function splitLines(text) {
  return String(text || '').replace(/\r/g, '').split('\n').map(l => l.replace(/[ \t\u00A0]+/g, ' ').trim()).filter(Boolean)
}

// Pull out the answer key (a list separate from the questions)
function takeAnswerKey(lines) {
  const map = {}; const keep = []; let inKey = false
  for (const l of lines) {
    if (KEY_HEAD_RE.test(l)) { inKey = true; continue }
    if (!OPT_RE.test(l)) {
      const pairs = [...l.matchAll(PAIR_RE)]
      const rest = l.replace(PAIR_RE, '').replace(/[\s,;|/]+/g, '')
      if (rest.length <= 2 && (pairs.length >= 3 || (inKey && pairs.length >= 1))) { for (const p of pairs) map[+p[1]] = LETTERS[p[2].toLowerCase()]; continue }
    }
    inKey = false
    keep.push(l)
  }
  return { map, lines: keep }
}

/* ---------- 1) "? / + / =" layout ---------- */
// allowUnanswered: true — also return questions with no marked answer (correct: -1)
export function parseText(text, { allowUnanswered = false } = {}) {
  const lines = splitLines(text)
  const hasQ = lines.some(l => l.startsWith('?'))
  const cleanA = s => tidy(String(s)
    .replace(/^\s*[•·]\s+/, '')                          // bullet
    .replace(new RegExp('^\\s*\\(?' + LET_RE + '\\)\\s*'), '') // "A)" or "(A)"
    .replace(new RegExp('^\\s*' + LET_RE + '\\.\\s+'), '')     // "A. "
    .replace(/\s*\*+\s*$/, ''))
  const cleanQ = s => tidy(String(s).replace(/^\s*\*+\s*(?=\S)/, '').replace(/\s*\*+\s*$/, ''))
  const qs = []; let cur = null
  const push = () => { if (cur && cur.text && cur.answers.length >= 2 && (allowUnanswered || cur.answers.some(a => a.correct))) qs.push(cur); cur = null }
  const start = t => { push(); cur = { text: cleanQ(t), answers: [] } }
  const addText = l => {
    if (!cur) { start(l); return }
    if (!cur.answers.length) cur.text = cleanQ(cur.text + ' ' + l)
    else { const a = cur.answers[cur.answers.length - 1]; a.text = cleanA(a.text + ' ' + l) }
  }
  for (const line of lines) {
    if (line.startsWith('?')) start(line.slice(1))
    else if (line.startsWith('+')) { if (cur) cur.answers.push({ text: cleanA(line.slice(1)), correct: true }) }
    else if (line.startsWith('=') || /^[-–—]\s/.test(line)) { if (cur) cur.answers.push({ text: cleanA(line.slice(1)), correct: false }) }
    else if (!hasQ && isNumbered(line)) start(stripNum(line))
    else if (hasQ) addText(line)                       // in "?" documents a plain line continues the previous one
    else if (cur && !cur.answers.length) addText(line)  // question spans several lines
    else start(line)
  }
  push()
  return qs.map(q => ({ q: q.text, opts: q.answers.map(a => a.text), correct: q.answers.findIndex(a => a.correct) }))
}

/* ---------- 2) "1. Question / A) B) C) D)" layout ---------- */
export function parseLettered(text, { allowUnanswered = false } = {}) {
  const { map: keyMap, lines: base } = takeAnswerKey(splitLines(text))
  // Options on one line: "A) x B) y C) z" -> separate lines
  const lines = []
  for (const l of base) {
    const parts = l.split(new RegExp('\\s+(?=' + WEAK_MARK + '?[*+]?\\(?[A-FА-Д]\\s*\\)\\s*\\S)'))
    if (parts.length > 1 && parts.slice(1).every(p => OPT_RE.test(p))) lines.push(...parts.map(p => p.trim()))
    else lines.push(l)
  }
  const optIdx = l => { const m = l.match(OPT_RE); return m ? LETTERS[m[2].toLowerCase()] : -1 }
  // Are questions numbered? Then an unnumbered line continues the previous option or question
  const aCount = lines.filter(l => optIdx(l) === 0).length
  const nCount = lines.filter(l => optIdx(l) < 0 && isNumbered(l)).length
  const numbered = aCount > 0 && nCount >= Math.ceil(aCount * 0.6)

  const qs = []; let cur = null
  const push = () => {
    if (!cur) return
    const n = cur.num != null ? cur.num : qs.length + 1
    let c = cur.correct
    if (c < 0 && cur.key != null) c = cur.key
    if (c < 0 && keyMap[n] != null) c = keyMap[n]
    if (c < 0 && cur.weak != null) c = cur.weak
    // options are placed by letter (even if they arrive as A, C, B, D) — close any gaps
    const keep = []; let cc = -1
    cur.opts.forEach((o, k) => { if (o != null && String(o).trim()) { if (k === c) cc = keep.length; keep.push(tidy(o)) } })
    const q = tidy(cur.q)
    if (q && keep.length >= 2 && (cc >= 0 || allowUnanswered)) qs.push({ q, opts: keep, correct: cc })
    cur = null
  }
  const start = line => {
    push()
    cur = { q: stripNum(line).replace(/^\s*\*+\s*(?=\S)/, ''), num: isNumbered(line) ? numOf(line) : null, opts: [], correct: -1, key: null, weak: null }
  }
  for (const line of lines) {
    const key = line.match(KEY_RE)
    if (key) { if (cur) cur.key = LETTERS[key[1].toLowerCase()]; continue }
    const m = line.match(OPT_RE)
    const idx = m ? LETTERS[m[2].toLowerCase()] : -1
    if (m && cur && idx <= cur.opts.length + 1) {
      let body = m[3].trim(); let isRight = !!m[1]
      if (MARK_TAIL.test(body)) { isRight = true; body = body.replace(MARK_TAIL, '').trim() }
      if (body) {
        const at = cur.opts[idx] == null ? idx : cur.opts.length   // place by letter
        if (isRight && cur.correct < 0) cur.correct = at
        if (line.startsWith(WEAK_MARK) && cur.weak == null) cur.weak = at
        cur.opts[at] = body; cur.last = at
      }
      continue
    }
    if (!cur) { start(line); continue }
    if (!cur.opts.some(o => o != null) && cur.key == null) {
      // no options yet: either a new numbered question or more question text
      if (numbered && isNumbered(line) && cur.q) start(line)
      else cur.q = cur.q + ' ' + line
      continue
    }
    if (numbered && !isNumbered(line)) { const k = cur.last != null ? cur.last : cur.opts.length - 1; cur.opts[k] += ' ' + line; continue } // option wrapped onto a second line
    start(line)
  }
  push()
  return qs
}

export function parseQuiz(text, opt) {
  const t = String(text || '')
  const legacy = /^\s*[?+=]/m.test(t) ? parseText(t, opt) : []
  const lettered = parseLettered(t, opt)
  return lettered.length > legacy.length ? lettered : legacy
}
