export type CategoryKind = 'gasto' | 'payback'

export interface Household {
  id: string
  name: string
  invite_code: string
}
export interface Account {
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
  account_id: string | null
  category_id: string | null
  name: string
  amount: number
  paid: boolean
}

export interface Data {
  household: Household
  accounts: Account[]
  categories: Category[]
  budgets: Budget[]
  months: MonthRow[]
  expenses: Expense[]
}

export type NewExpense = Omit<Expense, 'id'> & { id?: string }

/** Capa de datos: la implementan Supabase y el modo demo local. */
export interface Repo {
  load(): Promise<Data>
  ensureMonth(year: number, month: number): Promise<MonthRow>
  saveExpense(e: NewExpense): Promise<void>
  deleteExpense(id: string): Promise<void>
  saveAccount(a: Omit<Account, 'id'> & { id?: string }): Promise<void>
  deleteAccount(id: string): Promise<void>
  saveCategory(c: Omit<Category, 'id'> & { id?: string }): Promise<void>
  deleteCategory(id: string): Promise<void>
  saveBudget(b: Omit<Budget, 'id'> & { id?: string }): Promise<void>
  deleteBudget(id: string): Promise<void>
  copyMonth(fromId: string, toId: string): Promise<number>
  seedExample(): Promise<void>
}
