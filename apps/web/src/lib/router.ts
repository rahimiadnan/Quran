import { useMemo, useSyncExternalStore } from 'react'

export interface Route {
  path: string[]
  query: URLSearchParams
}

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export function parseHash(hash: string): Route {
  const [p = '', q = ''] = hash.replace(/^#\/?/, '').split('?')
  return { path: p ? p.split('/').map(decodeURIComponent) : [], query: new URLSearchParams(q) }
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => '')
  return useMemo(() => parseHash(hash), [hash])
}

export function href(path: string, query?: Record<string, string>): string {
  const q = query && Object.keys(query).length ? `?${new URLSearchParams(query)}` : ''
  return `#/${path}${q}`
}

export function navigate(path: string, query?: Record<string, string>) {
  window.location.hash = href(path, query)
}

/** Updates the query of the current route without adding a history entry. */
export function replaceQuery(path: string, query: Record<string, string>) {
  window.history.replaceState(null, '', href(path, query))
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}
