import { useMemo, useState } from 'react'

const WIDTH = 600
const HEIGHT = 260
const PAD_X = 12
const PAD_TOP = 16
const PAD_BOTTOM = 14
const PLOT_BOTTOM = HEIGHT - PAD_BOTTOM
const PLOT_HEIGHT = PLOT_BOTTOM - PAD_TOP
const MID_LINE = PAD_TOP + PLOT_HEIGHT / 2
const MAX_DOTS = 60

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

export default function TrendChart({ title, readings, valueKey, unit, icon, color = 'var(--accent)' }) {
  const [activeIndex, setActiveIndex] = useState(null)

  const sortedReadings = useMemo(() => {
    return [...readings]
      .filter((item) => item.timestamp && Number.isFinite(Number(item[valueKey])))
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
  }, [readings, valueKey])

  const hasEnoughData = sortedReadings.length >= 2

  const points = useMemo(() => {
    if (!hasEnoughData) return []
    const values = sortedReadings.map((item) => Number(item[valueKey]))
    const min = Math.min(...values)
    const max = Math.max(...values)
    const range = max - min

    return sortedReadings.map((item, index) => {
      const val = Number(item[valueKey])
      const x = PAD_X + (index / (sortedReadings.length - 1)) * (WIDTH - PAD_X * 2)
      const y =
        range === 0
          ? PAD_TOP + PLOT_HEIGHT / 2
          : PLOT_BOTTOM - ((val - min) / range) * PLOT_HEIGHT
      return { x, y, value: val, timestamp: item.timestamp }
    })
  }, [sortedReadings, valueKey, hasEnoughData])

  const stats = useMemo(() => {
    if (!hasEnoughData) return null
    const values = sortedReadings.map((item) => Number(item[valueKey]))
    return {
      min: Math.min(...values),
      max: Math.max(...values),
      avg: values.reduce((sum, val) => sum + val, 0) / values.length,
    }
  }, [sortedReadings, valueKey, hasEnoughData])

  if (!hasEnoughData || !stats) {
    return (
      <article className="chart-card" style={{ '--chart-color': color }}>
        <header className="chart-head">
          <div className="chart-title-row">
            <span className="chart-title-icon" aria-hidden="true">
              {icon}
            </span>
            <h3>{title}</h3>
          </div>
          <div className="chart-stats">
            <span>0 readings</span>
          </div>
        </header>
        <div className="chart-empty">
          Not enough telemetry yet to draw this trend. Needs at least 2 readings.
        </div>
      </article>
    )
  }

  const pathData = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(' ')
  const fillPathData = `${pathData} L ${points[points.length - 1].x.toFixed(1)} ${PLOT_BOTTOM} L ${PAD_X} ${PLOT_BOTTOM} Z`

  const safeActiveIndex =
    activeIndex !== null && activeIndex >= 0 && activeIndex < points.length ? activeIndex : null
  const activePoint = safeActiveIndex !== null ? points[safeActiveIndex] : null
  const showAllDots = points.length <= MAX_DOTS

  const handlePointer = (event) => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (!rect.width) return
    const x = ((event.clientX - rect.left) / rect.width) * WIDTH
    let nearest = 0
    let best = Infinity
    points.forEach((point, index) => {
      const distance = Math.abs(point.x - x)
      if (distance < best) {
        best = distance
        nearest = index
      }
    })
    setActiveIndex(nearest)
  }

  const clearOnLeave = (event) => {
    if (event.pointerType !== 'touch') setActiveIndex(null)
  }

  return (
    <article className="chart-card" style={{ '--chart-color': color }}>
      <header className="chart-head">
        <div className="chart-title-row">
          <span className="chart-title-icon" aria-hidden="true">
            {icon}
          </span>
          <h3>{title}</h3>
        </div>
        <div className="chart-stats">
          <span>
            Min <strong>{stats.min.toFixed(1)}{unit}</strong>
          </span>
          <span>
            Avg <strong>{stats.avg.toFixed(1)}{unit}</strong>
          </span>
          <span>
            Max <strong>{stats.max.toFixed(1)}{unit}</strong>
          </span>
        </div>
      </header>

      <div className="chart-svg-wrap">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={`${title}: minimum ${stats.min.toFixed(1)}${unit}, average ${stats.avg.toFixed(1)}${unit}, maximum ${stats.max.toFixed(1)}${unit}`}
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={clearOnLeave}
          onPointerCancel={() => setActiveIndex(null)}
        >
          <line className="chart-grid-line" x1={PAD_X} y1={PAD_TOP} x2={WIDTH - PAD_X} y2={PAD_TOP} />
          <line className="chart-grid-line" x1={PAD_X} y1={MID_LINE} x2={WIDTH - PAD_X} y2={MID_LINE} />
          <line className="chart-axis-line" x1={PAD_X} y1={PLOT_BOTTOM} x2={WIDTH - PAD_X} y2={PLOT_BOTTOM} />

          <path d={fillPathData} className="chart-area" />
          <path d={pathData} className="chart-line" />

          {showAllDots &&
            points.map((point, index) => (
              <circle
                key={index}
                className="chart-dot"
                cx={point.x}
                cy={point.y}
                r={safeActiveIndex === index ? 8 : 4.5}
              />
            ))}
          {!showAllDots && activePoint && (
            <circle className="chart-dot" cx={activePoint.x} cy={activePoint.y} r={8} />
          )}
        </svg>

        {activePoint && (
          <div
            className={`chart-tooltip ${activePoint.y < 70 ? 'chart-tooltip-below' : ''}`}
            style={{
              left: `${clamp((activePoint.x / WIDTH) * 100, 18, 82)}%`,
              top: `${(activePoint.y / HEIGHT) * 100}%`,
            }}
            aria-hidden="true"
          >
            <div className="chart-tooltip-value">
              {activePoint.value.toFixed(1)}
              {unit}
            </div>
            <div className="chart-tooltip-time">
              {dateFormatter.format(new Date(activePoint.timestamp))}
            </div>
          </div>
        )}
      </div>
    </article>
  )
}
