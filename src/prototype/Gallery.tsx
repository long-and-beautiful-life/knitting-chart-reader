// PROTOTYPE — throwaway. ?gallery — все примитивы на одной странице для проверки глазами.
import { BackArrow, BigNumber, CREAM, YarnBall } from './art'
import { ACCENTS, TEXTURES } from './palette'
import { Sheep } from './Sheep'
import { TEXTURE_NAMES, textureStyle } from './textures'

export function Gallery() {
  return (
    <div className="gal">
      <h2>Овца</h2>
      <div className="gal-row">
        {[0, 0.25, 0.64, 1].map((p) => (
          <figure key={p}>
            <Sheep progress={p} color={ACCENTS[0]} width={214} />
            {p}
          </figure>
        ))}
      </div>

      <h2>Клубок</h2>
      <div className="gal-row">
        {ACCENTS.map((c) => (
          <YarnBall key={c} color={c} size={120}>
            <BallLabel title="ДАЛЬШЕ" sub="к 139-му" />
          </YarnBall>
        ))}
        <BackArrow size={56} />
      </div>

      <h2>Номер</h2>
      <div className="gal-row">
        {ACCENTS.map((c) => (
          <BigNumber key={c} value="137" color={c} height={80} />
        ))}
      </div>

      <h2>Фактуры</h2>
      <div className="gal-row">
        {TEXTURES.map((t, i) => (
          <figure key={t}>
            <div className="gal-tex" style={{ backgroundColor: ACCENTS[i], ...textureStyle(t) }} />
            {TEXTURE_NAMES[t]}
          </figure>
        ))}
      </div>
    </div>
  )
}

export function BallLabel({ title, sub }: { title: string; sub?: string }) {
  return (
    <g fill={CREAM} textAnchor="middle" style={{ fontFamily: 'var(--sans)' }}>
      <text x="68" y={sub ? 68 : 75} fontWeight="700" fontSize="19" letterSpacing="1.5">
        {title}
      </text>
      {sub && (
        <text x="68" y="89" fontWeight="500" fontSize="13" opacity=".92">
          {sub}
        </text>
      )}
    </g>
  )
}
