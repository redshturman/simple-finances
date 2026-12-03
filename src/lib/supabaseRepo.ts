import type { SupabaseClient } from '@supabase/supabase-js'
import type { Data, Expense, Household, Repo } from './types'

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
      const [accounts, categories, budgets, months, expenses] = await Promise.all([
        list<Data['accounts'][number]>('accounts', 'position'),
        list<Data['categories'][number]>('categories', 'name'),
        list<Data['budgets'][number]>('budgets', 'name'),
        list<Data['months'][number]>('months', 'year'),
        list<Expense>('expenses', 'created_at'),
      ])
      return {
        household,
        accounts,
        categories,
        budgets: budgets.map((b) => ({ ...b, amount: Number(b.amount) })),
        months,
        expenses: expenses.map((e) => ({ ...e, amount: Number(e.amount) })),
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
    saveAccount: (a) => upsert('accounts', a),
    deleteAccount: (id) => remove('accounts', id),
    saveCategory: (c) => upsert('categories', c),
    deleteCategory: (id) => remove('categories', id),
    saveBudget: (b) => upsert('budgets', b),
    deleteBudget: (id) => remove('budgets', id),
    async copyMonth(fromId, toId) {
      const { data, error } = await sb.from('expenses').select('*').eq('month_id', fromId)
      check(error)
      const rows = (data ?? []).map((e: Expense) => ({
        household_id: hid,
        month_id: toId,
        account_id: e.account_id,
        category_id: e.category_id,
        name: e.name,
        amount: e.amount,
        paid: false,
      }))
      if (rows.length) {
        const res = await sb.from('expenses').insert(rows)
        check(res.error)
      }
      return rows.length
    },
    async seedExample() {
      const { error } = await sb.rpc('seed_example_data', { hid })
      check(error)
    },
  }
}
