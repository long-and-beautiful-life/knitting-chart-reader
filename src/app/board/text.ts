// Подписи доски: бирки образцов и сводка.
import { type Active, type Calibration, type Chart, DONE } from '../model/types.ts'

/** Русское число: 1 схема, 2 схемы, 5 схем (11–14 — «схем»). */
export function plural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return one
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few
  return many
}

/** Бирка образца: before + status + after; status — выделенная часть (номер или «готово»).
 *  Рядов — до последнего напечатанного. */
export function swatchTag(cal: Calibration | null, active: Active): { before: string; status: string; after: string; text: string } {
  if (cal === null) return { before: '', status: 'не размечена', after: '', text: 'не размечена' }
  const rows = cal.lastRow
  const [before, status, after] =
    active === DONE ? ['', 'готово', ` · ${rows} ${plural(rows, 'ряд', 'ряда', 'рядов')}`] : ['ряд ', String(active), ` из ${rows}`]
  return { before, status, after, text: before + status + after }
}

/** «5 схем · 1 готова»; без готовых — только число схем. */
export function boardSummary(charts: readonly Chart[]): string {
  const n = charts.length
  const done = charts.filter((c) => c.active === DONE).length
  const all = `${n} ${plural(n, 'схема', 'схемы', 'схем')}`
  return done === 0 ? all : `${all} · ${done} ${plural(done, 'готова', 'готовы', 'готово')}`
}
