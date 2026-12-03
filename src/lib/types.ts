export type CategoryKind = 'gasto' | 'reembolso'
export type SavingKind = 'ahorro' | 'inversion'
export type InvestmentType = 'etf' | 'fondo' | 'acciones' | 'cripto' | 'otro'

export interface Household {
  id: string
  name: string
  invite_code: string
}
export interface Bank {
  id: string
  name: string
  color: string
  position: number
}
export interface Category {
  id: string
  name: string
  color: string
  kind: CategoryKind
}
export interface Budget {
  id: string
  name: string
  amount: number
  category_id: string | null
}
export interface MonthRow {
  id: string
  year: number
  month: number
}
export interface Expense {
  id: string
  month_id: string
  bank_id: string | null
  category_id: string | null
  name: string
  amount: number
  paid: boolean
}
export interface Investment {
  id: string
  name: string
  type: InvestmentType
}
export interface SavingEntry {
  id: string
  month_id: string
  kind: SavingKind
  investment_id: string | null
  amount: number
}

export interface IncomeEntry {
  id: string
  month_id: string
  name: string
  amount: number
}

export interface Data {
  household: Household
  banks: Bank[]
  categories: Category[]
  budgets: Budget[]
  months: MonthRow[]
  expenses: Expense[]
  investments: Investment[]
  savings: SavingEntry[]
  income: IncomeEntry[]
}

type New<T extends { id: string }> = Omit<T, 'id'> & { id?: string }

/** Capa de datos: la implementan Supabase y el modo demo local. */
export interface Repo {
  load(): Promise<Data>
  ensureMonth(year: number, month: number): Promise<MonthRow>
  saveExpense(e: New<Expense>): Promise<void>
  deleteExpense(id: string): Promise<void>
  saveBank(b: New<Bank>): Promise<void>
  deleteBank(id: string): Promise<void>
  saveCategory(c: New<Category>): Promise<void>
  deleteCategory(id: string): Promise<void>
  saveBudget(b: New<Budget>): Promise<void>
  deleteBudget(id: string): Promise<void>
  saveInvestment(i: New<Investment>): Promise<void>
  deleteInvestment(id: string): Promise<void>
  saveSaving(s: New<SavingEntry>): Promise<void>
  deleteSaving(id: string): Promise<void>
  saveIncome(i: New<IncomeEntry>): Promise<void>
  deleteIncome(id: string): Promise<void>
  copyMonth(fromId: string, toId: string): Promise<number>
}
