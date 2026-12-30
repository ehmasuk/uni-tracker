const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function isValidDateString(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false

  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

/** ISO YYYY-MM-DD values sort lexicographically in chronological order. */
export function isDateRangeValid(start: string, end: string): boolean {
  if (!isValidDateString(start) || !isValidDateString(end)) return false
  return start <= end
}
