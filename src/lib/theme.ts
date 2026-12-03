import { useSyncExternalStore } from 'react'

export type ThemeMode = 'light' | 'dark' | 'system'

const KEY = 'theme'
const listeners = new Set<() => void>()
const mql = window.matchMedia('(prefers-color-scheme: dark)')

const readMode = (): ThemeMode => {
  const v = localStorage.getItem(KEY)
  return v === 'light' || v === 'dark' ? v : 'system'
}
const isDark = (mode: ThemeMode) => (mode === 'system' ? mql.matches : mode === 'dark')

export function applyTheme() {
  const dark = isDark(readMode())
  const root = document.documentElement
  root.classList.toggle('dark', dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f172a' : '#10b981')
  listeners.forEach((l) => l())
}

mql.addEventListener('change', applyTheme)

const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb) } }
const snapshot = () => `${readMode()}|${isDark(readMode())}`

export function useTheme() {
  const [mode, dark] = useSyncExternalStore(subscribe, snapshot).split('|')
  return {
    mode: mode as ThemeMode,
    dark: dark === 'true',
    setMode: (m: ThemeMode) => {
      if (m === 'system') localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, m)
      applyTheme()
    },
  }
}
