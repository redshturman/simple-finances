import { useEffect, useState, type FormEvent } from 'react'
import type { IncomeEntry } from '../lib/types'
import { parseAmount, round2 } from '../lib/format'
import { useI18n } from '../lib/i18n'

interface Props {
  entry: Partial<IncomeEntry> | null
  onClose: () => void
  onSave: (e: Omit<IncomeEntry, 'id' | 'month_id'> & { id?: string }) => void
}

export default function IncomeDialog({ entry, onClose, onSave }: Props) {
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')

  useEffect(() => {
    if (!entry) return
    setName(entry.name ?? '')
    setAmount(entry.amount != null ? String(entry.amount).replace('.', ',') : '')
  }, [entry])

  if (!entry) return null

  function submit(e: FormEvent) {
    e.preventDefault()
    const n = parseAmount(amount)
    if (Number.isNaN(n) || !name.trim()) return
    onSave({ id: entry!.id, name: name.trim(), amount: round2(n) })
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()}
        className="card w-full max-w-md space-y-3 rounded-b-none sm:rounded-b-2xl">
        <h2 className="text-lg font-bold">{entry.id ? t('inc.edit') : t('inc.new')}</h2>
        <input className="w-full" autoFocus placeholder={t('inc.name')} value={name}
          onChange={(e) => setName(e.target.value)} required />
        <input className="w-full" inputMode="decimal" placeholder={t('dlg.amount')} value={amount}
          onChange={(e) => setAmount(e.target.value)} required />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
          <button className="btn-primary">{t('common.save')}</button>
        </div>
      </form>
    </div>
  )
}
