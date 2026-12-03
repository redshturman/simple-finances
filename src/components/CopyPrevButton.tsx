import { useState } from 'react'
import { Copy, CopyPlus } from 'lucide-react'
import type { Finance } from '../lib/useFinance'
import { fromKey, monthKey } from '../lib/format'
import { useI18n } from '../lib/i18n'

/** Copia los apuntes (gastos sin marcar como pagados y aportaciones) de un mes al mes actual. */
export default function CopyPrevButton({ fin, onDone }: { fin: Finance; onDone?: () => void }) {
  const { t, monthLabel } = useI18n()
  const { data, month, key, act, repo } = fin
  const [picking, setPicking] = useState(false)
  if (!data || !month) return null
  const count = (id: string) =>
    data.expenses.filter((e) => e.month_id === id).length + data.savings.filter((s) => s.month_id === id).length +
    data.income.filter((i) => i.month_id === id).length
  const sources = data.months
    .filter((m) => m.id !== month.id && count(m.id) > 0)
    .sort((a, b) => monthKey(b) - monthKey(a))
  if (sources.length === 0) return null
  const prev = sources.find((m) => monthKey(m) < key)
  const to = monthLabel(fromKey(key))

  const copy = async (from: (typeof sources)[number]) => {
    if (count(month.id) > 0 && !confirm(t('copy.confirm', { from: monthLabel(from), to }))) return
    setPicking(false)
    const n = await act(() => repo.copyMonth(from.id, month.id))
    if (n !== undefined) onDone?.()
  }

  return (
    <>
      {prev && (
        <button className="btn-ghost" onClick={() => void copy(prev)}>
          <Copy className="h-4 w-4" /> {t('hist.copy', { from: monthLabel(prev), to })}
        </button>
      )}
      <button className="btn-ghost" onClick={() => setPicking(true)}>
        <CopyPlus className="h-4 w-4" /> {t('copy.pick')}
      </button>
      {picking && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={() => setPicking(false)}>
          <div className="card w-full max-w-md space-y-3 rounded-b-none sm:rounded-b-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold">{t('copy.pickTitle', { to })}</h2>
            <p className="text-sm text-slate-500">{t('copy.pickHint')}</p>
            <ul className="max-h-72 space-y-1 overflow-y-auto">
              {sources.map((m) => (
                <li key={m.id}>
                  <button className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                    onClick={() => void copy(m)}>
                    <span className="font-semibold">{monthLabel(m)}</span>
                    <span className="text-xs text-slate-500">{t('copy.items', { n: count(m.id) })}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex justify-end">
              <button className="btn-ghost" onClick={() => setPicking(false)}>{t('common.cancel')}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
