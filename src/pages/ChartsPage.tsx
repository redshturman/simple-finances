import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import type { Finance } from '../lib/useFinance'
import { money, monthKey, monthShort, round2, totals } from '../lib/format'
import MonthSwitcher from '../components/MonthSwitcher'

const tip = (v: unknown) => money(Number(v))

export default function ChartsPage({ fin }: { fin: Finance }) {
  const { data, month, key, setKey } = fin
  if (!data) return null

  const expenses = month ? data.expenses.filter((e) => e.month_id === month.id) : []

  const byCat = new Map<string, number>()
  for (const e of expenses) {
    const c = data.categories.find((x) => x.id === e.category_id)
    if (c?.kind === 'payback') continue
    const k = c?.id ?? 'none'
    byCat.set(k, (byCat.get(k) ?? 0) + e.amount)
  }
  const donut = [...byCat].map(([id, value]) => {
    const c = data.categories.find((x) => x.id === id)
    return { name: c?.name ?? 'Sin categoría', color: c?.color ?? '#94a3b8', value: round2(value) }
  }).sort((a, b) => b.value - a.value)

  const evolution = [...data.months]
    .sort((a, b) => monthKey(a) - monthKey(b))
    .slice(-12)
    .map((m) => {
      const t = totals(data.expenses.filter((e) => e.month_id === m.id), data)
      return { mes: monthShort(m), Gastos: round2(t.gastos), Neto: round2(t.neto) }
    })

  const budget = data.budgets.map((b) => ({
    name: b.name,
    Presupuesto: b.amount,
    Real: round2(
      expenses.filter((e) => b.category_id && e.category_id === b.category_id).reduce((s, e) => s + e.amount, 0),
    ),
  }))

  const empty = <p className="py-16 text-center text-slate-400">Sin datos todavía</p>

  return (
    <div className="space-y-5">
      <MonthSwitcher k={key} onChange={setKey} />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-2 font-bold">Gasto por categoría</h2>
          {donut.length === 0 ? empty : (
            <>
              <div className="h-64">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={donut} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="90%" paddingAngle={2}>
                      {donut.map((d) => <Cell key={d.name} fill={d.color} />)}
                    </Pie>
                    <Tooltip formatter={tip} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 grid grid-cols-2 gap-1 text-sm">
                {donut.map((d) => (
                  <li key={d.name} className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full" style={{ background: d.color }} />
                    <span className="truncate">{d.name}</span>
                    <span className="ml-auto font-semibold">{money(d.value)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="card">
          <h2 className="mb-2 font-bold">Presupuesto vs real</h2>
          {budget.length === 0 ? empty : (
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={budget}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={tip} />
                  <Legend />
                  <Bar dataKey="Presupuesto" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Real" fill="#f97316" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="card lg:col-span-2">
          <h2 className="mb-2 font-bold">Evolución mensual</h2>
          {evolution.length === 0 ? empty : (
            <div className="h-72">
              <ResponsiveContainer>
                <LineChart data={evolution}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="mes" />
                  <YAxis />
                  <Tooltip formatter={tip} />
                  <Legend />
                  <Line type="monotone" dataKey="Gastos" stroke="#ef4444" strokeWidth={3} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="Neto" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
