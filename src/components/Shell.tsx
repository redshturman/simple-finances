import { useState } from 'react'
import { BarChart3, CalendarDays, History, LogOut, Moon, Settings, Sun } from 'lucide-react'
import type { Repo } from '../lib/types'
import { useFinance } from '../lib/useFinance'
import MonthPage from '../pages/MonthPage'
import HistoryPage from '../pages/HistoryPage'
import ChartsPage from '../pages/ChartsPage'
import SettingsPage from '../pages/SettingsPage'

type Tab = 'mes' | 'historial' | 'graficos' | 'ajustes'
const TABS: { id: Tab; label: string; icon: typeof History }[] = [
  { id: 'mes', label: 'Mes', icon: CalendarDays },
  { id: 'historial', label: 'Historial', icon: History },
  { id: 'graficos', label: 'Gráficos', icon: BarChart3 },
  { id: 'ajustes', label: 'Ajustes', icon: Settings },
]

interface Props {
  repo: Repo
  demo?: boolean
  email?: string
  onSignOut?: () => void
}

export default function Shell({ repo, demo, email, onSignOut }: Props) {
  const fin = useFinance(repo)
  const [tab, setTab] = useState<Tab>('mes')
  const [dark, setDark] = useState(document.documentElement.classList.contains('dark'))

  const toggleTheme = () => {
    const next = !dark
    document.documentElement.classList.toggle('dark', next)
    localStorage.setItem('theme', next ? 'dark' : 'light')
    setDark(next)
  }

  return (
    <div className="min-h-screen md:flex">
      <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 md:static md:w-56 md:flex-col md:gap-1 md:border-r md:border-t-0 md:p-3">
        <div className="hidden items-center gap-2 px-2 py-3 text-lg font-bold md:flex">
          <img src="/icon.svg" alt="" className="h-8 w-8 rounded-lg" /> Finanzas
        </div>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-medium md:flex-none md:flex-row md:gap-3 md:rounded-xl md:px-3 md:text-sm ${
              tab === id
                ? 'text-emerald-600 md:bg-emerald-50 dark:text-emerald-400 md:dark:bg-emerald-950'
                : 'text-slate-500'
            }`}
          >
            <Icon className="h-5 w-5" /> {label}
          </button>
        ))}
        <div className="mt-auto hidden space-y-1 md:block">
          <button onClick={toggleTheme} className="btn-ghost w-full">
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />} {dark ? 'Claro' : 'Oscuro'}
          </button>
          {onSignOut && (
            <button onClick={onSignOut} className="btn-ghost w-full">
              <LogOut className="h-4 w-4" /> Salir
            </button>
          )}
        </div>
      </nav>

      <main className="mx-auto w-full max-w-6xl flex-1 p-4 pb-24 md:p-6 md:pb-6">
        <div className="mb-3 flex items-center justify-between md:hidden">
          <span className="text-lg font-bold">Finanzas</span>
          <div className="flex gap-2">
            <button onClick={toggleTheme} className="btn-ghost px-3" aria-label="Cambiar tema">
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {onSignOut && (
              <button onClick={onSignOut} className="btn-ghost px-3" aria-label="Salir">
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
        {demo && (
          <p className="mb-3 rounded-xl bg-amber-100 px-3 py-2 text-sm text-amber-900">
            Modo demo: los datos solo se guardan en este navegador. Configura Supabase (ver README) para
            compartirlos entre dispositivos.
          </p>
        )}
        {fin.error && (
          <p className="mb-3 flex justify-between rounded-xl bg-rose-100 px-3 py-2 text-sm text-rose-800" role="alert">
            {fin.error}
            <button onClick={() => fin.setError(null)}>✕</button>
          </p>
        )}
        {!fin.data ? (
          <p className="py-20 text-center text-slate-500">Cargando…</p>
        ) : tab === 'mes' ? (
          <MonthPage fin={fin} />
        ) : tab === 'historial' ? (
          <HistoryPage fin={fin} goMonth={() => setTab('mes')} />
        ) : tab === 'graficos' ? (
          <ChartsPage fin={fin} />
        ) : (
          <SettingsPage fin={fin} email={email} demo={demo} />
        )}
      </main>
    </div>
  )
}
