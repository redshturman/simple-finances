import { useState } from 'react'
import {
  Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import type { Finance } from '../lib/useFinance'
import { currentKey, fromKey, monthKey, monthSummary, round2 } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { useTheme } from '../lib/theme'

const PALETTE = ['#6366f1', '#0ea5e9', '#14b8a6', '#f59e0b', '#ec4899', '#8b5cf6', '#22c55e', '#f97316']

type Mode = 'all' | 'year' | 'month' | 'range'
interface Slice { id: string; name: string; value: number; color: string }

/** Aclara colores muy oscuros en tema oscuro para que se vean sobre el fondo. */
function visible(hex: string, dark: boolean): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!dark || !m) return hex
  const n = parseInt(m[1], 16)
  const rgb = [n >> 16, (n >> 8) & 255, n & 255]
  const lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255
  if (lum >= 0.35) return hex
  const f = (0.35 - lum) / (1 - lum) + 0.15
  return '#' + rgb.map((v) => Math.round(v + (255 - v) * f).toString(16).padStart(2, '0')).join('')
}

const ym = (k: number) => `${fromKey(k).year}-${String(fromKey(k).month).padStart(2, '0')}`
const parseYm = (s: string, fallback: number) => {
  const m = /^(\d{4})-(\d{2})$/.exec(s)
  return m ? Number(m[1]) * 12 + Number(m[2]) - 1 : fallback
}

export default function StatsPage({ fin }: { fin: Finance }) {
  const { t, money, percent, monthShort } = useI18n()
  const { dark } = useTheme()
  const { data } = fin
  const [mode, setMode] = useState<Mode>('all')
  const [yearSel, setYearSel] = useState<number | null>(null)
  const [monthSel, setMonthSel] = useState<number | null>(null)
  const [fromS, setFromS] = useState('')
  const [toS, setToS] = useState('')
  if (!data) return null

  const allKeys = data.months.map(monthKey).sort((a, b) => a - b)
  const years = [...new Set(allKeys.map((k) => fromKey(k).year))]
  const minK = allKeys[0] ?? currentKey()
  const maxK = allKeys[allKeys.length - 1] ?? currentKey()
  const year = yearSel !== null && years.includes(yearSel) ? yearSel : years[years.length - 1] ?? fromKey(currentKey()).year
  const monthK = monthSel !== null && allKeys.includes(monthSel) ? monthSel : maxK

  let lo = minK
  let hi = maxK
  if (mode === 'year') { lo = year * 12; hi = year * 12 + 11 }
  else if (mode === 'month') { lo = monthK; hi = monthK }
  else if (mode === 'range') { lo = parseYm(fromS, minK); hi = parseYm(toS, maxK) }

  const months = data.months
    .filter((m) => monthKey(m) >= lo && monthKey(m) <= hi)
    .sort((a, b) => monthKey(a) - monthKey(b))
  const ids = new Set(months.map((m) => m.id))
  const rows = months.map((m) => ({ m, ...monthSummary(data, m.id) }))
  const sum = (f: (r: (typeof rows)[number]) => number) => round2(rows.reduce((s, r) => s + f(r), 0))
  const figs = {
    ingresos: sum((r) => r.ingresos), gastos: sum((r) => r.gastos), reembolsos: sum((r) => r.reembolsos),
    neto: sum((r) => r.neto), ahorro: sum((r) => r.ahorro), inversion: sum((r) => r.inversion), resto: sum((r) => r.resto),
  }
  const n = months.length

  const kindOf = new Map(data.categories.map((c) => [c.id, c.kind]))
  const spend = data.expenses.filter((e) => ids.has(e.month_id) && !(e.category_id && kindOf.get(e.category_id) === 'reembolso'))
  const group = (keyOf: (e: (typeof spend)[number]) => string, info: (id: string) => { name: string; color: string }): Slice[] => {
    const acc = new Map<string, number>()
    for (const e of spend) acc.set(keyOf(e), (acc.get(keyOf(e)) ?? 0) + e.amount)
    return [...acc]
      .map(([id, v], i) => {
        const x = info(id)
        return { id, name: x.name, color: x.color || PALETTE[i % PALETTE.length], value: round2(v) }
      })
      .sort((a, b) => b.value - a.value)
  }
  const byCat = group((e) => e.category_id ?? 'none', (id) => {
    const c = data.categories.find((x) => x.id === id)
    return { name: c?.name ?? t('common.noCategory'), color: c?.color ?? '#94a3b8' }
  })
  const byBank = group((e) => e.bank_id ?? 'none', (id) => {
    const b = data.banks.find((x) => x.id === id)
    return { name: b?.name ?? t('common.noBank'), color: b?.color ?? '#94a3b8' }
  })

  const inv = data.savings.filter((s) => s.kind === 'inversion' && ids.has(s.month_id))
  const monthOf = new Map(data.months.map((m) => [m.id, m]))
  const invYears = [...new Set(inv.map((s) => monthOf.get(s.month_id)!.year))].sort((a, b) => a - b)
  const invIds = [...new Set(inv.map((s) => s.investment_id ?? 'none'))]
  const byInv: (Slice & { perYear: number[] })[] = invIds
    .map((id, i) => {
      const mine = inv.filter((s) => (s.investment_id ?? 'none') === id)
      return {
        id, name: data.investments.find((x) => x.id === id)?.name ?? t('st.none'), color: PALETTE[i % PALETTE.length],
        value: round2(mine.reduce((s, x) => s + x.amount, 0)),
        perYear: invYears.map((y) => round2(mine.filter((x) => monthOf.get(x.month_id)!.year === y).reduce((s, x) => s + x.amount, 0))),
      }
    })
    .sort((a, b) => b.value - a.value)
  const perYearInv = invYears.map((y, i) => ({ year: String(y), value: round2(byInv.reduce((s, r) => s + r.perYear[i], 0)) }))

  let accS = 0
  let accI = 0
  const cumul = rows.map((r) => {
    accS += r.ahorro
    accI += r.inversion
    return { mes: monthShort(r.m), [t('st.saved')]: round2(accS), [t('st.invested')]: round2(accI) }
  })
  const evo = rows.map((r) => ({
    mes: monthShort(r.m), [t('st.income')]: round2(r.ingresos), [t('st.net')]: round2(r.neto), [t('st.remaining')]: round2(r.resto),
  }))

  const axis = dark ? '#cbd5e1' : '#475569'
  const tipOf = (total: number) => (v: unknown) => `${money(Number(v))}${total > 0 ? ` · ${percent(Number(v) / total)}` : ''}`
  const th = 'px-2 py-1.5 text-right font-semibold whitespace-nowrap'
  const td = 'px-2 py-1.5 text-right tabular-nums whitespace-nowrap'
  const stat = (label: string, v: number, extra?: string) => (
    <div className="card">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`text-xl font-bold ${extra ?? ''}`}>{money(v)}</p>
      <p className="text-xs text-slate-400">{t('st.avg')}: {n ? money(round2(v / n)) : '–'}</p>
    </div>
  )

  const breakdown = (title: string, slices: Slice[]) => {
    const total = slices.reduce((s, x) => s + x.value, 0)
    return (
      <section className="card">
        <h2 className="mb-2 font-semibold">{title}</h2>
        {slices.length === 0 ? (
          <p className="py-10 text-center text-slate-400">{t('common.noData')}</p>
        ) : (
          <div className="grid items-center gap-3 sm:grid-cols-2">
            <div className="h-48">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={slices} dataKey="value" nameKey="name" innerRadius={42} outerRadius={75} isAnimationActive={false}>
                    {slices.map((s) => <Cell key={s.id} fill={visible(s.color, dark)} stroke={dark ? '#94a3b8' : '#ffffff'} strokeWidth={1} />)}
                  </Pie>
                  <Tooltip formatter={tipOf(total)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="space-y-1.5 text-sm">
              {slices.map((s) => (
                <li key={s.id} className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 rounded-full ring-1 ring-slate-400/60" style={{ background: visible(s.color, dark) }} />
                  <span className="truncate">{s.name}</span>
                  <span className="ml-auto whitespace-nowrap font-semibold">
                    {money(s.value)} <span className="font-normal text-slate-500">({total > 0 ? percent(s.value / total) : ''})</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    )
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('st.title')}</h1>

      <div className="card flex flex-wrap items-center gap-2">
        {(['all', 'year', 'month', 'range'] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={mode === m ? 'btn-primary' : 'btn-ghost'}>{t(`st.${m}`)}</button>
        ))}
        {mode === 'year' && (
          <select value={year} onChange={(e) => setYearSel(Number(e.target.value))} aria-label={t('st.year')}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        )}
        {mode === 'month' && (
          <select value={monthK} onChange={(e) => setMonthSel(Number(e.target.value))} aria-label={t('st.month')}>
            {[...allKeys].reverse().map((k) => <option key={k} value={k}>{monthShort(fromKey(k))}</option>)}
          </select>
        )}
        {mode === 'range' && (
          <>
            <label className="flex items-center gap-1 text-sm">{t('st.from')}
              <input type="month" value={fromS || ym(minK)} onChange={(e) => setFromS(e.target.value)} />
            </label>
            <label className="flex items-center gap-1 text-sm">{t('st.to')}
              <input type="month" value={toS || ym(maxK)} onChange={(e) => setToS(e.target.value)} />
            </label>
          </>
        )}
        <span className="ml-auto text-sm text-slate-500">{t('st.months', { n })}</span>
      </div>

      {n === 0 ? (
        <p className="card py-16 text-center text-slate-400">{t('st.noRange')}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {stat(t('st.income'), figs.ingresos, 'text-emerald-600 dark:text-emerald-400')}
            {stat(t('st.net'), figs.neto)}
            {stat(t('st.gross'), figs.gastos)}
            {stat(t('st.refunds'), figs.reembolsos)}
            {stat(t('st.saved'), figs.ahorro)}
            {stat(t('st.invested'), figs.inversion)}
            <div className="col-span-2">
              {stat(t('st.remaining'), figs.resto, figs.resto < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400')}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <section className="card">
              <h2 className="mb-2 font-semibold">{t('st.evo')}</h2>
              <div className="h-64">
                <ResponsiveContainer>
                  <ComposedChart data={evo}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="mes" tick={{ fill: axis }} />
                    <YAxis tick={{ fill: axis }} />
                    <Tooltip formatter={(v) => money(Number(v))} />
                    <Legend />
                    <Bar dataKey={t('st.income')} fill="#22c55e" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    <Bar dataKey={t('st.net')} fill="#f43f5e" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    <Line dataKey={t('st.remaining')} stroke="#6366f1" strokeWidth={3} isAnimationActive={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </section>
            <section className="card">
              <h2 className="mb-2 font-semibold">{t('st.cumul')}</h2>
              <div className="h-64">
                <ResponsiveContainer>
                  <LineChart data={cumul}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="mes" tick={{ fill: axis }} />
                    <YAxis tick={{ fill: axis }} />
                    <Tooltip formatter={(v) => money(Number(v))} />
                    <Legend />
                    <Line dataKey={t('st.saved')} stroke="#14b8a6" strokeWidth={3} dot={false} isAnimationActive={false} />
                    <Line dataKey={t('st.invested')} stroke="#6366f1" strokeWidth={3} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {breakdown(t('st.byCat'), byCat)}
            {breakdown(t('st.byBank'), byBank)}
            {breakdown(t('st.byInv'), byInv)}
            <section className="card">
              <h2 className="mb-2 font-semibold">{t('st.invYear')}</h2>
              {perYearInv.length === 0 ? (
                <p className="py-10 text-center text-slate-400">{t('common.noData')}</p>
              ) : (
                <div className="h-48">
                  <ResponsiveContainer>
                    <BarChart data={perYearInv}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="year" tick={{ fill: axis }} />
                      <YAxis tick={{ fill: axis }} />
                      <Tooltip formatter={(v) => money(Number(v))} />
                      <Bar dataKey="value" name={t('st.invested')} fill="#6366f1" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </div>

          {byInv.length > 0 && (
            <section className="card overflow-x-auto">
              <h2 className="mb-2 font-semibold">{t('st.byInv')}</h2>
              <table className="w-full text-sm">
                <thead><tr className="border-b border-slate-200 dark:border-slate-700">
                  <th className="px-2 py-1.5 text-left font-semibold">{t('sav.which')}</th>
                  {invYears.map((y) => <th key={y} className={th}>{y}</th>)}
                  <th className={th}>{t('st.total')}</th><th className={th}>{t('st.share')}</th>
                </tr></thead>
                <tbody>
                  {byInv.map((r) => (
                    <tr key={r.id} className="border-b border-slate-100 dark:border-slate-800">
                      <td className="px-2 py-1.5">{r.name}</td>
                      {r.perYear.map((v, i) => <td key={invYears[i]} className={td}>{v ? money(v) : '–'}</td>)}
                      <td className={`${td} font-semibold`}>{money(r.value)}</td>
                      <td className={td}>{figs.inversion > 0 ? percent(r.value / figs.inversion) : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          <section className="card overflow-x-auto">
            <h2 className="mb-2 font-semibold">{t('st.perMonth')}</h2>
            <table className="w-full text-sm">
              <thead><tr className="border-b border-slate-200 dark:border-slate-700">
                <th className="px-2 py-1.5 text-left font-semibold">{t('st.month')}</th>
                {(['st.income', 'st.gross', 'st.refunds', 'st.net', 'st.saved', 'st.invested', 'st.remaining'] as const).map((k) => (
                  <th key={k} className={th}>{t(k)}</th>
                ))}
              </tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.m.id} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="px-2 py-1.5 whitespace-nowrap">{monthShort(r.m)}</td>
                    <td className={td}>{money(r.ingresos)}</td><td className={td}>{money(r.gastos)}</td>
                    <td className={td}>{money(r.reembolsos)}</td><td className={td}>{money(r.neto)}</td>
                    <td className={td}>{money(r.ahorro)}</td><td className={td}>{money(r.inversion)}</td>
                    <td className={`${td} font-semibold ${r.resto < 0 ? 'text-rose-600 dark:text-rose-400' : ''}`}>{money(r.resto)}</td>
                  </tr>
                ))}
                <tr className="font-semibold">
                  <td className="px-2 py-1.5">{t('st.total')}</td>
                  <td className={td}>{money(figs.ingresos)}</td><td className={td}>{money(figs.gastos)}</td>
                  <td className={td}>{money(figs.reembolsos)}</td><td className={td}>{money(figs.neto)}</td>
                  <td className={td}>{money(figs.ahorro)}</td><td className={td}>{money(figs.inversion)}</td>
                  <td className={td}>{money(figs.resto)}</td>
                </tr>
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  )
}
