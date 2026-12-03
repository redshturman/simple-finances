import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { Data, Expense } from '../lib/types'
import { monthKey, parseAmount, round2 } from '../lib/format'
import { useI18n } from '../lib/i18n'

interface Props {
  data: Data
  expense: Partial<Expense> | null
  onClose: () => void
  onSave: (e: Omit<Expense, 'id' | 'month_id'> & { id?: string }) => void
}

interface Suggestion { name: string; amount: number; bank_id: string | null; category_id: string | null }

/** Sugerencias del histórico: filtradas por categoría, banco elegido primero, luego frecuencia y recencia. */
function suggest(data: Data, text: string, bankId: string, categoryId: string): Suggestion[] {
  const order = new Map(data.months.map((m) => [m.id, monthKey(m)]))
  const kind = new Map(data.categories.map((c) => [c.id, c.kind]))
  const q = text.trim().toLowerCase()
  const groups = new Map<string, { s: Suggestion; n: number; last: number }>()
  data.expenses.forEach((e, idx) => {
    if (categoryId && e.category_id !== categoryId) return
    if (!categoryId && e.category_id && kind.get(e.category_id) === 'reembolso') return
    if (q && !e.name.toLowerCase().includes(q)) return
    const rank = (order.get(e.month_id) ?? 0) * 100000 + idx
    const k = e.name.trim().toLowerCase()
    const g = groups.get(k)
    const s = { name: e.name, amount: e.amount, bank_id: e.bank_id, category_id: e.category_id }
    if (!g) groups.set(k, { s, n: 1, last: rank })
    else {
      g.n++
      if (rank > g.last) { g.last = rank; g.s = s }
    }
  })
  return [...groups.values()]
    .sort((a, b) =>
      Number(bankId !== '' && b.s.bank_id === bankId) - Number(bankId !== '' && a.s.bank_id === bankId) ||
      b.n - a.n || b.last - a.last)
    .slice(0, 6)
    .map((g) => g.s)
}

export default function ExpenseDialog({ data, expense, onClose, onSave }: Props) {
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [bankId, setBankId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(-1)

  useEffect(() => {
    if (!expense) return
    setName(expense.name ?? '')
    setAmount(expense.amount != null ? String(expense.amount).replace('.', ',') : '')
    setBankId(expense.bank_id ?? data.banks[0]?.id ?? '')
    setCategoryId(expense.category_id ?? '')
    setOpen(true)
    setHi(-1)
  }, [expense, data.banks])

  const suggestions = useMemo(
    () => (expense && !expense.id ? suggest(data, name, bankId, categoryId) : []),
    [data, expense, name, bankId, categoryId],
  )

  if (!expense) return null

  function pick(s: Suggestion) {
    setName(s.name)
    setAmount(String(s.amount).replace('.', ','))
    if (s.bank_id) setBankId(s.bank_id)
    if (s.category_id) setCategoryId(s.category_id)
    setOpen(false)
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const n = parseAmount(amount)
    if (!name.trim() || Number.isNaN(n)) return
    onSave({
      id: expense!.id,
      name: name.trim(),
      amount: round2(n),
      paid: expense!.paid ?? false,
      bank_id: bankId || null,
      category_id: categoryId || null,
    })
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()}
        className="card w-full max-w-md space-y-3 rounded-b-none sm:rounded-b-2xl">
        <h2 className="text-lg font-bold">{expense.id ? t('dlg.editExpense') : t('dlg.newExpense')}</h2>
        <select className="w-full" value={bankId} onChange={(e) => setBankId(e.target.value)} aria-label={t('common.noBank')}>
          <option value="">{t('common.noBank')}</option>
          {data.banks.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="w-full" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label={t('common.noCategory')}>
          <option value="">{t('common.noCategory')}</option>
          {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <div className="relative">
          <input className="w-full" autoFocus autoComplete="off" placeholder={t('dlg.concept')} value={name}
            onChange={(e) => { setName(e.target.value); setOpen(true); setHi(-1) }}
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            onKeyDown={(e) => {
              if (!open || suggestions.length === 0) return
              if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => (h + 1) % suggestions.length) }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => (h <= 0 ? suggestions.length - 1 : h - 1)) }
              else if (e.key === 'Enter' && hi >= 0) { e.preventDefault(); pick(suggestions[hi]) }
              else if (e.key === 'Escape') { e.stopPropagation(); setOpen(false) }
            }}
            required />
          {open && suggestions.length > 0 && (
            <ul role="listbox" className="absolute z-40 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800">
              <li className="px-3 pt-2 text-xs uppercase text-slate-400">{t('dlg.suggestions')}</li>
              {suggestions.map((s, i) => (
                <li key={s.name} role="option" aria-selected={i === hi}
                  onMouseDown={(e) => e.preventDefault()} onClick={() => pick(s)}
                  className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2 ${i === hi ? 'bg-slate-100 dark:bg-slate-700' : ''}`}>
                  <span className="truncate">{s.name}</span>
                  <span className="text-sm tabular-nums text-slate-500">{s.amount.toFixed(2).replace('.', ',')} €</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <input className="w-full" inputMode="decimal" placeholder={t('dlg.amount')} value={amount}
          onChange={(e) => setAmount(e.target.value)} required />        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
          <button className="btn-primary">{t('common.save')}</button>
        </div>
      </form>
    </div>
  )
}
