// «Новая схема»: картинка с устройства (на iPad — Файлы и Фото), короткое название, изделие.
import { type FormEvent, useEffect, useId, useRef, useState } from 'react'
import type { Chart, Project, ProjectId } from '../model/types.ts'
import { ROUGH } from '../style/PaperDefs.tsx'
import { ChartSample } from '../work/art/ChartSample.tsx'
import { INK } from '../style/palette.ts'
import { BigNumber } from '../work/art/BigNumber.tsx'
import { checkImageFile, decodeImage, IMAGE_TYPES } from './file.ts'
import { checkNewChart, type FormErrors, MAX_NAME, type ProjectChoice } from './form.ts'
import { ProjectPicker } from './ProjectPicker.tsx'
import './upload.css'

export type Upload = { name: string; project: { id: ProjectId } | { name: string }; file: File }

type Props = {
  projects: readonly Project[]
  charts: readonly Chart[]
  /** Пришли с доски изделия — оно и выбрано. */
  projectId?: ProjectId
  onBack: () => void
  /** Сохраняет картинку и схему; отклонённый промис — картинка не записалась. */
  onSave: (upload: Upload) => Promise<void>
}

type Picked = { file: File; url: string; width: number; height: number }

export function NewChartScreen({ projects, charts, projectId, onBack, onSave }: Props) {
  const id = useId()
  const [picked, setPicked] = useState<Picked | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [project, setProject] = useState<ProjectChoice>(
    projectId ? { kind: 'existing', id: projectId } : projects.length === 0 ? { kind: 'new', name: '' } : null,
  )
  // Ошибки полей — только после первой попытки добавить.
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)

  useEffect(() => (picked ? () => URL.revokeObjectURL(picked.url) : undefined), [picked])
  // Проверка файла асинхронна: ответ на старый выбор и ответ после ухода с экрана отбрасываем.
  const lastPick = useRef(0)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const result = checkNewChart({ hasImage: picked !== null, name, project }, projects, charts)
  const errors: FormErrors = tried && !result.ok ? result.errors : {}
  const imageError = fileError ?? errors.image

  async function pick(file: File | undefined) {
    if (!file) return
    const n = ++lastPick.current
    const check = await checkImageFile(file, () => decodeImage(file))
    if (n !== lastPick.current || !mounted.current) return
    if (!check.ok) {
      setFileError(check.error)
      return
    }
    setFileError(null)
    setPicked({ file, url: URL.createObjectURL(file), width: check.width, height: check.height })
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    if (!result.ok || !picked || saving) return
    setSaving(true)
    setSaveError(false)
    try {
      await onSave({ name: result.name, project: result.project, file: picked.file })
    } catch {
      setSaveError(true)
      setSaving(false)
    }
  }

  return (
    <main className="upload new-chart" aria-label="Новая схема">
      <header className="upload-head">
        <button type="button" className="btn-up" onClick={onBack} disabled={saving}>
          ← Мои схемы
        </button>
        <h1 aria-label="Новая схема">
          <BigNumber value="Новая схема" color={INK} height={44} />
        </h1>
      </header>

      <form className="upload-body" onSubmit={submit} noValidate>
        <svg className="upload-paper" preserveAspectRatio="none" aria-hidden>
          <rect width="100%" height="100%" fill="var(--sheet)" filter={ROUGH} />
        </svg>
        <div className="upload-pic">
          <label className={`upload-pick${picked ? ' has' : ''}`}>
            <input
              type="file"
              accept={IMAGE_TYPES.join(',')}
              aria-invalid={imageError ? true : undefined}
              aria-describedby={imageError ? `${id}-img` : undefined}
              onChange={(e) => {
                void pick(e.target.files?.[0])
                e.target.value = ''
              }}
            />
            {picked ? (
              <img src={picked.url} alt="Выбранная схема" style={{ aspectRatio: `${picked.width} / ${picked.height}` }} />
            ) : (
              <>
                <ChartSample mode="ruler" />
                + Выбрать картинку
                <small>PNG или JPEG</small>
              </>
            )}
          </label>
          {picked && <span className="upload-pick-again">Другая картинка — касанием</span>}
          {imageError && (
            <p id={`${id}-img`} className="upload-error" role="alert">
              {imageError}
            </p>
          )}
        </div>

        <div className="upload-fields">
          <label className="caps upload-lbl" htmlFor={`${id}-name`}>
            Название
          </label>
          <input
            id={`${id}-name`}
            className="upload-input"
            value={name}
            maxLength={MAX_NAME + 10}
            autoComplete="off"
            placeholder="например, Спинка"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={`${id}-name-msg`}
            onChange={(e) => setName(e.target.value)}
          />
          <p id={`${id}-name-msg`} className={errors.name ? 'upload-error' : 'upload-hint'}>
            {errors.name ?? 'Укажите деталь, например рукав или воротник.'}
          </p>

          <ProjectPicker projects={projects} value={project} error={errors.project} onChange={setProject} />

          <div className="upload-acts">
            {saveError && (
              <p className="upload-error" role="alert">
                Не удалось сохранить картинку на устройстве. Попробуйте ещё раз.
              </p>
            )}
            <button type="submit" className="btn-pill" disabled={saving}>
              {saving ? 'Сохраняю…' : 'Добавить и разметить'}
            </button>
          </div>
        </div>
      </form>
    </main>
  )
}
