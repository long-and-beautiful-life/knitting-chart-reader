// «Деталь готова»: овца в целом свитере вместо рабочего экрана.
import { useLayoutEffect, useRef } from 'react'
import { type ReadyChart, type Project } from '../model/types.ts'
import { ACCENTS, accentVars } from '../style/palette.ts'
import { Sheep } from './art/Sheep.tsx'
import { chartTitle } from './labels.ts'
import './work.css'

type Props = { chart: ReadyChart; project?: Project; onBack: () => void; onBoard: () => void }

export function DoneScreen({ chart, project, onBack, onBoard }: Props) {
  const last = chart.calibration.lastRow
  // Последнее «Дальше» убрало клубок вместе с фокусом — переводим фокус на заголовок, чтобы диктор его прочёл.
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => heading.current!.focus(), [])
  return (
    <main className="done-screen" style={accentVars(chart.accent)} aria-label="Деталь готова">
      <div className="caps done-title">{chartTitle(chart, project)}</div>
      <Sheep progress={1} color={ACCENTS[chart.accent].hex} width={320} />
      <h1 ref={heading} tabIndex={-1}>
        Деталь готова
      </h1>
      <p>Все ряды до {last}-го провязаны</p>
      <div className="done-acts">
        <button type="button" className="btn-pill" onClick={onBoard}>
          К моим схемам
        </button>
        <button type="button" className="btn-link" onClick={onBack}>
          Вернуться к {last}-му
        </button>
      </div>
    </main>
  )
}
