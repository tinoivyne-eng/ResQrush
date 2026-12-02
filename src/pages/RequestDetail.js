import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { statusLabel } from '../lib/status'
import { toTel, toWhatsAppNumber } from '../lib/phone'
import SafetyGuidance from '../components/SafetyGuidance'

const AVAILABILITY = {
  available: { text: 'Available', cls: 'bg-green-100 text-green-900' },
  busy: { text: 'Busy', cls: 'bg-yellow-100 text-yellow-900' },
  unavailable: { text: 'Unavailable', cls: 'bg-gray-200 text-gray-700' },
}

function PlumberCard({ p, request, mapsLink }) {
  const checks = []
  if (p.identity_checked) checks.push('Identity checked')
  if (p.contact_checked) checks.push('Contact details checked')
  if (p.service_area_checked) checks.push('Service area checked')
  if (p.qualification_confirmed) checks.push('Qualification confirmed')
  if (p.references_checked) checks.push('References checked')

  const av = AVAILABILITY[p.availability_status] || AVAILABILITY.unavailable
  const waNumber = toWhatsAppNumber(p.whatsapp || p.phone)
  const message =
    `Hello, I found you on ResQrush. I need a plumber: ${request.description}` +
    (mapsLink ? `\nLocation: ${mapsLink}` : '')

  return (
    <li className="space-y-2 rounded-xl border bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-semibold">{p.business_name || 'Plumber'}</h3>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${av.cls}`}>{av.text}</span>
      </div>

      {p.distance_km != null && (
        <p className="text-sm text-gray-600">About {p.distance_km.toFixed(1)} km from the pinned location</p>
      )}
      {p.bio && <p className="text-sm">{p.bio}</p>}

      {checks.length > 0 ? (
        <p className="text-xs text-gray-600">Checked by ResQrush: {checks.join(' · ')}</p>
      ) : (
        <p className="text-xs text-gray-600">Approved for the pilot.</p>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        <a href={`tel:${toTel(p.phone)}`}
          className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
          Call
        </a>
        {waNumber && (
          <a href={`https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`}
            target="_blank" rel="noreferrer"
            className="rounded-xl border border-green-600 px-4 py-2 text-sm font-semibold text-green-800">
            WhatsApp
          </a>
        )}
      </div>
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

  useEffect(() => {
    supabase
      .from('requests')
      .select(
        '*, areas(name,city), ' +
        'classified:problem_types!requests_problem_type_id_fkey(name), ' +
        'reported:problem_types!requests_reported_problem_type_id_fkey(name)'
      )
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) setError(error.message)
        setRequest(data)
        setLoading(false)
      })
  }, [id])

  useEffect(() => {
    if (!request) return
    supabase
      .rpc('list_approved_plumbers', {
        p_lat: request.latitude,
        p_lng: request.longitude,
        p_area_id: request.area_id,
      })
      .then(({ data, error }) => {
        if (error) setPlumbersError(error.message)
        setPlumbers(data || [])
        setPlumbersLoading(false)
      })
  }, [request])

  const cancel = async () => {
    if (!window.confirm('Cancel this request?')) return
    setBusy(true)
    setError('')
    const { error } = await supabase.from('requests').update({ status: 'cancelled' }).eq('id', id)
    setBusy(false)
    if (error) setError('Could not cancel: ' + error.message)
    else setRequest({ ...request, status: 'cancelled' })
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

  const active = ['submitted', 'contacted'].includes(request.status)
  const problemName = request.classified?.name || request.reported?.name

  return (
    <main className="mx-auto max-w-2xl space-y-5 p-5 pb-24">
      <Link to="/report" className="text-sm text-blue-700 underline">← Back</Link>

      <div>
        <h1 className="text-2xl font-semibold">Your request</h1>
        <p className="mt-1">
          Status: <b>{statusLabel(request.status)}</b>
        </p>
        <p className="text-xs text-gray-500">
          Sent {new Date(request.created_at).toLocaleString()}
        </p>
      </div>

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

      {active && (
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
              <PlumberCard key={p.id} p={p} request={request} mapsLink={mapsLink} />
            ))}
          </ul>
        </section>
      )}

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      {active && (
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