import type { Account, Budget, Category, Data, Expense, MonthRow, Repo } from './types'

// Modo demo: datos guardados en localStorage (solo este navegador).
const KEY = 'finanzas-demo-v1'
const uid = () => crypto.randomUUID()

function defaults(): Data {
  const cat = (name: string, color: string, kind: Category['kind'] = 'gasto'): Category => ({
    id: uid(), name, color, kind,
  })
  const categories = [
    cat('Suscripciones', '#8b5cf6'), cat('Vivienda', '#f59e0b'), cat('Coche', '#ef4444'),
    cat('Comida', '#22c55e'), cat('Ahorro / Inversión', '#0ea5e9'), cat('Glovo', '#f97316'),
    cat('Deudas', '#64748b'), cat('Paybacks', '#14b8a6', 'payback'),
  ]
  const acc = (name: string, color: string, position: number): Account => ({ id: uid(), name, color, position })
  const accounts = [
    acc('Triodos', '#10b981', 0), acc('Personal BBVA', '#3b82f6', 1),
    acc('Gastos conjuntos BBVA', '#f59e0b', 2), acc('Paybacks', '#14b8a6', 3),
    acc('Ahorro / Inversión', '#6366f1', 4),
  ]
  const byName = (n: string) => categories.find((c) => c.name === n)!.id
  const budgets: Budget[] = [
    { id: uid(), name: 'Casa', amount: 50, category_id: byName('Vivienda') },
    { id: uid(), name: 'Comida', amount: 160, category_id: byName('Comida') },
    { id: uid(), name: 'Glovo', amount: 110, category_id: byName('Glovo') },
  ]
  return {
    household: { id: 'demo', name: 'Hogar demo', invite_code: 'modo-demo' },
    accounts, categories, budgets, months: [], expenses: [],
  }
}

const EXAMPLE: [string, string, string, number][] = [
  ['Triodos', 'Deudas', 'Wizink', 100], ['Triodos', 'Suscripciones', 'Kinepolis', 7.4],
  ['Personal BBVA', 'Deudas', 'Préstamo', 125], ['Personal BBVA', 'Suscripciones', 'YT Premium', 29.99],
  ['Personal BBVA', 'Suscripciones', 'Copilot', 37.04], ['Personal BBVA', 'Suscripciones', 'ChatGPT', 7.99],
  ['Gastos conjuntos BBVA', 'Coche', 'Coche', 427.27], ['Gastos conjuntos BBVA', 'Coche', 'Parking', 95],
  ['Gastos conjuntos BBVA', 'Suscripciones', 'Netflix', 14.99],
  ['Gastos conjuntos BBVA', 'Suscripciones', 'Disney+', 15.99],
  ['Gastos conjuntos BBVA', 'Coche', 'Gasolina', 100],
  ['Paybacks', 'Paybacks', 'Wizink Yol', 50], ['Paybacks', 'Paybacks', 'YT+', 24.99],
  ['Ahorro / Inversión', 'Ahorro / Inversión', 'SP500', 100],
  ['Ahorro / Inversión', 'Ahorro / Inversión', 'Semiconductores', 100],
]

function read(): Data {
  const raw = localStorage.getItem(KEY)
  if (raw) return JSON.parse(raw) as Data
  const d = defaults()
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
    saveAccount: (a) => mutate((d) => upsert<Account>(d.accounts, a)),
    deleteAccount: (id) =>
      mutate((d) => {
        d.accounts = d.accounts.filter((a) => a.id !== id)
        d.expenses.forEach((e) => { if (e.account_id === id) e.account_id = null })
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
    async copyMonth(fromId, toId) {
      const d = read()
      const src = d.expenses.filter((e) => e.month_id === fromId)
      src.forEach((e) => d.expenses.push({ ...e, id: uid(), month_id: toId, paid: false }))
      write(d)
      return src.length
    },
    async seedExample() {
      const now = new Date()
      const m = await this.ensureMonth(now.getFullYear(), now.getMonth() + 1)
      const d = read()
      for (const [a, c, name, amount] of EXAMPLE) {
        d.expenses.push({
          id: uid(), month_id: m.id, name, amount, paid: false,
          account_id: d.accounts.find((x) => x.name === a)?.id ?? null,
          category_id: d.categories.find((x) => x.name === c)?.id ?? null,
        })
      }
      write(d)
    },
  }
}
