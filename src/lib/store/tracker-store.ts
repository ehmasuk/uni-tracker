import type { Application, CellValue, TrackerColumn, TrackerSnapshot } from "@/lib/types"
import {
  APPLIED_DATE_KEY,
  LIMITS,
  validateCellValue,
  validateColumnDefinition,
  type ColumnDefinition,
} from "@/lib/validation"

export type { ColumnDefinition }

export const TRASH_TTL_MS = 30 * 24 * 60 * 60 * 1000
const POSITION_STEP = 1000

export interface TrackerStore {
  load(): Promise<TrackerSnapshot>
  save(snapshot: TrackerSnapshot): Promise<TrackerSnapshot>
  addApplication(
    snapshot: TrackerSnapshot,
    statusKey?: string,
    initialValues?: Record<string, CellValue>
  ): Promise<{ snapshot: TrackerSnapshot; application: Application }>
  duplicateApplication(
    snapshot: TrackerSnapshot,
    applicationKey: string
  ): Promise<{ snapshot: TrackerSnapshot; application: Application } | null>
  updateCell(
    snapshot: TrackerSnapshot,
    applicationKey: string,
    column: TrackerColumn,
    value: CellValue
  ): Promise<TrackerSnapshot | null>
  addColumn(
    snapshot: TrackerSnapshot,
    definition: ColumnDefinition
  ): Promise<TrackerSnapshot | null>
  updateColumn(
    snapshot: TrackerSnapshot,
    columnKey: string,
    patch: Partial<ColumnDefinition>
  ): Promise<TrackerSnapshot | null>
  reorderColumn(
    snapshot: TrackerSnapshot,
    columnKey: string,
    delta: number
  ): Promise<TrackerSnapshot | null>
  setColumnDeletedAt(
    snapshot: TrackerSnapshot,
    columnKey: string,
    deletedAt: string | null
  ): Promise<TrackerSnapshot>
  moveApplication(
    snapshot: TrackerSnapshot,
    applicationKey: string,
    statusKey: string
  ): Promise<TrackerSnapshot | null>
  deleteApplication(
    snapshot: TrackerSnapshot,
    applicationKey: string
  ): Promise<TrackerSnapshot>
}

function localDateString(now: Date): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function applyAppliedDateDefault(
  values: Record<string, CellValue>,
  statusKey: string,
  now: Date
): Record<string, CellValue> {
  if (statusKey !== "applied") return values
  const current = values[APPLIED_DATE_KEY]
  if (current !== undefined && current !== "") return values
  return { ...values, [APPLIED_DATE_KEY]: localDateString(now) }
}

function nextPosition(snapshot: TrackerSnapshot, statusKey: string): number {
  const positions = snapshot.applications
    .filter((app) => app.statusKey === statusKey)
    .map((app) => app.position)
  return positions.length === 0 ? POSITION_STEP : Math.max(...positions) + POSITION_STEP
}

function activeColumns(snapshot: TrackerSnapshot): TrackerColumn[] {
  return snapshot.columns
    .filter((column) => !column.deletedAt)
    .sort((a, b) => a.position - b.position)
}

function uniqueColumnKey(name: string, existing: TrackerColumn[]): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 90) || "column"
  let key = base
  let counter = 1
  while (existing.some((column) => column.key === key)) {
    const suffix = `-${counter}`
    key = `${base.slice(0, 100 - suffix.length)}${suffix}`
    counter += 1
  }
  return key
}

function validColumnDefinition(definition: ColumnDefinition): boolean {
  return validateColumnDefinition(definition) !== null
}

export function addApplicationToSnapshot(
  snapshot: TrackerSnapshot,
  statusKey?: string,
  now = new Date(),
  initialValues?: Record<string, CellValue>
): { snapshot: TrackerSnapshot; application: Application } | null {
  if (snapshot.applications.length >= LIMITS.APPLICATIONS) return null

  const resolvedStatusKey =
    statusKey && snapshot.statuses.some((s) => s.key === statusKey && !s.deletedAt)
      ? statusKey
      : snapshot.statuses.find((s) => s.isDefault && !s.deletedAt)?.key

  if (!resolvedStatusKey) return null

  const values: Record<string, CellValue> = {}
  if (initialValues) {
    for (const column of activeColumns(snapshot)) {
      if (
        column.statusKeys.length > 0 &&
        !column.statusKeys.includes(resolvedStatusKey)
      ) {
        continue
      }
      const raw = initialValues[column.key]
      if (raw === undefined) continue
      const normalized = validateCellValue(column, raw, values)
      if (normalized === null) return null
      if (normalized === "") continue
      if (column.type === "checkbox" && normalized === false) continue
      values[column.key] = normalized
    }
  }

  const application: Application = {
    key: crypto.randomUUID(),
    statusKey: resolvedStatusKey,
    position: nextPosition(snapshot, resolvedStatusKey),
    values: applyAppliedDateDefault(values, resolvedStatusKey, now),
    updatedAt: now.toISOString(),
    deletedAt: null,
  }

  return {
    snapshot: { ...snapshot, applications: [...snapshot.applications, application] },
    application,
  }
}

export function duplicateApplicationInSnapshot(
  snapshot: TrackerSnapshot,
  applicationKey: string,
  now = new Date()
): { snapshot: TrackerSnapshot; application: Application } | null {
  if (snapshot.applications.length >= LIMITS.APPLICATIONS) return null

  const source = snapshot.applications.find((app) => app.key === applicationKey)
  if (!source || source.deletedAt) return null

  const statusAvailable = snapshot.statuses.some(
    (status) => status.key === source.statusKey && !status.deletedAt
  )
  if (!statusAvailable) return null

  const duplicateBase: Application = {
    key: crypto.randomUUID(),
    statusKey: source.statusKey,
    position: source.position,
    values: { ...source.values },
    updatedAt: now.toISOString(),
    deletedAt: null,
  }

  const siblings = snapshot.applications
    .filter((app) => app.statusKey === source.statusKey)
    .sort((a, b) => a.position - b.position)
  const sourceIndex = siblings.findIndex((app) => app.key === source.key)
  siblings.splice(sourceIndex + 1, 0, duplicateBase)

  const positions = new Map(
    siblings.map((app, index) => [app.key, (index + 1) * POSITION_STEP])
  )
  const application: Application = {
    ...duplicateBase,
    position: positions.get(duplicateBase.key)!,
  }

  const applications = [
    ...snapshot.applications.map((app) => {
      const position = positions.get(app.key)
      return position === undefined || position === app.position
        ? app
        : { ...app, position }
    }),
    application,
  ]

  return {
    snapshot: { ...snapshot, applications },
    application,
  }
}

export function updateCellInSnapshot(
  snapshot: TrackerSnapshot,
  applicationKey: string,
  column: TrackerColumn,
  value: CellValue,
  now = new Date()
): TrackerSnapshot | null {
  const target = snapshot.applications.find((app) => app.key === applicationKey)
  if (!target || target.deletedAt) return null

  const normalized = validateCellValue(column, value, target.values)
  if (normalized === null) return null

  return {
    ...snapshot,
    applications: snapshot.applications.map((app) =>
      app.key === applicationKey
        ? {
            ...app,
            values: { ...app.values, [column.key]: normalized },
            updatedAt: now.toISOString(),
          }
        : app
    ),
  }
}

export function moveApplicationInSnapshot(
  snapshot: TrackerSnapshot,
  applicationKey: string,
  statusKey: string,
  now = new Date()
): TrackerSnapshot | null {
  const target = snapshot.applications.find((app) => app.key === applicationKey)
  const status = snapshot.statuses.find((s) => s.key === statusKey && !s.deletedAt)
  if (!target || target.deletedAt || !status) return null
  if (target.statusKey === statusKey) return snapshot

  const position = nextPosition(snapshot, statusKey)
  return {
    ...snapshot,
    applications: snapshot.applications.map((app) =>
      app.key === applicationKey
        ? {
            ...app,
            statusKey,
            position,
            values: applyAppliedDateDefault(app.values, statusKey, now),
            updatedAt: now.toISOString(),
          }
        : app
    ),
  }
}

export function setApplicationDeletedAt(
  snapshot: TrackerSnapshot,
  applicationKey: string,
  deletedAt: string | null,
  now = new Date()
): TrackerSnapshot {
  return {
    ...snapshot,
    applications: snapshot.applications.map((app) =>
      app.key === applicationKey
        ? { ...app, deletedAt, updatedAt: now.toISOString() }
        : app
    ),
  }
}

export function addColumnToSnapshot(
  snapshot: TrackerSnapshot,
  definition: ColumnDefinition
): TrackerSnapshot | null {
  const base = purgeExpiredTrashInSnapshot(snapshot)
  if (!validColumnDefinition(definition)) return null
  if (base.columns.length >= LIMITS.COLUMNS) return null

  const activeStatusKeys = new Set(
    base.statuses.filter((status) => !status.deletedAt).map((status) => status.key)
  )
  const positions = base.columns.map((column) => column.position)
  const column: TrackerColumn = {
    key: uniqueColumnKey(definition.name.trim(), base.columns),
    name: definition.name.trim(),
    type: definition.type,
    builtIn: false,
    options: definition.type === "dropdown" ? [...definition.options] : [],
    statusKeys: [...new Set(definition.statusKeys)].filter((key) =>
      activeStatusKeys.has(key)
    ),
    position: positions.length === 0 ? POSITION_STEP : Math.max(...positions) + POSITION_STEP,
    deletedAt: null,
  }
  return { ...base, columns: [...base.columns, column] }
}

export function updateColumnInSnapshot(
  snapshot: TrackerSnapshot,
  columnKey: string,
  patch: Partial<ColumnDefinition>
): TrackerSnapshot | null {
  const target = snapshot.columns.find((column) => column.key === columnKey)
  if (!target || target.deletedAt) return null

  const activeStatusKeys = new Set(
    snapshot.statuses.filter((status) => !status.deletedAt).map((status) => status.key)
  )
  const candidate: ColumnDefinition = {
    name: patch.name ?? target.name,
    type: target.builtIn ? target.type : (patch.type ?? target.type),
    options: target.builtIn
      ? target.options
      : (patch.options ?? target.options),
    statusKeys: patch.statusKeys ?? target.statusKeys,
  }
  if (!validColumnDefinition(candidate)) return null

  return {
    ...snapshot,
    columns: snapshot.columns.map((column) =>
      column.key === columnKey
        ? {
            ...column,
            name: candidate.name.trim(),
            type: candidate.type,
            options: candidate.type === "dropdown" ? [...candidate.options] : [],
            statusKeys: [...new Set(candidate.statusKeys)].filter((key) =>
              activeStatusKeys.has(key)
            ),
          }
        : column
    ),
  }
}

export function reorderColumnInSnapshot(
  snapshot: TrackerSnapshot,
  columnKey: string,
  delta: number
): TrackerSnapshot | null {
  const ordered = activeColumns(snapshot)
  const index = ordered.findIndex((column) => column.key === columnKey)
  const targetIndex = index + delta
  if (index === -1 || targetIndex < 0 || targetIndex >= ordered.length) return null

  const reordered = [...ordered]
  const [moved] = reordered.splice(index, 1)
  reordered.splice(targetIndex, 0, moved)
  const positions = new Map(
    reordered.map((column, i) => [column.key, (i + 1) * POSITION_STEP])
  )

  return {
    ...snapshot,
    columns: snapshot.columns.map((column) =>
      positions.has(column.key)
        ? { ...column, position: positions.get(column.key)! }
        : column
    ),
  }
}

export function setColumnDeletedAt(
  snapshot: TrackerSnapshot,
  columnKey: string,
  deletedAt: string | null,
  now = new Date()
): TrackerSnapshot {
  const target = snapshot.columns.find((column) => column.key === columnKey)
  if (!target || target.builtIn) return snapshot

  const base = deletedAt === null ? purgeExpiredTrashInSnapshot(snapshot, now) : snapshot
  if (deletedAt === null && base.columns.length >= LIMITS.COLUMNS) return snapshot

  return {
    ...base,
    columns: base.columns.map((column) =>
      column.key === columnKey ? { ...column, deletedAt } : column
    ),
  }
}

export function purgeExpiredTrashInSnapshot(
  snapshot: TrackerSnapshot,
  now = new Date()
): TrackerSnapshot {
  const cutoff = now.getTime() - TRASH_TTL_MS
  const applications = snapshot.applications.filter((app) => {
    if (!app.deletedAt) return true
    const deleted = Date.parse(app.deletedAt)
    return Number.isNaN(deleted) || deleted >= cutoff
  })
  const expiredColumnKeys = new Set(
    snapshot.columns
      .filter((column) => {
        if (!column.deletedAt || column.builtIn) return false
        const deleted = Date.parse(column.deletedAt)
        return !Number.isNaN(deleted) && deleted < cutoff
      })
      .map((column) => column.key)
  )
  if (expiredColumnKeys.size === 0) {
    return { ...snapshot, applications }
  }

  return {
    ...snapshot,
    columns: snapshot.columns.filter((column) => !expiredColumnKeys.has(column.key)),
    applications: applications.map((app) => {
      const values = { ...app.values }
      for (const key of expiredColumnKeys) delete values[key]
      return { ...app, values }
    }),
  }
}
