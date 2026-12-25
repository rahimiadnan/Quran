// Node-only helper for tests: loads data/build and data/*.json from the repository.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { ControlPair } from './chance'
import { corpusFromBuild } from './corpus'
import type { Claim, Corpus } from './types'

const DATA = fileURLToPath(new URL('../../../../data/', import.meta.url))
const read = (path: string) => JSON.parse(readFileSync(DATA + path, 'utf8'))

let cached: Corpus | undefined

export function loadCorpus(): Corpus {
  cached ??= corpusFromBuild({
    surah: read('build/surah.json'),
    ayah: read('build/ayah.json'),
    word: read('build/word.json'),
    layout_b: read('build/layout_b.json'),
  })
  return cached
}

export function loadClaims(): Claim[] {
  return read('claims.json').claims
}

export function loadControlPairs(): ControlPair[] {
  return read('control_pairs.json').pairs
}
