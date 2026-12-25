// Проверка формы «Новая схема»: картинка, короткое название, изделие (выбранное или новое).
import type { Chart, Project, ProjectId } from '../model/types.ts'

export type ProjectChoice = { kind: 'existing'; id: ProjectId } | { kind: 'new'; name: string } | null
export type FormInput = { hasImage: boolean; name: string; project: ProjectChoice }
export type FormErrors = { image?: string; name?: string; project?: string }
export type FormResult = { ok: true; name: string; project: { id: ProjectId } | { name: string } } | { ok: false; errors: FormErrors }

/** Бирка на доске узкая: длинные имена не помещаются. */
export const MAX_NAME = 30

const tidy = (s: string) => s.trim().replace(/\s+/g, ' ')
const same = (a: string, b: string) => a.toLocaleLowerCase('ru') === b.toLocaleLowerCase('ru')

/** selfId — правка существующей схемы: её собственное имя повтором не считается. */
export function checkNewChart(input: FormInput, projects: readonly Project[], charts: readonly Chart[], selfId?: string): FormResult {
  const errors: FormErrors = {}
  if (!input.hasImage) errors.image = 'Выберите картинку схемы'

  let project: { id: ProjectId } | { name: string } | null = null
  const choice = input.project
  if (choice?.kind === 'existing' && projects.some((p) => p.id === choice.id)) project = { id: choice.id }
  else if (choice?.kind === 'new') {
    const name = tidy(choice.name)
    const existing = projects.find((p) => same(p.name, name))
    if (!name) errors.project = 'Назовите изделие'
    else if (existing) project = { id: existing.id }
    else if (name.length > MAX_NAME) errors.project = `Покороче — до ${MAX_NAME} знаков`
    else project = { name }
  } else errors.project = 'Выберите изделие'

  const name = tidy(input.name)
  const projectId = project && 'id' in project ? project.id : null
  const twin = charts.find((c) => c.id !== selfId && c.projectId === projectId && same(c.name, name))
  if (!name) errors.name = 'Назовите схему: «Спинка», «Рукав»…'
  else if (name.length > MAX_NAME) errors.name = `Покороче — до ${MAX_NAME} знаков`
  else if (twin) errors.name = `В изделии уже есть «${twin.name}»`

  if (Object.keys(errors).length > 0 || !project) return { ok: false, errors }
  return { ok: true, name, project }
}

/** Переименование изделия: те же правила, что у нового; повтор другого изделия запрещён (иначе на доске две одинаковые стопки). */
export function checkProjectName(raw: string, projects: readonly Project[], selfId: ProjectId): { ok: true; name: string } | { ok: false; error: string } {
  const name = tidy(raw)
  if (!name) return { ok: false, error: 'Назовите изделие' }
  if (name.length > MAX_NAME) return { ok: false, error: `Покороче — до ${MAX_NAME} знаков` }
  const twin = projects.find((p) => p.id !== selfId && same(p.name, name))
  if (twin) return { ok: false, error: `Изделие «${twin.name}» уже есть` }
  return { ok: true, name }
}
