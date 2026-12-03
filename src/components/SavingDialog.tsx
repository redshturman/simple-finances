import { useEffect, useState, type FormEvent } from 'react'
import type { Data, SavingEntry } from '../lib/types'
import { parseAmount, round2 } from '../lib/format'
import { useI18n } from '../lib/i18n'

interface Props {
  data: Data
  entry: Partial<SavingEntry> | null
  onClose: () => void
  onSave: (e: Omit<SavingEntry, 'id' | 'month_id'> & { id?: string }) => void
}

export default function SavingDialog({ data, entry, onClose, onSave }: Props) {
  const { t } = useI18n()
  const [kind, setKind] = useState<SavingEntry['kind']>('ahorro')
  const [amount, setAmount] = useState('')
  const [investmentId, setInvestmentId] = useState('')

  useEffect(() => {
    if (!entry) return
    setKind(entry.kind ?? 'ahorro')
    setAmount(entry.amount != null ? String(entry.amount).replace('.', ',') : '')
    setInvestmentId(entry.investment_id ?? '')
  }, [entry])

  if (!entry) return null

  function submit(e: FormEvent) {
    e.preventDefault()
    const n = parseAmount(amount)
    if (Number.isNaN(n)) return
    onSave({
      id: entry!.id,
      kind,
      amount: round2(n),
      investment_id: kind === 'inversion' && investmentId ? investmentId : null,
    })
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()}
        className="card w-full max-w-md space-y-3 rounded-b-none sm:rounded-b-2xl">
        <h2 className="text-lg font-bold">{t('sav.new')}</h2>
        <select className="w-full" value={kind} onChange={(e) => setKind(e.target.value as SavingEntry['kind'])} aria-label={t('sav.kind')}>
          <option value="ahorro">{t('sav.saving')}</option>
          <option value="inversion">{t('sav.investment')}</option>
        </select>
        {kind === 'inversion' &&
          (data.investments.length === 0 ? (
            <p className="text-sm text-slate-500">{t('sav.noInv')}</p>
          ) : (
            <select className="w-full" value={investmentId} onChange={(e) => setInvestmentId(e.target.value)} aria-label={t('sav.which')}>
              <option value="">{t('common.unspecified')}</option>
              {data.investments.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          ))}
        <input className="w-full" autoFocus inputMode="decimal" placeholder={t('dlg.amount')} value={amount}
          onChange={(e) => setAmount(e.target.value)} required />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
          <button className="btn-primary">{t('common.save')}</button>
        </div>
      </form>
    </div>
  )
}
