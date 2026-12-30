"use client"

import * as React from "react"
import { toast } from "sonner"

import { ColumnManager } from "@/components/columns/column-manager"
import { TrackerTable } from "@/components/table/tracker-table"
import { TrackerLoading } from "@/components/table/tracker-loading"
import { StatusManager } from "@/components/statuses/status-manager"
import { createDefaultSnapshot } from "@/lib/store/defaults"
import { localStore, GUEST_STORAGE_KEY } from "@/lib/store/local-store"
import { remoteStore } from "@/lib/store/remote-store"
import { userCache } from "@/lib/store/cache"
import { EMPTY_FILTERS, type FilterState } from "@/lib/table-filters"
import type { CellValue, TrackerColumn, TrackerSnapshot } from "@/lib/types"

export type TrackerWorkspaceProps = {
  authControls: React.ReactNode
  banner?: React.ReactNode
  session: { user: { id: string } } | null
}

export function TrackerWorkspace({ authControls, banner, session }: TrackerWorkspaceProps) {
  const [snapshot, setSnapshot] = React.useState<TrackerSnapshot>(() =>
    createDefaultSnapshot()
  )
  const [store, setStore] = React.useState<typeof localStore>(localStore)
  const [userId, setUserId] = React.useState<string | null>(null)
  const [statusesOpen, setStatusesOpen] = React.useState(false)
  const [columnsOpen, setColumnsOpen] = React.useState(false)
  const [filters, setFilters] = React.useState<FilterState>(EMPTY_FILTERS)
  const [isLoading, setIsLoading] = React.useState(true)
  const hydrated = React.useRef(false)
  const importChecked = React.useRef(false)
  const prevUserId = React.useRef<string | null>(null)
  const [isOnline, setIsOnline] = React.useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  )

  const handleImportGuest = React.useCallback(async () => {
    if (!userId || importChecked.current) return
    importChecked.current = true

    const guestRaw = localStorage.getItem(GUEST_STORAGE_KEY)
    if (!guestRaw) return

    try {
      const guest = JSON.parse(guestRaw)
      const imported = await remoteStore.importGuest(guest)
      if (imported) {
        setSnapshot(imported)
        userCache.set(userId, imported)
        localStorage.removeItem(GUEST_STORAGE_KEY)
        toast("Guest data imported")
      }
    } catch {
      toast("Could not import guest data")
    }
  }, [userId])

  React.useEffect(() => {
    let cancelled = false

    async function init() {
      if (cancelled) return

      if (session?.user?.id) {
        setUserId(session.user.id)
        setStore(remoteStore)
        const cached = userCache.get(session.user.id)
        if (cached) {
          setSnapshot(cached)
          setIsLoading(false)
        } else {
          setIsLoading(true)
        }
        try {
          const loaded = await remoteStore.load()
          if (!cancelled) {
            hydrated.current = true
            userCache.set(session.user.id, loaded)
            setSnapshot(loaded)
            void handleImportGuest()
          }
        } catch {
          if (!cancelled) toast("Could not load your tracker data")
        } finally {
          if (!cancelled) setIsLoading(false)
        }
      } else {
        if (prevUserId.current) {
          userCache.clear(prevUserId.current)
        }
        setUserId(null)
        setStore(localStore)
        setIsLoading(true)
        try {
          const loaded = await localStore.load()
          if (!cancelled) {
            hydrated.current = true
            setSnapshot(loaded)
          }
        } catch {
          if (!cancelled) toast("Could not load your tracker data")
        } finally {
          if (!cancelled) setIsLoading(false)
        }
      }
      prevUserId.current = session?.user?.id ?? null
    }

    init()

    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    if (typeof window !== "undefined") {
      window.addEventListener("online", handleOnline)
      window.addEventListener("offline", handleOffline)
    }
    return () => {
      cancelled = true
      if (typeof window !== "undefined") {
        window.removeEventListener("online", handleOnline)
        window.removeEventListener("offline", handleOffline)
      }
    }
  }, [session, handleImportGuest])

  const isReadOnly = userId && !isOnline

  const handleSnapshotChange = React.useCallback(async (next: TrackerSnapshot) => {
    if (isReadOnly) {
      toast("You are offline — edits are read-only")
      return
    }
    try {
      const saved = await store.save(next)
      setSnapshot(saved)
      if (userId) {
        userCache.set(userId, saved)
      }
    } catch {
      toast("Could not save — the previous value was kept")
    }
  }, [store, userId, isReadOnly])

  const handleAdd = React.useCallback(
    async (
      statusKey: string,
      initialValues?: Record<string, CellValue>
    ): Promise<boolean> => {
      if (isReadOnly) {
        toast("You are offline — edits are read-only")
        return false
      }
      try {
        const result = await store.addApplication(
          snapshot,
          statusKey,
          initialValues
        )
        setSnapshot(result.snapshot)
        if (userId) {
          userCache.set(userId, result.snapshot)
        }
        toast("Application added", {
          action: {
            label: "Undo",
            onClick: () => {
              void store
                .deleteApplication(result.snapshot, result.application.key)
                .then((next) => {
                  setSnapshot(next)
                  if (userId) userCache.set(userId, next)
                })
                .catch(() => toast("Could not undo"))
            },
          },
        })
        return true
      } catch {
        toast("Could not add application")
        return false
      }
    },
    [snapshot, store, userId, isReadOnly]
  )

  const handleDuplicate = React.useCallback(
    async (applicationKey: string) => {
      if (isReadOnly) {
        toast("You are offline — edits are read-only")
        return
      }
      try {
        const result = await store.duplicateApplication(snapshot, applicationKey)
        if (!result) {
          toast("Could not duplicate application")
          return
        }
        setSnapshot(result.snapshot)
        if (userId) {
          userCache.set(userId, result.snapshot)
        }
        toast("Application duplicated", {
          action: {
            label: "Undo",
            onClick: () => {
              void store
                .deleteApplication(result.snapshot, result.application.key)
                .then((next) => {
                  setSnapshot(next)
                  if (userId) userCache.set(userId, next)
                })
                .catch(() => toast("Could not undo"))
            },
          },
        })
      } catch {
        toast("Could not duplicate application")
      }
    },
    [snapshot, store, userId, isReadOnly]
  )

  const handleCellChange = React.useCallback(
    async (
      applicationKey: string,
      column: TrackerColumn,
      value: CellValue
    ): Promise<boolean> => {
      if (isReadOnly) {
        toast("You are offline — edits are read-only")
        return false
      }
      try {
        const next = await store.updateCell(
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
        if (userId) {
          userCache.set(userId, next)
        }
        return true
      } catch {
        toast("Could not save — the previous value was kept")
        return false
      }
    },
    [snapshot, store, userId]
  )

  const handleClearFilters = React.useCallback(() => {
    setFilters(EMPTY_FILTERS)
  }, [])

  const handleMove = React.useCallback(
    async (applicationKey: string, statusKey: string): Promise<boolean> => {
      if (isReadOnly) {
        toast("You are offline — edits are read-only")
        return false
      }
      try {
        const next = await store.moveApplication(snapshot, applicationKey, statusKey)
        if (next === null) {
          toast("Could not move application")
          return false
        }
        setSnapshot(next)
        if (userId) {
          userCache.set(userId, next)
        }
        return true
      } catch {
        toast("Could not move application")
        return false
      }
    },
    [snapshot, store, userId]
  )

  const handleDelete = React.useCallback(
    async (applicationKey: string) => {
      if (isReadOnly) {
        toast("You are offline — edits are read-only")
        return
      }
      try {
        const next = await store.deleteApplication(snapshot, applicationKey)
        setSnapshot(next)
        if (userId) {
          userCache.set(userId, next)
        }
        toast("Application deleted", {})
      } catch {
        toast("Could not delete application")
      }
    },
    [snapshot, store, userId]
  )

  if (isLoading) {
    return <TrackerLoading />
  }

  return (
    <>
      <TrackerTable
        snapshot={snapshot}
        authControls={authControls}
        banner={banner}
        onCreate={(statusKey, values) => handleAdd(statusKey, values)}
        onCellChange={(applicationKey, column, value) =>
          handleCellChange(applicationKey, column, value)
        }
        onDelete={handleDelete}
        onDuplicate={handleDuplicate}
        onOpenStatuses={() => setStatusesOpen(true)}
        onOpenColumns={() => setColumnsOpen(true)}
        filters={filters}
        onFiltersChange={setFilters}
        onClearFilters={handleClearFilters}
        onMove={(applicationKey, statusKey) => handleMove(applicationKey, statusKey)}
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
      />
    </>
  )
}
