// Рабочий экран: схема с мазком (ROW-7). Колонка с номером, клубком и нитью — ROW-8; здесь пока простая заготовка.
import { DONE } from '../model/types.ts'
import type { Chart, Highlight, Project } from '../model/types.ts'
import { accentVars } from '../style/palette.ts'
import { ChartView } from './ChartView.tsx'
import { useLandscape } from './useLandscape.ts'
import './work.css'

type Props = {
  chart: Chart
  project?: Project
  highlight: Highlight
  onForward: () => void
  onBack: () => void
  onBoard: () => void
}

export function WorkScreen({ chart, project, highlight, onForward, onBack, onBoard }: Props) {
  const landscape = useLandscape()
  const acts = (
    <div className="shell-actions work-acts">
      <button type="button" onClick={onBack}>
        Назад
      </button>
      <button type="button" onClick={onForward}>
        Дальше
      </button>
    </div>
  )
  return (
    <main className={`work ${landscape ? 'land' : 'port'}`} style={accentVars(chart.accent)} aria-label="Рабочий экран">
      <div className="work-chart">
        <ChartView chart={chart} highlight={highlight} landscape={landscape} />
      </div>
      <aside className="work-side">
        <span className="caps work-title">{project ? `${project.name} · ${chart.name}` : chart.name}</span>
        <h1 className="digits work-row" data-testid="row">
          {chart.active === DONE ? 'готово' : `ряд ${chart.active}`}
        </h1>
        {landscape && acts}
        <button type="button" onClick={onBoard}>
          Мои схемы
        </button>
      </aside>
      {!landscape && acts}
    </main>
  )
}
