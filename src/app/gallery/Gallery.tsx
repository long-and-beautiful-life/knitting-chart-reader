// ?gallery — основа стиля на одной странице для сверки глазами с прототипом.
import { useId } from 'react'
import { TEXTURE_NAMES, textureMarkup, textureTile } from '../board/textures.ts'
import { ACCENT_IDS, TEXTURES } from '../model/types.ts'
import { accentVars, ACCENTS, CREAM, INK, MUSTARD, MUSTARD_TEXT, PAPER, SHEET } from '../style/palette.ts'
import { ROUGH } from '../style/PaperDefs.tsx'
import './gallery.css'

const INKS = [
  { name: 'бумага', hex: PAPER },
  { name: 'лист схемы', hex: SHEET },
  { name: 'тушь', hex: INK },
  { name: 'горчица', hex: MUSTARD },
  { name: 'подписи', hex: MUSTARD_TEXT },
  { name: 'крем', hex: CREAM },
]

export function Gallery() {
  const ids = useId()
  return (
    <div className="gallery">
      <h1 className="caps">Основа стиля</h1>

      <h2>Краски</h2>
      <div className="gallery-row">
        {INKS.map((c) => (
          <figure key={c.name}>
            <svg width="112" height="76" viewBox="0 0 112 76" aria-hidden>
              <rect x="4" y="4" width="104" height="68" rx="3" fill={c.hex} stroke={INK} strokeOpacity=".25" filter={ROUGH} />
            </svg>
            <figcaption>
              {c.name}
              <small>{c.hex}</small>
            </figcaption>
          </figure>
        ))}
      </div>

      <h2>Акценты схем</h2>
      <div className="gallery-row">
        {ACCENT_IDS.map((id) => ACCENTS[id]).map((a) => (
          <figure key={a.name}>
            <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden>
              <circle cx="48" cy="48" r="43" fill={a.hex} filter={ROUGH} />
              <text x="48" y="58" textAnchor="middle" fill={CREAM} style={{ fontFamily: 'var(--digits)' }} fontWeight="700" fontSize="30">
                137
              </text>
            </svg>
            <figcaption>
              {a.name}
              <small>{a.hex}</small>
            </figcaption>
          </figure>
        ))}
      </div>

      <h2>Фактуры образцов</h2>
      <div className="gallery-row">
        {TEXTURES.map((t, i) => {
          const tile = textureTile(t)
          return (
            <figure key={t}>
              <svg width="186" height="150" viewBox="0 0 186 150" aria-hidden>
                <defs>
                  <pattern id={`${ids}${t}`} width={tile.w} height={tile.h} patternUnits="userSpaceOnUse">
                    <g dangerouslySetInnerHTML={{ __html: textureMarkup(t) }} />
                  </pattern>
                </defs>
                <g filter={ROUGH}>
                  <rect width="186" height="150" rx="4" fill={ACCENTS[ACCENT_IDS[i]].hex} />
                  <rect width="186" height="150" rx="4" fill={`url(#${ids}${t})`} />
                </g>
              </svg>
              <figcaption>{TEXTURE_NAMES[t]}</figcaption>
            </figure>
          )
        })}
      </div>

      <h2>Неровный край</h2>
      <div className="gallery-row">
        <figure>
          <Blob />
          <figcaption>ровно</figcaption>
        </figure>
        <figure>
          <Blob rough />
          <figcaption>с фильтром</figcaption>
        </figure>
        <figure>
          <svg width="230" height="100" viewBox="0 0 230 100" aria-hidden>
            <text x="4" y="86" fill={ACCENTS.tomato.hex} filter={ROUGH} style={{ fontFamily: 'var(--digits)' }} fontWeight="700" fontSize="118" letterSpacing="-5">
              137
            </text>
          </svg>
          <figcaption>номер</figcaption>
        </figure>
        <figure>
          <svg width="260" height="40" viewBox="0 0 260 40" aria-hidden>
            <rect x="4" y="8" width="252" height="24" fill={MUSTARD} opacity=".85" filter={ROUGH} />
          </svg>
          <figcaption>мазок</figcaption>
        </figure>
      </div>

      <h2>Зерно</h2>
      <div className="gallery-row">
        <figure>
          <div className="gallery-patch" />
          <figcaption>бумага — с зерном</figcaption>
        </figure>
        <figure>
          <div className="gallery-patch chart-sheet" />
          <figcaption>лист схемы — без зерна</figcaption>
        </figure>
      </div>

      <h2>Шрифты</h2>
      <div className="gallery-type" style={accentVars('tomato')}>
        <span className="digits gallery-digits">137 · 213</span>
        <span className="caps gallery-mustard">Свитер с косами · Спинка</span>
        <strong>Мои схемы</strong>
        <span>и 138-й изнаночный · связано 68 из 107 пар</span>
      </div>

      <h2>Движение</h2>
      <div className="gallery-row">
        <figure>
          <div className="gallery-sway" />
          <figcaption>качается; при «уменьшении движения» стоит</figcaption>
        </figure>
      </div>
    </div>
  )
}

function Blob({ rough = false }: { rough?: boolean }) {
  return (
    <svg width="120" height="100" viewBox="0 0 120 100" aria-hidden>
      <rect x="10" y="10" width="100" height="80" rx="6" fill={ACCENTS.blue.hex} filter={rough ? ROUGH : undefined} />
    </svg>
  )
}
