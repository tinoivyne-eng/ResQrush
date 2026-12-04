import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { statusChip, statusLabel } from '../lib/status'
import { toTel, toWhatsAppNumber } from '../lib/phone'

const SELECT =
  '*, areas(name,city), ' +
  'classified:problem_types!requests_problem_type_id_fkey(name), ' +
  'reported:problem_types!requests_reported_problem_type_id_fkey(name), ' +
  'profiles(full_name, phone)'

function JobCard({ job, plumberName, onStatus, busy }) {
  const active = ['contacted', 'in_progress'].includes(job.status)
  const customer = job.profiles
  const mapsLink =
    job.latitude != null ? `https://www.google.com/maps?q=${job.latitude},${job.longitude}` : null
  const problem = job.classified?.name || job.reported?.name
  const wa = customer?.phone ? toWhatsAppNumber(customer.phone) : ''
  const waMessage = `Hello, this is ${plumberName || 'your plumber'} from ResQrush about your plumbing request.`

  return (
    <li className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`chip ${statusChip(job.status)}`}>{statusLabel(job.status)}</span>
        <span className="text-xs text-gray-500">
          Requested {new Date(job.created_at).toLocaleString()}
        </span>
      </div>

      {job.electrical_hazard_flag && (
        <div className="notice border-red-600 bg-red-50 text-red-900">
          <b>Possible electrical hazard reported.</b> Take care before entering a wet area.
        </div>
      )}

      <p className="leading-relaxed">{job.description}</p>

      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-gray-500">Problem type</dt>
          <dd>{problem || 'Not set'}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Area</dt>
          <dd>
            {job.areas?.name}
            {job.areas?.city !== job.areas?.name ? `, ${job.areas?.city}` : ''}
          </dd>
        </div>
        {job.address_details && (
          <div className="sm:col-span-2">
            <dt className="text-gray-500">Address details</dt>
            <dd>{job.address_details}</dd>
          </div>
        )}
        {job.formatted_address && (
          <div className="sm:col-span-2">
            <dt className="text-gray-500">Pinned location</dt>
            <dd>{job.formatted_address}</dd>
          </div>
        )}
      </dl>
      {mapsLink && (
        <a href={mapsLink} target="_blank" rel="noreferrer" className="inline-block text-sm text-blue-700 underline">
          Open location in Google Maps
        </a>
      )}

      {active ? (
        <div className="rounded-xl border border-gray-300/60 bg-abyss/40 p-4">
          <p className="text-sm font-semibold">Customer: {customer?.full_name || 'Name not available'}</p>
          {customer?.phone ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={`tel:${toTel(customer.phone)}`} className="btn-primary !py-2.5">
                Call customer
              </a>
              {wa && (
                <a href={`https://wa.me/${wa}?text=${encodeURIComponent(waMessage)}`}
                  target="_blank" rel="noreferrer" className="btn-ghost !py-2.5">
                  WhatsApp customer
                </a>
              )}
            </div>
          ) : (
            <p className="mt-1 text-sm text-gray-600">No phone number available.</p>
          )}
        </div>
      ) : (
        <p className="text-xs text-gray-500">
          Customer contact details are only shown while a job is active.
        </p>
      )}

      {job.status === 'contacted' && (
        <button disabled={busy} onClick={() => onStatus(job.id, 'in_progress')} className="btn-primary">
          Start job
        </button>
      )}
      {job.status === 'in_progress' && (
        <button disabled={busy} onClick={() => onStatus(job.id, 'completed')} className="btn-success">
          Mark as completed
        </button>
      )}
    </li>
  )
}

export default function PlumberJobs() {
  const { user } = useAuth()
  const [plumber, setPlumber] = useState(undefined) // undefined = loading, null = none
  const [jobs, setJobs] = useState([])
  const [tab, setTab] = useState('active')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const loadJobs = useCallback(async (plumberId) => {
    const { data, error } = await supabase
      .from('requests')
      .select(SELECT)
      .eq('assigned_plumber_id', plumberId)
      .order('created_at', { ascending: false })
    if (error) setError(error.message)
    else setJobs(data || [])
  }, [])

  useEffect(() => {
    supabase
      .from('plumbers')
      .select('id,business_name,verification_status')
      .eq('profile_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        setPlumber(data || null)
        if (data) loadJobs(data.id)
      })
  }, [user.id, loadJobs])

  // Check for new jobs every 30 seconds.
  const plumberId = plumber?.id
  useEffect(() => {
    if (!plumberId) return
    const t = setInterval(() => loadJobs(plumberId), 30000)
    return () => clearInterval(t)
  }, [plumberId, loadJobs])

  const updateStatus = async (jobId, status) => {
    setBusy(true)
    setError('')
    const { error } = await supabase.from('requests').update({ status }).eq('id', jobId)
    setBusy(false)
    if (error) setError('Could not update the job: ' + error.message)
    else loadJobs(plumber.id)
  }

  if (plumber === undefined) return <p className="text-gray-600">Loading…</p>

  if (plumber === null) {
    return (
      <div className="mx-auto max-w-3xl space-y-3">
        <h1 className="font-display text-3xl font-bold">My jobs</h1>
        <p>You do not have a plumber profile yet.</p>
        <Link to="/plumber" className="text-blue-700 underline">Register as a plumber</Link>
      </div>
    )
  }

  const activeJobs = jobs.filter((j) => ['contacted', 'in_progress'].includes(j.status))
  const doneJobs = jobs.filter((j) => ['completed', 'cancelled'].includes(j.status))
  const shown = tab === 'active' ? activeJobs : doneJobs

  const tabBtn = (key, label, count) => (
    <button
      onClick={() => setTab(key)}
      className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
        tab === key ? 'border-signal bg-signal text-abyss' : 'border-gray-300 hover:bg-gray-100'
      }`}
    >
      {label} ({count})
    </button>
  )

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="font-display text-3xl font-bold">My jobs</h1>

      {plumber.verification_status !== 'approved' && (
        <div className="notice border-yellow-500 bg-yellow-50 text-yellow-900">
          Your profile is not approved yet. Customers can only contact approved plumbers.
        </div>
      )}

      <div className="flex gap-2">
        {tabBtn('active', 'Active', activeJobs.length)}
        {tabBtn('done', 'Finished', doneJobs.length)}
      </div>

      {error && <p className="alert-error">{error}</p>}

      {shown.length === 0 ? (
        <p className="card text-gray-600">
          {tab === 'active'
            ? 'No active jobs. When a customer contacts you, the job appears here.'
            : 'No finished jobs yet.'}
        </p>
      ) : (
        <ul className="space-y-4">
          {shown.map((j) => (
            <JobCard key={j.id} job={j} plumberName={plumber.business_name}
              onStatus={updateStatus} busy={busy} />
          ))}
        </ul>
      )}
    </div>
  )
}