import { retrieve, type RetrieveDeps } from '../src/main/rag'

const semanticTieDeps: RetrieveDeps = {
  embeddingsAvailable: async () => true,
  embed: async texts => texts.map(() => [1, 0]),
  cosine: () => 1,
}

const cases = [
  {
    query: 'how to create a pivot table?',
    appHint: 'opera - Book 1.xlsx - Opera',
    allowed: new Set(['Microsoft Excel']),
    expectedFirst: 'excel-pivot-table',
  },
  {
    query: 'how to create a table?',
    appHint: 'opera - Untitled spreadsheet - Google Sheets - Opera',
    allowed: new Set(['Google Sheets']),
    expectedFirst: 'gsheets-table',
  },
  {
    query: 'how to inc font size?',
    appHint: 'opera - Untitled spreadsheet - Google Sheets - Opera',
    allowed: new Set(['Google Sheets']),
    expectedFirst: 'gsheets-font-size',
  },
  {
    query: 'how to edit this file?',
    appHint: 'opera - Untitled spreadsheet - Google Sheets - Opera',
    allowed: new Set(['Google Sheets']),
    expectedFirst: null,
  },
]

async function main(): Promise<void> {
  for (const testCase of cases) {
    const results = await retrieve(
      testCase.query,
      { appHint: testCase.appHint, topK: 5 },
      semanticTieDeps,
    )
    const wrong = results.filter(result => !testCase.allowed.has(result.entry.app))
    if (wrong.length > 0) {
      throw new Error(
        `${testCase.query} returned wrong-app guides: ${wrong.map(r => `${r.entry.app}/${r.entry.id}`).join(', ')}`,
      )
    }
    const first = results[0]?.entry.id ?? null
    if (first !== testCase.expectedFirst) {
      throw new Error(
        `${testCase.query} expected ${testCase.expectedFirst ?? 'no guide'}, received ${first ?? 'no guide'}: ` +
        results.map(r => `${r.entry.id}[lex=${r.lexical.toFixed(2)},sem=${r.semantic.toFixed(2)}]`).join(', '),
      )
    }
    console.log(`${testCase.query} -> ${results.map(r => `${r.entry.app}/${r.entry.id}`).join(', ') || 'no guide'}`)
  }
}

void main()
