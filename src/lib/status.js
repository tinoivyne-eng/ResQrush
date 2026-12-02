export const STATUS_LABELS = {
  submitted: 'Submitted',
  contacted: 'Plumber contacted',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export const statusLabel = (s) => STATUS_LABELS[s] || s