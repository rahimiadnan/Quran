import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { sha256, verifyChecksums } from './check-checksums.mjs'

function setup(content, recorded) {
  const dir = mkdtempSync(join(tmpdir(), 'checksums-'))
  writeFileSync(join(dir, 'text.txt'), content)
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ files: { 'text.txt': recorded ?? sha256(join(dir, 'text.txt')) } }))
  return dir
}

test('passes when the file matches its recorded checksum', () => {
  const dir = setup('بِسْمِ')
  assert.deepEqual(verifyChecksums(join(dir, 'manifest.json'), dir), [])
})

test('fails when the file content changed', () => {
  const dir = setup('بِسْمِ', '0'.repeat(64))
  assert.match(verifyChecksums(join(dir, 'manifest.json'), dir)[0], /^changed: text\.txt/)
})

test('fails when a registered file is missing', () => {
  const dir = mkdtempSync(join(tmpdir(), 'checksums-'))
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ files: { 'gone.txt': 'x' } }))
  assert.deepEqual(verifyChecksums(join(dir, 'manifest.json'), dir), ['missing: gone.txt'])
})
