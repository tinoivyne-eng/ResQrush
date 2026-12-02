import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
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

  const input = 'w-full rounded-xl border border-gray-300 px-3 py-2.5'

  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="mb-4 text-2xl font-semibold">
        {mode === 'login' ? 'Log in' : 'Create your account'}
      </h1>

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

        {error && <p className="text-sm text-red-700">{error}</p>}
        {message && <p className="text-sm text-green-700">{message}</p>}

        <button disabled={busy}
          className="w-full rounded-xl bg-blue-600 py-2.5 font-semibold text-white disabled:opacity-60">
          {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
        </button>
      </form>

      <button className="mt-4 text-sm text-blue-700 underline"
        onClick={() => {
          setMode(mode === 'login' ? 'signup' : 'login')
          setError('')
          setMessage('')
        }}>
        {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Log in'}
      </button>
    </main>
  )
}