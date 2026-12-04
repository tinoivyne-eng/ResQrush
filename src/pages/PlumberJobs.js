import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { statusLabel } from '../lib/status'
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
    <li className="space-y-3 rounded-xl border bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-900">
          {statusLabel(job.status)}
        </span>
        <span className="text-xs text-gray-500">
          Requested {new Date(job.created_at).toLocaleString()}
        </span>
      </div>

      {job.electrical_hazard_flag && (
        <p className="rounded-lg border-l-4 border-red-600 bg-red-50 p-2 text-sm">
          <b>Possible electrical hazard reported.</b> Take care before entering a wet area.
        </p>
      )}

      <p>{job.description}</p>

      <div className="space-y-1 text-sm text-gray-600">
        <p>Problem type: {problem || 'Not set'}</p>
        <p>
          Area: {job.areas?.name}
          {job.areas?.city !== job.areas?.name ? `, ${job.areas?.city}` : ''}
        </p>
        {job.address_details && <p>Address details: {job.address_details}</p>}
        {job.formatted_address && <p>Pinned: {job.formatted_address}</p>}
        {mapsLink && (
          <a href={mapsLink} target="_blank" rel="noreferrer" className="text-blue-700 underline">
            Open location in Google Maps
          </a>
        )}
      </div>

      {active ? (
        <div className="rounded-lg bg-gray-50 p-3 text-sm">
          <p className="font-medium">Customer: {customer?.full_name || 'Name not available'}</p>
          {customer?.phone ? (
            <div className="mt-2 flex flex-wrap gap-2">
              <a href={`tel:${toTel(customer.phone)}`}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
                Call customer
              </a>
              {wa && (
                <a href={`https://wa.me/${wa}?text=${encodeURIComponent(waMessage)}`}
                  target="_blank" rel="noreferrer"
                  className="rounded-xl border border-green-600 px-4 py-2 text-sm font-semibold text-green-800">
                  WhatsApp customer
                </a>
              )}
            </div>
          ) : (
            <p className="text-gray-600">No phone number available.</p>
          )}
        </div>
      ) : (
        <p className="text-xs text-gray-500">
          Customer contact details are only shown while a job is active.
        </p>
      )}

      {job.status === 'contacted' && (
        <button disabled={busy} onClick={() => onStatus(job.id, 'in_progress')}
          className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
          Start job
        </button>
      )}
      {job.status === 'in_progress' && (
        <button disabled={busy} onClick={() => onStatus(job.id, 'completed')}
          className="rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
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

  if (plumber === undefined) return <p className="p-6">Loading…</p>

  if (plumber === null) {
    return (
      <main className="mx-auto max-w-2xl space-y-3 p-6">
        <h1 className="text-2xl font-semibold">My jobs</h1>
        <p>You do not have a plumber profile yet.</p>
        <Link to="/plumber" className="text-blue-700 underline">Register as a plumber</Link>
      </main>
    )
  }

  const activeJobs = jobs.filter((j) => ['contacted', 'in_progress'].includes(j.status))
  const doneJobs = jobs.filter((j) => ['completed', 'cancelled'].includes(j.status))
  const shown = tab === 'active' ? activeJobs : doneJobs

  const tabBtn = (key, label, count) => (
    <button
      onClick={() => setTab(key)}
      className={`rounded-full border px-3 py-1.5 text-sm ${tab === key ? 'bg-gray-900 text-white' : 'bg-white'}`}
    >
      {label} ({count})
    </button>
  )

  return (
    <main className="mx-auto max-w-2xl space-y-5 p-5 pb-24">
      <h1 className="text-2xl font-semibold">My jobs</h1>

      {plumber.verification_status !== 'approved' && (
        <p className="rounded-xl border-l-4 border-yellow-500 bg-yellow-50 p-3 text-sm">
          Your profile is not approved yet. Customers can only contact approved plumbers.
        </p>
      )}

      <div className="flex gap-2">
        {tabBtn('active', 'Active', activeJobs.length)}
        {tabBtn('done', 'Finished', doneJobs.length)}
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      {shown.length === 0 ? (
        <p className="text-gray-600">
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
    </main>
  )
}