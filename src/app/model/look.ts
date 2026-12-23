// Цвет и фактура новой схемы.
import { ACCENT_IDS, type AccentId, type Texture, TEXTURES } from './types.ts'

export type Look = { accent: AccentId; texture: Texture }

/** Случайный из ещё не занятых; если заняты все — случайный из всех. */
function pickFree<T>(all: readonly T[], taken: readonly T[], rnd: () => number): T {
  const free = all.filter((x) => !taken.includes(x))
  const pool = free.length > 0 ? free : all
  return pool[Math.floor(rnd() * pool.length)]
}

/** Цвет и фактура для новой схемы: без повторов с остальными, пока есть свободные. */
export function pickLook(taken: readonly Look[], rnd: () => number = Math.random): Look {
  return {
    accent: pickFree(
      ACCENT_IDS,
      taken.map((l) => l.accent),
      rnd,
    ),
    texture: pickFree(
      TEXTURES,
      taken.map((l) => l.texture),
      rnd,
    ),
  }
}
