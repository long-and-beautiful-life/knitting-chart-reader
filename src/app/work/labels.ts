// Подписи рабочего экрана по активному ряду.
import { forward, pairsDone, rowCount } from '../model/rows.ts'
import { type Active, type Calibration, type Chart, DONE, type Project } from '../model/types.ts'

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

/** Название схемы с изделием — шапка рабочего экрана, меню, «Деталь готова». */
export function chartTitle(chart: Chart, project?: Project): string {
  // Схема, названная как изделие («Шарф» в «Шарфе»), — одно слово, без повтора.
  return project && project.name !== chart.name ? `${project.name} · ${chart.name}` : chart.name
}

/** Подпись под овцой. В схеме без изнаночных пар единица — ряд. */
export function progressLabel(cal: Calibration, active: Active): string {
  return `связано ${pairsDone(cal, active)} из ${rowCount(cal)} ${cal.step === 2 ? 'пар' : 'рядов'}`
}

/** Строка о сохранении: время последней успешной записи или сообщение об ошибке. */
export function savedLine(savedAt: string | null, saveError: boolean): string {
  if (saveError) return 'Не удалось сохранить на устройстве'
  if (savedAt === null) return 'Пока ничего не сохранено'
  const time = new Date(savedAt).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  return `Сохранено на этом устройстве · ${time}`
}
