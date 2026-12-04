export const STATUS_LABELS = {
  submitted: 'Submitted',
  contacted: 'Plumber contacted',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

// The normal order a request moves through
export const STATUS_STEPS = ['submitted', 'contacted', 'in_progress', 'completed']

const STATUS_CHIP = {
  submitted: 'bg-blue-100 text-blue-900',
  contacted: 'bg-yellow-100 text-yellow-900',
  in_progress: 'bg-blue-100 text-blue-900',
  completed: 'bg-green-100 text-green-900',
  cancelled: 'bg-gray-100 text-gray-700',
}

export const statusLabel = (s) => STATUS_LABELS[s] || s
export const statusChip = (s) => STATUS_CHIP[s] || 'bg-gray-100 text-gray-700'