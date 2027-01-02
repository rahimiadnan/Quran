export const BACKUP_APP = 'quran-pattern-explorer'
export const BACKUP_VERSION = 1
const MAX_BACKUP_BYTES = 2_000_000

/** Every localStorage key holding personal progress or preferences. Add new keys here. */
export const BACKUP_KEYS = [
  'lang',
  'badge:explorer',
  'hafazan.settings',
  'hafazan.progress',
  'hafazan.pattern',
  'hafazan.mode',
  'kosa.cards',
  'kosa.daily',
  'kosa.newPerDay',
] as const

// Plain strings, not JSON; every other key is written by useStored as JSON.
const RAW_KEYS: ReadonlySet<string> = new Set(['lang', 'badge:explorer'])

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export interface Backup {
  app: typeof BACKUP_APP
  version: typeof BACKUP_VERSION
  exportedAt: string
  data: Record<string, string>
}

export function createBackup(store: KeyValueStore, now = new Date()): Backup {
  const data: Record<string, string> = {}
  for (const key of BACKUP_KEYS) {
    const value = store.getItem(key)
    if (value !== null) data[key] = value
  }
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), data }
}

export function backupFileName(now = new Date()): string {
  return `quran-explorer-progress-${now.toISOString().slice(0, 10)}.json`
}

export class BackupError extends Error {}

/** Validates a backup file's text; throws BackupError for anything that is not a backup from this app. */
export function parseBackup(text: string): Backup {
  if (text.length > MAX_BACKUP_BYTES) throw new BackupError('too large')
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new BackupError('not JSON')
  }
  if (typeof parsed !== 'object' || parsed === null) throw new BackupError('not an object')
  const b = parsed as Record<string, unknown>
  if (b.app !== BACKUP_APP || b.version !== BACKUP_VERSION) throw new BackupError('wrong app or version')
  if (typeof b.data !== 'object' || b.data === null || Array.isArray(b.data)) throw new BackupError('missing data')
  const data: Record<string, string> = {}
  for (const key of BACKUP_KEYS) {
    const value = (b.data as Record<string, unknown>)[key]
    if (value === undefined) continue
    if (typeof value !== 'string') throw new BackupError(`bad value for ${key}`)
    if (!RAW_KEYS.has(key)) {
      try {
        JSON.parse(value)
      } catch {
        throw new BackupError(`bad value for ${key}`)
      }
    }
    data[key] = value
  }
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: typeof b.exportedAt === 'string' ? b.exportedAt : '', data }
}

/** Replaces this device's progress with the backup's. Unknown keys in the file are ignored. */
export function restoreBackup(store: KeyValueStore, backup: Backup): void {
  for (const key of BACKUP_KEYS) {
    const value = backup.data[key]
    if (value === undefined) store.removeItem(key)
    else store.setItem(key, value)
  }
}
