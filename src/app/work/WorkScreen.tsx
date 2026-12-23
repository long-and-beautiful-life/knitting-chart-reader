// Рабочий экран: схема с мазком, номер ряда, клубок «Дальше» (ROW-7, ROW-8).
export function WorkScreen({ onBoard }: { onBoard: () => void }) {
  return (
    <main className="shell-screen" aria-label="Рабочий экран">
      <h1>Рабочий экран</h1>
      <button type="button" onClick={onBoard}>
        Мои схемы
      </button>
    </main>
  )
}
