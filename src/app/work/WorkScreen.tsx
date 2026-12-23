// Рабочий экран — заготовка: название, ряд и шаги. Схема с мазком — ROW-7, колонка с клубком — ROW-8.
import { DONE } from '../model/types.ts'
import type { Chart, Project } from '../model/types.ts'

type Props = { chart: Chart; project?: Project; onForward: () => void; onBack: () => void; onBoard: () => void }

export function WorkScreen({ chart, project, onForward, onBack, onBoard }: Props) {
  return (
    <main className="shell-screen" aria-label="Рабочий экран">
      <p className="caps">{project ? `${project.name} · ${chart.name}` : chart.name}</p>
      <h1 className="digits" data-testid="row">
        {chart.active === DONE ? 'готово' : `ряд ${chart.active}`}
      </h1>
      <div className="shell-actions">
        <button type="button" onClick={onBack}>
          Назад
        </button>
        <button type="button" onClick={onForward}>
          Дальше
        </button>
      </div>
      <button type="button" onClick={onBoard}>
        Мои схемы
      </button>
    </main>
  )
}
