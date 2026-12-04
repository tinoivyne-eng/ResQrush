import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { STATUS_STEPS, statusLabel } from '../lib/status'
import { toTel, toWhatsAppNumber } from '../lib/phone'
import SafetyGuidance from '../components/SafetyGuidance'

const SELECT =
  '*, areas(name,city), ' +
  'classified:problem_types!requests_problem_type_id_fkey(name), ' +
  'reported:problem_types!requests_reported_problem_type_id_fkey(name), ' +
  'assigned:plumbers!requests_assigned_plumber_id_fkey(id,business_name,phone,whatsapp,availability_status)'

const AVAILABILITY = {
  available: { text: 'Available', cls: 'bg-green-100 text-green-900' },
  busy: { text: 'Busy', cls: 'bg-yellow-100 text-yellow-900' },
  unavailable: { text: 'Unavailable', cls: 'bg-gray-200 text-gray-700' },
}

function StatusTracker({ status }) {
  if (status === 'cancelled') {
    return <p className="rounded-xl bg-gray-100 p-3 text-sm font-medium">This request was cancelled.</p>
  }
  const current = STATUS_STEPS.indexOf(status)
  return (
    <ol className="flex items-start gap-1">
      {STATUS_STEPS.map((s, i) => (
        <li key={s} className="flex-1 text-center">
          <div className={`mx-auto mb-1 h-2 rounded-full ${i <= current ? 'bg-blue-600' : 'bg-gray-200'}`} />
          <span className={`text-xs ${i === current ? 'font-semibold' : 'text-gray-500'}`}>
            {statusLabel(s)}
          </span>
        </li>
      ))}
    </ol>
  )
}

function ContactButtons({ phone, whatsapp, message, onUse }) {
  const waNumber = toWhatsAppNumber(whatsapp || phone)
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      <a
        href={`tel:${toTel(phone)}`}
        onClick={onUse}
        className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
      >
        Call
      </a>
      {waNumber && (
        <a
          href={`https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noreferrer"
          onClick={onUse}
          className="rounded-xl border border-green-600 px-4 py-2 text-sm font-semibold text-green-800"
        >
          WhatsApp
        </a>
      )}
    </div>
  )
}

function PlumberCard({ p, request, mapsLink, isAssigned, onContact }) {
  const checks = []
  if (p.identity_checked) checks.push('Identity checked')
  if (p.contact_checked) checks.push('Contact details checked')
  if (p.service_area_checked) checks.push('Service area checked')
  if (p.qualification_confirmed) checks.push('Qualification confirmed')
  if (p.references_checked) checks.push('References checked')

  const av = AVAILABILITY[p.availability_status] || AVAILABILITY.unavailable
  const message =
    `Hello, I found you on ResQrush. I need a plumber: ${request.description}` +
    (mapsLink ? `\nLocation: ${mapsLink}` : '')

  return (
    <li className={`space-y-2 rounded-xl border bg-white p-4 ${isAssigned ? 'border-blue-600' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-semibold">{p.business_name || 'Plumber'}</h3>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${av.cls}`}>{av.text}</span>
      </div>

      {isAssigned && (
        <p className="text-sm font-medium text-blue-700">You contacted this plumber</p>
      )}
      {p.distance_km != null && (
        <p className="text-sm text-gray-600">About {p.distance_km.toFixed(1)} km from the pinned location</p>
      )}
      {p.bio && <p className="text-sm">{p.bio}</p>}

      {checks.length > 0 ? (
        <p className="text-xs text-gray-600">Checked by ResQrush: {checks.join(' · ')}</p>
      ) : (
        <p className="text-xs text-gray-600">Approved for the pilot.</p>
      )}

      <ContactButtons
        phone={p.phone}
        whatsapp={p.whatsapp}
        message={message}
        onUse={() => onContact(p.id)}
      />

      {!isAssigned && (
        <button
          onClick={() => onContact(p.id)}
          className="text-sm text-blue-700 underline"
        >
          I contacted this plumber
        </button>
      )}
    </li>
  )
}

export default function RequestDetail() {
  const { id } = useParams()
  const [request, setRequest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const [plumbers, setPlumbers] = useState([])
  const [plumbersLoading, setPlumbersLoading] = useState(true)
  const [plumbersError, setPlumbersError] = useState('')

  const loadRequest = useCallback(
    async (silent = false) => {
      const { data, error } = await supabase.from('requests').select(SELECT).eq('id', id).maybeSingle()
      if (error && !silent) setError(error.message)
      if (data) setRequest(data)
      else if (!silent) setRequest(null)
      setLoading(false)
    },
    [id]
  )

  useEffect(() => {
    loadRequest(false)
  }, [loadRequest])

  const status = request?.status
  const reqId = request?.id
  const reqLat = request?.latitude
  const reqLng = request?.longitude
  const reqArea = request?.area_id

  // Refresh the status every 20 seconds while the request is still open.
  useEffect(() => {
    if (!status || ['completed', 'cancelled'].includes(status)) return
    const t = setInterval(() => loadRequest(true), 20000)
    return () => clearInterval(t)
  }, [status, loadRequest])

  // Load plumbers once per request (not on every status refresh).
  useEffect(() => {
    if (!reqId) return
    supabase
      .rpc('list_approved_plumbers', {
        p_lat: reqLat,
        p_lng: reqLng,
        p_area_id: reqArea,
      })
      .then(({ data, error }) => {
        if (error) setPlumbersError(error.message)
        setPlumbers(data || [])
        setPlumbersLoading(false)
      })
  }, [reqId, reqLat, reqLng, reqArea])

  const markContacted = async (plumberId) => {
    if (!request || !['submitted', 'contacted'].includes(request.status)) return
    if (request.assigned_plumber_id === plumberId && request.status === 'contacted') return
    setError('')
    const { error } = await supabase
      .from('requests')
      .update({ assigned_plumber_id: plumberId, status: 'contacted' })
      .eq('id', request.id)
    if (error) setError('Could not record the contact: ' + error.message)
    else loadRequest(true)
  }

  const cancel = async () => {
    if (!window.confirm('Cancel this request?')) return
    setBusy(true)
    setError('')
    const { error } = await supabase.from('requests').update({ status: 'cancelled' }).eq('id', id)
    setBusy(false)
    if (error) setError('Could not cancel: ' + error.message)
    else loadRequest(true)
  }

  if (loading) return <p className="p-6">Loading…</p>

  if (!request) {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <p>{error || 'Request not found.'}</p>
        <Link to="/report" className="mt-3 inline-block text-blue-700 underline">Back</Link>
      </main>
    )
  }

  const mapsLink =
    request.latitude != null
      ? `https://www.google.com/maps?q=${request.latitude},${request.longitude}`
      : null

  const canPick = ['submitted', 'contacted'].includes(request.status)
  const canCancel = ['submitted', 'contacted', 'in_progress'].includes(request.status)
  const problemName = request.classified?.name || request.reported?.name
  const a = request.assigned

  const plumberMessage =
    `Hello, I found you on ResQrush. I need a plumber: ${request.description}` +
    (mapsLink ? `\nLocation: ${mapsLink}` : '')

  const assignedNote = {
    contacted:
      'You contacted this plumber. Waiting for them to start the job. We cannot promise a response time or show an arrival time. If you do not hear back, you can contact another plumber below.',
    in_progress: 'The plumber has started this job.',
    completed: 'The plumber marked this job as completed.',
  }[request.status]

  return (
    <main className="mx-auto max-w-2xl space-y-5 p-5 pb-24">
      <Link to="/report" className="text-sm text-blue-700 underline">← Back</Link>

      <div className="space-y-3">
        <div>
          <h1 className="text-2xl font-semibold">Your request</h1>
          <p className="text-xs text-gray-500">
            Sent {new Date(request.created_at).toLocaleString()} · Last updated{' '}
            {new Date(request.updated_at).toLocaleString()}
          </p>
        </div>
        <StatusTracker status={request.status} />
      </div>

      {a && request.status !== 'cancelled' && (
        <section className="space-y-2 rounded-xl border border-blue-600 bg-white p-4">
          <h2 className="font-semibold">Your plumber: {a.business_name || 'Plumber'}</h2>
          {assignedNote && <p className="text-sm text-gray-700">{assignedNote}</p>}
          {request.status !== 'completed' && (
            <ContactButtons phone={a.phone} whatsapp={a.whatsapp} message={plumberMessage} onUse={() => {}} />
          )}
        </section>
      )}

      <div className="space-y-2">
        <SafetyGuidance
          problemTypeId={request.problem_type_id || request.reported_problem_type_id}
          electrical={request.electrical_hazard_flag}
          description={request.description}
        />
        <p className="text-xs text-gray-500">
          {request.ai_used
            ? 'These steps were picked from our reviewed safety library with help from an AI service. The AI does not diagnose the problem or write the advice.'
            : 'These steps come from our reviewed safety library.'}
        </p>
      </div>

      <div className="space-y-2 rounded-xl border bg-white p-4">
        <p>{request.description}</p>
        <p className="text-sm text-gray-600">
          Area: {request.areas?.name}
          {request.areas?.city !== request.areas?.name ? `, ${request.areas?.city}` : ''}
        </p>
        {request.address_details && (
          <p className="text-sm text-gray-600">Address details: {request.address_details}</p>
        )}
        {request.formatted_address && (
          <p className="text-sm text-gray-600">Pinned: {request.formatted_address}</p>
        )}
        {mapsLink && (
          <a href={mapsLink} target="_blank" rel="noreferrer" className="text-sm text-blue-700 underline">
            Open pinned location in Google Maps
          </a>
        )}
        <p className="text-sm text-gray-600">Problem type: {problemName || 'Not set'}</p>
      </div>

      {canPick && (
        <section>
          <h2 className="mb-2 text-lg font-semibold">Plumbers you can contact</h2>
          {plumbersLoading && <p className="text-sm text-gray-600">Looking for plumbers…</p>}
          {plumbersError && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
              Could not load plumbers: {plumbersError}
            </p>
          )}
          {!plumbersLoading && !plumbersError && plumbers.length === 0 && (
            <p className="rounded-xl border bg-white p-4 text-sm text-gray-700">
              No verified plumbers are listed for this area yet. Please follow the safety steps above and
              try again later. We do not guarantee a response time.
            </p>
          )}
          <ul className="space-y-3">
            {plumbers.map((p) => (
              <PlumberCard
                key={p.id}
                p={p}
                request={request}
                mapsLink={mapsLink}
                isAssigned={request.assigned_plumber_id === p.id}
                onContact={markContacted}
              />
            ))}
          </ul>
        </section>
      )}

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      {canCancel && (
        <button
          onClick={cancel}
          disabled={busy}
          className="rounded-xl border border-red-600 px-4 py-2 text-red-700 disabled:opacity-60"
        >
          {busy ? 'Cancelling…' : 'Cancel request'}
        </button>
      )}
    </main>
  )
}