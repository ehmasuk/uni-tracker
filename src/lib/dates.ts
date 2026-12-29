import type { CellValue } from "@/lib/types"

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const MS_PER_DAY = 86_400_000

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

export type DateColor = "green" | "yellow" | "red"

type DateColumnKind = "start" | "end"

function dateColumnKind(columnKey: string): DateColumnKind | null {
  if (columnKey === "start-date" || columnKey === "start") return "start"
  if (columnKey === "end-date" || columnKey === "end") return "end"
  return null
}

function localDateString(today: Date): string {
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, "0")
  const day = String(today.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

/** Whole days from `from` to `to` using calendar dates (DST-safe). */
function daysBetween(from: string, to: string): number {
  const [fromYear, fromMonth, fromDay] = from.split("-").map(Number)
  const [toYear, toMonth, toDay] = to.split("-").map(Number)
  return Math.round(
    (Date.UTC(toYear, toMonth - 1, toDay) -
      Date.UTC(fromYear, fromMonth - 1, fromDay)) /
      MS_PER_DAY
  )
}

function parseDateInput(
  value: CellValue | undefined,
  columnKey: string,
  today: Date
): { kind: DateColumnKind; date: string; daysFromToday: number } | null {
  const kind = dateColumnKind(columnKey)
  if (!kind || typeof value !== "string" || !isValidDateString(value)) return null
  return { kind, date: value, daysFromToday: daysBetween(localDateString(today), value) }
}

/** Returns the color for a start/end date cell, or null when there is no valid date. */
export function dateColor(
  value: CellValue | undefined,
  columnKey: string,
  today = new Date()
): DateColor | null {
  const parsed = parseDateInput(value, columnKey, today)
  if (!parsed) return null

  if (parsed.kind === "start") {
    return parsed.daysFromToday > 0 ? "green" : "red"
  }
  if (parsed.daysFromToday < 0) return "red"
  return parsed.daysFromToday <= 30 ? "yellow" : "green"
}

/** Returns the text label for a start/end date cell ("—" when there is no valid date). */
export function dateLabel(
  value: CellValue | undefined,
  columnKey: string,
  today = new Date()
): string {
  const parsed = parseDateInput(value, columnKey, today)
  if (!parsed) return "—"

  if (parsed.kind === "start") {
    return parsed.daysFromToday > 0
      ? `Opens in ${parsed.daysFromToday} days`
      : "Open"
  }
  if (parsed.daysFromToday < 0) return "Closed"
  if (parsed.daysFromToday <= 30) return `${parsed.daysFromToday} days left`
  return ""
}
