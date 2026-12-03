import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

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
    else if (mode === 'signup' && !data.session)
      setMsg('Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.')
  }

  return (
    <Frame title="Finanzas del hogar">
      <form onSubmit={submit} className="space-y-3">
        <input className="w-full" type="email" required placeholder="Correo electrónico" value={email}
          onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        <input className="w-full" type="password" required minLength={6} placeholder="Contraseña (mín. 6)"
          value={password} onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        {msg && <p className="text-sm text-rose-600">{msg}</p>}
        <button className="btn-primary w-full" disabled={busy}>
          {mode === 'login' ? 'Entrar' : 'Crear cuenta'}
        </button>
      </form>
      <button className="w-full text-sm text-sky-600 underline"
        onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
        {mode === 'login' ? '¿Primera vez? Crea tu cuenta' : 'Ya tengo cuenta'}
      </button>
    </Frame>
  )
}

export function Onboarding({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('Nuestro hogar')
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState<string | null>(null)

  async function call(fn: string, args: Record<string, string>) {
    setMsg(null)
    const { error } = await supabase!.rpc(fn, args)
    if (error) setMsg(error.message)
    else onDone()
  }

  return (
    <Frame title="Configura tu hogar">
      <div className="space-y-2">
        <p className="text-sm text-slate-500">Crea un hogar nuevo (tú serás el primer miembro):</p>
        <input className="w-full" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn-primary w-full" onClick={() => void call('create_household', { hname: name })}>
          Crear hogar
        </button>
      </div>
      <hr className="border-slate-200 dark:border-slate-700" />
      <div className="space-y-2">
        <p className="text-sm text-slate-500">…o únete con el código de invitación de tu pareja:</p>
        <input className="w-full" placeholder="Código" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn-ghost w-full" onClick={() => void call('join_household', { code })}>
          Unirme
        </button>
      </div>
      {msg && <p className="text-sm text-rose-600">{msg}</p>}
      <button className="w-full text-sm text-slate-500 underline" onClick={() => void supabase!.auth.signOut()}>
        Cerrar sesión
      </button>
    </Frame>
  )
}
