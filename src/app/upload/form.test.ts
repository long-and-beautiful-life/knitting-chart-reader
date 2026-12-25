import { describe, expect, it } from 'vitest'
import { BACK, SWEATER } from '../storage/fixtures.ts'
import { checkNewChart, checkProjectName } from './form.ts'

const PROJECTS = [SWEATER, { id: 'p-pillow', name: 'Подушка «Домик»' }]
const CHARTS = [BACK]
const ok = { hasImage: true, name: 'Перед', project: { kind: 'existing', id: SWEATER.id } } as const

describe('checkNewChart', () => {
  it('готовая форма: имя без лишних пробелов, существующее изделие', () => {
    expect(checkNewChart({ ...ok, name: '  Перед   с  косой ' }, PROJECTS, CHARTS)).toEqual({
      ok: true,
      name: 'Перед с косой',
      project: { id: SWEATER.id },
    })
  })

  it('новое изделие — по имени', () => {
    expect(checkNewChart({ ...ok, project: { kind: 'new', name: ' Шарф ' } }, PROJECTS, CHARTS)).toEqual({
      ok: true,
      name: 'Перед',
      project: { name: 'Шарф' },
    })
  })

  it('новое изделие с именем существующего — это существующее', () => {
    const r = checkNewChart({ ...ok, project: { kind: 'new', name: 'свитер с КОСАМИ' } }, PROJECTS, CHARTS)
    expect(r).toMatchObject({ ok: true, project: { id: SWEATER.id } })
  })

  it('без картинки, имени и изделия — по ошибке на каждое поле', () => {
    expect(checkNewChart({ hasImage: false, name: '  ', project: null }, PROJECTS, CHARTS)).toEqual({
      ok: false,
      errors: { image: 'Выберите картинку схемы', name: 'Назовите схему: «Спинка», «Рукав»…', project: 'Выберите изделие' },
    })
  })

  it('новое изделие без имени', () => {
    expect(checkNewChart({ ...ok, project: { kind: 'new', name: ' ' } }, PROJECTS, CHARTS)).toEqual({
      ok: false,
      errors: { project: 'Назовите изделие' },
    })
  })

  it('пропавшее изделие — выбрать заново', () => {
    expect(checkNewChart({ ...ok, project: { kind: 'existing', id: 'gone' } }, PROJECTS, CHARTS)).toMatchObject({
      ok: false,
      errors: { project: 'Выберите изделие' },
    })
  })

  it('слишком длинные имена', () => {
    const long = 'Очень длинное название детали свитера с косами'
    expect(checkNewChart({ ...ok, name: long, project: { kind: 'new', name: long } }, PROJECTS, CHARTS)).toEqual({
      ok: false,
      errors: { name: 'Покороче — до 30 знаков', project: 'Покороче — до 30 знаков' },
    })
  })

  it('такое имя в изделии уже есть', () => {
    expect(checkNewChart({ ...ok, name: 'спинка' }, PROJECTS, CHARTS)).toEqual({
      ok: false,
      errors: { name: 'В изделии уже есть «Спинка»' },
    })
  })

  it('то же имя в другом изделии можно', () => {
    expect(checkNewChart({ ...ok, name: 'Спинка', project: { kind: 'existing', id: 'p-pillow' } }, PROJECTS, CHARTS).ok).toBe(true)
  })
})

describe('правка схемы и изделия', () => {
  it('схема может оставить своё имя; чужое имя в изделии — нельзя', () => {
    const sleeve = { ...BACK, id: 'c-sleeve', name: 'Рукав' }
    const charts = [BACK, sleeve]
    expect(checkNewChart({ ...ok, name: 'Спинка' }, PROJECTS, charts, BACK.id).ok).toBe(true)
    expect(checkNewChart({ ...ok, name: 'рукав' }, PROJECTS, charts, BACK.id)).toEqual({ ok: false, errors: { name: 'В изделии уже есть «Рукав»' } })
  })

  it('перенос в изделие, где уже есть схема с таким именем, — нельзя', () => {
    const pillowBack = { ...BACK, id: 'c-pback', projectId: 'p-pillow' }
    const r = checkNewChart({ ...ok, name: 'Спинка', project: { kind: 'existing', id: 'p-pillow' } }, PROJECTS, [BACK, pillowBack], BACK.id)
    expect(r).toEqual({ ok: false, errors: { name: 'В изделии уже есть «Спинка»' } })
  })

  it('имя изделия: пробелы, пустое, длина, повтор другого изделия; своё — можно', () => {
    expect(checkProjectName('  Свитер   с косами ', PROJECTS, SWEATER.id)).toEqual({ ok: true, name: 'Свитер с косами' })
    expect(checkProjectName(' ', PROJECTS, SWEATER.id)).toEqual({ ok: false, error: 'Назовите изделие' })
    expect(checkProjectName('Очень длинное название изделия для доски', PROJECTS, SWEATER.id)).toEqual({ ok: false, error: 'Покороче — до 30 знаков' })
    expect(checkProjectName('подушка «домик»', PROJECTS, SWEATER.id)).toEqual({ ok: false, error: 'Изделие «Подушка «Домик»» уже есть' })
  })
})
