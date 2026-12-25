import { describe, expect, it, vi } from 'vitest'
import { isAppleSafari, requestPersistence, showInstallHint } from './install.ts'

describe('requestPersistence', () => {
  it('уже постоянное — не спрашиваем снова', async () => {
    const persist = vi.fn()
    expect(await requestPersistence({ persisted: async () => true, persist })).toBe('persisted')
    expect(persist).not.toHaveBeenCalled()
  })

  it('просим — разрешили или отказали', async () => {
    expect(await requestPersistence({ persisted: async () => false, persist: async () => true })).toBe('granted')
    expect(await requestPersistence({ persisted: async () => false, persist: async () => false })).toBe('denied')
  })

  it('без API или с ошибкой — «не поддерживается», без исключений', async () => {
    expect(await requestPersistence(undefined)).toBe('unsupported')
    expect(
      await requestPersistence({
        persisted: async () => false,
        persist: async () => {
          throw new Error('nope')
        },
      }),
    ).toBe('unsupported')
  })
})

describe('isAppleSafari', () => {
  const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15'
  const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'

  it('Safari на iPad (представляется Маком, но с сенсором) и на iPhone', () => {
    expect(isAppleSafari(IPAD, 5)).toBe(true)
    expect(isAppleSafari(IPHONE, 5)).toBe(true)
  })

  it('Safari на Маке, другие браузеры и встроенные браузеры приложений — нет', () => {
    expect(isAppleSafari(IPAD, 0)).toBe(false)
    expect(isAppleSafari(IPHONE.replace('Version/18.0', 'CriOS/131.0'), 5)).toBe(false)
    expect(isAppleSafari(IPHONE.replace('Version/18.0', 'FxiOS/133.0'), 5)).toBe(false)
    expect(isAppleSafari(IPHONE.replace(' Safari/604.1', ''), 5)).toBe(false) // WebView: Telegram, Instagram…
    expect(isAppleSafari(IPHONE + ' Instagram 350.0', 5)).toBe(false)
  })
})

describe('showInstallHint', () => {
  const tab = { standalone: false, appleTouch: true, dismissed: false }

  it('вкладка Safari на iPad/iPhone — показываем', () => {
    expect(showInstallHint(tab)).toBe(true)
  })

  it('установленное приложение, закрытая подсказка или не Apple — нет', () => {
    expect(showInstallHint({ ...tab, standalone: true })).toBe(false)
    expect(showInstallHint({ ...tab, dismissed: true })).toBe(false)
    expect(showInstallHint({ ...tab, appleTouch: false })).toBe(false)
  })
})
