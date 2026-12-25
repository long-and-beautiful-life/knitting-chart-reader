// Заглушка разметки до ROW-18: картинка схемы и путь назад. ROW-18 заменит её настоящим экраном.
import type { Chart, Project } from '../model/types.ts'
import { INK } from '../style/palette.ts'
import { BigNumber } from '../work/art/BigNumber.tsx'
import { chartTitle } from '../work/labels.ts'
import { useChartImage } from '../work/useChartImage.ts'
import './upload.css'

type Props = { chart: Chart; project?: Project; onBack: () => void }

export function CalibrateStub({ chart, project, onBack }: Props) {
  const image = useChartImage(chart.imageId)
  const title = chartTitle(chart, project)
  return (
    <main className="upload" aria-label={`Разметка: ${title}`}>
      <header className="upload-head">
        <button type="button" className="caps board-up" onClick={onBack}>
          ← Мои схемы
        </button>
        <h1 aria-label={title}>
          <BigNumber value={title} color={INK} height={44} />
        </h1>
      </header>
      <div className="upload-body">
        <div className="upload-pic">
          {typeof image === 'string' ? (
            <img className="upload-preview" src={image} alt={`Схема «${title}»`} />
          ) : (
            image === null && <p className="upload-error">Картинка схемы не нашлась на устройстве</p>
          )}
        </div>
        <div className="upload-fields">
          <p className="caps upload-lbl">Разметка — скоро</p>
          <p className="upload-text">Здесь вы отметите на картинке две строки и их номера. После этого по схеме можно будет вязать.</p>
          <p className="upload-hint">Схема сохранена на доске с биркой «не размечена».</p>
        </div>
      </div>
    </main>
  )
}
