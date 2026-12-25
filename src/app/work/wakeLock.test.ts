import { describe, expect, it } from 'vitest'
import { createWakeLock, type WakeEnv, type WakeStatus, wakeText } from './wakeLock.ts'

/** Подмена браузера: документ, окно и navigator.wakeLock; запросы ждут, пока тест их разрешит. */
function fakeEnv({ api = true, visible = true } = {}) {
  const handlers = new Map<string, Set<() => void>>()
  const on = (t: string, f: () => void) => void (handlers.get(t) ?? handlers.set(t, new Set()).get(t)!).add(f)
  const off = (t: string, f: () => void) => void handlers.get(t)?.delete(f)
  const fire = (t: string) => [...(handlers.get(t) ?? [])].forEach((f) => f())
  const requests: { resolve: () => void; reject: (e: Error) => void }[] = []
  const sentinels: { released: boolean; release: () => Promise<void>; fireRelease: () => void }[] = []
  const doc = { visibilityState: visible ? 'visible' : 'hidden', addEventListener: on, removeEventListener: off }
  const env: WakeEnv = {
    document: doc as WakeEnv['document'],
    window: { addEventListener: on, removeEventListener: off },
    wakeLock: api
      ? {
          request: () =>
            new Promise((resolve, reject) => {
              requests.push({
                resolve: () => {
                  let onRelease = () => {}
                  const s = {
                    released: false,
                    release: async () => {
                      s.released = true
                    },
                    addEventListener: (_: 'release', f: () => void) => {
                      onRelease = f
                    },
                    fireRelease: () => onRelease(),
                  }
                  sentinels.push(s)
                  resolve(s)
                },
                reject,
              })
            }),
        }
      : undefined,
  }
  const hide = () => {
    doc.visibilityState = 'hidden'
    fire('visibilitychange')
  }
  const show = () => {
    doc.visibilityState = 'visible'
    fire('visibilitychange')
  }
  return { env, requests, sentinels, fire, hide, show, handlers }
}

const tick = () => new Promise((r) => setTimeout(r, 0))

function track() {
  const seen: WakeStatus[] = []
  return { seen, last: () => seen.at(-1), onStatus: (s: WakeStatus) => void seen.push(s) }
}

describe('createWakeLock', () => {
  it('держит экран, когда браузер выдал блокировку', async () => {
    const f = fakeEnv()
    const t = track()
    createWakeLock(f.env, t.onStatus)
    expect(f.requests).toHaveLength(1)
    f.requests[0].resolve()
    await tick()
    expect(t.last()).toBe('on')
  })

  it('Safari отказал без жеста — повторяет запрос по касанию', async () => {
    const f = fakeEnv()
    const t = track()
    createWakeLock(f.env, t.onStatus)
    f.requests[0].reject(new DOMException('needs gesture', 'NotAllowedError'))
    await tick()
    expect(t.last()).toBe('error')
    f.fire('pointerup')
    expect(f.requests).toHaveLength(2)
    f.requests[1].resolve()
    await tick()
    expect(t.last()).toBe('on')
  })

  it('при уходе со вкладки блокировку снимает система, при возврате — запрашивает снова', async () => {
    const f = fakeEnv()
    const t = track()
    createWakeLock(f.env, t.onStatus)
    f.requests[0].resolve()
    await tick()
    f.hide()
    f.sentinels[0].fireRelease()
    expect(t.last()).toBe('off')
    f.show()
    expect(f.requests).toHaveLength(2)
    f.requests[1].resolve()
    await tick()
    expect(t.last()).toBe('on')
  })

  it('не плодит запросы, пока прежний не ответил', () => {
    const f = fakeEnv()
    createWakeLock(f.env, () => {})
    f.fire('pointerup')
    f.show()
    expect(f.requests).toHaveLength(1)
  })

  it('без API — сразу «не поддерживается», без исключений', () => {
    const f = fakeEnv({ api: false })
    const t = track()
    expect(() => createWakeLock(f.env, t.onStatus)).not.toThrow()
    expect(t.last()).toBe('unsupported')
  })

  it('запрос, бросивший синхронно, не роняет экран', () => {
    const f = fakeEnv()
    f.env.wakeLock!.request = () => {
      throw new TypeError('broken')
    }
    const t = track()
    expect(() => createWakeLock(f.env, t.onStatus)).not.toThrow()
    expect(t.last()).toBe('error')
  })

  it('остановка снимает блокировку и слушателей; поздний ответ сразу отпускается', async () => {
    const f = fakeEnv()
    const t = track()
    const stop = createWakeLock(f.env, t.onStatus)
    f.requests[0].resolve()
    await tick()
    stop()
    expect(f.sentinels[0].released).toBe(true)
    expect([...f.handlers.values()].every((s) => s.size === 0)).toBe(true)

    const g = fakeEnv()
    const u = track()
    const stopEarly = createWakeLock(g.env, u.onStatus)
    stopEarly()
    g.requests[0].resolve()
    await tick()
    expect(g.sentinels[0].released).toBe(true)
    expect(u.seen).not.toContain('on')
  })

  it('на скрытой вкладке не просит', () => {
    const f = fakeEnv({ visible: false })
    createWakeLock(f.env, () => {})
    expect(f.requests).toHaveLength(0)
  })
})

describe('wakeText', () => {
  it('говорит, гаснет ли экран и что делать', () => {
    expect(wakeText('on')).toBe('Экран не гаснет')
    expect(wakeText('off')).toBe('Экран может погаснуть')
    expect(wakeText('unsupported')).toBe('Экран может погаснуть — отключите автоблокировку')
    expect(wakeText('error')).toBe('Экран может погаснуть — отключите автоблокировку')
  })
})
