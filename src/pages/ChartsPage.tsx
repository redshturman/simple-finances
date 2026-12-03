import {
  Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import type { Finance } from '../lib/useFinance'
import { monthKey, monthSummary, round2, savingTotals, totals } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { useTheme } from '../lib/theme'
import MonthSwitcher from '../components/MonthSwitcher'

const PALETTE = ['#6366f1', '#0ea5e9', '#14b8a6', '#f59e0b', '#ec4899', '#8b5cf6', '#22c55e', '#f97316']

/** En tema oscuro aclara los colores muy oscuros para que se vean sobre el fondo. */
function chartColor(hex: string, dark: boolean): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!dark || !m) return hex
  const n = parseInt(m[1], 16)
  const rgb = [n >> 16, (n >> 8) & 255, n & 255]
  const lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255
  if (lum >= 0.35) return hex
  const f = (0.35 - lum) / (1 - lum) + 0.15
  return '#' + rgb.map((v) => Math.round(v + (255 - v) * f).toString(16).padStart(2, '0')).join('')
}

export default function ChartsPage({ fin }: { fin: Finance }) {
  const { t, money, percent, monthShort } = useI18n()
  const { dark } = useTheme()
  const { data, month, key, setKey } = fin
  if (!data) return null
  const tip = (v: unknown) => money(Number(v))

  const expenses = month ? data.expenses.filter((e) => e.month_id === month.id) : []

  const byCat = new Map<string, number>()
  for (const e of expenses) {
    const c = data.categories.find((x) => x.id === e.category_id)
    if (c?.kind === 'reembolso') continue
    const k = c?.id ?? 'none'
    byCat.set(k, (byCat.get(k) ?? 0) + e.amount)
  }
  const donut = [...byCat].map(([id, value]) => {
    const c = data.categories.find((x) => x.id === id)
    return { name: c?.name ?? t('common.noCategory'), color: c?.color ?? '#94a3b8', value: round2(value) }
  }).sort((a, b) => b.value - a.value)

  const sortedMonths = [...data.months].sort((a, b) => monthKey(a) - monthKey(b)).slice(-12)
  const evolution = sortedMonths.map((m) => {
    const tt = totals(data.expenses.filter((e) => e.month_id === m.id), data)
    return { mes: monthShort(m), [t('chart.expenses')]: round2(tt.gastos), [t('chart.net')]: round2(tt.neto) }
  })
  const savEvo = sortedMonths.map((m) => {
    const s = savingTotals(data, m.id)
    return { mes: monthShort(m), [t('sav.saving')]: round2(s.ahorro), [t('sav.investment')]: round2(s.inversion) }
  })

  const incEvo = sortedMonths.map((m) => {
    const s = monthSummary(data, m.id)
    return {
      mes: monthShort(m), [t('chart.income')]: round2(s.ingresos), [t('chart.spent')]: round2(s.neto),
      [t('chart.remaining')]: round2(s.resto),
    }
  })
  const hasInc = data.income.length > 0

  const budget = data.budgets.map((b) => ({
    name: b.name,
    [t('chart.budgetS')]: b.amount,
    [t('chart.real')]: round2(
      expenses.filter((e) => b.category_id && e.category_id === b.category_id).reduce((s, e) => s + e.amount, 0),
    ),
  }))

  const perInv = new Map<string, number>()
  for (const s of data.savings) {
    if (s.kind !== 'inversion' || s.month_id !== month?.id) continue
    const k = s.investment_id ?? 'none'
    perInv.set(k, (perInv.get(k) ?? 0) + s.amount)
  }
  const invPie = [...perInv].map(([id, value], i) => ({
    name: data.investments.find((x) => x.id === id)?.name ?? t('common.unspecified'),
    color: PALETTE[i % PALETTE.length],
    value: round2(value),
  }))

  const donutTotal = donut.reduce((s, d) => s + d.value, 0)
  const invTotal = invPie.reduce((s, d) => s + d.value, 0)
  const share = (v: number, total: number) => (total > 0 ? percent(v / total) : '')
  const tipDonut = (v: unknown) => ` · ${share(Number(v), donutTotal)}`
  const tipInv = (v: unknown) => ` · ${share(Number(v), invTotal)}`

  const empty = <p className="py-16 text-center text-slate-400">{t('common.noData')}</p>
  const hasSav = savEvo.some((r) => r[t('sav.saving')] || r[t('sav.investment')])

  return (
    <div className="space-y-5">
      <MonthSwitcher k={key} onChange={setKey} />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-2 font-bold">{t('chart.cat')}</h2>
          {donut.length === 0 ? empty : (
            <>
              <div className="h-64">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie isAnimationActive={false} data={donut} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="90%" paddingAngle={2}>
                      {donut.map((d) => <Cell key={d.name} fill={chartColor(d.color, dark)} stroke={dark ? "#94a3b8" : "#ffffff"} strokeWidth={1} />)}
                    </Pie>
                    <Tooltip formatter={tipDonut} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 grid grid-cols-2 gap-1 text-sm">
                {donut.map((d) => (
                  <li key={d.name} className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full ring-1 ring-slate-400/60" style={{ background: chartColor(d.color, dark) }} />
                    <span className="truncate">{d.name}</span>
                    <span className="ml-auto font-semibold">{money(d.value)} <span className="font-normal text-slate-500">({share(d.value, donutTotal)})</span></span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="card">
          <h2 className="mb-2 font-bold">{t('chart.budget')}</h2>
          {budget.length === 0 ? empty : (
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={budget}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={tip} />
                  <Legend />
                  <Bar isAnimationActive={false} dataKey={t('chart.budgetS')} fill="#38bdf8" radius={[6, 6, 0, 0]} />
                  <Bar isAnimationActive={false} dataKey={t('chart.real')} fill="#f97316" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="card lg:col-span-2">
          <h2 className="mb-2 font-bold">{t('chart.incVsSpend')}</h2>
          {!hasInc ? empty : (
            <div className="h-72">
              <ResponsiveContainer>
                <ComposedChart data={incEvo}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="mes" />
                  <YAxis />
                  <Tooltip formatter={tip} />
                  <Legend />
                  <Bar isAnimationActive={false} dataKey={t('chart.income')} fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar isAnimationActive={false} dataKey={t('chart.spent')} fill="#f97316" radius={[6, 6, 0, 0]} />
                  <Line isAnimationActive={false} type="monotone" dataKey={t('chart.remaining')} stroke="#0ea5e9" strokeWidth={3} dot={{ r: 4 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="card lg:col-span-2">
          <h2 className="mb-2 font-bold">{t('chart.evo')}</h2>
          {evolution.length === 0 ? empty : (
            <div className="h-72">
              <ResponsiveContainer>
                <LineChart data={evolution}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="mes" />
                  <YAxis />
                  <Tooltip formatter={tip} />
                  <Legend />
                  <Line isAnimationActive={false} type="monotone" dataKey={t('chart.expenses')} stroke="#ef4444" strokeWidth={3} dot={{ r: 4 }} />
                  <Line isAnimationActive={false} type="monotone" dataKey={t('chart.net')} stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="card">
          <h2 className="mb-2 font-bold">{t('chart.savEvo')}</h2>
          {!hasSav ? empty : (
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={savEvo}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="mes" />
                  <YAxis />
                  <Tooltip formatter={tip} />
                  <Legend />
                  <Bar isAnimationActive={false} dataKey={t('sav.saving')} stackId="s" fill="#10b981" />
                  <Bar isAnimationActive={false} dataKey={t('sav.investment')} stackId="s" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="card">
          <h2 className="mb-2 font-bold">{t('chart.perInv')}</h2>
          {invPie.length === 0 ? empty : (
            <>
              <div className="h-56">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie isAnimationActive={false} data={invPie} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="90%" paddingAngle={2}>
                      {invPie.map((d) => <Cell key={d.name} fill={chartColor(d.color, dark)} stroke={dark ? "#94a3b8" : "#ffffff"} strokeWidth={1} />)}
                    </Pie>
                    <Tooltip formatter={tipInv} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 grid grid-cols-2 gap-1 text-sm">
                {invPie.map((d) => (
                  <li key={d.name} className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full ring-1 ring-slate-400/60" style={{ background: chartColor(d.color, dark) }} />
                    <span className="truncate">{d.name}</span>
                    <span className="ml-auto font-semibold">{money(d.value)} <span className="font-normal text-slate-500">({share(d.value, invTotal)})</span></span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
