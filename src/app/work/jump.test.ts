import { describe, expect, it } from 'vitest'
import { MOTIF5 } from '../storage/fixtures.ts'
import { jumpTarget } from './jump.ts'

const EVERY_ROW = { ...MOTIF5, lastRow: 40, step: 1 }

describe('jumpTarget', () => {
  it('изнаночный ряд открывает его лицевую пару и объясняет почему', () => {
    expect(jumpTarget(MOTIF5, '152')).toEqual({ row: 151, hint: '152-й — изнаночный к 151-му, откроется 151-й' })
  })
  it('напечатанный ряд открывается сам, с подсказкой про пару', () => {
    expect(jumpTarget(MOTIF5, '137')).toEqual({ row: 137, hint: 'Откроется 137-й (и 138-й изнаночный)' })
  })
  it('последний ряд не обещает несуществующий изнаночный', () => {
    expect(jumpTarget(MOTIF5, '213')).toEqual({ row: 213, hint: 'Откроется 213-й — последний ряд' })
  })
  it('без изнаночных пар — просто номер', () => {
    expect(jumpTarget(EVERY_ROW, '12')).toEqual({ row: 12, hint: 'Откроется 12-й' })
  })
  it('пустой, нечисловой и чужой номер никуда не ведут', () => {
    const none = { row: null, hint: 'Номер от 1 до 213' }
    expect(jumpTarget(MOTIF5, '')).toEqual(none)
    expect(jumpTarget(MOTIF5, 'abc')).toEqual(none)
    expect(jumpTarget(MOTIF5, '0')).toEqual(none)
    expect(jumpTarget(MOTIF5, '214')).toEqual(none)
    expect(jumpTarget(MOTIF5, '1.5')).toEqual(none)
  })
})
