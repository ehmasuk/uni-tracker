import { createDefaultSnapshot } from "@/lib/store/defaults"
import {
  addApplicationToSnapshot,
  moveApplicationInSnapshot,
  purgeExpiredTrashInSnapshot,
  setApplicationDeletedAt,
  updateCellInSnapshot,
  type TrackerStore,
} from "@/lib/store/tracker-store"
import type { CellValue, TrackerColumn, TrackerSnapshot } from "@/lib/types"
import { snapshotSchema } from "@/lib/validation"

export const GUEST_STORAGE_KEY = "uni-tracker:guest"

export class StorageError extends Error {}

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

      const purged = purgeExpiredTrashInSnapshot(parsed.data)
      if (purged.applications.length !== parsed.data.applications.length) {
        try {
          writeSnapshot(purged)
        } catch {
          // Keep the purged in-memory view even if persistence fails.
        }
      }
      return purged
    } catch {
      return createDefaultSnapshot()
    }
  }

  async save(snapshot: TrackerSnapshot): Promise<TrackerSnapshot> {
    writeSnapshot(snapshot)
    return snapshot
  }

  async addApplication(snapshot: TrackerSnapshot, statusKey?: string) {
    const result = addApplicationToSnapshot(snapshot, statusKey)
    if (!result) throw new StorageError("Cannot add application")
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
    const next = setApplicationDeletedAt(
      snapshot,
      applicationKey,
      new Date().toISOString()
    )
    writeSnapshot(next)
    return next
  }

  async restoreApplication(
    snapshot: TrackerSnapshot,
    applicationKey: string
  ): Promise<TrackerSnapshot> {
    const next = setApplicationDeletedAt(snapshot, applicationKey, null)
    writeSnapshot(next)
    return next
  }

  async purgeExpiredTrash(
    snapshot: TrackerSnapshot,
    now?: Date
  ): Promise<TrackerSnapshot> {
    const next = purgeExpiredTrashInSnapshot(snapshot, now)
    writeSnapshot(next)
    return next
  }
}

export const localStore = new LocalStore()
