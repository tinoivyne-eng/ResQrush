import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import LocationPicker from '../components/LocationPicker'

const STATUS_BANNER = {
  pending: {
    cls: 'border-yellow-500 bg-yellow-50',
    text: 'Your profile is waiting for review. You will appear in plumber listings once an administrator approves it.',
  },
  approved: {
    cls: 'border-green-600 bg-green-50',
    text: 'Your profile is approved and visible to people who need a plumber in your areas.',
  },
  rejected: {
    cls: 'border-red-600 bg-red-50',
    text: 'Your profile was not approved. Contact the administrator to find out why.',
  },
}

export default function PlumberDashboard() {
  const { user, profile } = useAuth()

  const [loading, setLoading] = useState(true)
  const [plumber, setPlumber] = useState(null)
  const [areas, setAreas] = useState([])
  const [categoryId, setCategoryId] = useState(null)
  const [selectedAreas, setSelectedAreas] = useState([])
  const [location, setLocation] = useState(null)
  const [form, setForm] = useState({
    business_name: '',
    phone: '',
    whatsapp: '',
    bio: '',
    service_radius_km: 10,
    availability_status: 'available',
  })
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    async function load() {
      const [a, c, p] = await Promise.all([
        supabase.from('areas').select('id,name,city,province').order('province').order('name'),
        supabase.from('service_categories').select('id').eq('slug', 'plumbing').single(),
        supabase.from('plumbers').select('*').eq('profile_id', user.id).maybeSingle(),
      ])

      setAreas(a.data || [])
      setCategoryId(c.data?.id || null)

      if (p.data) {
        setPlumber(p.data)
        setForm({
          business_name: p.data.business_name || '',
          phone: p.data.phone || '',
          whatsapp: p.data.whatsapp || '',
          bio: p.data.bio || '',
          service_radius_km: p.data.service_radius_km ?? 10,
          availability_status: p.data.availability_status || 'available',
        })
        const pa = await supabase
          .from('plumber_areas')
          .select('area_id')
          .eq('plumber_id', p.data.id)
        setSelectedAreas((pa.data || []).map((x) => x.area_id))
      } else {
        setForm((f) => ({ ...f, phone: profile?.phone || '' }))
      }
      setLoading(false)
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const toggleArea = (id) =>
    setSelectedAreas((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))

  const grouped = areas.reduce((acc, a) => {
    const key = a.province || 'Other'
    ;(acc[key] = acc[key] || []).push(a)
    return acc
  }, {})

  const save = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')

    const radius = Number(form.service_radius_km)
    if (!form.business_name.trim()) return setError('Enter your name or business name.')
    if (!form.phone.trim()) return setError('Enter a phone number customers can call.')
    if (selectedAreas.length === 0) return setError('Choose at least one area you serve.')
    if (!radius || radius < 1 || radius > 100) return setError('Service radius must be between 1 and 100 km.')
    if (!plumber && !categoryId) return setError('Could not load the service category. Refresh and try again.')

    setBusy(true)

    const fields = {
      business_name: form.business_name.trim(),
      phone: form.phone.trim(),
      whatsapp: form.whatsapp.trim() || null,
      bio: form.bio.trim() || null,
      service_radius_km: radius,
      availability_status: form.availability_status,
    }
    if (location) {
      fields.latitude = location.latitude
      fields.longitude = location.longitude
    }

    let plumberId = plumber?.id

    if (!plumber) {
      const { data, error: insErr } = await supabase
        .from('plumbers')
        .insert({ ...fields, profile_id: user.id, category_id: categoryId })
        .select('*')
        .single()
      if (insErr) {
        setBusy(false)
        return setError('Could not save your profile: ' + insErr.message)
      }
      setPlumber(data)
      plumberId = data.id
    } else {
      const { data, error: updErr } = await supabase
        .from('plumbers')
        .update(fields)
        .eq('id', plumber.id)
        .select('*')
        .single()
      if (updErr) {
        setBusy(false)
        return setError('Could not save your profile: ' + updErr.message)
      }
      setPlumber(data)
    }

    // Replace service areas
    const del = await supabase.from('plumber_areas').delete().eq('plumber_id', plumberId)
    if (del.error) {
      setBusy(false)
      return setError('Could not update your areas: ' + del.error.message)
    }
    const ins = await supabase
      .from('plumber_areas')
      .insert(selectedAreas.map((area_id) => ({ plumber_id: plumberId, area_id })))
    setBusy(false)
    if (ins.error) return setError('Could not update your areas: ' + ins.error.message)

    setMessage(plumber ? 'Changes saved.' : 'Profile submitted. An administrator will review it.')
  }

  if (loading) return <p className="p-6">Loading…</p>

  const banner = plumber ? STATUS_BANNER[plumber.verification_status] : null
  const input = 'w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5'

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-5 pb-24">
      <div>
        <h1 className="text-2xl font-semibold">
          {plumber ? 'Your plumber profile' : 'Register as a plumber'}
        </h1>
        <p className="mt-1 text-gray-600">
          {plumber
            ? 'Keep your details and availability up to date.'
            : 'Tell us about your work. Every plumber is reviewed by an administrator before appearing in listings.'}
        </p>
      </div>

      {banner && (
        <div className={`rounded-xl border-l-4 p-4 text-sm ${banner.cls}`}>
          <b>Status: {plumber.verification_status}.</b> {banner.text}
        </div>
      )}

      <form onSubmit={save} className="space-y-5">
        <div>
          <label className="mb-1 block font-medium" htmlFor="bn">Name or business name</label>
          <input id="bn" className={input} value={form.business_name} onChange={set('business_name')} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-medium" htmlFor="ph">Phone</label>
            <input id="ph" className={input} placeholder="+263 77 123 4567"
              value={form.phone} onChange={set('phone')} />
          </div>
          <div>
            <label className="mb-1 block font-medium" htmlFor="wa">WhatsApp (optional)</label>
            <input id="wa" className={input} placeholder="Same as phone if blank"
              value={form.whatsapp} onChange={set('whatsapp')} />
          </div>
        </div>

        <div>
          <label className="mb-1 block font-medium" htmlFor="bio">About your work (optional)</label>
          <textarea id="bio" rows={3} maxLength={500} className={input}
            placeholder="Years of experience, the kind of jobs you do…"
            value={form.bio} onChange={set('bio')} />
        </div>

        <div>
          <label className="mb-1 block font-medium" htmlFor="av">Availability right now</label>
          <select id="av" className={input} value={form.availability_status} onChange={set('availability_status')}>
            <option value="available">Available</option>
            <option value="busy">Busy</option>
            <option value="unavailable">Unavailable</option>
          </select>
        </div>

        <div>
          <p className="mb-1 font-medium">Areas you serve</p>
          <div className="max-h-64 space-y-3 overflow-y-auto rounded-xl border bg-white p-3">
            {Object.entries(grouped).map(([province, list]) => (
              <div key={province}>
                <p className="text-sm font-semibold text-gray-700">{province}</p>
                <div className="mt-1 grid gap-1 sm:grid-cols-2">
                  {list.map((a) => (
                    <label key={a.id} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={selectedAreas.includes(a.id)}
                        onChange={() => toggleArea(a.id)} />
                      {a.name === a.city ? a.name : `${a.name}, ${a.city}`}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-1 text-xs text-gray-500">{selectedAreas.length} selected</p>
        </div>

        <div>
          <p className="mb-1 font-medium">Where you work from</p>
          {plumber?.latitude != null && !location && (
            <p className="mb-1 text-sm text-green-700">A base location is saved. Tap the map to change it.</p>
          )}
          <LocationPicker onChange={setLocation} />
          <p className="mt-1 text-xs text-gray-500">
            Used to show how far you are from a customer. Only the distance is shown, not your exact position.
          </p>
        </div>

        <div>
          <label className="mb-1 block font-medium" htmlFor="rad">How far will you travel? (km)</label>
          <input id="rad" type="number" min="1" max="100" className={input}
            value={form.service_radius_km} onChange={set('service_radius_km')} />
        </div>

        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {message && <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{message}</p>}

        <button disabled={busy}
          className="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white disabled:opacity-60">
          {busy ? 'Saving…' : plumber ? 'Save changes' : 'Submit for review'}
        </button>
      </form>
    </main>
  )
}