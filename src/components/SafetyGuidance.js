import { useEffect, useState } from 'react'
import { FALLBACK_BLOCKS, detectElectricalHazard, fetchGuidance, toSteps } from '../lib/safety'

function Block({ block }) {
  const electrical = block.kind === 'electrical_hazard'
  return (
    <section
      className={`rounded-xl border-l-4 p-4 ${
        electrical ? 'border-red-600 bg-red-50' : 'border-blue-600 bg-blue-50'
      }`}
    >
      <h2 className="font-semibold">{block.title}</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
        {block.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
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
    <div className="space-y-3">
      {blocks.map((b) => (
        <Block key={b.id} block={b} />
      ))}
    </div>
  )
}