import type { SupabaseClient } from '@supabase/supabase-js'
import type { Data, Expense, Household, IncomeEntry, Repo, SavingEntry } from './types'

export async function fetchHousehold(sb: SupabaseClient): Promise<Household | null> {
  const { data, error } = await sb.from('households').select('id,name,invite_code').limit(1)
  if (error) throw error
  return (data?.[0] as Household) ?? null
}

export function supabaseRepo(sb: SupabaseClient, household: Household): Repo {
  const hid = household.id
  const check = (error: { message: string } | null) => {
    if (error) throw new Error(error.message)
  }
  const upsert = async (table: string, row: Record<string, unknown>) => {
    const { error } = await sb.from(table).upsert({ ...row, household_id: hid })
    check(error)
  }
  const remove = async (table: string, id: string) => {
    const { error } = await sb.from(table).delete().eq('id', id)
    check(error)
  }
  const list = async <T,>(table: string, order: string): Promise<T[]> => {
    const { data, error } = await sb.from(table).select('*').eq('household_id', hid).order(order)
    check(error)
    return (data ?? []) as T[]
  }

  return {
    async load(): Promise<Data> {
      const [banks, categories, budgets, months, expenses, investments, savings, income] = await Promise.all([
        list<Data['banks'][number]>('banks', 'position'),
        list<Data['categories'][number]>('categories', 'name'),
        list<Data['budgets'][number]>('budgets', 'name'),
        list<Data['months'][number]>('months', 'year'),
        list<Expense>('expenses', 'created_at'),
        list<Data['investments'][number]>('investments', 'name'),
        list<SavingEntry>('savings_entries', 'created_at'),
        list<IncomeEntry>('income_entries', 'created_at'),
      ])
      return {
        household,
        banks,
        categories,
        budgets: budgets.map((b) => ({ ...b, amount: Number(b.amount) })),
        months,
        expenses: expenses.map((e) => ({ ...e, amount: Number(e.amount) })),
        investments,
        savings: savings.map((s) => ({ ...s, amount: Number(s.amount) })),
        income: income.map((i) => ({ ...i, amount: Number(i.amount) })),
      }
    },
    async ensureMonth(year, month) {
      const { data, error } = await sb
        .from('months')
        .upsert({ household_id: hid, year, month }, { onConflict: 'household_id,year,month' })
        .select('id,year,month')
        .single()
      check(error)
      return data as Data['months'][number]
    },
    saveExpense: (e) => upsert('expenses', e),
    deleteExpense: (id) => remove('expenses', id),
    saveBank: (b) => upsert('banks', b),
    deleteBank: (id) => remove('banks', id),
    saveCategory: (c) => upsert('categories', c),
    deleteCategory: (id) => remove('categories', id),
    saveBudget: (b) => upsert('budgets', b),
    deleteBudget: (id) => remove('budgets', id),
    saveInvestment: (i) => upsert('investments', i),
    deleteInvestment: (id) => remove('investments', id),
    saveSaving: (s) => upsert('savings_entries', s),
    deleteSaving: (id) => remove('savings_entries', id),
    saveIncome: (i) => upsert('income_entries', i),
    deleteIncome: (id) => remove('income_entries', id),
    async copyMonth(fromId, toId) {
      const [ex, sv, inc] = await Promise.all([
        sb.from('expenses').select('*').eq('month_id', fromId),
        sb.from('savings_entries').select('*').eq('month_id', fromId),
        sb.from('income_entries').select('*').eq('month_id', fromId),
      ])
      check(ex.error)
      check(sv.error)
      check(inc.error)
      const income = (inc.data ?? []).map((i: IncomeEntry) => ({
        household_id: hid, month_id: toId, name: i.name, amount: i.amount,
      }))
      const expenses = (ex.data ?? []).map((e: Expense) => ({
        household_id: hid, month_id: toId, bank_id: e.bank_id, category_id: e.category_id,
        name: e.name, amount: e.amount, paid: false,
      }))
      const savings = (sv.data ?? []).map((s: SavingEntry) => ({
        household_id: hid, month_id: toId, kind: s.kind, investment_id: s.investment_id, amount: s.amount,
      }))
      if (expenses.length) check((await sb.from('expenses').insert(expenses)).error)
      if (savings.length) check((await sb.from('savings_entries').insert(savings)).error)
      if (income.length) check((await sb.from('income_entries').insert(income)).error)
      return expenses.length + savings.length + income.length
    },
  }
}
