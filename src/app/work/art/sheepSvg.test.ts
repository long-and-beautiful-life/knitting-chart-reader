import { describe, expect, it } from 'vitest'
import { sheepSvg } from './sheepSvg.ts'

const YARN = '#c8452f'
const at = (rows: number) => sheepSvg(rows / 107, YARN, 'a')

describe('sheepSvg', () => {
  it('без прогресса — овца без свитера: цвета пряжи в рисунке нет', () => {
    expect(at(0)).not.toContain(YARN)
  })

  it('сначала вяжется воротник: свитера на спине ещё нет', () => {
    const collarOnly = at(5)
    expect(collarOnly).toContain(YARN)
    expect(collarOnly).not.toContain('url(#acut)')
  })

  it('потом спинка: свитер выше рабочего края, руно — ниже того же края', () => {
    const half = at(54)
    expect(half).toContain('url(#acut)')
    expect(half).toContain('url(#aunder)')
    // Обе обтравки начинаются с одной линии — шов общий.
    const edges = [...half.matchAll(/id="a(?:cut|under)"><path d="(M0 [^V]+) V/g)].map((m) => m[1])
    expect(edges).toHaveLength(2)
    expect(edges[0]).toBe(edges[1])
  })

  it('нить свисает с рабочего края, пока деталь не готова', () => {
    expect(at(54)).toContain('<g transform="translate(130 ')
    expect(at(107)).not.toContain('<g transform="translate(130 ')
  })

  it('рабочий край опускается с каждым рядом', () => {
    const edgeY = (rows: number) => Number(at(rows).match(/Q100 [\d.-]+ 130 ([\d.-]+) T190/)![1])
    expect(edgeY(40)).toBeLessThan(edgeY(60))
    expect(edgeY(60)).toBeLessThan(edgeY(100))
  })

  it('прогресс вне 0…1 и не число — как 0 или 1', () => {
    expect(sheepSvg(-3, YARN, 'a')).toBe(sheepSvg(0, YARN, 'a'))
    expect(sheepSvg(7, YARN, 'a')).toBe(sheepSvg(1, YARN, 'a'))
    expect(sheepSvg(Number.NaN, YARN, 'a')).toBe(sheepSvg(0, YARN, 'a'))
  })

  it('у двух овец на странице свои id обтравок', () => {
    expect(sheepSvg(0.5, YARN, 'one')).toContain('id="onecut"')
    expect(sheepSvg(0.5, YARN, 'two')).not.toContain('id="onecut"')
  })

  it('не вставляет в разметку ничего, кроме цвета #rrggbb и простого id', () => {
    expect(() => sheepSvg(0.5, 'red"/><script>', 'a')).toThrow()
    expect(() => sheepSvg(0.5, YARN, 'a"b')).toThrow()
  })
})
