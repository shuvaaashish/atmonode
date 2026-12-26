const SIZE = 80
const STROKE = 8
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export default function RadialGauge({ value, max = 350, tone = 'neutral', label }) {
  const numericValue = Number(value)
  const hasValue = Number.isFinite(numericValue)
  const safeValue = hasValue ? Math.max(0, numericValue) : 0
  const percentage = Math.min(100, Math.max(0, (safeValue / max) * 100))
  const dashOffset = CIRCUMFERENCE - (percentage / 100) * CIRCUMFERENCE

  return (
    <div className={`gauge-box gauge-${tone}`}>
      <div
        className="gauge-ring"
        role="img"
        aria-label={`${label}: ${safeValue.toFixed(1)} of ${max} ppm`}
      >
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
          <circle
            className="gauge-track"
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            strokeWidth={STROKE}
          />
          <circle
            className="gauge-fill"
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            strokeWidth={STROKE}
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <span className="gauge-percent" aria-hidden="true">
          {Math.round(percentage)}%
        </span>
      </div>

      <div className="gauge-info">
        <span className={`status-badge status-${tone}`}>{label}</span>
        <span className="gauge-scale">
          {hasValue ? safeValue.toFixed(1) : '--'} / {max} ppm
        </span>
      </div>
    </div>
  )
}
