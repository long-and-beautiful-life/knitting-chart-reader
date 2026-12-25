// Лист «Резервная копия»: все схемы с картинками — в файл; из файла — вместо всех схем (с подтверждением).
// Здесь же — повреждённые данные, отложенные при чтении: сохранить в файл или удалить.
import { useEffect, useRef, useState } from 'react'
import { plural } from '../board/text.ts'
import { useStepFocus } from '../edit/useStepFocus.ts'
import type { Library } from '../storage/library.ts'
import { backupFileName, makeBackup, missingImages, readBackup, restoreBackup } from '../storage/backup.ts'
import { damagedCopies, damagedFile, dropDamaged } from '../storage/damaged.ts'
import { deleteImage, getImage, imageIds, putImage } from '../storage/images.ts'
import { PaperSheet } from '../work/sheets/PaperSheet.tsx'
import { type Saved, saveFile } from './saveFile.ts'
import '../edit/edit.css'
import './backup.css'

type Props = {
  library: Library
  /** Записать библиотеку из копии; false — не записалась. */
  replace: (library: Library) => boolean
  /** Восстановили — на доску. */
  onRestored: () => void
  onClose: () => void
}

type Restorable = Extract<ReturnType<typeof readBackup>, { ok: true }>
type Step = { kind: 'main' } | { kind: 'confirm'; backup: Restorable } | { kind: 'dropDamaged' }

/** localStorage бывает недоступен (запрет в настройках) — тогда и отложенных копий нет. */
function storage(): Storage | { length: 0; key: () => null; getItem: () => null; removeItem: () => void } {
  try {
    return localStorage
  } catch {
    return { length: 0, key: () => null, getItem: () => null, removeItem: () => {} }
  }
}

/** Больше — не копия Rowline, а разбирать такое iPad может не потянуть. */
const MAX_FILE = 400 * 1024 * 1024

const schemes = (n: number) => `${n} ${plural(n, 'схема', 'схемы', 'схем')}`

export function BackupSheet({ library, replace, onRestored, onClose }: Props) {
  const [step, setStep] = useState<Step>({ kind: 'main' })
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ text: string; error: boolean } | null>(null)
  const [damaged, setDamaged] = useState(() => damagedCopies(storage()))
  const file = useRef<HTMLInputElement>(null)
  const anchor = useStepFocus(step.kind)

  // Файл копии собираем сразу при открытии листа: «Поделиться» Safari разрешает только сразу после касания,
  // а сборка (чтение картинок из IndexedDB) занимает время.
  const [prepared, setPrepared] = useState<string | 'failed' | null>(null)
  useEffect(() => {
    if (library.charts.length === 0) return
    let live = true
    makeBackup(library, getImage).then(
      (text) => live && setPrepared(text),
      () => live && setPrepared('failed'),
    )
    return () => {
      live = false
    }
  }, [library])

  const work = async (job: () => Promise<void>) => {
    setBusy(true)
    setNote(null)
    try {
      await job()
    } finally {
      setBusy(false)
      // Нажатая кнопка на время работы выключалась и теряла фокус — возвращаем его в лист.
      requestAnimationFrame(() => {
        if (document.activeElement === document.body) anchor.current?.closest('dialog')?.querySelector<HTMLElement>('[data-autofocus]')?.focus()
      })
    }
  }

  const SAVED: Record<Saved, string | null> = {
    shared: 'Копия сохранена. Держите файл там, где он не потеряется.',
    downloaded: 'Файл копии — в «Загрузках». Держите его там, где он не потеряется.',
    cancelled: null,
  }
  const save = () => {
    if (prepared === null || prepared === 'failed') return
    // Без await до saveFile — иначе Safari не даст «Поделиться».
    void work(async () => {
      const text = SAVED[await saveFile(backupFileName(new Date()), prepared)]
      if (text) setNote({ text, error: false })
    })
  }

  const pick = (f: File | undefined) =>
    work(async () => {
      if (!f) return
      if (f.size > MAX_FILE) return setNote({ text: 'Файл слишком большой для копии Rowline', error: true })
      let text: string
      try {
        text = await f.text()
      } catch {
        return setNote({ text: 'Не удалось прочитать файл.', error: true })
      }
      const read = readBackup(text)
      if (!read.ok) return setNote({ text: read.error, error: true })
      setStep({ kind: 'confirm', backup: read })
    })

  const restore = (backup: Restorable) =>
    work(async () => {
      let ok: boolean
      try {
        const inUse = new Set(library.charts.map((c) => c.imageId))
        ok = await restoreBackup(backup, { put: putImage, replace, inUse, images: { keys: imageIds, remove: deleteImage } })
      } catch {
        ok = false
      }
      if (ok) return onRestored()
      setNote({ text: 'Не удалось записать на устройство. Схемы остались прежними.', error: true })
    })

  const head = step.kind === 'confirm' ? 'Заменить схемы?' : step.kind === 'dropDamaged' ? 'Удалить данные?' : 'Резервная копия'
  return (
    // Пока идёт замена, лист не закрывается: закрытие не отменило бы её.
    <PaperSheet label={head} accent="charcoal" wide onClose={() => !busy && onClose()}>
      <div className="sheet-head" ref={anchor}>
        <b>{head}</b>
        <button type="button" className="sheet-x" disabled={busy} onClick={onClose} aria-label="Закрыть">
          ✕
        </button>
      </div>

      {step.kind === 'confirm' ? (
        <div className="edit-confirm" role="group" aria-labelledby="backup-q">
          <p id="backup-q">Заменить все схемы на схемы из файла?</p>
          <p>
            В файле — {schemes(step.backup.library.charts.length)} в {step.backup.library.projects.length}{' '}
            {plural(step.backup.library.projects.length, 'изделии', 'изделиях', 'изделиях')}.
            {library.charts.length > 0 && ` Сейчас на устройстве ${schemes(library.charts.length)} — они пропадут.`}
          </p>
          {missingImages(step.backup) > 0 && <p>Для {missingImages(step.backup)} {plural(missingImages(step.backup), 'схемы', 'схем', 'схем')} в файле нет картинки — они откроются без неё.</p>}
          {note && (
            <p className="upload-error" role="alert">
              {note.text}
            </p>
          )}
          <div className="edit-acts">
            <button type="button" className="btn-link" data-autofocus disabled={busy} onClick={() => (setNote(null), setStep({ kind: 'main' }))}>
              Отмена
            </button>
            <button type="button" className="btn-pill btn-danger" disabled={busy} onClick={() => restore(step.backup)}>
              {busy ? 'Заменяю…' : 'Заменить'}
            </button>
          </div>
        </div>
      ) : step.kind === 'dropDamaged' ? (
        <div className="edit-confirm" role="group" aria-labelledby="backup-q">
          <p id="backup-q">Удалить отложенные повреждённые данные насовсем?</p>
          <div className="edit-acts">
            <button type="button" className="btn-link" data-autofocus onClick={() => setStep({ kind: 'main' })}>
              Отмена
            </button>
            <button
              type="button"
              className="btn-pill btn-danger"
              onClick={() => {
                dropDamaged(storage(), damaged)
                setDamaged(damagedCopies(storage()))
                setStep({ kind: 'main' })
              }}
            >
              Удалить
            </button>
          </div>
        </div>
      ) : (
        <div className="backup">
          <p>Все схемы, ряды и картинки — одним файлом. Сохраните его в «Файлы» или в облако, а на другом устройстве или в приложении с экрана «Домой» загрузите обратно.</p>
          {prepared === 'failed' && (
            <p className="upload-error" role="alert">
              Не удалось собрать копию. Закройте лист и попробуйте ещё раз.
            </p>
          )}
          {note && (
            <p className={note.error ? 'upload-error' : 'upload-hint'} role={note.error ? 'alert' : 'status'}>
              {note.text}
            </p>
          )}
          <div className="edit-acts">
            <button type="button" className="btn-link" data-autofocus disabled={busy} onClick={() => file.current?.click()}>
              Загрузить из файла…
            </button>
            <button type="button" className="btn-pill" disabled={busy || typeof prepared !== 'string' || prepared === 'failed'} onClick={save}>
              {library.charts.length > 0 && prepared === null ? 'Собираю копию…' : 'Сохранить в файл'}
            </button>
          </div>
          <input
            ref={file}
            className="backup-file"
            type="file"
            accept=".json,application/json,text/plain"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              void pick(f)
            }}
          />
          {damaged.length > 0 && (
            <div className="backup-damaged">
              <p>
                С прошлых запусков отложены повреждённые данные ({damaged.length}). Их можно сохранить в файл — вдруг пригодятся — или удалить.
              </p>
              <div className="edit-acts">
                <button type="button" className="btn-link" onClick={() => void saveFile('rowline-damaged.json', damagedFile(damaged))}>
                  Сохранить их в файл
                </button>
                <button type="button" className="btn-link edit-delete" onClick={() => setStep({ kind: 'dropDamaged' })}>
                  Удалить
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </PaperSheet>
  )
}
