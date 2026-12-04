import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { toSteps } from '../lib/safety'

function Item({ item, types, onChanged }) {
  const [f, setF] = useState({
    title: item.title,
    instructions: item.instructions,
    kind: item.kind,
    problem_type_id: item.problem_type_id || '',
    is_active: item.is_active,
    reviewed_by: item.reviewed_by || '',
  })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const contentChanged = f.title !== item.title || f.instructions !== item.instructions

  const run = async (patch, okMessage) => {
    setBusy(true); setErr(''); setMsg('')
    const { error } = await supabase.from('safety_guidance').update(patch).eq('id', item.id)
    setBusy(false)
    if (error) setErr(error.message)
    else { setMsg(okMessage); onChanged() }
  }

  const base = () => ({
    title: f.title.trim(),
    instructions: f.instructions.trim(),
    kind: f.kind,
    problem_type_id: f.kind === 'electrical_hazard' ? null : f.problem_type_id || null,
    is_active: f.is_active,
    reviewed_by: f.reviewed_by.trim() || null,
  })

  const save = () => {
    if (!f.title.trim() || toSteps(f.instructions).length === 0) {
      setErr('Add a title and at least one step.')
      return
    }
    // Editing the wording means it needs reviewing again.
    run(contentChanged ? { ...base(), reviewed_at: null } : base(), 'Saved.')
  }

  const markReviewed = () => {
    if (!f.reviewed_by.trim()) {
      setErr("Enter the reviewer's name first.")
      return
    }
    run({ ...base(), reviewed_at: new Date().toISOString() }, 'Marked as reviewed.')
  }

  const remove = async () => {
    if (!window.confirm('Delete this guidance?')) return
    const { error } = await supabase.from('safety_guidance').delete().eq('id', item.id)
    if (error) setErr(error.message)
    else onChanged()
  }

  const reviewed = item.reviewed_at && !contentChanged

  return (
    <article className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className={`chip ${reviewed ? 'bg-green-100 text-green-900' : 'bg-red-100 text-red-900'}`}>
          {reviewed
            ? `Reviewed by ${item.reviewed_by} on ${new Date(item.reviewed_at).toLocaleDateString()}`
            : 'Not reviewed yet'}
        </span>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.is_active}
            onChange={(e) => setF({ ...f, is_active: e.target.checked })} />
          Shown to users
        </label>
      </div>

      <div>
        <label className="label">Title</label>
        <input className="field font-semibold" value={f.title} onChange={set('title')} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Type</label>
          <select className="field !text-sm" value={f.kind} onChange={set('kind')}>
            <option value="general">General guidance</option>
            <option value="electrical_hazard">Electrical hazard warning</option>
          </select>
        </div>
        <div>
          <label className="label">Applies to</label>
          <select className="field !text-sm" value={f.problem_type_id}
            onChange={set('problem_type_id')} disabled={f.kind === 'electrical_hazard'}>
            <option value="">Every problem</option>
            {types.map((t) => <option key={t.id} value={t.id}>Only: {t.name}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className="label">Steps</label>
        <textarea rows={7} className="field !text-sm" value={f.instructions}
          onChange={set('instructions')} placeholder="One step per line" />
        <p className="hint">One step per line. Keep each step short and plain.</p>
      </div>

      <div>
        <label className="label">Reviewed by</label>
        <input className="field !text-sm" value={f.reviewed_by} onChange={set('reviewed_by')}
          placeholder="Name and trade, e.g. Tendai M., licensed plumber" />
      </div>

      {err && <p className="alert-error">{err}</p>}
      {msg && <p className="alert-ok">{msg}</p>}

      <div className="flex flex-wrap gap-2">
        <button disabled={busy} onClick={save} className="btn-ghost">Save</button>
        <button disabled={busy} onClick={markReviewed} className="btn-success">Mark as reviewed</button>
        <button disabled={busy} onClick={remove} className="btn-outline-danger">Delete</button>
      </div>
    </article>
  )
}

export default function AdminSafety() {
  const [items, setItems] = useState([])
  const [types, setTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const [g, t] = await Promise.all([
      supabase.from('safety_guidance').select('*').order('sort_order').order('title'),
      supabase.from('problem_types').select('id,name').order('name'),
    ])
    if (g.error) setError(g.error.message)
    setItems(g.data || [])
    setTypes(t.data || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const add = async () => {
    const { error } = await supabase.from('safety_guidance').insert({
      title: 'New guidance',
      instructions: 'Write one step per line.',
      kind: 'general',
      is_active: false,
      sort_order: 50,
    })
    if (error) setError(error.message)
    else load()
  }

  const unreviewed = items.filter((i) => !i.reviewed_at).length

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Safety guidance library</h1>
        <p className="mt-2 text-gray-600">
          This is the only advice the app shows people. The AI can only pick from these items. Have a
          qualified plumber or electrician review each item before launch, then record their name.
        </p>
      </div>

      {unreviewed > 0 && (
        <div className="notice border-red-600 bg-red-50 text-red-900">
          {unreviewed} item{unreviewed > 1 ? 's' : ''} not reviewed yet.
        </div>
      )}
      {error && <p className="alert-error">{error}</p>}
      {loading && <p className="text-gray-600">Loading…</p>}

      <div className="space-y-5">
        {items.map((i) => (
          <Item key={i.id + (i.reviewed_at || '') + i.title + i.instructions}
            item={i} types={types} onChanged={load} />
        ))}
      </div>

      <button onClick={add} className="btn-ghost">+ Add guidance</button>
    </div>
  )
}