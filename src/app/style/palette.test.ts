import { describe, expect, it } from 'vitest'
import baseCss from './base.css?raw'
import { CREAM, INK, MUSTARD, MUSTARD_TEXT, PAPER, SHEET } from './palette.ts'

/** Значение CSS-переменной из блока :root в base.css. */
function rootVar(name: string): string | undefined {
  const root = baseCss.match(/:root\s*{([^}]*)}/)?.[1] ?? ''
  return root.match(new RegExp(`${name}\\s*:\\s*([^;]+);`))?.[1].trim()
}

describe('paper colours', () => {
  it.each([
    ['--paper', PAPER],
    ['--sheet', SHEET],
    ['--ink', INK],
    ['--mustard', MUSTARD],
    ['--mustard-text', MUSTARD_TEXT],
    ['--cream', CREAM],
  ])('CSS %s matches palette.ts', (name, hex) => {
    expect(rootVar(name)).toBe(hex)
  })
})
