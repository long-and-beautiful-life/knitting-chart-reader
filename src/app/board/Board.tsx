// Доска «Мои схемы»: образцы с бирками, группировка по изделиям (ROW-12).
export function Board({ onOpen }: { onOpen: () => void }) {
  return (
    <main className="shell-screen" aria-label="Мои схемы">
      <h1>Мои схемы</h1>
      <button type="button" onClick={onOpen}>
        Рабочий экран
      </button>
    </main>
  )
}
