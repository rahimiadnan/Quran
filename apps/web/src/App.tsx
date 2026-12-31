import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { Layout } from './components/Layout'
import { Loading } from './components/ui'
import { useRoute } from './lib/router'
import { Ask } from './pages/Ask'
import { ClaimDetail } from './pages/ClaimDetail'
import { ClaimsWall } from './pages/ClaimsWall'
import { Discover } from './pages/Discover'
import { FormulaLab } from './pages/FormulaLab'
import { Home } from './pages/Home'
import { Kursi } from './pages/Kursi'
import { Learn } from './pages/Learn'
import { Scan } from './pages/Scan'
import { Tawafuq } from './pages/Tawafuq'
import { Timeline } from './pages/Timeline'

// The signs text (45 entries in two languages) is only loaded when the page is opened.
const Signs = lazy(() => import('./pages/Signs').then((m) => ({ default: m.Signs })))
const Cerap = lazy(() => import('./pages/Cerap').then((m) => ({ default: m.Cerap })))

function Page() {
  const { t } = useTranslation()
  const { path } = useRoute()
  switch (path[0] ?? '') {
    case '':
      return <Home />
    case 'learn':
      return <Learn step={Number(path[1] ?? 1)} />
    case 'claims':
      return <ClaimsWall />
    case 'claim':
      return <ClaimDetail key={path[1]} id={path[1] ?? ''} />
    case 'ask':
      return <Ask />
    case 'discover':
      return <Discover />
    case 'scan':
      return <Scan />
    case 'cerap':
      return (
        <Suspense fallback={<Loading />}>
          <Cerap />
        </Suspense>
      )
    case 'signs':
      return (
        <Suspense fallback={<Loading />}>
          <Signs key={path[1]} id={path[1]} />
        </Suspense>
      )
    case 'lab':
      return <FormulaLab />
    case 'kursi':
      return <Kursi />
    case 'timeline':
      return <Timeline />
    case 'tawafuq':
      return <Tawafuq />
    default:
      return <p className="text-muted">{t('common.notFound')}</p>
  }
}

export default function App() {
  return (
    <Layout>
      <Page />
    </Layout>
  )
}
