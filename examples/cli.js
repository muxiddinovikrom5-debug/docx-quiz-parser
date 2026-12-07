// Usage: node examples/cli.js test.docx
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { parseFile } from '../src/index.js'

const path = process.argv[2]
if (!path) { console.error('Usage: node examples/cli.js <file.docx|file.pdf|file.txt>'); process.exit(1) }
const type = extname(path).slice(1).toLowerCase()
console.log(JSON.stringify(await parseFile(await readFile(path), { type }), null, 2))
