import { Copy } from 'lucide-react'
import type { Finance } from '../lib/useFinance'
import { fromKey, monthKey, monthLabel } from '../lib/format'

/** Copia los gastos (sin marcar como pagados) del mes anterior más reciente al mes seleccionado. */
export default function CopyPrevButton({ fin, onDone }: { fin: Finance; onDone?: () => void }) {
  const { data, month, key, act, repo } = fin
  if (!data || !month) return null
  const prev = data.months
    .filter((m) => monthKey(m) < key && data.expenses.some((e) => e.month_id === m.id))
    .sort((a, b) => monthKey(b) - monthKey(a))[0]
  if (!prev) return null
  const hasData = data.expenses.some((e) => e.month_id === month.id)

  const run = async () => {
    if (hasData && !confirm(`${monthLabel(fromKey(key))} ya tiene gastos. ¿Añadir también los de ${monthLabel(prev)}?`)) return
    const n = await act(() => repo.copyMonth(prev.id, month.id))
    if (n !== undefined) onDone?.()
  }

  return (
    <button className="btn-ghost" onClick={() => void run()}>
      <Copy className="h-4 w-4" /> Copiar {monthLabel(prev)} a {monthLabel(fromKey(key))}
    </button>
  )
}
