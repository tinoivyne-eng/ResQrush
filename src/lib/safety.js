import { supabase } from './supabase'

// Built-in copy. Shown if the database cannot be reached, so safety advice
// never depends on the network or the AI. Keep it in step with the database.
export const FALLBACK_BLOCKS = {
  general: {
    id: 'fallback-general',
    kind: 'general',
    title: 'First, stay safe',
    steps: [
      'If anyone is hurt or in danger, move to a safe place and contact your local emergency services.',
      'If water is escaping and spreading, turn off the main water supply if you can reach it safely.',
      'Wet floors are slippery. Walk carefully and keep children and pets away from the area.',
      'This is general safety information. It does not diagnose the problem and does not replace a qualified plumber.',
    ],
  },
  electrical: {
    id: 'fallback-electrical',
    kind: 'electrical_hazard',
    title: 'Water near electricity',
    steps: [
      'Keep away from the water and from anything electrical that is in or near it.',
      'Do not touch sockets, switches, plugs, appliances, or the distribution board while standing in or near water.',
      'If you cannot switch the power off safely, stay away and contact a qualified electrician or your electricity supplier.',
    ],
  },
}

const ELECTRICAL_WORDS = [
  'socket', 'switch', 'plug', 'electric', 'electrical', 'electricity', 'wire', 'wiring',
  'cable', 'extension cord', 'spark', 'shock', 'db board', 'distribution board',
  'breaker', 'fuse', 'geyser', 'appliance', 'stove', 'fridge', 'light fitting', 'magetsi',
]

// Simple keyword check. Works without the AI. A false alarm only shows an extra warning.
export function detectElectricalHazard(text = '') {
  const t = String(text).toLowerCase()
  return ELECTRICAL_WORDS.some((w) => new RegExp(`\\b${w}(s|es)?\\b`).test(t))
}

export function toSteps(instructions = '') {
  return String(instructions)
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
}

// Returns active guidance rows, or null if the database cannot be reached.
export async function fetchGuidance() {
  try {
    const { data, error } = await supabase
      .from('safety_guidance')
      .select('id, problem_type_id, kind, title, instructions, sort_order, problem_types(slug)')
      .eq('is_active', true)
      .order('sort_order')
    if (error || !data || data.length === 0) return null
    return data
  } catch {
    return null
  }
}