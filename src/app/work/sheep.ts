// Где проходит край свитера на овце (система координат рисунка 0…214, ось тела слева направо: хвост → шея).

/** Хвостовой край тела. */
export const TAIL = 38
/** Шея: отсюда свитер начинает расти. */
export const NECK = 156
/** Край при нуле: за шеей, вне тела — свитер есть, но не виден, и первый шаг вырастает плавно. */
export const PARKED = 178

/** Левый край свитера при доле провязанного p: всё правее закрыто свитером. */
export function sweaterEdge(p: number): number {
  const q = Math.min(1, Math.max(0, p))
  if (q === 0) return PARKED
  if (q === 1) return TAIL - 10
  return NECK - (NECK - TAIL) * q
}
