import { useRef, useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { backupFileName, createBackup, parseBackup, restoreBackup } from '../lib/backup'

export function ProgressBackup() {
  const { t } = useTranslation()
  const fileInput = useRef<HTMLInputElement>(null)
  const [error, setError] = useState(false)

  const download = () => {
    const blob = new Blob([JSON.stringify(createBackup(window.localStorage), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = backupFileName()
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  const restore = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError(false)
    try {
      const backup = parseBackup(await file.text())
      if (!window.confirm(t('backup.confirm'))) return
      restoreBackup(window.localStorage, backup)
    } catch {
      setError(true)
      return
    }
    window.location.reload()
  }

  const button = 'rounded-full border border-white/15 px-3 py-1 font-semibold text-parchment transition hover:border-teal'
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label={t('backup.title')} role="group">
      <span title={t('backup.hint')}>{t('backup.title')}</span>
      <button type="button" onClick={download} className={button}>
        {t('backup.download')}
      </button>
      <button type="button" onClick={() => fileInput.current?.click()} className={button}>
        {t('backup.restore')}
      </button>
      <input ref={fileInput} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void restore(e)} data-testid="backup-file" />
      {error && (
        <span role="alert" className="text-red-300">
          {t('backup.invalid')}
        </span>
      )}
    </div>
  )
}
