// Держит экран включённым, пока enabled (открыта схема); отдаёт состояние для меню.
import { useEffect, useState } from 'react'
import { browserWakeEnv, createWakeLock, type WakeStatus } from './wakeLock.ts'

const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator

export function useWakeLock(enabled: boolean): WakeStatus {
  const [status, setStatus] = useState<WakeStatus>('off')
  useEffect(() => {
    if (!enabled || !supported) return
    const stop = createWakeLock(browserWakeEnv(), setStatus)
    return () => {
      stop()
      setStatus('off')
    }
  }, [enabled])
  // Без API ответ известен заранее — не ждём эффекта.
  if (!supported) return 'unsupported'
  return enabled ? status : 'off'
}
