"use client"

import * as React from "react"
import { toast } from "sonner"

import { ColumnManager } from "@/components/columns/column-manager"
import { ColumnTrashDialog } from "@/components/columns/column-trash-dialog"
import { TrackerTable } from "@/components/table/tracker-table"
import { StatusManager } from "@/components/statuses/status-manager"
import { TrashDialog } from "@/components/trash/trash-dialog"
import { createDefaultSnapshot } from "@/lib/store/defaults"
import { localStore } from "@/lib/store/local-store"
import { EMPTY_FILTERS, type FilterState } from "@/lib/table-filters"
import type { CellValue, TrackerColumn, TrackerSnapshot } from "@/lib/types"

export type TrackerWorkspaceProps = {
  authControls: React.ReactNode
  banner?: React.ReactNode
}

export function TrackerWorkspace({ authControls, banner }: TrackerWorkspaceProps) {
  const [snapshot, setSnapshot] = React.useState<TrackerSnapshot>(() =>
    createDefaultSnapshot()
  )
  const [trashOpen, setTrashOpen] = React.useState(false)
  const [statusesOpen, setStatusesOpen] = React.useState(false)
  const [columnsOpen, setColumnsOpen] = React.useState(false)
  const [columnTrashOpen, setColumnTrashOpen] = React.useState(false)
  const [filters, setFilters] = React.useState<FilterState>(EMPTY_FILTERS)
  const hydrated = React.useRef(false)

  React.useEffect(() => {
    let cancelled = false
    localStore.load().then((loaded) => {
      if (!cancelled) {
        hydrated.current = true
        setSnapshot(loaded)
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  const handleAdd = React.useCallback(async (statusKey?: string) => {
    try {
      const result = await localStore.addApplication(snapshot, statusKey)
      setSnapshot(result.snapshot)
      toast("Application added", {
        action: {
          label: "Undo",
          onClick: () => {
            void localStore.deleteApplication(result.snapshot, result.application.key)
              .then((next) => setSnapshot(next))
              .catch(() => toast("Could not undo"))
          },
        },
      })
    } catch {
      toast("Could not add application")
    }
  }, [snapshot])

  const handleCellChange = React.useCallback(
    async (
      applicationKey: string,
      column: TrackerColumn,
      value: CellValue
    ): Promise<boolean> => {
      try {
        const next = await localStore.updateCell(
          snapshot,
          applicationKey,
          column,
          value
        )
        if (next === null) {
          toast("Invalid value — the previous value was kept")
          return false
        }
        setSnapshot(next)
        return true
      } catch {
        toast("Could not save — the previous value was kept")
        return false
      }
    },
    [snapshot]
  )

  const handleClearFilters = React.useCallback(() => {
    setFilters(EMPTY_FILTERS)
  }, [])

  const handleSnapshotChange = React.useCallback(async (next: TrackerSnapshot) => {
    try {
      setSnapshot(await localStore.save(next))
    } catch {
      toast("Could not save — the previous value was kept")
    }
  }, [])

  const handleRestoreColumn = React.useCallback(
    async (columnKey: string) => {
      try {
        setSnapshot(await localStore.setColumnDeletedAt(snapshot, columnKey, null))
      } catch {
        toast("Could not restore column")
      }
    },
    [snapshot]
  )

  const handleMove = React.useCallback(
    async (applicationKey: string, statusKey: string): Promise<boolean> => {
      try {
        const next = await localStore.moveApplication(snapshot, applicationKey, statusKey)
        if (next === null) {
          toast("Could not move application")
          return false
        }
        setSnapshot(next)
        return true
      } catch {
        toast("Could not move application")
        return false
      }
    },
    [snapshot]
  )

  const handleDelete = React.useCallback(
    async (applicationKey: string) => {
      try {
        const next = await localStore.deleteApplication(snapshot, applicationKey)
        setSnapshot(next)
        toast("Application deleted", {
          action: {
            label: "Undo",
            onClick: () => {
              void localStore.restoreApplication(next, applicationKey)
                .then((restored) => setSnapshot(restored))
                .catch(() => toast("Could not undo"))
            },
          },
        })
      } catch {
        toast("Could not delete application")
      }
    },
    [snapshot]
  )

  const handleRestore = React.useCallback(
    async (applicationKey: string) => {
      try {
        const next = await localStore.restoreApplication(snapshot, applicationKey)
        setSnapshot(next)
      } catch {
        toast("Could not restore application")
      }
    },
    [snapshot]
  )

  return (
    <div className="flex min-h-svh flex-col">
      <TrackerTable
        snapshot={snapshot}
        authControls={authControls}
        onAdd={(statusKey) => void handleAdd(statusKey)}
        onCellChange={(applicationKey, column, value) =>
          handleCellChange(applicationKey, column, value)
        }
        onDelete={(applicationKey) => void handleDelete(applicationKey)}
        onOpenTrash={() => setTrashOpen(true)}
        onOpenStatuses={() => setStatusesOpen(true)}
        onOpenColumns={() => setColumnsOpen(true)}
        filters={filters}
        onFiltersChange={setFilters}
        onClearFilters={handleClearFilters}
        onMove={(applicationKey, statusKey) => handleMove(applicationKey, statusKey)}
      />
      {banner ? (
        <div className="px-4 pb-3">
          <div className="mx-auto max-w-2xl">{banner}</div>
        </div>
      ) : null}
      <TrashDialog
        open={trashOpen}
        onOpenChange={setTrashOpen}
        snapshot={snapshot}
        onRestore={(applicationKey) => void handleRestore(applicationKey)}
      />
      <StatusManager
        open={statusesOpen}
        onOpenChange={setStatusesOpen}
        snapshot={snapshot}
        onChange={(next) => void handleSnapshotChange(next)}
      />
      <ColumnManager
        open={columnsOpen}
        onOpenChange={setColumnsOpen}
        snapshot={snapshot}
        onChange={(next) => void handleSnapshotChange(next)}
        onOpenTrash={() => setColumnTrashOpen(true)}
      />
      <ColumnTrashDialog
        open={columnTrashOpen}
        onOpenChange={setColumnTrashOpen}
        snapshot={snapshot}
        onRestore={(columnKey) => void handleRestoreColumn(columnKey)}
      />
    </div>
  )
}
