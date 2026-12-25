// Лист «Схема»: переименовать, перенести в другое или новое изделие, удалить (вторым шагом, с подтверждением).
import { type FormEvent, useState } from 'react'
import { useStepFocus } from './useStepFocus.ts'
import type { Chart, Project, ProjectId } from '../model/types.ts'
import { checkNewChart, MAX_NAME, type ProjectChoice } from '../upload/form.ts'
import { ProjectPicker } from '../upload/ProjectPicker.tsx'
import { PaperSheet } from '../work/sheets/PaperSheet.tsx'
import './edit.css'

type Props = {
  chart: Chart
  projects: readonly Project[]
  charts: readonly Chart[]
  /** false — не записалось на устройство. */
  onSave: (edit: { name: string; project: { id: ProjectId } | { name: string } }) => boolean
  onDelete: () => boolean
  onClose: () => void
}

export function ChartSheet({ chart, projects, charts, onSave, onDelete, onClose }: Props) {
  const [name, setName] = useState(chart.name)
  const [project, setProject] = useState<ProjectChoice>({ kind: 'existing', id: chart.projectId })
  const [tried, setTried] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [failed, setFailed] = useState(false)
  const body = useStepFocus(confirm)

  const result = checkNewChart({ hasImage: true, name, project }, projects, charts, chart.id)
  const errors = tried && !result.ok ? result.errors : {}

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!result.ok) return
    if (onSave({ name: result.name, project: result.project })) onClose()
    else setFailed(true)
  }

  return (
    <PaperSheet label={confirm ? 'Удалить схему?' : 'Схема'} accent={chart.accent} wide onClose={onClose}>
      <div className="sheet-head" ref={body}>
        <b>{confirm ? 'Удалить схему?' : 'Схема'}</b>
        <button type="button" className="sheet-x" onClick={onClose} aria-label="Закрыть">
          ✕
        </button>
      </div>
      {confirm ? (
        <div className="edit-confirm" role="group" aria-labelledby="edit-confirm-q">
          <p id="edit-confirm-q">Удалить «{chart.name}»? Картинка и ряд пропадут насовсем.</p>
          {failed && <p className="upload-error" role="alert">Не удалось сохранить на устройстве. Схема осталась.</p>}
          <div className="edit-acts">
            <button type="button" className="btn-link" data-autofocus onClick={() => {
                setFailed(false)
                setConfirm(false)
              }}>
              Отмена
            </button>
            <button type="button" className="btn-pill btn-danger" onClick={() => (onDelete() ? onClose() : setFailed(true))}>
              Удалить
            </button>
          </div>
        </div>
      ) : (
        <form className="edit-form" onSubmit={submit} noValidate>
          <label className="caps upload-lbl" htmlFor="edit-chart-name">
            Название
          </label>
          <input
            id="edit-chart-name"
            className="upload-input"
            data-autofocus
            value={name}
            maxLength={MAX_NAME + 10}
            autoComplete="off"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? 'edit-chart-name-msg' : undefined}
            onChange={(e) => setName(e.target.value)}
          />
          {errors.name && (
            <p id="edit-chart-name-msg" className="upload-error">
              {errors.name}
            </p>
          )}
          <ProjectPicker projects={projects} value={project} error={errors.project} onChange={setProject} />
          {failed && (
            <p className="upload-error" role="alert">
              Не удалось сохранить на устройстве. Попробуйте ещё раз.
            </p>
          )}
          <div className="edit-acts">
            <button
              type="button"
              className="btn-link edit-delete"
              onClick={() => {
                setFailed(false)
                setConfirm(true)
              }}
            >
              Удалить схему…
            </button>
            <button type="submit" className="btn-pill">
              Сохранить
            </button>
          </div>
        </form>
      )}
    </PaperSheet>
  )
}
