import { describe, expect, it } from 'vitest'
import { startView } from './navigation.ts'

describe('startView', () => {
  it('opens the last chart straight on the work screen', () => {
    expect(startView('chart-1')).toBe('work')
  })

  it('opens the board when there is no last chart', () => {
    expect(startView(null)).toBe('board')
  })
})
