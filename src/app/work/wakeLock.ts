// Экран не гаснет, пока открыта схема (Screen Wake Lock). Где API нет или он отказал — честно говорим об этом.

export type WakeStatus = 'on' | 'off' | 'unsupported' | 'error'

type Sentinel = { release(): Promise<void>; addEventListener(type: 'release', f: () => void): void }
type Events = { addEventListener(type: string, f: () => void): void; removeEventListener(type: string, f: () => void): void }

/** Нужная часть браузера; в тестах — подмена. */
export type WakeEnv = {
  document: Events & { visibilityState: DocumentVisibilityState }
  window: Events
  wakeLock?: { request(type: 'screen'): Promise<Sentinel> }
}

export function browserWakeEnv(): WakeEnv {
  const nav = navigator as Navigator & { wakeLock?: WakeEnv['wakeLock'] }
  return { document, window, wakeLock: nav.wakeLock }
}

/** Просит блокировку сразу, при возврате на вкладку и по касанию (Safari выдаёт её только после жеста).
 *  Возвращает остановку: блокировка отпускается, слушатели снимаются. */
export function createWakeLock(env: WakeEnv, onStatus: (s: WakeStatus) => void): () => void {
  const api = env.wakeLock
  if (!api) {
    onStatus('unsupported')
    return () => {}
  }
  let lock: Sentinel | null = null
  let pending = false
  let stopped = false

  const acquire = () => {
    if (stopped || lock || pending || env.document.visibilityState !== 'visible') return
    pending = true
    let request: Promise<Sentinel>
    try {
      request = api.request('screen')
    } catch {
      pending = false
      onStatus('error')
      return
    }
    request.then(
      (s) => {
        pending = false
        if (stopped) {
          void s.release().catch(() => {})
          return
        }
        lock = s
        onStatus('on')
        // Система снимает блокировку, когда вкладка уходит в фон; вернёмся — попросим снова.
        s.addEventListener('release', () => {
          if (lock === s) lock = null
          if (!stopped) onStatus('off')
        })
      },
      () => {
        pending = false
        if (!stopped) onStatus('error')
      },
    )
  }

  env.document.addEventListener('visibilitychange', acquire)
  env.window.addEventListener('pointerup', acquire)
  acquire()
  return () => {
    stopped = true
    env.document.removeEventListener('visibilitychange', acquire)
    env.window.removeEventListener('pointerup', acquire)
    void lock?.release().catch(() => {})
    lock = null
  }
}

/** Строка для меню. */
export function wakeText(s: WakeStatus): string {
  if (s === 'on') return 'Экран не гаснет'
  if (s === 'off') return 'Экран может погаснуть'
  return 'Экран может погаснуть — отключите автоблокировку'
}
