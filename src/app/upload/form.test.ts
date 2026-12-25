import { describe, expect, it } from 'vitest'
import { BACK, SWEATER } from '../storage/fixtures.ts'
import { checkNewChart } from './form.ts'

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
