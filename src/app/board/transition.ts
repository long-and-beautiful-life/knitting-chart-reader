// Перелёт образцов между видами доски (View Transitions). Без API и при «уменьшении движения» — мгновенная смена.

export type TransitionEnv = {
  /** document.startViewTransition, если браузер его знает. Колбэк должен применить смену синхронно. */
  start: ((update: () => void) => unknown) | undefined
  reducedMotion: () => boolean
}

export function withTransition(env: TransitionEnv, update: () => void): void {
  if (!env.start || env.reducedMotion()) return update()
  env.start(update)
}

export function browserTransitionEnv(): TransitionEnv {
  return {
    start: typeof document.startViewTransition === 'function' ? (update) => document.startViewTransition(update) : undefined,
    reducedMotion: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
}

/** Имя перелёта образца: один и тот же на плоской доске, в стопке и на доске изделия. */
export function flightName(chartId: string): string {
  // Прочие символы — кодом, чтобы разные id не совпали.
  return `c-${chartId.replace(/[^A-Za-z0-9-]/g, (ch) => `_${ch.codePointAt(0)!.toString(16)}_`)}`
}
