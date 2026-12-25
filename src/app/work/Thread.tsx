// Нить от клубка к мазку: петля у клубка, затем плавный ход к краю схемы на высоте ряда.
import { ROUGH_THIN } from '../style/PaperDefs.tsx'
import type { ThreadEnds } from './thread.ts'

/** Кривая нити. В портрете нить поднимается по полю справа от схемы. */
function threadPath({ from, to, dir }: ThreadEnds, portrait: boolean): string {
  const p = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`
  const { x: fx, y: fy } = from
  const { x: tx, y: ty } = to
  if (portrait) {
    const gx = tx + 8
    return (
      `M${p(fx, fy)} ` +
      `C${p(fx + 20, fy - 50)}, ${p(fx - 30, fy - 70)}, ${p(fx - 6, fy - 36)} ` +
      `C${p(fx + 10, fy - 10)}, ${p(gx, fy - 40)}, ${p(gx, Math.max(ty + 30, Math.min(fy - 60, ty + 120)))} ` +
      `L${p(gx, ty + 20)} Q${p(gx, ty)}, ${p(tx, ty)}`
    )
  }
  return (
    `M${p(fx, fy)} ` +
    `C${p(fx - dir * 30, fy - 54)}, ${p(fx + dir * 36, fy - 74)}, ${p(fx + dir * 12, fy - 36)} ` +
    `C${p(fx - dir * 4, fy - 10)}, ${p(tx - dir * 68, ty + 6)}, ${p(tx, ty)}`
  )
}

export function Thread({ ends, portrait, color }: { ends: ThreadEnds; portrait: boolean; color: string }) {
  return (
    <svg className="work-thread" aria-hidden>
      <path d={threadPath(ends, portrait)} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" filter={ROUGH_THIN} />
    </svg>
  )
}
