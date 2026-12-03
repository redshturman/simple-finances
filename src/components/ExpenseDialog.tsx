import { useEffect, useState, type FormEvent } from 'react'
import type { Data, Expense } from '../lib/types'
import { parseAmount, round2 } from '../lib/format'

interface Props {
  data: Data
  expense: Partial<Expense> | null
  onClose: () => void
  onSave: (e: Omit<Expense, 'id' | 'month_id'> & { id?: string }) => void
}

export default function ExpenseDialog({ data, expense, onClose, onSave }: Props) {
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [accountId, setAccountId] = useState('')
  const [categoryId, setCategoryId] = useState('')

  useEffect(() => {
    if (!expense) return
    setName(expense.name ?? '')
    setAmount(expense.amount != null ? String(expense.amount).replace('.', ',') : '')
    setAccountId(expense.account_id ?? data.accounts[0]?.id ?? '')
    setCategoryId(expense.category_id ?? '')
  }, [expense, data.accounts])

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
      account_id: accountId || null,
      category_id: categoryId || null,
    })
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()}
        className="card w-full max-w-md space-y-3 rounded-b-none sm:rounded-b-2xl">
        <h2 className="text-lg font-bold">{expense.id ? 'Editar gasto' : 'Nuevo gasto'}</h2>
        <input className="w-full" autoFocus placeholder="Concepto (p. ej. Netflix)" value={name}
          onChange={(e) => setName(e.target.value)} required />
        <input className="w-full" inputMode="decimal" placeholder="Importe (€)" value={amount}
          onChange={(e) => setAmount(e.target.value)} required />
        <select className="w-full" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
          <option value="">Sin cuenta</option>
          {data.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="w-full" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">Sin categoría</option>
          {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn-primary">Guardar</button>
        </div>
      </form>
    </div>
  )
}
