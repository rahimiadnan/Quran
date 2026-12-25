import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

// Returns a list of problems; an empty list means every registered file matches its checksum.
export function verifyChecksums(manifestPath, root = ROOT) {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const problems = []
  for (const [rel, expected] of Object.entries(manifest.files ?? {})) {
    const abs = resolve(root, rel)
    if (!existsSync(abs)) {
      problems.push(`missing: ${rel}`)
      continue
    }
    const actual = sha256(abs)
    if (actual !== expected) problems.push(`changed: ${rel} (expected ${expected}, got ${actual})`)
  }
  return problems
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const manifestPath = resolve(ROOT, 'data/checksums.json')
  if (process.argv.includes('--record')) {
    // Only for intentional rebuilds of data/build: re-registers every built JSON file.
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
    manifest.files = Object.fromEntries(
      readdirSync(resolve(ROOT, 'data/build'))
        .filter((f) => f.endsWith('.json'))
        .sort()
        .map((f) => [`data/build/${f}`, sha256(resolve(ROOT, 'data/build', f))]),
    )
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n')
    console.log(`Recorded ${Object.keys(manifest.files).length} file(s).`)
    process.exit(0)
  }
  const problems = verifyChecksums(manifestPath)
  const count = Object.keys(JSON.parse(readFileSync(manifestPath, 'utf8')).files ?? {}).length
  if (problems.length) {
    console.error('Data integrity check FAILED:\n' + problems.map((p) => '  - ' + p).join('\n'))
    process.exit(1)
  }
  console.log(`Data integrity check passed (${count} file(s) registered).`)
}
