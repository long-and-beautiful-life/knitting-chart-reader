// Подписи рабочего экрана по активному ряду.
import { forward } from '../model/rows.ts'
import { type Active, type Calibration, DONE } from '../model/types.ts'

/** Мелкая подпись на клубке: куда ведёт «Дальше». */
export function ballLabel(cal: Calibration, active: Active): string {
  if (active === DONE) return ''
  const next = forward(cal, active)
  return next === DONE ? 'и готово' : `к ${next}-му`
}

/** Подпись под номером: изнаночный ряд пары, последний ряд или «деталь готова». */
export function rowNote(cal: Calibration, active: Active): string {
  if (active === DONE) return 'деталь готова'
  if (active === cal.lastRow) return 'последний ряд'
  // Режим пар: напечатан лицевой ряд, изнаночный — следующий за ним.
  return cal.step === 2 ? `и ${active + 1}-й изнаночный` : ''
}
