import type { Bank, Budget, Category, Data, Expense, IncomeEntry, Investment, MonthRow, Repo, SavingEntry } from './types'

// Modo demo: datos guardados en localStorage (solo este navegador). Empieza vacío.
const KEY = 'finanzas-demo-v2'
const uid = () => crypto.randomUUID()

function read(): Data {
  const raw = localStorage.getItem(KEY)
  if (raw) return { ...(JSON.parse(raw) as Data), income: (JSON.parse(raw) as Data).income ?? [] }
  const d: Data = {
    household: { id: 'demo', name: 'Demo', invite_code: 'demo' },
    banks: [], categories: [], budgets: [], months: [], expenses: [], investments: [], savings: [], income: [],
  }
  localStorage.setItem(KEY, JSON.stringify(d))
  return d
}

export function localRepo(): Repo {
  const write = (d: Data) => localStorage.setItem(KEY, JSON.stringify(d))
  const mutate = async (fn: (d: Data) => void) => {
    const d = read()
    fn(d)
    write(d)
  }
  const upsert = <T extends { id: string }>(list: T[], item: Omit<T, 'id'> & { id?: string }) => {
    const i = list.findIndex((x) => x.id === item.id)
    if (i >= 0) list[i] = { ...list[i], ...item } as T
    else list.push({ ...item, id: uid() } as T)
  }

  return {
    load: async () => read(),
    async ensureMonth(year, month) {
      const d = read()
      let m: MonthRow | undefined = d.months.find((x) => x.year === year && x.month === month)
      if (!m) {
        m = { id: uid(), year, month }
        d.months.push(m)
        write(d)
      }
      return m
    },
    saveExpense: (e) => mutate((d) => upsert<Expense>(d.expenses, e)),
    deleteExpense: (id) => mutate((d) => void (d.expenses = d.expenses.filter((e) => e.id !== id))),
    saveBank: (b) => mutate((d) => upsert<Bank>(d.banks, b)),
    deleteBank: (id) =>
      mutate((d) => {
        d.banks = d.banks.filter((b) => b.id !== id)
        d.expenses.forEach((e) => { if (e.bank_id === id) e.bank_id = null })
      }),
    saveCategory: (c) => mutate((d) => upsert<Category>(d.categories, c)),
    deleteCategory: (id) =>
      mutate((d) => {
        d.categories = d.categories.filter((c) => c.id !== id)
        d.expenses.forEach((e) => { if (e.category_id === id) e.category_id = null })
        d.budgets.forEach((b) => { if (b.category_id === id) b.category_id = null })
      }),
    saveBudget: (b) => mutate((d) => upsert<Budget>(d.budgets, b)),
    deleteBudget: (id) => mutate((d) => void (d.budgets = d.budgets.filter((b) => b.id !== id))),
    saveInvestment: (i) => mutate((d) => upsert<Investment>(d.investments, i)),
    deleteInvestment: (id) =>
      mutate((d) => {
        d.investments = d.investments.filter((i) => i.id !== id)
        d.savings.forEach((s) => { if (s.investment_id === id) s.investment_id = null })
      }),
    saveSaving: (s) => mutate((d) => upsert<SavingEntry>(d.savings, s)),
    deleteSaving: (id) => mutate((d) => void (d.savings = d.savings.filter((s) => s.id !== id))),
    saveIncome: (i) => mutate((d) => upsert<IncomeEntry>(d.income, i)),
    deleteIncome: (id) => mutate((d) => void (d.income = d.income.filter((i) => i.id !== id))),
    async copyMonth(fromId, toId) {
      const d = read()
      const ex = d.expenses.filter((e) => e.month_id === fromId)
      const sv = d.savings.filter((s) => s.month_id === fromId)
      const inc = d.income.filter((i) => i.month_id === fromId)
      ex.forEach((e) => d.expenses.push({ ...e, id: uid(), month_id: toId, paid: false }))
      sv.forEach((s) => d.savings.push({ ...s, id: uid(), month_id: toId }))
      inc.forEach((i) => d.income.push({ ...i, id: uid(), month_id: toId }))
      write(d)
      return ex.length + sv.length + inc.length
    },
  }
}
