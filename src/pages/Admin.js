import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const CHECKS = [
  ['identity_checked', 'Identity document reviewed'],
  ['contact_checked', 'Contact details confirmed'],
  ['service_area_checked', 'Service area confirmed'],
  ['qualification_confirmed', 'Qualification confirmed (only tick if you saw proof)'],
  ['references_checked', 'References checked'],
]

const REQUIRED_TO_APPROVE = ['identity_checked', 'contact_checked', 'service_area_checked']

const pick = (v) => (Array.isArray(v) ? v[0] : v) || null

function PlumberReview({ plumber, onChanged }) {
  const v = pick(plumber.plumber_verifications)
  const [checks, setChecks] = useState({
    identity_checked: v?.identity_checked || false,
    contact_checked: v?.contact_checked || false,
    service_area_checked: v?.service_area_checked || false,
    qualification_confirmed: v?.qualification_confirmed || false,
    references_checked: v?.references_checked || false,
  })
  const [evidence, setEvidence] = useState(v?.experience_evidence || '')
  const [notes, setNotes] = useState(v?.admin_notes || '')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const areaNames = (plumber.plumber_areas || [])
    .map((pa) => pa.areas?.name)
    .filter(Boolean)
    .join(', ')

  const saveChecks = async () => {
    const { error } = await supabase.from('plumber_verifications').upsert(
      {
        plumber_id: plumber.id,
        ...checks,
        experience_evidence: evidence.trim() || null,
        admin_notes: notes.trim() || null,
        reviewed_at: new Date().toISOString(),
      },
      { onConflict: 'plumber_id' }
    )
    return error
  }

  const onSave = async () => {
    setBusy(true); setErr(''); setMsg('')
    const error = await saveChecks()
    setBusy(false)
    if (error) setErr(error.message)
    else setMsg('Checks saved.')
  }

  const setStatus = async (status) => {
    setErr(''); setMsg('')

    if (status === 'approved') {
      const missing = REQUIRED_TO_APPROVE.filter((k) => !checks[k])
      if (missing.length) {
        setErr('Before approving, tick: identity, contact details, and service area.')
        return
      }
    }

    setBusy(true)
    const saveErr = await saveChecks()
    if (saveErr) {
      setBusy(false)
      setErr(saveErr.message)
      return
    }
    const { error } = await supabase.rpc('admin_set_plumber_status', {
      p_plumber_id: plumber.id,
      p_status: status,
    })
    setBusy(false)
    if (error) setErr(error.message)
    else onChanged()
  }

  const badge = {
    pending: 'bg-yellow-100 text-yellow-900',
    approved: 'bg-green-100 text-green-900',
    rejected: 'bg-red-100 text-red-900',
  }[plumber.verification_status]

  return (
    <article className="space-y-3 rounded-xl border bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">{plumber.business_name || '(no name)'}</h3>
          <p className="text-sm text-gray-600">
            Account: {plumber.profiles?.full_name || 'unknown'} · Phone: {plumber.phone}
            {plumber.whatsapp ? ` · WhatsApp: ${plumber.whatsapp}` : ''}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge}`}>
          {plumber.verification_status}
        </span>
      </div>

      {plumber.bio && <p className="text-sm">{plumber.bio}</p>}
      <p className="text-sm text-gray-600">
        Serves: {areaNames || 'no areas chosen'} · Radius: {plumber.service_radius_km} km ·
        Location: {plumber.latitude != null ? 'set' : 'not set'}
      </p>

      <fieldset className="space-y-1">
        <legend className="mb-1 text-sm font-medium">What you checked</legend>
        {CHECKS.map(([key, label]) => (
          <label key={key} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={checks[key]}
              onChange={(e) => setChecks({ ...checks, [key]: e.target.checked })} />
            {label}
          </label>
        ))}
      </fieldset>

      <textarea rows={2} className="w-full rounded-xl border px-3 py-2 text-sm"
        placeholder="Evidence of plumbing experience (what you saw or were told)"
        value={evidence} onChange={(e) => setEvidence(e.target.value)} />
      <textarea rows={2} className="w-full rounded-xl border px-3 py-2 text-sm"
        placeholder="Private admin notes (never shown to anyone else)"
        value={notes} onChange={(e) => setNotes(e.target.value)} />

      {err && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-800">{err}</p>}
      {msg && <p className="rounded-lg bg-green-50 p-2 text-sm text-green-800">{msg}</p>}

      <div className="flex flex-wrap gap-2">
        <button disabled={busy} onClick={onSave} className="rounded-xl border px-4 py-2 text-sm">
          Save checks
        </button>
        {plumber.verification_status !== 'approved' && (
          <button disabled={busy} onClick={() => setStatus('approved')}
            className="rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
            Approve
          </button>
        )}
        {plumber.verification_status !== 'rejected' && (
          <button disabled={busy} onClick={() => setStatus('rejected')}
            className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
            Reject
          </button>
        )}
        {plumber.verification_status !== 'pending' && (
          <button disabled={busy} onClick={() => setStatus('pending')}
            className="rounded-xl border px-4 py-2 text-sm">
            Move back to pending
          </button>
        )}
      </div>
    </article>
  )
}

export default function Admin() {
  const [plumbers, setPlumbers] = useState([])
  const [filter, setFilter] = useState('pending')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('plumbers')
      .select('*, profiles(full_name), plumber_verifications(*), plumber_areas(areas(name,city))')
      .order('created_at', { ascending: true })
    if (error) setError(error.message)
    setPlumbers(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const shown = plumbers.filter((p) => filter === 'all' || p.verification_status === filter)
  const count = (s) => plumbers.filter((p) => p.verification_status === s).length

  const tab = (key, label) => (
    <button key={key} onClick={() => setFilter(key)}
      className={`rounded-full border px-3 py-1.5 text-sm ${filter === key ? 'bg-gray-900 text-white' : 'bg-white'}`}>
      {label}
    </button>
  )

  return (
    <main className="mx-auto max-w-3xl space-y-5 p-5 pb-24">
      <h1 className="text-2xl font-semibold">Administrator</h1>
      <p className="text-sm text-gray-600">
        Only describe checks you actually completed. A plumber is shown as qualified only when you tick
        "Qualification confirmed".
      </p>

      <div className="flex flex-wrap gap-2">
        {tab('pending', `Pending (${count('pending')})`)}
        {tab('approved', `Approved (${count('approved')})`)}
        {tab('rejected', `Rejected (${count('rejected')})`)}
        {tab('all', 'All')}
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {loading && <p>Loading…</p>}
      {!loading && shown.length === 0 && (
        <p className="text-gray-600">No plumbers in this list.</p>
      )}

      <div className="space-y-4">
        {shown.map((p) => (
          <PlumberReview
            key={p.id + p.verification_status}
            plumber={p}
            onChanged={load}
          />
        ))}
      </div>
    </main>
  )
}