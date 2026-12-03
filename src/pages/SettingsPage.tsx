import { useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import type { Finance } from '../lib/useFinance'
import type { CategoryKind, InvestmentType } from '../lib/types'
import { downloadCsv, parseAmount } from '../lib/format'
import { useI18n, type Lang } from '../lib/i18n'
import { usePaidEnabled } from '../lib/prefs'
import { useTheme, type ThemeMode } from '../lib/theme'

const INV_TYPES: InvestmentType[] = ['etf', 'fondo', 'acciones', 'cripto', 'otro']

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-2">
      <h2 className="font-bold">{title}</h2>
      {children}
    </section>
  )
}

function TextCell({ value, onCommit, className = '', numeric = false }: {
  value: string; onCommit: (v: string) => void; className?: string; numeric?: boolean
}) {
  const [v, setV] = useState(value)
  return (
    <input
      className={`min-w-0 ${className}`}
      inputMode={numeric ? 'decimal' : undefined}
      value={v}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => { if (v.trim() && v !== value) onCommit(v.trim()); else setV(value) }}
    />
  )
}

function AddForm({ placeholder, onAdd }: { placeholder: string; onAdd: (name: string) => void }) {
  const { t } = useI18n()
  const [v, setV] = useState('')
  return (
    <form className="flex gap-2" onSubmit={(e) => {
      e.preventDefault()
      if (!v.trim()) return
      onAdd(v.trim())
      setV('')
    }}>
      <input className="min-w-0 flex-1" placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} />
      <button className="btn-primary">{t('common.add')}</button>
    </form>
  )
}

export default function SettingsPage({ fin, email, demo }: { fin: Finance; email?: string; demo?: boolean }) {
  const i18n = useI18n()
  const { t, lang, setLang } = i18n
  const [usePaid, setUsePaid] = usePaidEnabled()
  const { mode, setMode } = useTheme()
  const { data, act, repo } = fin
  if (!data) return null

  const colorInput = (value: string, onChange: (c: string) => void) => (
    <input type="color" className="h-10 w-12 shrink-0 cursor-pointer p-1" value={value}
      onChange={(e) => onChange(e.target.value)} aria-label={t('common.color')} />
  )
  const trash = (onClick: () => void) => (
    <button className="p-2 text-slate-400 hover:text-rose-500" aria-label={t('common.delete')} onClick={onClick}>
      <Trash2 className="h-4 w-4" />
    </button>
  )
  const ok = (what: string) => confirm(t('set.confirmDel', { what }))
  const empty = (key: 'set.noBanks' | 'set.noCats' | 'set.noBudgets' | 'set.noInvs') => (
    <p className="text-sm text-slate-400">{t(key)}</p>
  )

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">{t('set.title')}</h1>

      <Section title={t('set.language')}>
        <select className="w-full sm:w-48" value={lang} onChange={(e) => setLang(e.target.value as Lang)} aria-label={t('set.language')}>
          <option value="es">Español</option>
          <option value="en">English</option>
        </select>
      </Section>

      <Section title={t('set.theme')}>
        <select className="w-full sm:w-48" value={mode} onChange={(e) => setMode(e.target.value as ThemeMode)} aria-label={t('set.theme')}>
          <option value="system">{t('set.themeSystem')}</option>
          <option value="light">{t('common.light')}</option>
          <option value="dark">{t('common.dark')}</option>
        </select>
      </Section>

      <Section title={t('set.paid')}>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4" checked={usePaid} onChange={(e) => setUsePaid(e.target.checked)} />
          {t('set.paidOn')}
        </label>
        <p className="text-xs text-slate-500">{t('set.paidHint')}</p>
      </Section>

      <Section title={t('set.household')}>
        <p className="text-sm text-slate-500">
          {demo ? t('set.demoMode') : <>{t('set.session', { email: email ?? '' })} {t('set.inviteHint')}</>}
        </p>
        {!demo && (
          <code className="block select-all rounded-lg bg-slate-100 px-3 py-2 text-lg font-bold dark:bg-slate-800">
            {data.household.invite_code}
          </code>
        )}
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title={t('set.banks')}>
          {data.banks.length === 0 && empty('set.noBanks')}
          {data.banks.map((a) => (
            <div key={a.id} className="flex items-center gap-2">
              {colorInput(a.color, (color) => void act(() => repo.saveBank({ ...a, color })))}
              <TextCell className="flex-1" value={a.name} onCommit={(name) => void act(() => repo.saveBank({ ...a, name }))} />
              {trash(() => { if (ok(`"${a.name}"`)) void act(() => repo.deleteBank(a.id)) })}
            </div>
          ))}
          <AddForm placeholder={t('set.newBank')}
            onAdd={(name) => void act(() => repo.saveBank({ name, color: '#6366f1', position: data.banks.length }))} />
        </Section>

        <Section title={t('set.categories')}>
          {data.categories.length === 0 && empty('set.noCats')}
          {data.categories.map((c) => (
            <div key={c.id} className="flex items-center gap-2">
              {colorInput(c.color, (color) => void act(() => repo.saveCategory({ ...c, color })))}
              <TextCell className="flex-1" value={c.name} onCommit={(name) => void act(() => repo.saveCategory({ ...c, name }))} />
              <select value={c.kind} className="w-28 px-1" aria-label={t('common.type')}
                onChange={(e) => void act(() => repo.saveCategory({ ...c, kind: e.target.value as CategoryKind }))}>
                <option value="gasto">{t('set.kindExpense')}</option>
                <option value="reembolso">{t('set.kindRefund')}</option>
              </select>
              {trash(() => { if (ok(`"${c.name}"`)) void act(() => repo.deleteCategory(c.id)) })}
            </div>
          ))}
          <p className="text-xs text-slate-500">{t('set.refundHint')}</p>
          <AddForm placeholder={t('set.newCat')}
            onAdd={(name) => void act(() => repo.saveCategory({ name, color: '#ec4899', kind: 'gasto' }))} />
        </Section>
      </div>

      <Section title={t('set.budgets')}>
        {data.budgets.length === 0 && empty('set.noBudgets')}
        {data.budgets.map((b) => (
          <div key={b.id} className="flex items-center gap-2">
            <TextCell className="flex-1" value={b.name} onCommit={(name) => void act(() => repo.saveBudget({ ...b, name }))} />
            <TextCell className="w-24 text-right" numeric value={String(b.amount)}
              onCommit={(v) => { const n = parseAmount(v); if (!Number.isNaN(n)) void act(() => repo.saveBudget({ ...b, amount: n })) }} />
            <span className="text-slate-500">€</span>
            <select value={b.category_id ?? ''} className="w-36" aria-label={t('csv.category')}
              onChange={(e) => void act(() => repo.saveBudget({ ...b, category_id: e.target.value || null }))}>
              <option value="">{t('common.noCategory')}</option>
              {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {trash(() => { if (ok(`"${b.name}"`)) void act(() => repo.deleteBudget(b.id)) })}
          </div>
        ))}
        <p className="text-xs text-slate-500">{t('set.budgetHint')}</p>
        <AddForm placeholder={t('set.newBudget')}
          onAdd={(name) => void act(() => repo.saveBudget({ name, amount: 0, category_id: null }))} />
      </Section>

      <Section title={t('set.investments')}>
        {data.investments.length === 0 && empty('set.noInvs')}
        {data.investments.map((i) => (
          <div key={i.id} className="flex items-center gap-2">
            <TextCell className="flex-1" value={i.name} onCommit={(name) => void act(() => repo.saveInvestment({ ...i, name }))} />
            <select value={i.type} className="w-32 px-1" aria-label={t('common.type')}
              onChange={(e) => void act(() => repo.saveInvestment({ ...i, type: e.target.value as InvestmentType }))}>
              {INV_TYPES.map((k) => <option key={k} value={k}>{t(`inv.${k}`)}</option>)}
            </select>
            {trash(() => { if (ok(`"${i.name}"`)) void act(() => repo.deleteInvestment(i.id)) })}
          </div>
        ))}
        <AddForm placeholder={t('set.newInv')}
          onAdd={(name) => void act(() => repo.saveInvestment({ name, type: 'otro' }))} />
      </Section>

      <Section title={t('set.data')}>
        <button className="btn-ghost" onClick={() => downloadCsv(data, i18n)}>
          <Download className="h-4 w-4" /> {t('set.csvAll')}
        </button>
      </Section>
    </div>
  )
}
