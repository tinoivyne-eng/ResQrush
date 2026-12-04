import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import PasswordInput from '../components/PasswordInput'

export default function Auth({ initialMode = 'login' }) {
  const navigate = useNavigate()
  const [mode, setMode] = useState(initialMode)
  const [form, setForm] = useState({
    full_name: '', phone: '', email: '', password: '', confirm: '',
  })
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const switchMode = (m) => {
    setMode(m)
    setError('')
    setMessage('')
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')

    if (mode === 'signup' && form.password !== form.confirm) {
      setError('The passwords do not match.')
      return
    }

    setBusy(true)
    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: { data: { full_name: form.full_name, phone: form.phone } },
      })
      if (error) setError(error.message)
      else if (!data.session) setMessage('Check your email to confirm your account, then log in.')
      else navigate('/report')
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: form.email,
        password: form.password,
      })
      if (error) setError(error.message)
      else navigate('/report')
    }
    setBusy(false)
  }

  const input = 'w-full rounded-xl border border-gray-300 bg-abyss/60 px-3.5 py-3'
  const tab = (key, label) => (
    <button
      type="button"
      onClick={() => switchMode(key)}
      className={`flex-1 rounded-full py-2 text-sm font-semibold transition ${
        mode === key ? 'bg-signal text-abyss' : 'text-gray-700 hover:bg-gray-100'
      }`}
    >
      {label}
    </button>
  )

  return (
    <main className="grid min-h-screen place-items-center p-5">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-5 flex items-center justify-center gap-2.5">
          <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2.5c3.2 4.3 6 7.4 6 11a6 6 0 1 1-12 0c0-3.6 2.8-6.7 6-11z" fill="#5AB8FF" />
            <path d="M9.3 14.2a2.8 2.8 0 0 0 2.2 2.6" stroke="#07151A" strokeWidth="1.7" strokeLinecap="round" fill="none" />
          </svg>
          <span className="font-display text-xl font-bold">ResQrush</span>
        </Link>

        <div className="rounded-2xl border border-gray-300/60 bg-white/70 p-6 backdrop-blur-md">
          <div className="mb-5 flex gap-1 rounded-full border border-gray-300/60 p-1">
            {tab('login', 'Log in')}
            {tab('signup', 'Sign up')}
          </div>

          <h1 className="text-2xl font-bold">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="mb-5 mt-1 text-sm text-gray-600">
            {mode === 'login'
              ? 'Log in to report a problem or manage your jobs.'
              : 'It takes a minute. You can report a problem straight after.'}
          </p>

          <form onSubmit={submit} className="space-y-3">
            {mode === 'signup' && (
              <>
                <input className={input} placeholder="Full name" required
                  value={form.full_name} onChange={set('full_name')} />
                <input className={input} placeholder="Phone, e.g. +263 77 123 4567" required
                  value={form.phone} onChange={set('phone')} />
              </>
            )}

            <input className={input} type="email" placeholder="Email" required
              value={form.email} onChange={set('email')} />

            <PasswordInput className={input} placeholder="Password (8+ characters)"
              required minLength={8} value={form.password} onChange={set('password')} />

            {mode === 'signup' && (
              <PasswordInput className={input} placeholder="Confirm password"
                required minLength={8} value={form.confirm} onChange={set('confirm')} />
            )}

            {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
            {message && <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{message}</p>}

            <button disabled={busy}
              className="w-full rounded-xl bg-signal py-3 font-semibold text-abyss transition hover:brightness-110 disabled:opacity-60">
              {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
            </button>
          </form>
        </div>

        <Link to="/" className="mt-4 block text-center text-sm text-gray-600 underline">
          Back to home
        </Link>
      </div>
    </main>
  )
}