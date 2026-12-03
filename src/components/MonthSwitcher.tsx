import { ChevronLeft, ChevronRight } from 'lucide-react'
import { fromKey } from '../lib/format'
import { useI18n } from '../lib/i18n'

export default function MonthSwitcher({ k, onChange }: { k: number; onChange: (k: number) => void }) {
  const { t, monthLabel } = useI18n()
  return (
    <div className="flex items-center gap-2">
      <button className="btn-ghost px-2" onClick={() => onChange(k - 1)} aria-label={t('month.prev')}>
        <ChevronLeft className="h-5 w-5" />
      </button>
      <h1 className="min-w-36 text-center text-2xl font-extrabold">{monthLabel(fromKey(k))}</h1>
      <button className="btn-ghost px-2" onClick={() => onChange(k + 1)} aria-label={t('month.next')}>
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  )
}
