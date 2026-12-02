// Turns a Zimbabwean number into the format WhatsApp needs (digits only, country code first).
export function toWhatsAppNumber(raw) {
  if (!raw) return ''
  let d = String(raw).replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  if (d.startsWith('0')) d = '263' + d.slice(1)
  return d
}

// Keeps digits and a leading + for tel: links.
export function toTel(raw) {
  return String(raw || '').replace(/[^\d+]/g, '')
}