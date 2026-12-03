import type { Data, Expense } from './types'
import type { Money } from './i18n'

export const monthKey = (m: { year: number; month: number }) => m.year * 12 + m.month - 1
export const fromKey = (k: number) => ({ year: Math.floor(k / 12), month: (k % 12) + 1 })
export const currentKey = () => {
  const d = new Date()
  return d.getFullYear() * 12 + d.getMonth()
}

export interface Totals {
  gastos: number
  reembolsos: number
  neto: number
  pendiente: number
}

export function totals(expenses: Expense[], data: Data): Totals {
  const kind = new Map(data.categories.map((c) => [c.id, c.kind]))
  let gastos = 0
  let reembolsos = 0
  let pendiente = 0
  for (const e of expenses) {
    if (e.category_id && kind.get(e.category_id) === 'reembolso') reembolsos += e.amount
    else {
      gastos += e.amount
      if (!e.paid) pendiente += e.amount
    }
  }
  return { gastos, reembolsos, neto: gastos - reembolsos, pendiente }
}

export const round2 = (n: number) => Math.round(n * 100) / 100

export function parseAmount(s: string): number {
  const n = Number(s.replace(/\s/g, '').replace(',', '.'))
  return Number.isFinite(n) ? n : NaN
}

export function savingTotals(data: Data, monthId: string) {
  let ahorro = 0
  let inversion = 0
  for (const s of data.savings) {
    if (s.month_id !== monthId) continue
    if (s.kind === 'ahorro') ahorro += s.amount
    else inversion += s.amount
  }
  return { ahorro, inversion }
}

export function incomeTotal(data: Data, monthId: string) {
  return data.income.filter((i) => i.month_id === monthId).reduce((s, i) => s + i.amount, 0)
}

/** Lo que queda = ingresos - gastos netos (gastos - reembolsos) - ahorro - inversión. */
export function monthSummary(data: Data, monthId: string) {
  const t = totals(data.expenses.filter((e) => e.month_id === monthId), data)
  const s = savingTotals(data, monthId)
  const ingresos = incomeTotal(data, monthId)
  return { ingresos, ...t, ...s, resto: ingresos - t.neto - s.ahorro - s.inversion }
}

export function toCsv(data: Data, i: Money): string {
  const bank = new Map(data.banks.map((a) => [a.id, a.name]))
  const cat = new Map(data.categories.map((c) => [c.id, c.name]))
  const inv = new Map(data.investments.map((c) => [c.id, c.name]))
  const mon = new Map(data.months.map((m) => [m.id, m]))
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`
  const num = (n: number) => String(n).replace('.', ',')
  const label = (id: string) => {
    const m = mon.get(id)
    return m ? i.monthLabel(m) : ''
  }
  const order = (id: string) => {
    const m = mon.get(id)
    return m ? monthKey(m) : 0
  }
  const rows = [[i.t('csv.month'), i.t('csv.type'), i.t('csv.bank'), i.t('csv.category'), i.t('csv.concept'), i.t('csv.amount'), i.t('csv.paid')].join(';')]
  for (const e of [...data.expenses].sort((a, b) => order(a.month_id) - order(b.month_id))) {
    rows.push([
      label(e.month_id), i.t('csv.expense'), q(bank.get(e.bank_id ?? '') ?? ''), q(cat.get(e.category_id ?? '') ?? ''),
      q(e.name), num(e.amount), e.paid ? i.t('common.yes') : i.t('common.no'),
    ].join(';'))
  }
  for (const s of [...data.savings].sort((a, b) => order(a.month_id) - order(b.month_id))) {
    rows.push([
      label(s.month_id), i.t(s.kind === 'ahorro' ? 'csv.saving' : 'csv.investment'), '', '',
      q(inv.get(s.investment_id ?? '') ?? ''), num(s.amount), '',
    ].join(';'))
  }
  for (const n of [...data.income].sort((a, b) => order(a.month_id) - order(b.month_id))) {
    rows.push([label(n.month_id), i.t('csv.income'), '', '', q(n.name), num(n.amount), ''].join(';'))
  }
  for (const m of [...data.months].sort((a, b) => monthKey(a) - monthKey(b))) {
    const s = monthSummary(data, m.id)
    rows.push([label(m.id), i.t('csv.remaining'), '', '', '', num(round2(s.resto)), ''].join(';'))
  }
  return '\uFEFF' + rows.join('\n')
}

export function downloadCsv(data: Data, i: Money) {
  const url = URL.createObjectURL(new Blob([toCsv(data, i)], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'finanzas.csv'
  a.click()
  URL.revokeObjectURL(url)
}
