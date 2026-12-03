import { Download } from 'lucide-react'
import type { Finance } from '../lib/useFinance'
import { downloadCsv, fromKey, monthKey, monthSummary, savingTotals, totals } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { usePaidEnabled } from '../lib/prefs'
import MonthSwitcher from '../components/MonthSwitcher'
import CopyPrevButton from '../components/CopyPrevButton'

export default function HistoryPage({ fin, goMonth }: { fin: Finance; goMonth: () => void }) {
  const i18n = useI18n()
  const { t, money, monthLabel } = i18n
  const [usePaid] = usePaidEnabled()
  const { data, key, setKey } = fin
  if (!data) return null
  const rows = [...data.months]
    .sort((a, b) => monthKey(b) - monthKey(a))
    .map((m) => {
      const list = data.expenses.filter((e) => e.month_id === m.id)
      return { m, t: totals(list, data), n: list.length, s: savingTotals(data, m.id), sum: monthSummary(data, m.id) }
    })
  const max = Math.max(1, ...rows.map((r) => r.t.neto))

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{t('hist.title')}</h1>
        <button className="btn-ghost" onClick={() => downloadCsv(data, i18n)}>
          <Download className="h-4 w-4" /> {t('hist.csv')}
        </button>
      </div>

      <div className="card flex flex-wrap items-center justify-between gap-3">
        <MonthSwitcher k={key} onChange={setKey} />
        <div className="flex flex-wrap gap-2">
          <CopyPrevButton fin={fin} onDone={goMonth} />
          <button className="btn-primary" onClick={goMonth}>{t('hist.open', { month: monthLabel(fromKey(key)) })}</button>
        </div>
      </div>

      <ul className="space-y-2">
        {rows.map(({ m, t: tt, n, s, sum }) => (
          <li key={m.id}>
            <button
              onClick={() => { setKey(monthKey(m)); goMonth() }}
              className="card block w-full text-left transition hover:ring-emerald-400"
            >
              <div className="flex items-baseline justify-between">
                <span className="text-lg font-bold">{monthLabel(m)}</span>
                <span className="text-lg font-extrabold">{money(tt.neto)}</span>
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {t(usePaid ? 'hist.summary' : 'hist.summaryNoPaid', { n, pending: money(tt.pendiente), refunds: money(tt.reembolsos) })}
              </div>
              <div className="text-xs text-indigo-500">{t('hist.sav', { s: money(s.ahorro), i: money(s.inversion) })}</div>
              <div className="text-xs font-semibold">
                <span className="text-emerald-600">{t('inc.total')} {money(sum.ingresos)}</span>
                <span className="text-slate-400"> · </span>
                <span className={sum.resto < 0 ? 'text-red-600' : 'text-teal-600'}>{t('month.remaining')} {money(sum.resto)}</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-sky-500" style={{ width: `${Math.max(0, tt.neto / max) * 100}%` }} />
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
