import type {
  Application,
  CellValue,
  TrackerColumn,
  TrackerSnapshot,
} from "@/lib/types"
import type { ColumnDefinition } from "@/lib/validation"
import {
  addApplicationAction,
  addColumnAction,
  clearCacheAction,
  deleteAccountAction,
  deleteApplicationAction,
  duplicateApplicationAction,
  getSnapshotAction,
  importGuestAction,
  moveApplicationAction,
  reorderColumnAction,
  saveSnapshotAction,
  setColumnDeletedAtAction,
  updateCellAction,
  updateColumnAction,
} from "@/server/actions/tracker"
import {
  migrateApplyViaBothToVpd,
  migrateIeltsToLanguage,
  migrateLateArrivalAndDeferralToLongText,
  pruneRemovedDefaultStatuses,
  removePriorityColumn,
  renameDefaultDateColumns,
} from "@/lib/store/defaults"
import type { TrackerStore } from "@/lib/store/tracker-store"

export class RemoteStore implements TrackerStore {
  async load(): Promise<TrackerSnapshot> {
    return pruneRemovedDefaultStatuses(
      migrateIeltsToLanguage(
        removePriorityColumn(
          migrateLateArrivalAndDeferralToLongText(
            migrateApplyViaBothToVpd(
              renameDefaultDateColumns(await getSnapshotAction())
            )
          )
        )
      )
    )
  }

  async addApplication(
    snapshot: TrackerSnapshot,
    statusKey: string,
    initialValues?: Record<string, CellValue>
  ): Promise<{ snapshot: TrackerSnapshot; application: Application }> {
    const result = await addApplicationAction(snapshot, statusKey, initialValues)
    if (!result) throw new Error("Cannot add application")
    return result
  }

  async duplicateApplication(
    snapshot: TrackerSnapshot,
    applicationKey: string
  ): Promise<{ snapshot: TrackerSnapshot; application: Application } | null> {
    return duplicateApplicationAction(snapshot, applicationKey)
  }

  async updateCell(
    snapshot: TrackerSnapshot,
    applicationKey: string,
    column: TrackerColumn,
    value: CellValue
  ): Promise<TrackerSnapshot | null> {
    return updateCellAction(snapshot, applicationKey, column, value)
  }

  async addColumn(
    snapshot: TrackerSnapshot,
    definition: ColumnDefinition
  ): Promise<TrackerSnapshot | null> {
    return addColumnAction(snapshot, definition)
  }

  async updateColumn(
    snapshot: TrackerSnapshot,
    columnKey: string,
    patch: Partial<ColumnDefinition>
  ): Promise<TrackerSnapshot | null> {
    return updateColumnAction(snapshot, columnKey, patch)
  }

  async reorderColumn(
    snapshot: TrackerSnapshot,
    columnKey: string,
    delta: number
  ): Promise<TrackerSnapshot | null> {
    return reorderColumnAction(snapshot, columnKey, delta)
  }

  async setColumnDeletedAt(
    snapshot: TrackerSnapshot,
    columnKey: string,
    deletedAt: string | null
  ): Promise<TrackerSnapshot> {
    return setColumnDeletedAtAction(snapshot, columnKey, deletedAt)
  }

  async moveApplication(
    snapshot: TrackerSnapshot,
    applicationKey: string,
    statusKey: string
  ): Promise<TrackerSnapshot | null> {
    return moveApplicationAction(snapshot, applicationKey, statusKey)
  }

  async deleteApplication(
    snapshot: TrackerSnapshot,
    applicationKey: string
  ): Promise<TrackerSnapshot> {
    return deleteApplicationAction(snapshot, applicationKey)
  }

  async importGuest(snapshot: TrackerSnapshot): Promise<TrackerSnapshot | null> {
    return importGuestAction(snapshot)
  }

  async save(snapshot: TrackerSnapshot): Promise<TrackerSnapshot> {
    return saveSnapshotAction(snapshot)
  }

  async clearCache(): Promise<void> {
    return clearCacheAction()
  }

  async deleteAccount(): Promise<void> {
    return deleteAccountAction()
  }
}

export const remoteStore = new RemoteStore()
