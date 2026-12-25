import { describe, expect, it } from 'vitest'
import { navigate, startView, type View } from './navigation.ts'

describe('startView', () => {
  it('opens the last chart straight on the work screen', () => {
    expect(startView('chart-1')).toEqual({ screen: 'work' })
  })

  it('opens the board when there is no last chart', () => {
    expect(startView(null)).toEqual({ screen: 'board' })
  })
})

describe('navigate', () => {
  const board: View = { screen: 'board' }
  const sweater: View = { screen: 'project', projectId: 'sweater' }

  it('доска → стопка → доска изделия → схема', () => {
    const inProject = navigate(board, { type: 'openProject', projectId: 'sweater' })
    expect(inProject).toEqual(sweater)
    expect(navigate(inProject, { type: 'openChart' })).toEqual({ screen: 'work' })
  })

  it('«← Мои схемы» с доски изделия — на главную доску', () => {
    expect(navigate(sweater, { type: 'up' })).toEqual(board)
  })

  it('пункт меню «Мои схемы» ведёт на главную доску, даже если схему открыли с доски изделия', () => {
    const work = navigate(navigate(board, { type: 'openProject', projectId: 'sweater' }), { type: 'openChart' })
    expect(navigate(work, { type: 'myCharts' })).toEqual(board)
  })

  it('«вверх» с главной доски и рабочего экрана ничего не меняет', () => {
    expect(navigate(board, { type: 'up' })).toBe(board)
    const work: View = { screen: 'work' }
    expect(navigate(work, { type: 'up' })).toBe(work)
  })
})
