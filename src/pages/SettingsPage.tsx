import { useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import type { Finance } from '../lib/useFinance'
import { downloadCsv, parseAmount } from '../lib/format'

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

export default function SettingsPage({ fin, email, demo }: { fin: Finance; email?: string; demo?: boolean }) {
  const { data, act, repo } = fin
  const [newAcc, setNewAcc] = useState('')
  const [newCat, setNewCat] = useState('')
  const [newBud, setNewBud] = useState('')
  if (!data) return null

  const colorInput = (value: string, onChange: (c: string) => void) => (
    <input type="color" className="h-10 w-12 shrink-0 cursor-pointer p-1" value={value}
      onChange={(e) => onChange(e.target.value)} aria-label="Color" />
  )
  const trash = (onClick: () => void) => (
    <button className="p-2 text-slate-400 hover:text-rose-500" aria-label="Eliminar" onClick={onClick}>
      <Trash2 className="h-4 w-4" />
    </button>
  )
  const ok = (what: string) => confirm(`¿Eliminar ${what}? Los gastos asociados se conservan sin ${what.split(' ')[0]}.`)

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Ajustes</h1>

      <Section title="Hogar compartido">
        <p className="text-sm text-slate-500">
          {demo ? 'Modo demo (sin Supabase).' : <>Sesión: {email}. </>}
          {!demo && 'Pasa este código a tu pareja para que se una desde “Unirme”:'}
        </p>
        {!demo && (
          <code className="block select-all rounded-lg bg-slate-100 px-3 py-2 text-lg font-bold dark:bg-slate-800">
            {data.household.invite_code}
          </code>
        )}
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Cuentas / bolsillos">
          {data.accounts.map((a) => (
            <div key={a.id} className="flex items-center gap-2">
              {colorInput(a.color, (color) => void act(() => repo.saveAccount({ ...a, color })))}
              <TextCell className="flex-1" value={a.name} onCommit={(name) => void act(() => repo.saveAccount({ ...a, name }))} />
              {trash(() => { if (ok(`la cuenta "${a.name}"`)) void act(() => repo.deleteAccount(a.id)) })}
            </div>
          ))}
          <form className="flex gap-2" onSubmit={(e) => {
            e.preventDefault()
            if (!newAcc.trim()) return
            void act(() => repo.saveAccount({ name: newAcc.trim(), color: '#6366f1', position: data.accounts.length }))
            setNewAcc('')
          }}>
            <input className="min-w-0 flex-1" placeholder="Nueva cuenta" value={newAcc} onChange={(e) => setNewAcc(e.target.value)} />
            <button className="btn-primary">Añadir</button>
          </form>
        </Section>

        <Section title="Categorías">
          {data.categories.map((c) => (
            <div key={c.id} className="flex items-center gap-2">
              {colorInput(c.color, (color) => void act(() => repo.saveCategory({ ...c, color })))}
              <TextCell className="flex-1" value={c.name} onCommit={(name) => void act(() => repo.saveCategory({ ...c, name }))} />
              <select value={c.kind} className="w-28 px-1" aria-label="Tipo"
                onChange={(e) => void act(() => repo.saveCategory({ ...c, kind: e.target.value as 'gasto' | 'payback' }))}>
                <option value="gasto">Gasto</option>
                <option value="payback">Payback</option>
              </select>
              {trash(() => { if (ok(`la categoría "${c.name}"`)) void act(() => repo.deleteCategory(c.id)) })}
            </div>
          ))}
          <p className="text-xs text-slate-500">“Payback” = dinero que te devuelven; resta del total del mes.</p>
          <form className="flex gap-2" onSubmit={(e) => {
            e.preventDefault()
            if (!newCat.trim()) return
            void act(() => repo.saveCategory({ name: newCat.trim(), color: '#ec4899', kind: 'gasto' }))
            setNewCat('')
          }}>
            <input className="min-w-0 flex-1" placeholder="Nueva categoría" value={newCat} onChange={(e) => setNewCat(e.target.value)} />
            <button className="btn-primary">Añadir</button>
          </form>
        </Section>
      </div>

      <Section title="Presupuestos fijos">
        {data.budgets.map((b) => (
          <div key={b.id} className="flex items-center gap-2">
            <TextCell className="flex-1" value={b.name} onCommit={(name) => void act(() => repo.saveBudget({ ...b, name }))} />
            <TextCell className="w-24 text-right" numeric value={String(b.amount)}
              onCommit={(v) => { const n = parseAmount(v); if (!Number.isNaN(n)) void act(() => repo.saveBudget({ ...b, amount: n })) }} />
            <span className="text-slate-500">€</span>
            <select value={b.category_id ?? ''} className="w-36" aria-label="Categoría"
              onChange={(e) => void act(() => repo.saveBudget({ ...b, category_id: e.target.value || null }))}>
              <option value="">Sin categoría</option>
              {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {trash(() => { if (confirm(`¿Eliminar el presupuesto "${b.name}"?`)) void act(() => repo.deleteBudget(b.id)) })}
          </div>
        ))}
        <p className="text-xs text-slate-500">El gasto real de cada presupuesto es la suma de los gastos del mes en su categoría.</p>
        <form className="flex gap-2" onSubmit={(e) => {
          e.preventDefault()
          if (!newBud.trim()) return
          void act(() => repo.saveBudget({ name: newBud.trim(), amount: 100, category_id: null }))
          setNewBud('')
        }}>
          <input className="min-w-0 flex-1" placeholder="Nuevo presupuesto" value={newBud} onChange={(e) => setNewBud(e.target.value)} />
          <button className="btn-primary">Añadir</button>
        </form>
      </Section>

      <Section title="Datos">
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={() => downloadCsv(data)}>
            <Download className="h-4 w-4" /> Exportar todo a CSV
          </button>
          <button className="btn-ghost" onClick={() => { if (confirm('Se añadirán los gastos de ejemplo al mes actual. ¿Continuar?')) void act(() => repo.seedExample()) }}>
            Cargar datos de ejemplo
          </button>
        </div>
      </Section>
    </div>
  )
}
