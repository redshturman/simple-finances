import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

export type Lang = 'es' | 'en'

const es = {
  'nav.invest': 'Resumen', 'st.title': 'Resumen y estadísticas', 'st.all': 'Todo', 'st.year': 'Año', 'st.month': 'Mes', 'st.range': 'Rango', 'st.from': 'Desde', 'st.to': 'Hasta', 'st.months': 'meses con datos: {n}', 'st.income': 'Ingresos', 'st.gross': 'Gastos (bruto)', 'st.refunds': 'Reembolsos', 'st.net': 'Gasto neto', 'st.saved': 'Ahorro', 'st.invested': 'Inversión', 'st.remaining': 'Lo que queda', 'st.total': 'Total', 'st.avg': 'Media / mes', 'st.byCat': 'Gasto por categoría', 'st.byBank': 'Gasto por banco', 'st.byInv': 'Reparto por inversión', 'st.invYear': 'Inversión por año', 'st.perMonth': 'Detalle por mes', 'st.cumul': 'Acumulado de ahorro e inversión', 'st.evo': 'Ingresos, gasto y lo que queda', 'st.share': '%', 'st.none': 'Sin asignar', 'st.noRange': 'No hay meses en este periodo',
  'nav.month': 'Mes', 'nav.history': 'Historial', 'nav.charts': 'Gráficos', 'nav.settings': 'Ajustes',
  'common.cancel': 'Cancelar', 'common.save': 'Guardar', 'common.add': 'Añadir', 'common.delete': 'Eliminar',
  'common.edit': 'Editar', 'common.loading': 'Cargando…', 'common.signOut': 'Salir', 'common.light': 'Claro',
  'common.dark': 'Oscuro', 'common.theme': 'Cambiar tema', 'common.yes': 'Sí', 'common.no': 'No',
  'common.color': 'Color', 'common.type': 'Tipo', 'common.noData': 'Sin datos todavía', 'common.error': 'Error inesperado',
  'common.noBank': 'Sin banco', 'common.noCategory': 'Sin categoría', 'common.unspecified': 'Sin especificar',
  'app.name': 'Finanzas',
  'demo.banner': 'Modo demo: los datos solo se guardan en este navegador. Configura Supabase (ver README) para compartirlos entre dispositivos.',
  'auth.title': 'Finanzas del hogar', 'auth.email': 'Correo electrónico', 'auth.password': 'Contraseña (mín. 6)',
  'auth.login': 'Entrar', 'auth.signup': 'Crear cuenta', 'auth.first': '¿Primera vez? Crea tu cuenta',
  'auth.have': 'Ya tengo cuenta', 'auth.created': 'Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.',
  'onb.title': 'Configura tu hogar', 'onb.createHint': 'Crea un hogar nuevo (tú serás el primer miembro):',
  'onb.default': 'Nuestro hogar', 'onb.create': 'Crear hogar', 'onb.joinHint': '…o únete con el código de invitación de tu pareja:',
  'onb.code': 'Código', 'onb.join': 'Unirme',
  'month.total': 'Total del mes', 'month.expenses': 'Gastos', 'month.refunds': 'Reembolsos', 'month.pending': 'Pendiente de pagar',
  'month.new': 'Nuevo gasto', 'month.add': '+ Añadir gasto', 'month.none': 'Sin gastos',
  'month.paid': 'Pagado: {name}', 'month.noBankCard': 'Sin banco', 'month.prev': 'Mes anterior', 'month.next': 'Mes siguiente',
  'month.confirmDel': '¿Eliminar "{name}"?',
  'empty.title': 'Empieza configurando tus bancos',
  'empty.text': 'Añade tus bancos y categorías en Ajustes; después podrás apuntar los gastos de cada mes.',
  'empty.go': 'Ir a Ajustes',
  'dlg.editExpense': 'Editar gasto', 'dlg.newExpense': 'Nuevo gasto', 'dlg.concept': 'Concepto (p. ej. Netflix)', 'dlg.amount': 'Importe (€)',
  'sav.title': 'Ahorro e inversión', 'sav.saving': 'Ahorro', 'sav.investment': 'Inversión', 'sav.saved': 'Ahorrado', 'sav.invested': 'Invertido',
  'sav.add': '+ Apuntar aportación', 'sav.new': 'Nueva aportación', 'sav.kind': 'Tipo', 'sav.which': 'Inversión',
  'sav.none': 'Aún no has apuntado aportaciones este mes', 'sav.noInv': 'Crea tus inversiones en Ajustes para elegir en cuál aportas',
  'dlg.suggestions': 'Sugerencias del historial', 'inc.title': 'Ingresos', 'inc.add': '+ Añadir ingreso', 'inc.new': 'Nuevo ingreso', 'inc.edit': 'Editar ingreso', 'inc.name': 'Origen (p. ej. Nómina)',
  'inc.none': 'Aún no has apuntado ingresos este mes', 'inc.total': 'Ingresos',
  'month.spent': 'Gastado', 'month.remaining': 'Lo que queda', 'month.formula': 'Lo que queda = ingresos − gastado (gastos − reembolsos) − ahorro − inversión',
  'chart.incVsSpend': 'Ingresos vs gasto vs lo que queda', 'chart.income': 'Ingresos', 'chart.remaining': 'Lo que queda', 'chart.spent': 'Gastado',
  'csv.income': 'Ingreso', 'csv.remaining': 'Lo que queda',
  'hist.title': 'Historial', 'hist.csv': 'Exportar CSV', 'hist.copy': 'Copiar {from} a {to}', 'copy.pick': 'Copiar otro mes…', 'copy.pickTitle': 'Copiar mes a {to}', 'copy.pickHint': 'Elige el mes de origen. Los gastos se copian como no pagados.', 'copy.items': '{n} apuntes', 'hist.open': 'Abrir {month}',
  'hist.summary': '{n} gastos · pendiente {pending} · reembolsos {refunds}', 'hist.summaryNoPaid': '{n} gastos · reembolsos {refunds}', 'hist.sav': 'Ahorro {s} · Inversión {i}',
  'copy.confirm': '{to} ya tiene datos. ¿Añadir también los de {from}?',
  'chart.cat': 'Gasto por categoría', 'chart.budget': 'Presupuesto vs real', 'chart.evo': 'Evolución mensual',
  'chart.budgetS': 'Presupuesto', 'chart.real': 'Real', 'chart.expenses': 'Gastos', 'chart.net': 'Neto',
  'chart.savEvo': 'Ahorro vs inversión por mes', 'chart.perInv': 'Inversión por producto (mes)',
  'set.title': 'Ajustes', 'set.language': 'Idioma', 'set.theme': 'Tema', 'set.themeSystem': 'Sistema', 'set.paid': 'Seguimiento de pagado', 'set.paidHint': 'Muestra el check de pagado y el total pendiente de pagar. Se guarda en este dispositivo.', 'set.paidOn': 'Activar seguimiento de pagado', 'set.household': 'Hogar compartido', 'set.demoMode': 'Modo demo (sin Supabase).',
  'set.session': 'Sesión: {email}.', 'set.inviteHint': 'Pasa este código a tu pareja para que se una desde “Unirme”:',
  'set.banks': 'Bancos', 'set.newBank': 'Nuevo banco', 'set.noBanks': 'Aún no hay bancos.',
  'set.categories': 'Categorías', 'set.newCat': 'Nueva categoría', 'set.noCats': 'Aún no hay categorías.',
  'set.kindExpense': 'Gasto', 'set.kindRefund': 'Reembolso', 'set.refundHint': '“Reembolso” = dinero que te devuelven; resta del total del mes.',
  'set.budgets': 'Presupuestos fijos', 'set.newBudget': 'Nuevo presupuesto', 'set.noBudgets': 'Aún no hay presupuestos.',
  'set.budgetHint': 'El gasto real de cada presupuesto es la suma de los gastos del mes en su categoría.',
  'set.investments': 'Inversiones', 'set.newInv': 'Nueva inversión (p. ej. S&P 500)', 'set.noInvs': 'Aún no hay inversiones.',
  'set.data': 'Datos', 'set.csvAll': 'Exportar todo a CSV',
  'set.confirmDel': '¿Eliminar {what}? Los gastos o aportaciones asociados se conservan sin ella.',
  'inv.etf': 'ETF', 'inv.fondo': 'Fondo', 'inv.acciones': 'Acciones', 'inv.cripto': 'Cripto', 'inv.otro': 'Otro',
  'csv.month': 'Mes', 'csv.type': 'Tipo', 'csv.bank': 'Banco', 'csv.category': 'Categoría', 'csv.concept': 'Concepto',
  'csv.amount': 'Importe', 'csv.paid': 'Pagado', 'csv.expense': 'Gasto', 'csv.saving': 'Ahorro', 'csv.investment': 'Inversión',
} as const

export type Key = keyof typeof es

const en: Record<Key, string> = {
  'nav.invest': 'Summary', 'st.title': 'Summary & statistics', 'st.all': 'All time', 'st.year': 'Year', 'st.month': 'Month', 'st.range': 'Range', 'st.from': 'From', 'st.to': 'To', 'st.months': 'months with data: {n}', 'st.income': 'Income', 'st.gross': 'Expenses (gross)', 'st.refunds': 'Refunds', 'st.net': 'Net spending', 'st.saved': 'Savings', 'st.invested': 'Investment', 'st.remaining': 'Remaining', 'st.total': 'Total', 'st.avg': 'Avg / month', 'st.byCat': 'Spending by category', 'st.byBank': 'Spending by bank', 'st.byInv': 'Split by investment', 'st.invYear': 'Investment per year', 'st.perMonth': 'Monthly detail', 'st.cumul': 'Cumulative savings & investment', 'st.evo': 'Income, spending and remaining', 'st.share': '%', 'st.none': 'Unassigned', 'st.noRange': 'No months in this period',
  'nav.month': 'Month', 'nav.history': 'History', 'nav.charts': 'Charts', 'nav.settings': 'Settings',
  'common.cancel': 'Cancel', 'common.save': 'Save', 'common.add': 'Add', 'common.delete': 'Delete',
  'common.edit': 'Edit', 'common.loading': 'Loading…', 'common.signOut': 'Sign out', 'common.light': 'Light',
  'common.dark': 'Dark', 'common.theme': 'Toggle theme', 'common.yes': 'Yes', 'common.no': 'No',
  'common.color': 'Color', 'common.type': 'Type', 'common.noData': 'No data yet', 'common.error': 'Unexpected error',
  'common.noBank': 'No bank', 'common.noCategory': 'No category', 'common.unspecified': 'Unspecified',
  'app.name': 'Finances',
  'demo.banner': 'Demo mode: data is only stored in this browser. Configure Supabase (see README) to share it across devices.',
  'auth.title': 'Household finances', 'auth.email': 'Email', 'auth.password': 'Password (min. 6)',
  'auth.login': 'Sign in', 'auth.signup': 'Create account', 'auth.first': 'First time? Create your account',
  'auth.have': 'I already have an account', 'auth.created': 'Account created. Check your email to confirm it, then sign in.',
  'onb.title': 'Set up your household', 'onb.createHint': 'Create a new household (you will be its first member):',
  'onb.default': 'Our household', 'onb.create': 'Create household', 'onb.joinHint': '…or join with your partner’s invite code:',
  'onb.code': 'Code', 'onb.join': 'Join',
  'month.total': 'Month total', 'month.expenses': 'Expenses', 'month.refunds': 'Refunds', 'month.pending': 'Left to pay',
  'month.new': 'New expense', 'month.add': '+ Add expense', 'month.none': 'No expenses',
  'month.paid': 'Paid: {name}', 'month.noBankCard': 'No bank', 'month.prev': 'Previous month', 'month.next': 'Next month',
  'month.confirmDel': 'Delete "{name}"?',
  'empty.title': 'Start by setting up your banks',
  'empty.text': 'Add your banks and categories in Settings; then you can record each month’s expenses.',
  'empty.go': 'Go to Settings',
  'dlg.editExpense': 'Edit expense', 'dlg.newExpense': 'New expense', 'dlg.concept': 'Description (e.g. Netflix)', 'dlg.amount': 'Amount (€)',
  'sav.title': 'Savings & investments', 'sav.saving': 'Savings', 'sav.investment': 'Investment', 'sav.saved': 'Saved', 'sav.invested': 'Invested',
  'sav.add': '+ Record contribution', 'sav.new': 'New contribution', 'sav.kind': 'Type', 'sav.which': 'Investment',
  'sav.none': 'No contributions recorded this month', 'sav.noInv': 'Create your investments in Settings to pick where you contribute',
  'dlg.suggestions': 'Suggestions from history', 'inc.title': 'Income', 'inc.add': '+ Add income', 'inc.new': 'New income', 'inc.edit': 'Edit income', 'inc.name': 'Source (e.g. Salary)',
  'inc.none': 'No income recorded this month', 'inc.total': 'Income',
  'month.spent': 'Spent', 'month.remaining': 'Remaining', 'month.formula': 'Remaining = income − spent (expenses − refunds) − savings − investment',
  'chart.incVsSpend': 'Income vs spending vs remaining', 'chart.income': 'Income', 'chart.remaining': 'Remaining', 'chart.spent': 'Spent',
  'csv.income': 'Income', 'csv.remaining': 'Remaining',
  'hist.title': 'History', 'hist.csv': 'Export CSV', 'hist.copy': 'Copy {from} to {to}', 'copy.pick': 'Copy another month…', 'copy.pickTitle': 'Copy a month into {to}', 'copy.pickHint': 'Choose the source month. Expenses are copied as unpaid.', 'copy.items': '{n} entries', 'hist.open': 'Open {month}',
  'hist.summary': '{n} expenses · left to pay {pending} · refunds {refunds}', 'hist.summaryNoPaid': '{n} expenses · refunds {refunds}', 'hist.sav': 'Savings {s} · Investment {i}',
  'copy.confirm': '{to} already has data. Also add the entries from {from}?',
  'chart.cat': 'Spending by category', 'chart.budget': 'Budget vs actual', 'chart.evo': 'Monthly evolution',
  'chart.budgetS': 'Budget', 'chart.real': 'Actual', 'chart.expenses': 'Expenses', 'chart.net': 'Net',
  'chart.savEvo': 'Savings vs investment per month', 'chart.perInv': 'Investment by product (month)',
  'set.title': 'Settings', 'set.language': 'Language', 'set.theme': 'Theme', 'set.themeSystem': 'System', 'set.paid': 'Paid tracking', 'set.paidHint': 'Shows the paid checkbox and the amount left to pay. Stored on this device.', 'set.paidOn': 'Enable paid tracking', 'set.household': 'Shared household', 'set.demoMode': 'Demo mode (no Supabase).',
  'set.session': 'Signed in as {email}.', 'set.inviteHint': 'Give this code to your partner so they can join with “Join”:',
  'set.banks': 'Banks', 'set.newBank': 'New bank', 'set.noBanks': 'No banks yet.',
  'set.categories': 'Categories', 'set.newCat': 'New category', 'set.noCats': 'No categories yet.',
  'set.kindExpense': 'Expense', 'set.kindRefund': 'Refund', 'set.refundHint': '“Refund” = money paid back to you; it is subtracted from the month total.',
  'set.budgets': 'Fixed budgets', 'set.newBudget': 'New budget', 'set.noBudgets': 'No budgets yet.',
  'set.budgetHint': 'Each budget’s actual spending is the sum of the month’s expenses in its category.',
  'set.investments': 'Investments', 'set.newInv': 'New investment (e.g. S&P 500)', 'set.noInvs': 'No investments yet.',
  'set.data': 'Data', 'set.csvAll': 'Export everything to CSV',
  'set.confirmDel': 'Delete {what}? Related expenses or contributions are kept without it.',
  'inv.etf': 'ETF', 'inv.fondo': 'Fund', 'inv.acciones': 'Stocks', 'inv.cripto': 'Crypto', 'inv.otro': 'Other',
  'csv.month': 'Month', 'csv.type': 'Type', 'csv.bank': 'Bank', 'csv.category': 'Category', 'csv.concept': 'Description',
  'csv.amount': 'Amount', 'csv.paid': 'Paid', 'csv.expense': 'Expense', 'csv.saving': 'Savings', 'csv.investment': 'Investment',
}

const DICTS: Record<Lang, Record<Key, string>> = { es, en }

const MESES: Record<Lang, string[]> = {
  es: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
}

type YM = { year: number; month: number }

function build(lang: Lang) {
  const nf = new Intl.NumberFormat(lang === 'es' ? 'es-ES' : 'en-GB', { style: 'currency', currency: 'EUR' })
  const pf = new Intl.NumberFormat(lang === 'es' ? 'es-ES' : 'en-GB', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 })
  return {
    lang,
    percent: (n: number) => pf.format(n),
    t: (key: Key, vars?: Record<string, string | number>) =>
      DICTS[lang][key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars?.[k] ?? '')),
    money: (n: number) => nf.format(n),
    monthLabel: (m: YM) => `${MESES[lang][m.month - 1]} ${String(m.year).slice(-2)}`,
    monthShort: (m: YM) => `${MESES[lang][m.month - 1].slice(0, 3)} ${String(m.year).slice(-2)}`,
  }
}

export type Money = ReturnType<typeof build> & { setLang: (l: Lang) => void }

const Ctx = createContext<Money | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('lang') === 'en' ? 'en' : 'es'))
  const value = useMemo<Money>(
    () => ({
      ...build(lang),
      setLang: (l) => {
        localStorage.setItem('lang', l)
        document.documentElement.lang = l
        setLangState(l)
      },
    }),
    [lang],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useI18n(): Money {
  const v = useContext(Ctx)
  if (!v) throw new Error('I18nProvider missing')
  return v
}
