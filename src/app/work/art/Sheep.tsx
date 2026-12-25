// Овца-прогресс: спящая овечка в растущем свитере. Сам рисунок — в sheepSvg.ts.
import { useId } from 'react'
import { sheepSvg } from './sheepSvg.ts'

export function Sheep({ progress, color, width }: { progress: number; color: string; width: number }) {
  const id = `sheep${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return <span className="sheep" style={{ width }} aria-hidden dangerouslySetInnerHTML={{ __html: sheepSvg(progress, color, id) }} />
}
