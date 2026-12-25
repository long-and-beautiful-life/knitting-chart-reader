// Бумажная записка на доске: «добавьте на экран Домой». Только во вкладке Safari на iPad/iPhone, с первого визита; ✕ — насовсем.
// На iOS у приложения с экрана «Домой» своё хранилище — схемы из вкладки туда не переезжают, об этом и говорит записка.
import { useState } from 'react'
import { browserHintEnv, HINT_KEY, showInstallHint } from './install.ts'

export function InstallHint() {
  const [shown, setShown] = useState(() => showInstallHint(browserHintEnv()))
  if (!shown) return null
  return (
    <aside className="install-hint" aria-label="Установка">
      <p>
        Добавьте Rowline на экран „Домой“ и работайте оттуда — так схемы не пропадут. Схемы из браузера туда не переедут — перенесите их через резервную копию.
      </p>
      <button
        type="button"
        aria-label="Закрыть подсказку"
        onClick={() => {
          try {
            localStorage.setItem(HINT_KEY, '1')
          } catch {
            // Не запомнилось — закроем хотя бы сейчас.
          }
          setShown(false)
        }}
      >
        ✕
      </button>
    </aside>
  )
}
