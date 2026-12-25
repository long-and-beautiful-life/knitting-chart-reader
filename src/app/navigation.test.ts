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

  it('«+ Новая схема» → разметка; «←» возвращает на доску, откуда пришли', () => {
    const form = navigate(sweater, { type: 'newChart' })
    expect(form).toEqual({ screen: 'new', back: sweater })
    const calibrate = navigate(form, { type: 'calibrate', chartId: 'c-new' })
    expect(calibrate).toEqual({ screen: 'calibrate', chartId: 'c-new', back: sweater })
    expect(navigate(calibrate, { type: 'up' })).toEqual(sweater)
    expect(navigate(navigate(board, { type: 'newChart' }), { type: 'up' })).toEqual(board)
  })

  it('с доски изделия выбрали другое изделие — после разметки «←» ведёт на его доску', () => {
    const form = navigate(sweater, { type: 'newChart' })
    expect(navigate(form, { type: 'calibrate', chartId: 'c-new', projectId: 'pillow' })).toMatchObject({ back: { screen: 'project', projectId: 'pillow' } })
    const fromMain = navigate(board, { type: 'newChart' })
    expect(navigate(fromMain, { type: 'calibrate', chartId: 'c-new', projectId: 'pillow' })).toMatchObject({ back: board })
  })

  it('с доски, показанной вместо пропавшей схемы, форма и разметка открываются', () => {
    const stale: View = { screen: 'calibrate', chartId: 'gone', back: board }
    expect(navigate(stale, { type: 'newChart' })).toEqual({ screen: 'new', back: board })
    expect(navigate(stale, { type: 'calibrate', chartId: 'c2' })).toEqual({ screen: 'calibrate', chartId: 'c2', back: board })
    expect(navigate({ screen: 'work' }, { type: 'newChart' })).toEqual({ screen: 'new', back: board })
  })

  it('касание неразмеченного образца — разметка, назад на ту же доску', () => {
    expect(navigate(board, { type: 'calibrate', chartId: 'c-new' })).toEqual({ screen: 'calibrate', chartId: 'c-new', back: board })
  })
})
