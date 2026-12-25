// Отдать файл человеку. На iPad/iPhone — меню «Поделиться» (там «Сохранить в Файлы»): скачивание blob-ссылкой
// в приложении с экрана «Домой» ненадёжно. Иначе — обычное скачивание.
// Вызывать прямо из касания, без await перед вызовом: Safari разрешает «Поделиться» только сразу после жеста.

/** shared — человек выбрал, куда отдать; downloaded — отдали браузеру скачиванием; cancelled — закрыл «Поделиться». */
export type Saved = 'shared' | 'downloaded' | 'cancelled'

export async function saveFile(name: string, text: string): Promise<Saved> {
  const file = new File([text], name, { type: 'application/json' })
  // any-pointer: у iPad с трекпадом основной указатель «точный», а палец всё равно есть.
  if (matchMedia('(any-pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return 'shared'
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
      // Поделиться не дали — пробуем скачать.
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  // Скачивание начинается не сразу — ссылку отпускаем позже.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return 'downloaded'
}
