import type { Application, CellValue, TrackerColumn, TrackerSnapshot } from "@/lib/types"
import { LIMITS, validateCellValue } from "@/lib/validation"

export const TRASH_TTL_MS = 30 * 24 * 60 * 60 * 1000
const POSITION_STEP = 1000

export interface TrackerStore {
  load(): Promise<TrackerSnapshot>
  addApplication(
    snapshot: TrackerSnapshot,
    statusKey?: string
  ): Promise<{ snapshot: TrackerSnapshot; application: Application }>
  updateCell(
    snapshot: TrackerSnapshot,
    applicationKey: string,
    column: TrackerColumn,
    value: CellValue
  ): Promise<TrackerSnapshot | null>
  moveApplication(
    snapshot: TrackerSnapshot,
    applicationKey: string,
    statusKey: string
  ): Promise<TrackerSnapshot | null>
  deleteApplication(
    snapshot: TrackerSnapshot,
    applicationKey: string
  ): Promise<TrackerSnapshot>
  restoreApplication(
    snapshot: TrackerSnapshot,
    applicationKey: string
  ): Promise<TrackerSnapshot>
  purgeExpiredTrash(
    snapshot: TrackerSnapshot,
    now?: Date
  ): Promise<TrackerSnapshot>
}

function nextPosition(snapshot: TrackerSnapshot, statusKey: string): number {
  const positions = snapshot.applications
    .filter((app) => app.statusKey === statusKey)
    .map((app) => app.position)
  return positions.length === 0 ? POSITION_STEP : Math.max(...positions) + POSITION_STEP
}

export function addApplicationToSnapshot(
  snapshot: TrackerSnapshot,
  statusKey?: string,
  now = new Date()
): { snapshot: TrackerSnapshot; application: Application } | null {
  if (snapshot.applications.length >= LIMITS.APPLICATIONS) return null

  const resolvedStatusKey =
    statusKey && snapshot.statuses.some((s) => s.key === statusKey && !s.deletedAt)
      ? statusKey
      : snapshot.statuses.find((s) => s.isDefault && !s.deletedAt)?.key

  if (!resolvedStatusKey) return null

  const application: Application = {
    key: crypto.randomUUID(),
    statusKey: resolvedStatusKey,
    position: nextPosition(snapshot, resolvedStatusKey),
    values: {},
    updatedAt: now.toISOString(),
    deletedAt: null,
  }

  return {
    snapshot: { ...snapshot, applications: [...snapshot.applications, application] },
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

export function purgeExpiredTrashInSnapshot(
  snapshot: TrackerSnapshot,
  now = new Date()
): TrackerSnapshot {
  const cutoff = now.getTime() - TRASH_TTL_MS
  return {
    ...snapshot,
    applications: snapshot.applications.filter((app) => {
      if (!app.deletedAt) return true
      const deleted = Date.parse(app.deletedAt)
      return Number.isNaN(deleted) || deleted >= cutoff
    }),
  }
}
