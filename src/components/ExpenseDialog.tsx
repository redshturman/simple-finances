import { useEffect, useState, type FormEvent } from 'react'
import type { Data, Expense } from '../lib/types'
import { parseAmount, round2 } from '../lib/format'
import { useI18n } from '../lib/i18n'

interface Props {
  data: Data
  expense: Partial<Expense> | null
  onClose: () => void
  onSave: (e: Omit<Expense, 'id' | 'month_id'> & { id?: string }) => void
}

export default function ExpenseDialog({ data, expense, onClose, onSave }: Props) {
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [bankId, setBankId] = useState('')
  const [categoryId, setCategoryId] = useState('')

  useEffect(() => {
    if (!expense) return
    setName(expense.name ?? '')
    setAmount(expense.amount != null ? String(expense.amount).replace('.', ',') : '')
    setBankId(expense.bank_id ?? data.banks[0]?.id ?? '')
    setCategoryId(expense.category_id ?? '')
  }, [expense, data.banks])

  if (!expense) return null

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
        <input className="w-full" autoFocus placeholder={t('dlg.concept')} value={name}
          onChange={(e) => setName(e.target.value)} required />
        <input className="w-full" inputMode="decimal" placeholder={t('dlg.amount')} value={amount}
          onChange={(e) => setAmount(e.target.value)} required />
        <select className="w-full" value={bankId} onChange={(e) => setBankId(e.target.value)}>
          <option value="">{t('common.noBank')}</option>
          {data.banks.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="w-full" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">{t('common.noCategory')}</option>
          {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
          <button className="btn-primary">{t('common.save')}</button>
        </div>
      </form>
    </div>
  )
}
