# docx-quiz-parser

Convert DOCX, PDF and TXT files into multiple-choice quiz questions. Understands tests written in Uzbek, Russian and English.

```js
import { readFile } from 'node:fs/promises'
import { parseFile } from 'docx-quiz-parser'

const questions = await parseFile(await readFile('test.docx'))
// [{ q: 'x² = 9, x = ?', opts: ['2', '3'], correct: 1 }]
```

## Why

Teachers often keep their tests in Word and PDF files. Plain text extraction loses the parts that matter: `x²` becomes `x2`, automatic `A) B) C)` numbering disappears, and so does an answer marked in bold. This library keeps them.

## Features

- **DOCX:** superscripts, subscripts, Word equations, automatic numbering, tables, text boxes and Symbol font characters
- **PDF:** superscripts, subscripts and stacked fractions
- **Correct answers** from an answer line, a `*` / `+` / `✓` mark, an answer key at the end, or a single bold, coloured or underlined option (DOCX)
- Files are parsed locally and never uploaded

## Install

```sh
npm install github:muxiddinovikrom5-debug/docx-quiz-parser
```

Requires Node.js 22.13 or later, or a modern browser with a bundler.

## Supported layouts

```text
1. Capital of Uzbekistan?          ? Capital of Uzbekistan?
A) Samarkand                       = Samarkand
B) Tashkent                        + Tashkent
C) Bukhara                         = Bukhara
Answer: B
```

`Javob: B`, `To'g'ri javob: B` and `Ответ: Б` also work, as does a key such as `1-A 2-C 3-B` at the end of the file.

## API

| Function | Result |
|---|---|
| `parseFile(input, options?)` | Promise of questions from a file |
| `parseQuiz(text, options?)` | Questions from text |
| `extractText(input, options?)` | Promise of the file's text |

`input` is a `File`, `Blob`, `ArrayBuffer`, `Uint8Array` or Node `Buffer`.

| Option | Meaning |
|---|---|
| `allowUnanswered` | Also return questions with no marked answer, with `correct: -1` |
| `type` | `'docx'`, `'pdf'` or `'txt'`. Needed for text passed as raw bytes |
| `workerSrc` | Browser only: URL of the pdf.js worker. By default it loads from jsDelivr |

With Vite, you can bundle the worker yourself:

```js
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
const questions = await parseFile(file, { workerSrc })
```

## Limitations

- Scanned PDFs are not supported, because there is no OCR
- Images are ignored
- Up to six options per question (A–F)
- PDF layout is reconstructed by position, so complex formulas may need checking

## O'zbekcha

Word, PDF va TXT fayllardagi testlarni tayyor savollarga aylantiradigan kutubxona. Daraja, indeks, formula va avtomatik raqamlash saqlanadi. Sinab ko'rish:

```sh
npm install
node examples/cli.js examples/sample.txt
```

## Contributing

Issues and pull requests are welcome. If a file is parsed incorrectly, please attach a small sample without personal data. Run `npm test` before opening a pull request.

Originally built for [IMX Test](https://imx-pro.netlify.app).

## License

[MIT](LICENSE)
