import type { Data, Expense, MonthRow } from './types'

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

export const monthLabel = (m: Pick<MonthRow, 'year' | 'month'>) =>
  `${MESES[m.month - 1]} ${String(m.year).slice(-2)}`
export const monthShort = (m: Pick<MonthRow, 'year' | 'month'>) =>
  `${MESES[m.month - 1].slice(0, 3)} ${String(m.year).slice(-2)}`
export const monthKey = (m: Pick<MonthRow, 'year' | 'month'>) => m.year * 12 + m.month - 1
export const fromKey = (k: number) => ({ year: Math.floor(k / 12), month: (k % 12) + 1 })
export const currentKey = () => {
  const d = new Date()
  return d.getFullYear() * 12 + d.getMonth()
}

const eur = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })
export const money = (n: number) => eur.format(n)

export interface Totals {
  gastos: number
  paybacks: number
  neto: number
  pendiente: number
}

export function totals(expenses: Expense[], data: Data): Totals {
  const kind = new Map(data.categories.map((c) => [c.id, c.kind]))
  let gastos = 0
  let paybacks = 0
  let pendiente = 0
  for (const e of expenses) {
    const isPayback = e.category_id ? kind.get(e.category_id) === 'payback' : false
    if (isPayback) paybacks += e.amount
    else {
      gastos += e.amount
      if (!e.paid) pendiente += e.amount
    }
  }
  return { gastos, paybacks, neto: gastos - paybacks, pendiente }
}

export const round2 = (n: number) => Math.round(n * 100) / 100

export function parseAmount(s: string): number {
  const n = Number(s.replace(/\s/g, '').replace(',', '.'))
  return Number.isFinite(n) ? n : NaN
}

export function toCsv(data: Data): string {
  const acc = new Map(data.accounts.map((a) => [a.id, a.name]))
  const cat = new Map(data.categories.map((c) => [c.id, c.name]))
  const mon = new Map(data.months.map((m) => [m.id, m]))
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`
  const rows = [['Mes', 'Cuenta', 'Categoría', 'Concepto', 'Importe', 'Pagado'].join(';')]
  const sorted = [...data.expenses].sort(
    (a, b) => monthKey(mon.get(a.month_id)!) - monthKey(mon.get(b.month_id)!),
  )
  for (const e of sorted) {
    const m = mon.get(e.month_id)
    rows.push(
      [
        m ? monthLabel(m) : '',
        q(acc.get(e.account_id ?? '') ?? ''),
        q(cat.get(e.category_id ?? '') ?? ''),
        q(e.name),
        String(e.amount).replace('.', ','),
        e.paid ? 'Sí' : 'No',
      ].join(';'),
    )
  }
  return '\uFEFF' + rows.join('\n')
}

export function downloadCsv(data: Data) {
  const url = URL.createObjectURL(new Blob([toCsv(data)], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'finanzas.csv'
  a.click()
  URL.revokeObjectURL(url)
}
