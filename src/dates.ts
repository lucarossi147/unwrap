const day = 86_400_000
const italian = new Intl.DateTimeFormat('it', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

export const formatDate = (iso: string) => italian.format(new Date(iso))

/** Calendar days from `today` (local time zone) to the ISO date. */
export const daysUntil = (iso: string, today: Date) =>
  Math.round((Date.parse(iso) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / day)

export const describeArrival = (iso: string, today: Date) => {
  const days = daysUntil(iso, today)
  return days < 0 ? 'Dovrebbe essere già arrivato'
    : days === 0 ? 'Arriva oggi'
    : days === 1 ? 'Arriva domani'
    : `Arriva ${formatDate(iso)}, tra ${days} giorni`
}
