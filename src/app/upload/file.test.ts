import { describe, expect, it } from 'vitest'
import { checkImageFile } from './file.ts'

const file = (type: string, size = 1000, name = 'chart') => ({ type, size, name })
const decodes = (width: number, height: number) => async () => ({ width, height })

describe('checkImageFile', () => {
  it('PNG и JPEG — с размером картинки', async () => {
    expect(await checkImageFile(file('image/png'), decodes(1122, 2648))).toEqual({ ok: true, width: 1122, height: 2648 })
    expect(await checkImageFile(file('image/jpeg'), decodes(3024, 4032))).toEqual({ ok: true, width: 3024, height: 4032 })
  })

  it('другие форматы — не открываем', async () => {
    let decoded = false
    const r = await checkImageFile(file('application/pdf'), async () => {
      decoded = true
      return { width: 1, height: 1 }
    })
    expect(r).toEqual({ ok: false, error: 'Нужна картинка PNG или JPEG' })
    expect(decoded).toBe(false)
  })

  it('пустой или битый файл', async () => {
    expect(await checkImageFile(file('image/png', 0), decodes(10, 10))).toEqual({ ok: false, error: 'Картинка не открылась — файл повреждён?' })
    const broken = async () => {
      throw new Error('decode')
    }
    expect(await checkImageFile(file('image/jpeg'), broken)).toEqual({ ok: false, error: 'Картинка не открылась — файл повреждён?' })
  })

  it('без типа — по расширению', async () => {
    expect(await checkImageFile(file('', 1000, 'Схема.JPG'), decodes(500, 500))).toMatchObject({ ok: true })
    expect(await checkImageFile(file('', 1000, 'schema.pdf'), decodes(500, 500))).toMatchObject({ ok: false })
  })

  it('огромный файл — не декодируем', async () => {
    const r = await checkImageFile(file('image/png', 80_000_000), async () => {
      throw new Error('should not decode')
    })
    expect(r).toEqual({ ok: false, error: 'Картинка слишком большая — до 50 мегапикселей' })
  })

  it('слишком маленькая и слишком большая', async () => {
    expect(await checkImageFile(file('image/png'), decodes(40, 300))).toEqual({ ok: false, error: 'Картинка слишком маленькая для схемы' })
    expect(await checkImageFile(file('image/png'), decodes(10000, 8000))).toEqual({ ok: false, error: 'Картинка слишком большая — до 50 мегапикселей' })
  })
})
