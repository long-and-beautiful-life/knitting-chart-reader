// PROTOTYPE — throwaway. Акцентные цвета и фактуры схем.

/** томат, синий, хвоя, ржавчина, розовый, слива, морская волна, уголь */
export const ACCENTS = ['#e0392b', '#2f5d9e', '#2f6b4f', '#c4622d', '#e27a9b', '#8c3f6e', '#2f8c8c', '#3a3836'] as const

export type Texture = 'stockinette' | 'garter' | 'rib' | 'rice' | 'cable' | 'aran' | 'honeycomb'
export const TEXTURES: readonly Texture[] = ['stockinette', 'garter', 'rib', 'rice', 'cable', 'aran', 'honeycomb']

/** Случайный из ещё не использованных; если все заняты — случайный из всех. */
export function pickUnused<T>(all: readonly T[], used: readonly T[], rnd: () => number = Math.random): T {
  const free = all.filter((x) => !used.includes(x))
  const pool = free.length ? free : all
  return pool[Math.floor(rnd() * pool.length)]
}

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** Постоянный для схемы наклон, −2.5…2.5°. */
export function tiltFor(id: string): number {
  return ((hash(id) % 1000) / 999) * 5 - 2.5
}

/** Постоянное для схемы число 0…n-1. */
export function pickFor(id: string, n: number): number {
  return hash(id + '#') % n
}
