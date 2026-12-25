// Картинка схемы из IndexedDB как адрес для <img>.
import { useEffect, useState } from 'react'
import { getImage } from '../storage/images.ts'

/** 'loading' — ещё читается; null — картинки нет или не прочиталась. */
export function useChartImage(imageId: string): string | null | 'loading' {
  const [url, setUrl] = useState<{ id: string; url: string | null } | null>(null)
  useEffect(() => {
    let alive = true
    let made: string | null = null
    getImage(imageId)
      .then((blob) => {
        if (!alive) return
        made = blob ? URL.createObjectURL(blob) : null
        setUrl({ id: imageId, url: made })
      })
      .catch(() => alive && setUrl({ id: imageId, url: null }))
    return () => {
      alive = false
      if (made) URL.revokeObjectURL(made)
    }
  }, [imageId])
  return url?.id === imageId ? url.url : 'loading'
}
