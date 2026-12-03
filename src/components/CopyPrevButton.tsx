import { Copy } from 'lucide-react'
import type { Finance } from '../lib/useFinance'
import { fromKey, monthKey } from '../lib/format'
import { useI18n } from '../lib/i18n'

/** Copia los apuntes (gastos sin marcar como pagados y aportaciones) del mes anterior más reciente. */
export default function CopyPrevButton({ fin, onDone }: { fin: Finance; onDone?: () => void }) {
  const { t, monthLabel } = useI18n()
  const { data, month, key, act, repo } = fin
  if (!data || !month) return null
  const filled = (id: string) =>
    data.expenses.some((e) => e.month_id === id) || data.savings.some((s) => s.month_id === id)
  const prev = data.months
    .filter((m) => monthKey(m) < key && filled(m.id))
    .sort((a, b) => monthKey(b) - monthKey(a))[0]
  if (!prev) return null

  const run = async () => {
    const vars = { from: monthLabel(prev), to: monthLabel(fromKey(key)) }
    if (filled(month.id) && !confirm(t('copy.confirm', vars))) return
    const n = await act(() => repo.copyMonth(prev.id, month.id))
    if (n !== undefined) onDone?.()
  }

  return (
    <button className="btn-ghost" onClick={() => void run()}>
      <Copy className="h-4 w-4" /> {t('hist.copy', { from: monthLabel(prev), to: monthLabel(fromKey(key)) })}
    </button>
  )
}
