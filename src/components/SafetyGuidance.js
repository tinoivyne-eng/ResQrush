import { useEffect, useState } from 'react'
import { FALLBACK_BLOCKS, detectElectricalHazard, fetchGuidance, toSteps } from '../lib/safety'

function Block({ block }) {
  const electrical = block.kind === 'electrical_hazard'
  return (
    <section
      className={`rounded-2xl border p-5 sm:p-6 ${
        electrical ? 'border-red-600/60 bg-red-50' : 'border-gray-300/60 bg-white/70'
      }`}
    >
      <div className="mb-4 flex items-center gap-2.5">
        <span className={`h-2.5 w-2.5 rounded-full ${electrical ? 'bg-alarm' : 'bg-signal'}`} />
        <h2 className={`font-display text-lg font-bold ${electrical ? 'text-red-800' : ''}`}>
          {block.title}
        </h2>
      </div>
      <ol className="space-y-3 text-[15px] leading-relaxed">
        {block.steps.map((s, i) => (
          <li key={s} className="flex gap-3">
            <span
              className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
                electrical ? 'bg-alarm text-abyss' : 'bg-blue-100 text-blue-900'
              }`}
            >
              {i + 1}
            </span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

export default function SafetyGuidance({ problemTypeId = null, electrical = false, description = '' }) {
  const [rows, setRows] = useState(undefined) // undefined = loading, null = unavailable

  useEffect(() => {
    let alive = true
    fetchGuidance().then((r) => alive && setRows(r))
    return () => {
      alive = false
    }
  }, [])

  const showElectrical = electrical || detectElectricalHazard(description)

  let blocks
  if (rows) {
    const toBlock = (r) => ({ id: r.id, kind: r.kind, title: r.title, steps: toSteps(r.instructions) })
    const general = rows.filter((r) => r.kind === 'general' && !r.problem_type_id)
    const elec = rows.filter((r) => r.kind === 'electrical_hazard')
    const specific = rows.filter(
      (r) =>
        r.problem_type_id &&
        (problemTypeId ? r.problem_type_id === problemTypeId : r.problem_types?.slug === 'other-unclear')
    )
    blocks = [...(showElectrical ? elec : []), ...specific, ...general].map(toBlock)
  } else {
    // Still loading, or the database could not be reached: show the built-in copy.
    blocks = [
      ...(showElectrical ? [FALLBACK_BLOCKS.electrical] : []),
      FALLBACK_BLOCKS.general,
    ]
  }

  return (
    <div className="space-y-4">
      {blocks.map((b) => (
        <Block key={b.id} block={b} />
      ))}
    </div>
  )
}