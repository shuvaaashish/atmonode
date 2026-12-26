import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'

export default function SyncStatus({ lastSyncedAt, hasError, onRefresh, syncing }) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  useEffect(() => {
    if (!lastSyncedAt) return
    const update = () =>
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - lastSyncedAt) / 1000)))
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [lastSyncedAt])

  const label = hasError
    ? 'Connection error'
    : !lastSyncedAt
      ? 'Initializing...'
      : elapsedSeconds <= 2
        ? 'Synced just now'
        : `Synced ${elapsedSeconds}s ago`

  return (
    <div className="sync-pill">
      <span
        className={`pulse-dot ${hasError ? 'pulse-dot-error' : ''}`}
        aria-hidden="true"
      />
      <span className="sync-text" aria-live="polite">
        {label}
      </span>
      <button
        type="button"
        className="icon-btn"
        onClick={onRefresh}
        disabled={syncing}
        aria-label="Sync telemetry data"
        title="Sync telemetry data"
      >
        <RefreshCw
          size={14}
          strokeWidth={2}
          className={syncing ? 'spin' : undefined}
          aria-hidden="true"
        />
      </button>
    </div>
  )
}
