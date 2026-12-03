import { useCallback, useEffect, useState } from 'react'
import type { Data, Repo } from './types'
import { currentKey, fromKey, monthKey } from './format'

export function useFinance(repo: Repo) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [key, setKey] = useState(currentKey())

  const reload = useCallback(async () => {
    setData(await repo.load())
  }, [repo])

  // Ejecuta una mutación y recarga; muestra el error si falla.
  const act = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T | undefined> => {
      try {
        setError(null)
        const r = await fn()
        await reload()
        return r
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Error inesperado')
        return undefined
      }
    },
    [reload],
  )

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const { year, month } = fromKey(currentKey())
        await repo.ensureMonth(year, month)
        const d = await repo.load()
        if (!cancelled) setData(d)
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Error al cargar')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [repo])

  // Devuelve el mes seleccionado, creándolo si aún no existe.
  const month = data?.months.find((m) => monthKey(m) === key)
  useEffect(() => {
    if (data && !month) {
      const { year, month: m } = fromKey(key)
      void act(() => repo.ensureMonth(year, m))
    }
  }, [data, month, key, repo, act])

  return { data, error, setError, key, setKey, month, act, repo }
}

export type Finance = ReturnType<typeof useFinance>
