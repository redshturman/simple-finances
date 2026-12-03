import { useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isConfigured, supabase } from './lib/supabase'
import { localRepo } from './lib/localRepo'
import { fetchHousehold, supabaseRepo } from './lib/supabaseRepo'
import type { Household } from './lib/types'
import Shell from './components/Shell'
import { AuthScreen, Onboarding } from './pages/Auth'
import { useI18n } from './lib/i18n'

function Loading() {
  const { t } = useI18n()
  return <div className="grid min-h-screen place-items-center text-slate-500">{t('common.loading')}</div>
}

function DemoApp() {
  const repo = useMemo(() => localRepo(), [])
  return <Shell repo={repo} demo />
}

function HouseholdGate({ session }: { session: Session }) {
  const [household, setHousehold] = useState<Household | null | undefined>(undefined)
  const sb = supabase!

  const refresh = () => fetchHousehold(sb).then(setHousehold).catch(() => setHousehold(null))
  useEffect(() => {
    void refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.user.id])

  const repo = useMemo(() => (household ? supabaseRepo(sb, household) : null), [sb, household])

  if (household === undefined) return <Loading />
  if (!repo) return <Onboarding onDone={refresh} />
  return <Shell repo={repo} onSignOut={() => void sb.auth.signOut()} email={session.user.email} />
}

function SupabaseApp() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => {
    const sb = supabase!
    void sb.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return <Loading />
  if (!session) return <AuthScreen />
  return <HouseholdGate session={session} />
}

export default function App() {
  return isConfigured ? <SupabaseApp /> : <DemoApp />
}
