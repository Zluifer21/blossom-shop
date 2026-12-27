import { useCallback, useEffect, useState } from 'react'

export interface AsyncState<T> {
  data: T | null
  loading: boolean
  error: string | null
  reload: () => void
}

/** Runs a request when its key changes and exposes loading, error and data. Stale answers are ignored. */
export function useAsync<T>(load: () => Promise<T>, key: string): AsyncState<T> {
  const [attempt, setAttempt] = useState(0)
  const request = `${attempt}:${key}`
  const [settled, setSettled] = useState<{ request: string | null; data: T | null; error: string | null }>(
    { request: null, data: null, error: null },
  )

  useEffect(() => {
    let active = true
    load()
      .then((data) => { if (active) setSettled({ request, data, error: null }) })
      .catch((reason: unknown) => {
        const error = reason instanceof Error ? reason.message : 'Something went wrong'
        if (active) setSettled((previous) => ({ request, data: previous.data, error }))
      })
    return () => { active = false }
    // `load` is a new function on every render; the key says when to run it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request])

  // Loading is derived: it lasts until the current request has settled.
  const loading = settled.request !== request
  const reload = useCallback(() => setAttempt((value) => value + 1), [])
  return { data: settled.data, loading, error: loading ? null : settled.error, reload }
}
