// Выбор изделия: существующие — подчёркиванием, «+ Новое изделие» — с полем для имени. Форма «Новая схема» и лист «Схема».
import { useId } from 'react'
import type { Project } from '../model/types.ts'
import { MAX_NAME, type ProjectChoice } from './form.ts'

type Props = { projects: readonly Project[]; value: ProjectChoice; error?: string; onChange: (v: ProjectChoice) => void }

export function ProjectPicker({ projects, value, error, onChange }: Props) {
  const id = useId()
  const newName = value?.kind === 'new' ? value.name : null
  return (
    <>
      <span className="caps upload-lbl" id={`${id}-proj`}>
        Изделие
      </span>
      <div className="upload-projects" role="group" aria-labelledby={`${id}-proj`}>
        {projects.map((p) => {
          const on = value?.kind === 'existing' && value.id === p.id
          return (
            <button key={p.id} type="button" className={on ? 'on' : ''} aria-pressed={on} onClick={() => onChange({ kind: 'existing', id: p.id })}>
              <span>{p.name}</span>
            </button>
          )
        })}
        {projects.length > 0 && (
          <button type="button" className={newName !== null ? 'on' : ''} aria-pressed={newName !== null} onClick={() => onChange({ kind: 'new', name: newName ?? '' })}>
            <span>+ Новое изделие</span>
          </button>
        )}
      </div>
      {newName !== null && (
        <input
          className="upload-input"
          aria-label="Название изделия"
          value={newName}
          maxLength={MAX_NAME + 10}
          autoComplete="off"
          placeholder="например, Свитер с косами"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-proj-msg` : undefined}
          onChange={(e) => onChange({ kind: 'new', name: e.target.value })}
        />
      )}
      {error && (
        <p id={`${id}-proj-msg`} className="upload-error">
          {error}
        </p>
      )}
    </>
  )
}
