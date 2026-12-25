import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { href } from '../lib/router'

/** Read-only link that reopens the current view with the same settings, plus a copy button. */
export function Permalink({ path, query }: { path: string; query?: Record<string, string> }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  const url = `${window.location.origin}${window.location.pathname}${href(path, query)}`
  return (
    <div className="flex flex-wrap gap-2">
      <label className="sr-only" htmlFor="permalink">
        {t('claim.permalink')}
      </label>
      <input id="permalink" data-testid="permalink" readOnly value={url} dir="ltr" className="min-w-0 flex-1 rounded-lg border border-white/15 bg-navy-2 px-2 py-1.5 font-mono text-xs" />
      <button
        type="button"
        onClick={() => void navigator.clipboard?.writeText(url).then(() => setCopied(true))}
        className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold hover:border-teal"
      >
        {copied ? t('claim.copied') : t('claim.copy')}
      </button>
    </div>
  )
}
