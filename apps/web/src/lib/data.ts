import { useEffect, useState } from 'react'
import claimsFile from '../../../../data/claims.json'
import controlPairsFile from '../../../../data/control_pairs.json'
import { corpusFromBuild, type BuildFiles, type Claim, type ControlPair, type Corpus } from '../engine'

export const CLAIMS = (claimsFile as unknown as { claims: Claim[] }).claims
export const CONTROL_PAIRS = (controlPairsFile as unknown as { pairs: ControlPair[] }).pairs

const cache = new Map<string, Promise<unknown>>()

export function fetchData<T>(name: string): Promise<T> {
  if (!cache.has(name)) {
    const url = `${import.meta.env.BASE_URL}data/${name}.json`
    const p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${url}: ${r.status}`)
      return r.json()
    })
    p.catch(() => cache.delete(name))
    cache.set(name, p)
  }
  return cache.get(name) as Promise<T>
}

let corpusPromise: Promise<Corpus> | undefined

export function loadCorpus(): Promise<Corpus> {
  corpusPromise ??= Promise.all([
    fetchData<BuildFiles['surah']>('surah'),
    fetchData<BuildFiles['ayah']>('ayah'),
    fetchData<BuildFiles['word']>('word'),
    fetchData<{ layoutPages: number }>('meta'),
  ])
    .then(([surah, ayah, word, meta]) => corpusFromBuild({ surah, ayah, word, layoutPages: meta.layoutPages }))
    .catch((e) => {
      corpusPromise = undefined
      throw e
    })
  return corpusPromise
}

export type Loadable<T> = { status: 'loading' } | { status: 'error'; error: string } | { status: 'ready'; data: T }

export function useLoad<T>(load: () => Promise<T>, key: string): Loadable<T> {
  const [state, setState] = useState<{ key: string; value: Loadable<T> }>({ key, value: { status: 'loading' } })
  useEffect(() => {
    let alive = true
    load().then(
      (data) => alive && setState({ key, value: { status: 'ready', data } }),
      (e: unknown) => alive && setState({ key, value: { status: 'error', error: String(e) } }),
    )
    return () => {
      alive = false
    }
  }, [key, load])
  return state.key === key ? state.value : { status: 'loading' }
}

export const useCorpus = () => useLoad(loadCorpus, 'corpus')

export interface TranslationFile {
  translator: string
  version?: string
  columns: string[]
  rows: [number, number, string, string | null][]
}

export function loadTranslation(lang: 'ms' | 'en'): Promise<Map<string, string>> {
  return fetchData<TranslationFile>(`translation_${lang}`).then((t) => new Map(t.rows.map((r) => [`${r[0]}:${r[1]}`, r[2]])))
}
