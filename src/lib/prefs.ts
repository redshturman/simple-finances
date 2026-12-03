import { useSyncExternalStore } from 'react'

const KEY = 'usePaid'
const listeners = new Set<() => void>()

const read = () => localStorage.getItem(KEY) === '1'

/** Preferencia por dispositivo: activar el seguimiento de "pagado" (desactivado por defecto). */
export function usePaidEnabled(): [boolean, (v: boolean) => void] {
  const value = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb) } },
    read,
  )
  const set = (v: boolean) => {
    localStorage.setItem(KEY, v ? '1' : '0')
    listeners.forEach((l) => l())
  }
  return [value, set]
}
