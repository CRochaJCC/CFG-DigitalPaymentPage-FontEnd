const MINIMUM_BIRTH_YEAR = 1900

export function getAdultEligibilityCutoff(today = new Date()) {
  const year = today.getFullYear() - 18
  const month = today.getMonth()
  const lastDayOfMonth = new Date(year, month + 1, 0).getDate()

  return new Date(year, month, Math.min(today.getDate(), lastDayOfMonth))
}

export function getEligibleBirthYears(today = new Date()) {
  const latestYear = getAdultEligibilityCutoff(today).getFullYear()
  const yearCount = Math.max(latestYear - MINIMUM_BIRTH_YEAR + 1, 0)

  return Array.from({ length: yearCount }, (_, index) => latestYear - index)
}

export function isValidCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

export function isAdultDateOfBirth(value, today = new Date()) {
  if (!isValidCalendarDate(value)) {
    return false
  }

  const [year, month, day] = value.split('-').map(Number)
  const dateOfBirth = new Date(year, month - 1, day)

  return dateOfBirth <= getAdultEligibilityCutoff(today)
}
