import { useState } from 'react'
import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Finance } from '../lib/useFinance'
import type { Expense, IncomeEntry, SavingEntry } from '../lib/types'
import { monthSummary, savingTotals, totals } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { usePaidEnabled } from '../lib/prefs'
import MonthSwitcher from '../components/MonthSwitcher'
import CopyPrevButton from '../components/CopyPrevButton'
import ExpenseDialog from '../components/ExpenseDialog'
import SavingDialog from '../components/SavingDialog'
import IncomeDialog from '../components/IncomeDialog'

function Stat({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className={`rounded-2xl p-4 text-white shadow-sm ${tone}`}>
      <div className="text-xs font-medium uppercase opacity-90">{label}</div>
      <div className="text-xl font-extrabold sm:text-2xl">{value}</div>
    </div>
  )
}

export default function MonthPage({ fin, goSettings }: { fin: Finance; goSettings: () => void }) {
  const { t, money } = useI18n()
  const [usePaid] = usePaidEnabled()
  const { data, month, act, repo, key, setKey } = fin
  const [editing, setEditing] = useState<Partial<Expense> | null>(null)
  const [saving, setSaving] = useState<Partial<SavingEntry> | null>(null)
  const [incomeEdit, setIncomeEdit] = useState<Partial<IncomeEntry> | null>(null)
  if (!data) return null

  const expenses = month ? data.expenses.filter((e) => e.month_id === month.id) : []
  const entries = month ? data.savings.filter((s) => s.month_id === month.id) : []
  const t0 = totals(expenses, data)
  const incomes = month ? data.income.filter((i) => i.month_id === month.id) : []
  const sum = month ? monthSummary(data, month.id) : { ingresos: 0, neto: 0, ahorro: 0, inversion: 0, resto: 0 }
  const st = month ? savingTotals(data, month.id) : { ahorro: 0, inversion: 0 }
  const cat = new Map(data.categories.map((c) => [c.id, c]))
  const inv = new Map(data.investments.map((i) => [i.id, i]))
  const orphan = expenses.filter((e) => !e.bank_id || !data.banks.some((a) => a.id === e.bank_id))

  const save = (e: Omit<Expense, 'id' | 'month_id'> & { id?: string }) => {
    if (!month) return
    setEditing(null)
    void act(() => repo.saveExpense({ ...e, month_id: month.id }))
  }
  const saveSaving = (e: Omit<SavingEntry, 'id' | 'month_id'> & { id?: string }) => {
    if (!month) return
    setSaving(null)
    void act(() => repo.saveSaving({ ...e, month_id: month.id }))
  }

  const saveIncome = (e: Omit<IncomeEntry, 'id' | 'month_id'> & { id?: string }) => {
    if (!month) return
    setIncomeEdit(null)
    void act(() => repo.saveIncome({ ...e, month_id: month.id }))
  }

  const card = (id: string, name: string, color: string, list: Expense[]) => {
    const net = totals(list, data).neto
    return (
      <section key={id} className="card overflow-hidden !p-0">
        <header className="flex items-center justify-between px-4 py-3 text-white" style={{ background: color }}>
          <h2 className="font-bold">{name}</h2>
          <span className="text-lg font-extrabold">{money(net)}</span>
        </header>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {list.length === 0 && <li className="px-4 py-3 text-sm text-slate-400">{t('month.none')}</li>}
          {list.map((e) => {
            const c = cat.get(e.category_id ?? '')
            const isRefund = c?.kind === 'reembolso'
            return (
              <li key={e.id} className="flex items-center gap-2 px-3 py-2">
                {usePaid && <button
                  role="checkbox"
                  aria-checked={e.paid}
                  aria-label={t('month.paid', { name: e.name })}
                  onClick={() => void act(() => repo.saveExpense({ ...e, paid: !e.paid }))}
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 ${
                    e.paid ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {e.paid && <Check className="h-4 w-4" />}
                </button>}
                <div className="min-w-0 flex-1">
                  <div className={`truncate font-medium ${usePaid && e.paid ? 'text-slate-400 line-through' : ''}`}>{e.name}</div>
                  {c && (
                    <span className="inline-block rounded-full px-2 text-xs text-white" style={{ background: c.color }}>
                      {c.name}
                    </span>
                  )}
                </div>
                <span className={`font-semibold tabular-nums ${isRefund ? 'text-teal-600' : ''}`}>
                  {isRefund ? '+' : ''}{money(e.amount)}
                </span>
                <button className="p-1 text-slate-400 hover:text-sky-500" aria-label={t('common.edit')} onClick={() => setEditing(e)}>
                  <Pencil className="h-4 w-4" />
                </button>
                <button className="p-1 text-slate-400 hover:text-rose-500" aria-label={t('common.delete')}
                  onClick={() => { if (confirm(t('month.confirmDel', { name: e.name }))) void act(() => repo.deleteExpense(e.id)) }}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            )
          })}
        </ul>
        <button
          className="w-full px-4 py-2 text-left text-sm font-semibold text-emerald-600 hover:bg-slate-50 dark:hover:bg-slate-800"
          onClick={() => setEditing({ bank_id: id === 'none' ? null : id })}
        >
          {t('month.add')}
        </button>
      </section>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthSwitcher k={key} onChange={setKey} />
        <div className="flex flex-wrap gap-2">
          {expenses.length === 0 && entries.length === 0 && incomes.length === 0 && <CopyPrevButton fin={fin} />}
          <button className="btn-primary" onClick={() => setEditing({})}>
            <Plus className="h-4 w-4" /> {t('month.new')}
          </button>
        </div>
      </div>

      {data.banks.length === 0 && expenses.length === 0 && (
        <div className="card space-y-2 text-center">
          <h2 className="text-lg font-bold">{t('empty.title')}</h2>
          <p className="text-sm text-slate-500">{t('empty.text')}</p>
          <button className="btn-primary" onClick={goSettings}>{t('empty.go')}</button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('inc.total')} value={money(sum.ingresos)} tone="bg-gradient-to-br from-emerald-500 to-green-600" />
        <Stat label={t('month.spent')} value={money(sum.neto)} tone="bg-gradient-to-br from-rose-500 to-orange-500" />
        <Stat label={t('sav.title')} value={money(sum.ahorro + sum.inversion)} tone="bg-gradient-to-br from-indigo-500 to-sky-500" />
        <Stat label={t('month.remaining')} value={money(sum.resto)}
          tone={sum.resto < 0 ? 'bg-gradient-to-br from-red-600 to-red-800 ring-2 ring-red-300' : 'bg-gradient-to-br from-teal-500 to-cyan-600'} />
      </div>
      <p className="-mt-3 text-xs text-slate-500">{t('month.formula')}</p>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('month.total')} value={money(t0.neto)} tone="bg-gradient-to-br from-emerald-500 to-teal-600" />
        <Stat label={t('month.expenses')} value={money(t0.gastos)} tone="bg-gradient-to-br from-rose-500 to-orange-500" />
        <Stat label={t('month.refunds')} value={money(t0.reembolsos)} tone="bg-gradient-to-br from-sky-500 to-indigo-500" />
        {usePaid && <Stat label={t('month.pending')} value={money(t0.pendiente)} tone="bg-gradient-to-br from-amber-500 to-yellow-500" />}
      </div>

      {data.budgets.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {data.budgets.map((b) => {
            const spent = expenses
              .filter((e) => b.category_id && e.category_id === b.category_id)
              .reduce((s, e) => s + e.amount, 0)
            const pct = b.amount > 0 ? Math.min(100, (spent / b.amount) * 100) : 0
            const over = spent > b.amount
            return (
              <div key={b.id} className="card">
                <div className="flex justify-between text-sm font-semibold">
                  <span>{b.name}</span>
                  <span className={over ? 'text-rose-600' : ''}>{money(spent)} / {money(b.amount)}</span>
                </div>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div className={`h-full rounded-full ${over ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.banks.map((a) => card(a.id, a.name, a.color, expenses.filter((e) => e.bank_id === a.id)))}
        {orphan.length > 0 && card('none', t('month.noBankCard'), '#94a3b8', orphan)}
      </div>

      <section className="card overflow-hidden !p-0">
        <header className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-indigo-500 to-sky-500 px-4 py-3 text-white">
          <h2 className="font-bold">{t('sav.title')}</h2>
          <span className="text-sm font-semibold">
            {t('sav.saved')}: {money(st.ahorro)} · {t('sav.invested')}: {money(st.inversion)}
          </span>
        </header>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {entries.length === 0 && <li className="px-4 py-3 text-sm text-slate-400">{t('sav.none')}</li>}
          {entries.map((s) => (
            <li key={s.id} className="flex items-center gap-2 px-3 py-2">
              <span className={`rounded-full px-2 text-xs text-white ${s.kind === 'ahorro' ? 'bg-emerald-500' : 'bg-indigo-500'}`}>
                {s.kind === 'ahorro' ? t('sav.saving') : t('sav.investment')}
              </span>
              <span className="min-w-0 flex-1 truncate font-medium">
                {s.kind === 'inversion' ? (inv.get(s.investment_id ?? '')?.name ?? t('common.unspecified')) : ''}
              </span>
              <span className="font-semibold tabular-nums">{money(s.amount)}</span>
              <button className="p-1 text-slate-400 hover:text-sky-500" aria-label={t('common.edit')} onClick={() => setSaving(s)}>
                <Pencil className="h-4 w-4" />
              </button>
              <button className="p-1 text-slate-400 hover:text-rose-500" aria-label={t('common.delete')}
                onClick={() => { if (confirm(t('month.confirmDel', { name: money(s.amount) }))) void act(() => repo.deleteSaving(s.id)) }}>
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
        <button
          className="w-full px-4 py-2 text-left text-sm font-semibold text-emerald-600 hover:bg-slate-50 dark:hover:bg-slate-800"
          onClick={() => setSaving({})}
        >
          {t('sav.add')}
        </button>
      </section>

      <section className="card overflow-hidden !p-0">
        <header className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-emerald-500 to-green-600 px-4 py-3 text-white">
          <h2 className="font-bold">{t('inc.title')}</h2>
          <span className="text-lg font-extrabold">{money(sum.ingresos)}</span>
        </header>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {incomes.length === 0 && <li className="px-4 py-3 text-sm text-slate-400">{t('inc.none')}</li>}
          {incomes.map((n) => (
            <li key={n.id} className="flex items-center gap-2 px-3 py-2">
              <span className="min-w-0 flex-1 truncate font-medium">{n.name}</span>
              <span className="font-semibold tabular-nums text-emerald-600">{money(n.amount)}</span>
              <button className="p-1 text-slate-400 hover:text-sky-500" aria-label={t('common.edit')} onClick={() => setIncomeEdit(n)}>
                <Pencil className="h-4 w-4" />
              </button>
              <button className="p-1 text-slate-400 hover:text-rose-500" aria-label={t('common.delete')}
                onClick={() => { if (confirm(t('month.confirmDel', { name: n.name }))) void act(() => repo.deleteIncome(n.id)) }}>
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
        <button
          className="w-full px-4 py-2 text-left text-sm font-semibold text-emerald-600 hover:bg-slate-50 dark:hover:bg-slate-800"
          onClick={() => setIncomeEdit({})}
        >
          {t('inc.add')}
        </button>
      </section>

      <ExpenseDialog data={data} expense={editing} onClose={() => setEditing(null)} onSave={save} />
      <IncomeDialog entry={incomeEdit} onClose={() => setIncomeEdit(null)} onSave={saveIncome} />
      <SavingDialog data={data} entry={saving} onClose={() => setSaving(null)} onSave={saveSaving} />
    </div>
  )
}
