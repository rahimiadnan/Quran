import { useCallback, useState } from 'react'

/** Reads JSON from localStorage; falls back when missing, unparsable or unavailable (private mode). */
export function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

/** State that survives reloads, kept on this device only. */
export function useStored<T>(key: string, fallback: T): [T, (next: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => readStored(key, fallback))
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const v = typeof next === 'function' ? (next as (p: T) => T)(prev) : next
        try {
          window.localStorage.setItem(key, JSON.stringify(v))
        } catch {
          // Storage full or blocked: keep the in-memory value.
        }
        return v
      })
    },
    [key],
  )
  return [value, set]
}

/** Local calendar day number (days since 1970-01-01 in the user's time zone). */
export function localDay(d = new Date()): number {
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000)
}
