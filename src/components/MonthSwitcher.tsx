import { ChevronLeft, ChevronRight } from 'lucide-react'
import { monthLabel, fromKey } from '../lib/format'

export default function MonthSwitcher({ k, onChange }: { k: number; onChange: (k: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <button className="btn-ghost px-2" onClick={() => onChange(k - 1)} aria-label="Mes anterior">
        <ChevronLeft className="h-5 w-5" />
      </button>
      <h1 className="min-w-36 text-center text-2xl font-extrabold">{monthLabel(fromKey(k))}</h1>
      <button className="btn-ghost px-2" onClick={() => onChange(k + 1)} aria-label="Mes siguiente">
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  )
}
