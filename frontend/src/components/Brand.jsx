import { Wind } from 'lucide-react'

export default function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark" aria-hidden="true">
        <Wind size={18} strokeWidth={2.25} />
      </span>
      <span className="brand-name">AtmoNode</span>
    </div>
  )
}
