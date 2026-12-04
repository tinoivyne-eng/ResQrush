export const STATUS_LABELS = {
  submitted: 'Submitted',
  contacted: 'Plumber contacted',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

// The normal order a request moves through
export const STATUS_STEPS = ['submitted', 'contacted', 'in_progress', 'completed']

export const statusLabel = (s) => STATUS_LABELS[s] || s