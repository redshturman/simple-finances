import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { useI18n } from '../lib/i18n'

function Frame({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-emerald-400 via-sky-400 to-indigo-500 p-4">
      <div className="card w-full max-w-sm space-y-4">
        <div className="text-center">
          <img src="/icon.svg" alt="" className="mx-auto mb-2 h-14 w-14 rounded-2xl" />
          <h1 className="text-xl font-bold">{title}</h1>
        </div>
        {children}
      </div>
    </div>
  )
}

export function AuthScreen() {
  const { t, lang, setLang } = useI18n()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    const sb = supabase!
    const { error, data } =
      mode === 'login'
        ? await sb.auth.signInWithPassword({ email, password })
        : await sb.auth.signUp({ email, password })
    setBusy(false)
    if (error) setMsg(error.message)
    else if (mode === 'signup' && !data.session) setMsg(t('auth.created'))
  }

  return (
    <Frame title={t('auth.title')}>
      <form onSubmit={submit} className="space-y-3">
        <input className="w-full" type="email" required placeholder={t('auth.email')} value={email}
          onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        <input className="w-full" type="password" required minLength={6} placeholder={t('auth.password')}
          value={password} onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        {msg && <p className="text-sm text-rose-600">{msg}</p>}
        <button className="btn-primary w-full" disabled={busy}>
          {mode === 'login' ? t('auth.login') : t('auth.signup')}
        </button>
      </form>
      <button className="w-full text-sm text-sky-600 underline"
        onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
        {mode === 'login' ? t('auth.first') : t('auth.have')}
      </button>
      <button className="w-full text-xs text-slate-500 underline" onClick={() => setLang(lang === 'es' ? 'en' : 'es')}>
        {lang === 'es' ? 'English' : 'Español'}
      </button>
    </Frame>
  )
}

export function Onboarding({ onDone }: { onDone: () => void }) {
  const { t } = useI18n()
  const [name, setName] = useState(t('onb.default'))
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState<string | null>(null)

  async function call(fn: string, args: Record<string, string>) {
    setMsg(null)
    const { error } = await supabase!.rpc(fn, args)
    if (error) setMsg(error.message)
    else onDone()
  }

  return (
    <Frame title={t('onb.title')}>
      <div className="space-y-2">
        <p className="text-sm text-slate-500">{t('onb.createHint')}</p>
        <input className="w-full" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn-primary w-full" onClick={() => void call('create_household', { hname: name })}>
          {t('onb.create')}
        </button>
      </div>
      <hr className="border-slate-200 dark:border-slate-700" />
      <div className="space-y-2">
        <p className="text-sm text-slate-500">{t('onb.joinHint')}</p>
        <input className="w-full" placeholder={t('onb.code')} value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn-ghost w-full" onClick={() => void call('join_household', { code })}>
          {t('onb.join')}
        </button>
      </div>
      {msg && <p className="text-sm text-rose-600">{msg}</p>}
      <button className="w-full text-sm text-slate-500 underline" onClick={() => void supabase!.auth.signOut()}>
        {t('common.signOut')}
      </button>
    </Frame>
  )
}
