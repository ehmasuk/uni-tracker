import {
  createDefaultSnapshot,
  DEFAULT_APPLIED_DATE_STATUS_KEYS,
  migrateApplyViaBothToVpd,
  migrateIeltsToLanguage,
  migrateLateArrivalAndDeferralToLongText,
  pruneRemovedDefaultStatuses,
  removePriorityColumn,
  renameDefaultDateColumns,
} from "@/lib/store/defaults"
import {
  addApplicationToSnapshot,
  addColumnToSnapshot,
  duplicateApplicationInSnapshot,
  moveApplicationInSnapshot,
  reorderColumnInSnapshot,
  updateCellInSnapshot,
  updateColumnInSnapshot,
  type ColumnDefinition,
  type TrackerStore,
} from "@/lib/store/tracker-store"
import type { CellValue, TrackerColumn, TrackerSnapshot } from "@/lib/types"
import { snapshotSchema } from "@/lib/validation"

export const GUEST_STORAGE_KEY = "uni-tracker:guest"

export class StorageError extends Error {}

/** One-time seed for guest snapshots saved before Applied date had status applicability. */
export function seedAppliedDateApplicability(
  snapshot: TrackerSnapshot
): TrackerSnapshot {
  const appliedDate = snapshot.columns.find((column) => column.key === "applied-date")
  if (
    !appliedDate ||
    !appliedDate.builtIn ||
    appliedDate.deletedAt ||
    appliedDate.statusKeys.length > 0
  ) {
    return snapshot
  }
  return {
    ...snapshot,
    columns: snapshot.columns.map((column) =>
      column.key === "applied-date"
        ? { ...column, statusKeys: [...DEFAULT_APPLIED_DATE_STATUS_KEYS] }
        : column
    ),
  }
}

function getStorage(): Storage | null {
  try {
    if (typeof window === "undefined") return null
    return window.localStorage
  } catch {
    return null
  }
}

function writeSnapshot(snapshot: TrackerSnapshot): void {
  const storage = getStorage()
  if (!storage) throw new StorageError("Browser storage is unavailable")

  const parsed = snapshotSchema.safeParse(snapshot)
  if (!parsed.success) throw new StorageError("Invalid guest data")

  try {
    storage.setItem(GUEST_STORAGE_KEY, JSON.stringify(parsed.data))
  } catch {
    throw new StorageError("Could not save guest data")
  }
}

export class LocalStore implements TrackerStore {
  async load(): Promise<TrackerSnapshot> {
    const storage = getStorage()
    if (!storage) return createDefaultSnapshot()

    let raw: string | null
    try {
      raw = storage.getItem(GUEST_STORAGE_KEY)
    } catch {
      return createDefaultSnapshot()
    }
    if (!raw) return createDefaultSnapshot()

    try {
      const parsed = snapshotSchema.safeParse(JSON.parse(raw))
      if (!parsed.success) return createDefaultSnapshot()

      const seeded = seedAppliedDateApplicability(parsed.data)
      const migrated = pruneRemovedDefaultStatuses(
        migrateIeltsToLanguage(
          removePriorityColumn(
            migrateLateArrivalAndDeferralToLongText(
              migrateApplyViaBothToVpd(
                renameDefaultDateColumns(seeded)
              )
            )
          )
        )
      )
      if (migrated !== parsed.data) {
        try {
          writeSnapshot(migrated)
        } catch {
          // Keep the migrated in-memory view even if persistence fails.
        }
      }
      return migrated
    } catch {
      return createDefaultSnapshot()
    }
  }

  async save(snapshot: TrackerSnapshot): Promise<TrackerSnapshot> {
    writeSnapshot(snapshot)
    return snapshot
  }

  async addApplication(
    snapshot: TrackerSnapshot,
    statusKey: string,
    initialValues?: Record<string, CellValue>
  ) {
    const result = addApplicationToSnapshot(
      snapshot,
      statusKey,
      undefined,
      initialValues
    )
    if (!result) throw new StorageError("Cannot add application")
    writeSnapshot(result.snapshot)
    return result
  }

  async duplicateApplication(
    snapshot: TrackerSnapshot,
    applicationKey: string
  ) {
    const result = duplicateApplicationInSnapshot(snapshot, applicationKey)
    if (!result) return null
    writeSnapshot(result.snapshot)
    return result
  }

  async updateCell(
    snapshot: TrackerSnapshot,
    applicationKey: string,
    column: TrackerColumn,
    value: CellValue
  ): Promise<TrackerSnapshot | null> {
    const next = updateCellInSnapshot(snapshot, applicationKey, column, value)
    if (next === null) return null
    writeSnapshot(next)
    return next
  }

  async addColumn(
    snapshot: TrackerSnapshot,
    definition: ColumnDefinition
  ): Promise<TrackerSnapshot | null> {
    const next = addColumnToSnapshot(snapshot, definition)
    if (next === null) return null
    writeSnapshot(next)
    return next
  }

  async updateColumn(
    snapshot: TrackerSnapshot,
    columnKey: string,
    patch: Partial<ColumnDefinition>
  ): Promise<TrackerSnapshot | null> {
    const next = updateColumnInSnapshot(snapshot, columnKey, patch)
    if (next === null) return null
    writeSnapshot(next)
    return next
  }

  async reorderColumn(
    snapshot: TrackerSnapshot,
    columnKey: string,
    delta: number
  ): Promise<TrackerSnapshot | null> {
    const next = reorderColumnInSnapshot(snapshot, columnKey, delta)
    if (next === null) return null
    writeSnapshot(next)
    return next
  }

  async setColumnDeletedAt(
    snapshot: TrackerSnapshot,
    columnKey: string,
    deletedAt: string | null
  ): Promise<TrackerSnapshot> {
    const next = {
      ...snapshot,
      columns: snapshot.columns.filter((col) => col.key !== columnKey),
    }
    writeSnapshot(next)
    return next
  }

  async moveApplication(
    snapshot: TrackerSnapshot,
    applicationKey: string,
    statusKey: string
  ): Promise<TrackerSnapshot | null> {
    const next = moveApplicationInSnapshot(snapshot, applicationKey, statusKey)
    if (next === null) return null
    writeSnapshot(next)
    return next
  }

  async deleteApplication(
    snapshot: TrackerSnapshot,
    applicationKey: string
  ): Promise<TrackerSnapshot> {
    const next = {
      ...snapshot,
      applications: snapshot.applications.filter(
        (app) => app.key !== applicationKey
      ),
    }
    writeSnapshot(next)
    return next
  }
}

export const localStore = new LocalStore()
