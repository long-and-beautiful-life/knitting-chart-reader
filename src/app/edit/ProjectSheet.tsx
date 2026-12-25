// Лист «Изделие»: переименовать или удалить вместе со всеми схемами (вторым шагом, с подтверждением).
import { type FormEvent, useState } from 'react'
import { useStepFocus } from './useStepFocus.ts'
import type { AccentId, Project } from '../model/types.ts'
import { plural } from '../board/text.ts'
import { checkProjectName, MAX_NAME } from '../upload/form.ts'
import { PaperSheet } from '../work/sheets/PaperSheet.tsx'
import './edit.css'

type Props = {
  project: Project
  projects: readonly Project[]
  charts: number
  accent: AccentId
  onRename: (name: string) => boolean
  onDelete: () => boolean
  onClose: () => void
}

export function ProjectSheet({ project, projects, charts, accent, onRename, onDelete, onClose }: Props) {
  const [name, setName] = useState(project.name)
  const [tried, setTried] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [failed, setFailed] = useState(false)
  const body = useStepFocus(confirm)
  const result = checkProjectName(name, projects, project.id)
  const error = tried && !result.ok ? result.error : null

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!result.ok) return
    if (onRename(result.name)) onClose()
    else setFailed(true)
  }

  const all = `${charts} ${plural(charts, 'схема', 'схемы', 'схем')}`
  return (
    <PaperSheet label={confirm ? 'Удалить изделие?' : 'Изделие'} accent={accent} wide onClose={onClose}>
      <div className="sheet-head" ref={body}>
        <b>{confirm ? 'Удалить изделие?' : 'Изделие'}</b>
        <button type="button" className="sheet-x" onClick={onClose} aria-label="Закрыть">
          ✕
        </button>
      </div>
      {confirm ? (
        <div className="edit-confirm" role="group" aria-labelledby="edit-confirm-q">
          <p id="edit-confirm-q">
            Удалить «{project.name}» и все его схемы ({all})? Картинки и ряды пропадут насовсем.
          </p>
          {failed && <p className="upload-error" role="alert">Не удалось сохранить на устройстве. Изделие осталось.</p>}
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
          <label className="caps upload-lbl" htmlFor="edit-project-name">
            Название
          </label>
          <input
            id="edit-project-name"
            className="upload-input"
            data-autofocus
            value={name}
            maxLength={MAX_NAME + 10}
            autoComplete="off"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'edit-project-name-msg' : undefined}
            onChange={(e) => setName(e.target.value)}
          />
          {error && (
            <p id="edit-project-name-msg" className="upload-error">
              {error}
            </p>
          )}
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
              Удалить изделие…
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
