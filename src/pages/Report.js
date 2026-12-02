import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import LocationPicker from '../components/LocationPicker'
import { statusLabel } from '../lib/status'
import { detectElectricalHazard } from '../lib/safety'

const MAX_DESC = 1000

export default function Report() {
  const navigate = useNavigate()
  const { user, profile, role, signOut } = useAuth()

  const [areas, setAreas] = useState([])
  const [types, setTypes] = useState([])
  const [categoryId, setCategoryId] = useState(null)
  const [myRequests, setMyRequests] = useState([])
  const [loadingData, setLoadingData] = useState(true)

  const [form, setForm] = useState({
    description: '',
    area_id: '',
    problem_type_id: '',
    address_details: '',
  })
  const [location, setLocation] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [busyText, setBusyText] = useState('Sending…')

  useEffect(() => {
    async function load() {
      const [areasRes, catRes, typesRes, reqRes] = await Promise.all([
        supabase.from('areas').select('id,name,city,province,kind').order('province').order('name'),
        supabase.from('service_categories').select('id').eq('slug', 'plumbing').single(),
        supabase.from('problem_types').select('id,name,slug').order('name'),
        supabase
          .from('requests')
          .select('id,description,status,created_at')
          .order('created_at', { ascending: false })
          .limit(5),
      ])

      if (areasRes.data) {
        setAreas(areasRes.data)
        const pilot = areasRes.data.find((a) => a.name === 'Dzivarasekwa')
        if (pilot) setForm((f) => (f.area_id ? f : { ...f, area_id: pilot.id }))
      }
      if (typesRes.data) {
        setTypes(typesRes.data)
        const unsure = typesRes.data.find((t) => t.slug === 'other-unclear')
        if (unsure) setForm((f) => (f.problem_type_id ? f : { ...f, problem_type_id: unsure.id }))
      }
      if (catRes.data) setCategoryId(catRes.data.id)
      if (reqRes.data) setMyRequests(reqRes.data)
      setLoadingData(false)
    }
    load()
  }, [])

  const grouped = areas.reduce((acc, a) => {
    const key = a.province || 'Other'
    ;(acc[key] = acc[key] || []).push(a)
    return acc
  }, {})

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const electricalMentioned = detectElectricalHazard(form.description)

  const typeLabel = (t) => (t.slug === 'other-unclear' ? 'Not sure / something else' : t.name)

  const submit = async (e) => {
    e.preventDefault()
    setError('')

    if (form.description.trim().length < 10) {
      setError('Please describe the problem in at least a few words (10+ characters).')
      return
    }
    if (!form.area_id) {
      setError('Please choose your area.')
      return
    }
    if (!location && !form.address_details.trim()) {
      setError('Mark the location on the map, or type the address details so a plumber can find you.')
      return
    }
    if (!categoryId) {
      setError('The service category could not be loaded. Refresh the page and try again.')
      return
    }

    setBusy(true)
    setBusyText('Sending…')

    const { data, error: insertError } = await supabase
      .from('requests')
      .insert({
        user_id: user.id,
        category_id: categoryId,
        reported_problem_type_id: form.problem_type_id || null,
        description: form.description.trim(),
        area_id: form.area_id,
        address_details: form.address_details.trim() || null,
        latitude: location?.latitude ?? null,
        longitude: location?.longitude ?? null,
        place_id: location?.place_id || null,
        formatted_address: location?.formatted_address || null,
      })
      .select('id')
      .single()

    if (insertError) {
      setBusy(false)
      setError('Could not save your request: ' + insertError.message)
      return
    }

    // Ask the secure function to classify the request. If it is slow or fails,
    // carry on: safety guidance still works without the AI.
    setBusyText('Choosing safety steps…')
    const classify = supabase.functions
      .invoke('classify-request', { body: { request_id: data.id } })
      .catch(() => null)
    await Promise.race([classify, new Promise((resolve) => setTimeout(resolve, 8000))])

    setBusy(false)
    navigate(`/request/${data.id}`)
  }

  const input = 'w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5'

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-5 pb-24">
      <header className="flex items-center justify-between">
        <Link to="/" className="font-semibold">ResQrush</Link>
        <div className="flex items-center gap-3 text-sm">
          <span>{profile?.full_name}{role === 'admin' ? ' (admin)' : ''}</span>
          <button onClick={signOut} className="rounded-full border px-3 py-1.5">Log out</button>
        </div>
      </header>

      <div>
        <h1 className="text-2xl font-semibold">Report a plumbing emergency</h1>
        <p className="mt-1 text-gray-600">
          Tell us what is happening and where. We cover burst pipes, leaking pipes, and blocked drains.
        </p>
      </div>

      <div className="rounded-xl border-l-4 border-red-600 bg-red-50 p-4 text-sm">
        <b>Safety first.</b> If water is touching or near electrical sockets, switches, or equipment, stay away
        from it and do not touch anything electrical. If anyone is in danger, move to a safe place and
        contact your local emergency services.
      </div>

      <form onSubmit={submit} className="space-y-5">
        <div>
          <label className="mb-1 block font-medium" htmlFor="type">What kind of problem is it?</label>
          <select id="type" className={input} value={form.problem_type_id} onChange={set('problem_type_id')}>
            {types.map((t) => (
              <option key={t.id} value={t.id}>{typeLabel(t)}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block font-medium" htmlFor="desc">What happened?</label>
          <textarea
            id="desc"
            className={input}
            rows={4}
            maxLength={MAX_DESC}
            placeholder="Example: A pipe under the kitchen sink has burst and water is covering the floor."
            value={form.description}
            onChange={set('description')}
          />
          <p className="mt-1 text-right text-xs text-gray-500">
            {form.description.length}/{MAX_DESC}
          </p>
          <p className="text-xs text-gray-500">
            To pick the right safety steps, only this description is checked by an AI service. Your name,
            phone number, and location are not sent to it. Please do not include personal details here.
          </p>
          {electricalMentioned && (
            <p className="mt-2 rounded-xl border-l-4 border-red-600 bg-red-50 p-3 text-sm">
              <b>You mentioned something electrical.</b> Keep away from the water and do not touch sockets,
              switches, appliances, or the distribution board while water is near them.
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block font-medium" htmlFor="area">Your area</label>
          <select id="area" className={input} value={form.area_id} onChange={set('area_id')}>
            <option value="">{loadingData ? 'Loading areas…' : 'Choose your area'}</option>
            {Object.entries(grouped).map(([province, list]) => (
              <optgroup key={province} label={province}>
                {list.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name === a.city ? a.name : `${a.name}, ${a.city}`}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div>
          <p className="mb-1 font-medium">Where is the problem?</p>
          <LocationPicker onChange={setLocation} />
        </div>

        <div>
          <label className="mb-1 block font-medium" htmlFor="addr">Address details (optional if you marked the map)</label>
          <input
            id="addr"
            className={input}
            placeholder="Street, house number, landmarks, gate colour…"
            value={form.address_details}
            onChange={set('address_details')}
          />
        </div>

        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}

        <button
          disabled={busy || loadingData}
          className="w-full rounded-xl bg-red-600 py-3 text-lg font-semibold text-white disabled:opacity-60"
        >
          {busy ? busyText : 'Send request'}
        </button>
      </form>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Your recent requests</h2>
        {myRequests.length === 0 ? (
          <p className="text-sm text-gray-600">You have not sent any requests yet.</p>
        ) : (
          <ul className="divide-y rounded-xl border bg-white">
            {myRequests.map((r) => (
              <li key={r.id}>
                <Link to={`/request/${r.id}`} className="block p-3 hover:bg-gray-50">
                  <p className="truncate">{r.description}</p>
                  <p className="text-xs text-gray-500">
                    {statusLabel(r.status)} · {new Date(r.created_at).toLocaleString()}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}