import { z } from "zod"

import { isValidDateString, isDateRangeValid } from "@/lib/dates"
import type { Application, CellValue, TrackerColumn } from "@/lib/types"

export const LIMITS = {
  STATUSES: 100,
  COLUMNS: 200,
  APPLICATIONS: 5000,
  TEXT: 2000,
} as const

export const START_DATE_KEY = "start-date"
export const END_DATE_KEY = "end-date"
export const APPLIED_DATE_KEY = "applied-date"

const cellValueSchema = z.union([
  z.string().max(LIMITS.TEXT),
  z.number().finite(),
  z.boolean(),
])

const statusSchema = z.object({
  key: z.string().min(1).max(100),
  name: z.string().min(1).max(100),
  color: z.string().min(1).max(50),
  position: z.number().finite(),
  isDefault: z.boolean(),
  deletedAt: z.string().nullable(),
})

const columnSchema = z.object({
  key: z.string().min(1).max(100),
  name: z.string().min(1).max(100),
  type: z.enum([
    "text",
    "long text",
    "number",
    "date",
    "dropdown",
    "checkbox",
    "link",
  ]),
  builtIn: z.boolean(),
  options: z.array(z.string().max(100)).max(100),
  statusKeys: z.array(z.string().max(100)).max(LIMITS.STATUSES),
  position: z.number().finite(),
  deletedAt: z.string().nullable(),
})

const applicationSchema = z.object({
  key: z.string().min(1).max(100),
  statusKey: z.string().min(1).max(100),
  position: z.number().finite(),
  values: z.record(z.string().max(100), cellValueSchema),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
})

export const snapshotSchema = z.object({
  version: z.literal(1),
  statuses: z.array(statusSchema).max(LIMITS.STATUSES),
  columns: z.array(columnSchema).max(LIMITS.COLUMNS),
  applications: z.array(applicationSchema).max(LIMITS.APPLICATIONS),
})

export const columnTypeSchema = columnSchema.shape.type

export const columnDefinitionSchema = z.object({
  name: z.string().trim().min(1).max(100),
  type: columnTypeSchema,
  options: z.array(z.string().max(100)).max(100),
  statusKeys: z.array(z.string().max(100)).max(LIMITS.STATUSES),
})

export type ColumnDefinition = z.infer<typeof columnDefinitionSchema>

/** Returns the normalized definition, or null when invalid. */
export function validateColumnDefinition(input: unknown): ColumnDefinition | null {
  const parsed = columnDefinitionSchema.safeParse(input)
  return parsed.success ? parsed.data : null
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      Boolean(url.hostname)
    )
  } catch {
    return false
  }
}

/** Returns the normalized value, or null when the edit is invalid. */
export function validateCellValue(
  column: TrackerColumn,
  value: CellValue,
  currentValues: Record<string, CellValue>
): CellValue | null {
  if (typeof value === "string" && value.length > LIMITS.TEXT) return null

  switch (column.type) {
    case "number": {
      if (value === "") return ""
      const candidate = typeof value === "number" ? value : Number(value)
      return Number.isFinite(candidate) ? candidate : null
    }
    case "date": {
      if (value === "") return ""
      if (typeof value !== "string" || !isValidDateString(value)) return null
      if (column.key === START_DATE_KEY) {
        const end = currentValues[END_DATE_KEY]
        if (typeof end === "string" && end !== "" && !isDateRangeValid(value, end)) {
          return null
        }
      }
      if (column.key === END_DATE_KEY) {
        const start = currentValues[START_DATE_KEY]
        if (typeof start === "string" && start !== "" && !isDateRangeValid(start, value)) {
          return null
        }
      }
      return value
    }
    case "dropdown": {
      if (value === "") return ""
      return typeof value === "string" && column.options.includes(value)
        ? value
        : null
    }
    case "checkbox":
      return typeof value === "boolean" ? value : null
    case "link":
    case "long text":
    case "text":
      return typeof value === "string" ? value : null
  }
}

export function validateApplicationDates(application: Application): boolean {
  const start = application.values[START_DATE_KEY]
  const end = application.values[END_DATE_KEY]
  if (start === "" || start === undefined) return true
  if (end === "" || end === undefined) return true
  if (typeof start !== "string" || typeof end !== "string") return false
  return isDateRangeValid(start, end)
}
