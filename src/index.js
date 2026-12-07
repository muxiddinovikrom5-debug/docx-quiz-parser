import { parseQuiz as parse, WEAK_MARK } from './parse.js'
import { extractText as extract, extractDocx as docx } from './extract.js'

export { parseText, parseLettered } from './parse.js'
export { extractPdf } from './extract.js'
export { extract as extractRaw }

const clean = s => s.split(WEAK_MARK).join('')

/** Text -> questions. */
export const parseQuiz = (text, options) => parse(text, options)
/** File -> questions. */
export const parseFile = async (input, options = {}) => parse(await extract(input, options), options)
/** File -> readable text, without the internal answer marks. */
export const extractText = async (input, options) => clean(await extract(input, options))
export const extractDocx = async input => clean(await docx(input))
