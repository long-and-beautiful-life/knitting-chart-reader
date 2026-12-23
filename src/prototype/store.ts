// PROTOTYPE — throwaway. Состояние: несколько схем, у каждой свой цвет, фактура и активный ряд.
import { useEffect, useState } from 'react'
import { type Active, back, DONE, forward, normalizeRow } from './chart'
import { ACCENTS, pickUnused, type Texture, TEXTURES } from './palette'

export type Highlight = 'ruler' | 'focus' | 'progress'
export type PanelSide = 'right' | 'left'

export type Knitting = { id: string; title: string; accent: string; texture: Texture; active: Active; savedAt: string }

type State = { charts: Knitting[]; currentId: string; highlight: Highlight; panelSide: PanelSide }

const KEY = 'PROTOTYPE-rowline-wool-v1'

const SEED: { id: string; title: string; active: Active }[] = [
  { id: 'back', title: 'Свитер с косами · Спинка', active: 137 },
  { id: 'sleeve', title: 'Свитер с косами · Рукав', active: 41 },
  { id: 'socks', title: 'Носки «Конфетти»', active: DONE },
  { id: 'hat', title: 'Шапка с аранами', active: 11 },
  { id: 'house', title: 'Домик, жаккард', active: 87 },
]

function seed(): State {
  const charts: Knitting[] = []
  for (const s of SEED) {
    const accent = pickUnused<string>(ACCENTS, charts.map((c) => c.accent))
    const texture = pickUnused(TEXTURES, charts.map((c) => c.texture))
    charts.push({ ...s, accent, texture, savedAt: '' })
  }
  return { charts, currentId: 'back', highlight: 'focus', panelSide: 'right' }
}

function validActive(a: unknown): a is Active {
  return a === DONE || (typeof a === 'number' && Number.isInteger(a) && normalizeRow(a) === a)
}

function validChart(c: unknown): c is Knitting {
  if (!c || typeof c !== 'object') return false
  const k = c as Record<string, unknown>
  return (
    typeof k.id === 'string' &&
    typeof k.title === 'string' &&
    (ACCENTS as readonly unknown[]).includes(k.accent) &&
    (TEXTURES as readonly unknown[]).includes(k.texture) &&
    validActive(k.active) &&
    typeof k.savedAt === 'string'
  )
}

const HIGHLIGHT_KEYS: readonly Highlight[] = ['ruler', 'focus', 'progress']
const SIDES: readonly PanelSide[] = ['right', 'left']

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return seed()
    const s = JSON.parse(raw) as Partial<State>
    const ok =
      Array.isArray(s.charts) &&
      s.charts.length > 0 &&
      s.charts.every(validChart) &&
      s.charts.some((c) => c.id === s.currentId)
    if (!ok) return seed()
    return {
      charts: s.charts!,
      currentId: s.currentId!,
      highlight: HIGHLIGHT_KEYS.includes(s.highlight as Highlight) ? s.highlight! : 'focus',
      panelSide: SIDES.includes(s.panelSide as PanelSide) ? s.panelSide! : 'right',
    }
  } catch {
    return seed()
  }
}

export function useKnit() {
  const [state, setState] = useState<State>(load)
  const [saveError, setSaveError] = useState(false)
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
      setSaveError(false)
    } catch {
      setSaveError(true)
    }
  }, [state])

  const current = state.charts.find((c) => c.id === state.currentId)!
  const move = (f: (a: Active) => Active) =>
    setState((s) => ({
      ...s,
      charts: s.charts.map((c) => (c.id === s.currentId ? { ...c, active: f(c.active), savedAt: new Date().toISOString() } : c)),
    }))

  return {
    charts: state.charts,
    current,
    highlight: state.highlight,
    panelSide: state.panelSide,
    saveError,
    forward: () => move(forward),
    back: () => move(back),
    jump: (n: number) => move(() => normalizeRow(n)),
    open: (id: string) => setState((s) => (s.charts.some((c) => c.id === id) ? { ...s, currentId: id } : s)),
    setHighlight: (highlight: Highlight) => setState((s) => ({ ...s, highlight })),
    setPanelSide: (panelSide: PanelSide) => setState((s) => ({ ...s, panelSide })),
  }
}
export type Knit = ReturnType<typeof useKnit>
