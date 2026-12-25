// SVG-фильтры плаката. Рендерятся один раз в корне приложения. Применять только внутри SVG
// (filter={ROUGH} на элементе SVG): CSS-фильтр url(#…) на HTML-элементах Safari рисует неверно.

/** Неровный печатный край для крупных форм: номер, клубок, мазок, образцы, овца. Не для мелкого текста и картинки схемы. */
export const ROUGH = 'url(#rl-rough)'
/** Для тонких линий (нить): то же дрожание, но мягче — сильное смещение рвёт линию в 2–3 px на штрихи. */
export const ROUGH_THIN = 'url(#rl-rough-thin)'
const GRAIN = 'url(#rl-grain)'

export function PaperDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        {/* Запас по высоте шире: у тонких форм (мазок) 5 % — меньше смещения, край обрезался бы ровно. */}
        <filter id="rl-rough" x="-5%" y="-20%" width="110%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="3.2" />
        </filter>
        <filter id="rl-rough-thin" x="-10%" y="-20%" width="120%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="1" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" />
        </filter>
        <filter id="rl-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3" />
          {/* Шум → тёплые коричневые крапинки с прозрачностью 22 %. */}
          <feColorMatrix values="0 0 0 0 .35  0 0 0 0 .28  0 0 0 0 .18  0 0 0 .22 0" />
        </filter>
      </defs>
    </svg>
  )
}

/** Зерно бумаги на весь экран. Лежит под листом схемы: всё, что должно быть без зерна, — класс .chart-sheet. */
export function Grain() {
  return (
    <svg className="grain" aria-hidden>
      <rect width="100%" height="100%" filter={GRAIN} />
    </svg>
  )
}
