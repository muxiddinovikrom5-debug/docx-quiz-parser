export interface Question {
  /** Question text without its number. */
  q: string
  /** Options without their letters. */
  opts: string[]
  /** Index of the correct option in `opts`, or -1 if it is unknown. */
  correct: number
}
export interface ParseOptions {
  /** Also return questions whose correct answer is not marked (`correct: -1`). Default: false. */
  allowUnanswered?: boolean
}
export interface ExtractOptions {
  /** Override file type detection. */
  type?: 'docx' | 'pdf' | 'txt'
  /** URL of pdf.worker.min.mjs. Browser only. */
  workerSrc?: string
}
export type Input = Blob | ArrayBuffer | Uint8Array

export function parseQuiz(text: string, options?: ParseOptions): Question[]
export function parseText(text: string, options?: ParseOptions): Question[]
export function parseLettered(text: string, options?: ParseOptions): Question[]
export function parseFile(input: Input, options?: ParseOptions & ExtractOptions): Promise<Question[]>
export function extractText(input: Input, options?: ExtractOptions): Promise<string>
/** Like extractText, but keeps the invisible U+2060 marks that parseQuiz uses for highlighted answers. */
export function extractRaw(input: Input, options?: ExtractOptions): Promise<string>
export function extractDocx(input: Input): Promise<string>
export function extractPdf(input: Input, options?: Pick<ExtractOptions, 'workerSrc'>): Promise<string>
