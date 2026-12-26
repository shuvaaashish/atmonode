import { useMemo } from 'react'
import {
  Activity,
  ChevronDown,
  Clock,
  Cpu,
  Droplets,
  MapPin,
  RefreshCw,
  ThermometerSun,
} from 'lucide-react'
import RadialGauge from '../components/RadialGauge'
import SyncStatus from '../components/SyncStatus'
import TrendChart from '../components/TrendChart'

const TEMP_HIGH_THRESHOLD = 30
const HUMIDITY_HIGH_THRESHOLD = 70
const POLLUTION_HIGH_THRESHOLD = 350

function getAQIStatus(pollutionVal) {
  const p = Number(pollutionVal)
  if (!Number.isFinite(p) || p <= 0) {
    return {
      label: 'Awaiting data',
      badgeClass: 'status-neutral',
      tone: 'neutral',
      desc: 'Awaiting sensor telemetry from device...',
    }
  }
  if (p <= 150) {
    return {
      label: 'Good',
      badgeClass: 'status-good',
      tone: 'good',
      desc: 'Air quality is satisfactory and poses low health risk.',
    }
  }
  if (p <= 300) {
    return {
      label: 'Moderate',
      badgeClass: 'status-warn',
      tone: 'warn',
      desc: 'Acceptable quality. Sensitive individuals should take caution.',
    }
  }
  if (p <= 500) {
    return {
      label: 'Unhealthy',
      badgeClass: 'status-warn',
      tone: 'warn',
      desc: 'Increased health risk. Limit prolonged outdoor exposure.',
    }
  }
  return {
    label: 'Hazardous',
    badgeClass: 'status-danger',
    tone: 'danger',
    desc: 'Health alert! Avoid outdoor activities.',
  }
}

export default function DashboardPage({
  selectedLocation,
  onLocationChange,
  locationOptions,
  readings,
  loading,
  error,
  lastSyncedAt,
  syncing,
  onRefresh,
  onRetry,
  onNavigate,
}) {
  const latestReading = readings.length > 0 ? readings[0] : null
  const latestTemperature = Number(latestReading?.temperature)
  const latestHumidity = Number(latestReading?.humidity)
  const latestPollution = Number(latestReading?.pollution)

  const isTempHigh = Number.isFinite(latestTemperature) && latestTemperature >= TEMP_HIGH_THRESHOLD
  const isHumidityHigh =
    Number.isFinite(latestHumidity) && latestHumidity >= HUMIDITY_HIGH_THRESHOLD

  const aqiStatus = getAQIStatus(latestPollution)
  const latestTimestamp = latestReading?.timestamp ?? latestReading?.created_at
  const latestDate = latestTimestamp ? new Date(latestTimestamp) : null
  const timeFormatter = useMemo(
    () => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }),
    [],
  )
  const latestLabel =
    latestDate && !Number.isNaN(latestDate.getTime()) ? timeFormatter.format(latestDate) : null

  const dailyAverages = useMemo(() => {
    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const dateLabelFormatter = new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
    })

    const getAvg = (items, key) => {
      const vals = items.map((i) => Number(i[key])).filter((v) => Number.isFinite(v))
      return vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null
    }

    return Array.from({ length: 5 }, (_, i) => {
      const dayStart = new Date(startOfToday)
      dayStart.setDate(startOfToday.getDate() - (i + 1))
      const dayEnd = new Date(dayStart)
      dayEnd.setDate(dayStart.getDate() + 1)

      const dayReadings = readings.filter((item) => {
        const ts = item.timestamp ?? item.created_at
        if (!ts) return false
        const t = new Date(ts).getTime()
        return t >= dayStart.getTime() && t < dayEnd.getTime()
      })

      return {
        label: i === 0 ? 'Yesterday' : dateLabelFormatter.format(dayStart),
        temperature: getAvg(dayReadings, 'temperature'),
        humidity: getAvg(dayReadings, 'humidity'),
        pollution: getAvg(dayReadings, 'pollution'),
        count: dayReadings.length,
      }
    })
  }, [readings])

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Air quality overview</h1>
          <p>Live telemetry feed from registered environmental monitoring nodes.</p>
        </div>
        <SyncStatus
          lastSyncedAt={lastSyncedAt}
          hasError={Boolean(error)}
          onRefresh={onRefresh}
          syncing={syncing}
        />
      </header>

      {locationOptions.length > 0 && (
        <div className="toolbar">
          <div className="location-field">
            <label htmlFor="loc-select">
              <MapPin size={15} aria-hidden="true" />
              Monitoring location
            </label>
            <div className="select-wrap">
              <select
                id="loc-select"
                className="select"
                value={selectedLocation}
                onChange={(e) => onLocationChange(e.target.value)}
              >
                {locationOptions.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} aria-hidden="true" className="select-chevron" />
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="banner error banner-spaced" role="alert">
          <span>{error}</span>
          <button type="button" className="banner-action" onClick={onRetry}>
            Retry
          </button>
        </div>
      )}

      {loading && locationOptions.length === 0 && !error && (
        <div className="panel empty-state">
          <span className="empty-icon" aria-hidden="true">
            <RefreshCw size={20} className="spin" />
          </span>
          <p>Loading telemetry...</p>
        </div>
      )}

      {!loading && !error && locationOptions.length === 0 && (
        <div className="panel empty-state">
          <span className="empty-icon" aria-hidden="true">
            <Cpu size={22} />
          </span>
          <h2>No sensor nodes registered yet</h2>
          <p>
            Register a node under the Nodes tab to start capturing live environmental telemetry
            data.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate('nodes')}
          >
            Register node
          </button>
        </div>
      )}

      {selectedLocation && (
        <>
          <section className="hero-card" aria-labelledby="hero-title">
            <div className="hero-top">
              <div>
                <div className="hero-label" id="hero-title">
                  Air pollution concentration (MQ135)
                </div>
                <div className="hero-value">
                  {Number.isFinite(latestPollution) ? latestPollution.toFixed(1) : '--'}
                  <span className="hero-unit">ppm</span>
                </div>
              </div>

              <RadialGauge
                value={latestPollution}
                max={POLLUTION_HIGH_THRESHOLD}
                tone={aqiStatus.tone}
                label={aqiStatus.label}
              />
            </div>

            <p className="hero-desc">{aqiStatus.desc}</p>

            <div className="hero-meta">
              <span>Threshold alert level: {POLLUTION_HIGH_THRESHOLD} ppm</span>
              <span className="meta-item">
                <Clock size={13} aria-hidden="true" />
                {latestLabel
                  ? `Last telemetry reading: ${latestLabel}`
                  : 'Awaiting live telemetry data'}
              </span>
            </div>
          </section>

          <div className="metric-grid">
            <article className="metric-card">
              <div className="metric-head">
                <span className="icon-tile icon-tile-temp" aria-hidden="true">
                  <ThermometerSun size={18} strokeWidth={1.9} />
                </span>
                <span className="metric-label">Temperature</span>
                {isTempHigh && <span className="flag flag-warn">High</span>}
              </div>
              <div className="metric-value">
                {Number.isFinite(latestTemperature) ? latestTemperature.toFixed(1) : '--'}
                <span className="metric-unit">°C</span>
              </div>
              <div className="metric-sub">Threshold level: {TEMP_HIGH_THRESHOLD}°C</div>
            </article>

            <article className="metric-card">
              <div className="metric-head">
                <span className="icon-tile icon-tile-humidity" aria-hidden="true">
                  <Droplets size={18} strokeWidth={1.9} />
                </span>
                <span className="metric-label">Relative humidity</span>
                {isHumidityHigh && <span className="flag flag-warn">High</span>}
              </div>
              <div className="metric-value">
                {Number.isFinite(latestHumidity) ? latestHumidity.toFixed(1) : '--'}
                <span className="metric-unit">%</span>
              </div>
              <div className="metric-sub">Optimal target range: 40-60%</div>
            </article>
          </div>

          <section className="charts-grid" aria-label="Telemetry trends">
            <TrendChart
              title="Air pollution trend (MQ135)"
              readings={readings}
              valueKey="pollution"
              unit=" ppm"
              color="var(--accent)"
              icon={<Activity size={15} />}
            />
            <TrendChart
              title="Temperature trend"
              readings={readings}
              valueKey="temperature"
              unit="°C"
              color="#b45309"
              icon={<ThermometerSun size={15} />}
            />
            <TrendChart
              title="Humidity trend"
              readings={readings}
              valueKey="humidity"
              unit="%"
              color="#0369a1"
              icon={<Droplets size={15} />}
            />
          </section>

          <section className="panel daily-panel" aria-labelledby="daily-title">
            <div className="section-head">
              <h2 id="daily-title">Daily telemetry summary</h2>
              <span className="chip">Last 5 days</span>
            </div>

            <div className="daily-grid">
              {dailyAverages.map((day, idx) => (
                <article className="daily-card" key={idx}>
                  <div className="daily-date">{day.label}</div>
                  <div className="daily-row">
                    <span>Avg temperature:</span>
                    <strong>
                      {Number.isFinite(day.temperature)
                        ? `${day.temperature.toFixed(1)}°C`
                        : '--'}
                    </strong>
                  </div>
                  <div className="daily-row">
                    <span>Avg humidity:</span>
                    <strong>
                      {Number.isFinite(day.humidity) ? `${day.humidity.toFixed(1)}%` : '--'}
                    </strong>
                  </div>
                  <div className="daily-row">
                    <span>Avg pollution:</span>
                    <strong>
                      {Number.isFinite(day.pollution)
                        ? `${day.pollution.toFixed(1)} ppm`
                        : '--'}
                    </strong>
                  </div>
                  <div className="daily-row daily-total">
                    <span>Readings logged:</span>
                    <strong>{day.count}</strong>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </>
  )
}
