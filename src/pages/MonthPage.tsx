import { useState } from 'react'
import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Finance } from '../lib/useFinance'
import type { Expense } from '../lib/types'
import { money, totals } from '../lib/format'
import MonthSwitcher from '../components/MonthSwitcher'
import CopyPrevButton from '../components/CopyPrevButton'
import ExpenseDialog from '../components/ExpenseDialog'

function Stat({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className={`rounded-2xl p-4 text-white shadow-sm ${tone}`}>
      <div className="text-xs font-medium uppercase opacity-90">{label}</div>
      <div className="text-xl font-extrabold sm:text-2xl">{value}</div>
    </div>
  )
}

export default function MonthPage({ fin }: { fin: Finance }) {
  const { data, month, act, repo, key, setKey } = fin
  const [editing, setEditing] = useState<Partial<Expense> | null>(null)
  if (!data) return null

  const expenses = month ? data.expenses.filter((e) => e.month_id === month.id) : []
  const t = totals(expenses, data)
  const cat = new Map(data.categories.map((c) => [c.id, c]))
  const orphan = expenses.filter((e) => !e.account_id || !data.accounts.some((a) => a.id === e.account_id))

  const save = (e: Omit<Expense, 'id' | 'month_id'> & { id?: string }) => {
    if (!month) return
    setEditing(null)
    void act(() => repo.saveExpense({ ...e, month_id: month.id }))
  }

  const card = (id: string, name: string, color: string, list: Expense[]) => {
    const sub = list.reduce((s, e) => s + e.amount, 0)
    return (
      <section key={id} className="card overflow-hidden !p-0">
        <header className="flex items-center justify-between px-4 py-3 text-white" style={{ background: color }}>
          <h2 className="font-bold">{name}</h2>
          <span className="text-lg font-extrabold">{money(sub)}</span>
        </header>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {list.length === 0 && <li className="px-4 py-3 text-sm text-slate-400">Sin gastos</li>}
          {list.map((e) => {
            const c = cat.get(e.category_id ?? '')
            const isPayback = c?.kind === 'payback'
            return (
              <li key={e.id} className="flex items-center gap-2 px-3 py-2">
                <button
                  role="checkbox"
                  aria-checked={e.paid}
                  aria-label={`Pagado: ${e.name}`}
                  onClick={() => void act(() => repo.saveExpense({ ...e, paid: !e.paid }))}
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 ${
                    e.paid ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {e.paid && <Check className="h-4 w-4" />}
                </button>
                <div className="min-w-0 flex-1">
                  <div className={`truncate font-medium ${e.paid ? 'text-slate-400 line-through' : ''}`}>{e.name}</div>
                  {c && (
                    <span className="inline-block rounded-full px-2 text-xs text-white" style={{ background: c.color }}>
                      {c.name}
                    </span>
                  )}
                </div>
                <span className={`font-semibold tabular-nums ${isPayback ? 'text-teal-600' : ''}`}>
                  {isPayback ? '+' : ''}{money(e.amount)}
                </span>
                <button className="p-1 text-slate-400 hover:text-sky-500" aria-label="Editar" onClick={() => setEditing(e)}>
                  <Pencil className="h-4 w-4" />
                </button>
                <button className="p-1 text-slate-400 hover:text-rose-500" aria-label="Eliminar"
                  onClick={() => { if (confirm(`¿Eliminar "${e.name}"?`)) void act(() => repo.deleteExpense(e.id)) }}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            )
          })}
        </ul>
        <button
          className="w-full px-4 py-2 text-left text-sm font-semibold text-emerald-600 hover:bg-slate-50 dark:hover:bg-slate-800"
          onClick={() => setEditing({ account_id: id === 'none' ? null : id })}
        >
          + Añadir gasto
        </button>
      </section>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthSwitcher k={key} onChange={setKey} />
        <div className="flex flex-wrap gap-2">
          {expenses.length === 0 && <CopyPrevButton fin={fin} />}
          <button className="btn-primary" onClick={() => setEditing({})}>
            <Plus className="h-4 w-4" /> Nuevo gasto
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total del mes" value={money(t.neto)} tone="bg-gradient-to-br from-emerald-500 to-teal-600" />
        <Stat label="Gastos" value={money(t.gastos)} tone="bg-gradient-to-br from-rose-500 to-orange-500" />
        <Stat label="Paybacks" value={money(t.paybacks)} tone="bg-gradient-to-br from-sky-500 to-indigo-500" />
        <Stat label="Pendiente de pagar" value={money(t.pendiente)} tone="bg-gradient-to-br from-amber-500 to-yellow-500" />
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
        {data.accounts.map((a) => card(a.id, a.name, a.color, expenses.filter((e) => e.account_id === a.id)))}
        {orphan.length > 0 && card('none', 'Sin cuenta', '#94a3b8', orphan)}
      </div>

      <ExpenseDialog data={data} expense={editing} onClose={() => setEditing(null)} onSave={save} />
    </div>
  )
}
