// Распознавание касаний схемы без DOM: сдвиг, щипок, двойное касание.
type Point = { x: number; y: number }

export type Gesture =
  | { kind: 'pan'; dx: number; dy: number }
  /** Сдвиг на (dx, dy), затем масштаб factor вокруг точки at. */
  | { kind: 'pinch'; at: Point; factor: number; dx: number; dy: number }

/** Касание — если палец сдвинулся меньше, px. */
const TAP_SLOP = 8
/** Двойное касание — второе не позже, мс. */
const DOUBLE_TAP_MS = 320

/** Середина и расстояние между первыми двумя пальцами (у одного пальца расстояние 0). */
function span(points: Point[]): { mid: Point; dist: number } {
  const [a, b] = points
  if (!b) return { mid: a, dist: 0 }
  return { mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, dist: Math.hypot(a.x - b.x, a.y - b.y) }
}

export function createGestures() {
  const pointers = new Map<number, Point>()
  /** Текущий жест: сколько всего сдвинулись пальцы и не испорчен ли он как касание (два пальца, отмена). */
  let moved = 0
  let notTap = false
  let lastTap = -Infinity

  return {
    down(id: number, p: Point) {
      if (pointers.size === 0) {
        moved = 0
        notTap = false
      }
      pointers.set(id, p)
      if (pointers.size > 1) notTap = true
    },

    move(id: number, p: Point): Gesture | null {
      if (!pointers.has(id)) return null
      const before = span([...pointers.values()])
      pointers.set(id, p)
      const after = span([...pointers.values()])
      const dx = after.mid.x - before.mid.x
      const dy = after.mid.y - before.mid.y
      moved += Math.abs(dx) + Math.abs(dy)
      if (!before.dist || !after.dist) return { kind: 'pan', dx, dy }
      return { kind: 'pinch', at: after.mid, factor: after.dist / before.dist, dx, dy }
    },

    /**
     * Палец поднят. null — жест продолжается или палец начал касание не на схеме
     * (например, на кнопке «к ряду N»: она не пропускает начало касания, а конец доходит до схемы).
     * 'end' — жест закончен; 'doubleTap' — закончен вторым коротким касанием подряд.
     */
    up(id: number, now: number): 'end' | 'doubleTap' | null {
      if (!pointers.delete(id)) return null
      if (pointers.size > 0) return null
      if (moved >= TAP_SLOP || notTap) return 'end'
      if (now - lastTap < DOUBLE_TAP_MS) {
        lastTap = -Infinity
        return 'doubleTap'
      }
      lastTap = now
      return 'end'
    },

    /** Касание отменено (его перехватила система): палец забыт, жест касанием уже не считается. */
    cancel(id: number) {
      if (pointers.delete(id)) notTap = true
    },

    /** Забыть прошлое касание: следующее начнёт счёт заново (после «к ряду N»). */
    forgetTap() {
      lastTap = -Infinity
    },
  }
}
