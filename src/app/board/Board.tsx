// Доска «Мои схемы» — заготовка: список схем. Образцы, бирки и группировка — ROW-12, ROW-13.
import { DONE } from '../model/types.ts'
import type { Library } from '../storage/library.ts'

export function Board({ library, onOpen }: { library: Library; onOpen: (chartId: string) => void }) {
  return (
    <main className="shell-screen" aria-label="Мои схемы">
      <h1>Мои схемы</h1>
      {library.charts.length === 0 && <p>Схем пока нет</p>}
      {library.charts.map((c) => (
        <button key={c.id} type="button" onClick={() => onOpen(c.id)}>
          {library.projects.find((p) => p.id === c.projectId)?.name} · {c.name} —{' '}
          {c.active === DONE ? 'готово' : `ряд ${c.active}`}
        </button>
      ))}
    </main>
  )
}
