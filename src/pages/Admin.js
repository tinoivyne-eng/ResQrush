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

const BADGE = {
  pending: 'bg-yellow-100 text-yellow-900',
  approved: 'bg-green-100 text-green-900',
  rejected: 'bg-red-100 text-red-900',
}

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

  return (
    <article className="card space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-bold">{plumber.business_name || '(no name)'}</h3>
          <p className="mt-1 text-sm text-gray-600">
            Account: {plumber.profiles?.full_name || 'unknown'} · Phone: {plumber.phone}
            {plumber.whatsapp ? ` · WhatsApp: ${plumber.whatsapp}` : ''}
          </p>
        </div>
        <span className={`chip ${BADGE[plumber.verification_status]}`}>
          {plumber.verification_status}
        </span>
      </div>

      {plumber.bio && <p className="text-sm leading-relaxed">{plumber.bio}</p>}

      <p className="text-sm text-gray-600">
        Serves: {areaNames || 'no areas chosen'} · Radius: {plumber.service_radius_km} km · Location:{' '}
        {plumber.latitude != null ? 'set' : 'not set'}
      </p>

      <fieldset>
        <legend className="label">What you checked</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {CHECKS.map(([key, label]) => (
            <label key={key}
              className="flex items-center gap-2.5 rounded-xl border border-gray-300/50 p-3 text-sm">
              <input type="checkbox" checked={checks[key]}
                onChange={(e) => setChecks({ ...checks, [key]: e.target.checked })} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Evidence of experience</label>
          <textarea rows={3} className="field !text-sm"
            placeholder="What you saw or were told"
            value={evidence} onChange={(e) => setEvidence(e.target.value)} />
        </div>
        <div>
          <label className="label">Private admin notes</label>
          <textarea rows={3} className="field !text-sm"
            placeholder="Never shown to anyone else"
            value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </div>

      {err && <p className="alert-error">{err}</p>}
      {msg && <p className="alert-ok">{msg}</p>}

      <div className="flex flex-wrap gap-2">
        <button disabled={busy} onClick={onSave} className="btn-ghost">Save checks</button>
        {plumber.verification_status !== 'approved' && (
          <button disabled={busy} onClick={() => setStatus('approved')} className="btn-success">Approve</button>
        )}
        {plumber.verification_status !== 'rejected' && (
          <button disabled={busy} onClick={() => setStatus('rejected')} className="btn-outline-danger">Reject</button>
        )}
        {plumber.verification_status !== 'pending' && (
          <button disabled={busy} onClick={() => setStatus('pending')} className="btn-ghost">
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
      className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
        filter === key ? 'border-signal bg-signal text-abyss' : 'border-gray-300 hover:bg-gray-100'
      }`}>
      {label}
    </button>
  )

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Plumber verification</h1>
        <p className="mt-2 text-gray-600">
          Only describe checks you actually completed. A plumber is shown as qualified only when you
          tick "Qualification confirmed".
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tab('pending', `Pending (${count('pending')})`)}
        {tab('approved', `Approved (${count('approved')})`)}
        {tab('rejected', `Rejected (${count('rejected')})`)}
        {tab('all', 'All')}
      </div>

      {error && <p className="alert-error">{error}</p>}
      {loading && <p className="text-gray-600">Loading…</p>}
      {!loading && shown.length === 0 && <p className="card text-gray-600">No plumbers in this list.</p>}

      <div className="space-y-5">
        {shown.map((p) => (
          <PlumberReview key={p.id + p.verification_status} plumber={p} onChanged={load} />
        ))}
      </div>
    </div>
  )
}