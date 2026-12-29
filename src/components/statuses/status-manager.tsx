"use client"

import * as React from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Application, Status, TrackerSnapshot } from "@/lib/types"
import { LIMITS } from "@/lib/validation"

const STATUS_COLORS = [
  "#2563eb",
  "#0891b2",
  "#dc2626",
  "#d97706",
  "#7c3aed",
  "#16a34a",
  "#991b1b",
  "#64748b",
]

const POSITION_STEP = 1000

type StatusManagerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  snapshot: TrackerSnapshot
  onChange: (snapshot: TrackerSnapshot) => void
}

type EditDraft = { name: string; color: string }

function uniqueStatusKey(name: string, existing: Status[]): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 90) || "status"
  let key = base
  let counter = 1
  while (existing.some((s) => s.key === key)) {
    const suffix = `-${counter}`
    key = `${base.slice(0, 100 - suffix.length)}${suffix}`
    counter += 1
  }
  return key
}

export function StatusManager({
  open,
  onOpenChange,
  snapshot,
  onChange,
}: StatusManagerProps) {
  const [editingKey, setEditingKey] = React.useState<string | null>(null)
  const [draft, setDraft] = React.useState<EditDraft>({ name: "", color: STATUS_COLORS[0] })
  const [newName, setNewName] = React.useState("")
  const [newColor, setNewColor] = React.useState(STATUS_COLORS[0])
  const [error, setError] = React.useState<string | null>(null)
  const [pendingDeleteKey, setPendingDeleteKey] = React.useState<string | null>(null)
  const [destinationKey, setDestinationKey] = React.useState<string>("")

  const statuses = React.useMemo(
    () => snapshot.statuses.filter((s) => !s.deletedAt).sort((a, b) => a.position - b.position),
    [snapshot.statuses]
  )

  const rowCounts = React.useMemo(
    () =>
      snapshot.applications.reduce<Record<string, { active: number; trashed: number }>>(
        (acc, app) => {
          const count = acc[app.statusKey] || { active: 0, trashed: 0 }
          if (app.deletedAt) count.trashed += 1
          else count.active += 1
          acc[app.statusKey] = count
          return acc
        },
        {}
      ),
    [snapshot.applications]
  )

  const defaultCount = statuses.filter((s) => s.isDefault).length

  const pendingDelete = statuses.find((s) => s.key === pendingDeleteKey) || null
  const destinationOptions = statuses.filter((s) => s.key !== pendingDeleteKey)

  function resetFeedback() {
    setError(null)
  }

  function apply(next: TrackerSnapshot) {
    onChange(next)
  }

  function handleAdd() {
    resetFeedback()
    const trimmed = newName.trim()
    if (!trimmed) {
      setError("Enter a status name.")
      return
    }
    if (trimmed.length > 100) {
      setError("Status name must be 100 characters or fewer.")
      return
    }
    if (snapshot.statuses.length >= LIMITS.STATUSES) {
      setError(`You can have at most ${LIMITS.STATUSES} statuses.`)
      return
    }

    const newStatus: Status = {
      key: uniqueStatusKey(trimmed, snapshot.statuses),
      name: trimmed,
      color: STATUS_COLORS.includes(newColor) ? newColor : STATUS_COLORS[0],
      position:
        (statuses.length > 0 ? Math.max(...statuses.map((s) => s.position)) : 0) +
        POSITION_STEP,
      isDefault: defaultCount === 0,
      deletedAt: null,
    }
    apply({ ...snapshot, statuses: [...snapshot.statuses, newStatus] })
    setNewName("")
  }

  function startEditing(status: Status) {
    resetFeedback()
    setEditingKey(status.key)
    setDraft({ name: status.name, color: status.color })
  }

  function handleSave(key: string) {
    resetFeedback()
    const trimmed = draft.name.trim()
    if (!trimmed) {
      setError("Status name cannot be empty.")
      return
    }
    if (trimmed.length > 100) {
      setError("Status name must be 100 characters or fewer.")
      return
    }
    apply({
      ...snapshot,
      statuses: snapshot.statuses.map((s) =>
        s.key === key ? { ...s, name: trimmed, color: draft.color } : s
      ),
    })
    setEditingKey(null)
  }

  function handleReorder(key: string, delta: number) {
    resetFeedback()
    const index = statuses.findIndex((s) => s.key === key)
    const targetIndex = index + delta
    if (index === -1 || targetIndex < 0 || targetIndex >= statuses.length) return

    const reordered = [...statuses]
    const [moved] = reordered.splice(index, 1)
    reordered.splice(targetIndex, 0, moved)
    const positioned = reordered.map((s, i) => ({
      ...s,
      position: (i + 1) * POSITION_STEP,
    }))

    apply({
      ...snapshot,
      statuses: [...snapshot.statuses.filter((s) => s.deletedAt), ...positioned],
    })
  }

  function handleMakeDefault(key: string) {
    resetFeedback()
    apply({
      ...snapshot,
      statuses: snapshot.statuses.map((s) => ({
        ...s,
        isDefault: s.key === key,
      })),
    })
  }

  function handleDeleteRequest(key: string) {
    resetFeedback()
    const status = statuses.find((s) => s.key === key)
    if (!status) return

    if (status.isDefault && defaultCount <= 1) {
      setError("Cannot delete the default status. Make another status default first.")
      return
    }

    const counts = rowCounts[key] || { active: 0, trashed: 0 }
    if (counts.active + counts.trashed === 0) {
      softDeleteStatus(key)
      return
    }

    setDestinationKey("")
    setPendingDeleteKey(key)
  }

  function softDeleteStatus(key: string, destination?: string) {
    const next: TrackerSnapshot = { ...snapshot }

    if (destination) {
      const remaining = snapshot.applications.filter((a) => a.statusKey !== key)
      const destPositions = remaining
        .filter((a) => a.statusKey === destination)
        .map((a) => a.position)
      let position =
        destPositions.length === 0
          ? POSITION_STEP
          : Math.max(...destPositions) + POSITION_STEP

      const moved = snapshot.applications.filter((a) => a.statusKey === key)
      const movedByKey = new Map<string, Application>()
      // Preserve relative order of moved rows at the end of the destination group.
      const orderedMoved = [...moved].sort((a, b) => a.position - b.position)
      orderedMoved.forEach((app) => {
        movedByKey.set(app.key, { ...app, statusKey: destination, position })
        position += POSITION_STEP
      })

      next.applications = snapshot.applications.map((app) =>
        movedByKey.has(app.key) ? movedByKey.get(app.key)! : app
      )
    }

    next.statuses = next.statuses.map((s) =>
      s.key === key ? { ...s, deletedAt: new Date().toISOString() } : s
    )
    apply(next)
  }

  function handleConfirmDelete() {
    if (!pendingDeleteKey || !destinationKey) return
    softDeleteStatus(pendingDeleteKey, destinationKey)
    setPendingDeleteKey(null)
    setDestinationKey("")
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Statuses</DialogTitle>
            <DialogDescription>
              Add, rename, recolor, reorder, and delete status groups.
            </DialogDescription>
          </DialogHeader>

          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-2">
            {statuses.map((status, index) => {
              const isEditing = editingKey === status.key
              const counts = rowCounts[status.key] || { active: 0, trashed: 0 }
              return (
                <div
                  key={status.key}
                  className="flex flex-wrap items-center gap-2 rounded-lg border border-input bg-input/50 p-2.5"
                >
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    disabled={index === 0}
                    aria-label={`Move ${status.name} up`}
                    onClick={() => handleReorder(status.key, -1)}
                  >
                    ▲
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    disabled={index === statuses.length - 1}
                    aria-label={`Move ${status.name} down`}
                    onClick={() => handleReorder(status.key, 1)}
                  >
                    ▼
                  </Button>

                  {isEditing ? (
                    <>
                      <Input
                        value={draft.name}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, name: e.target.value }))
                        }
                        className="min-w-28 flex-1 text-sm"
                        aria-label="Status name"
                        placeholder="Status name"
                      />
                      <Select
                        value={draft.color}
                        onValueChange={(next) => {
                          if (typeof next === "string") {
                            setDraft((prev) => ({ ...prev, color: next }))
                          }
                        }}
                      >
                        <SelectTrigger size="sm" className="w-28" aria-label="Status color">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_COLORS.map((color) => (
                            <SelectItem key={color} value={color}>
                              <span className="flex items-center gap-2">
                                <span
                                  className="size-3 rounded-full"
                                  style={{ backgroundColor: color }}
                                />
                                {color}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button type="button" size="sm" onClick={() => handleSave(status.key)}>
                        Save
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingKey(null)
                          resetFeedback()
                        }}
                      >
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <>
                      <span
                        className="size-3 shrink-0 rounded-full"
                        style={{ backgroundColor: status.color }}
                      />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">
                        {status.name}
                      </span>
                      {status.isDefault ? (
                        <span className="text-xs text-muted-foreground">default</span>
                      ) : null}
                      {counts.active > 0 || counts.trashed > 0 ? (
                        <span className="text-xs text-muted-foreground">
                          ({counts.active}
                          {counts.trashed > 0 ? `, ${counts.trashed} in trash` : ""})
                        </span>
                      ) : null}
                      {!status.isDefault ? (
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => handleMakeDefault(status.key)}
                        >
                          Make default
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => startEditing(status)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDeleteRequest(status.key)}
                      >
                        Delete
                      </Button>
                    </>
                  )}
                </div>
              )
            })}

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Input
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value)
                  resetFeedback()
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    handleAdd()
                  }
                }}
                className="min-w-32 flex-1"
                placeholder="New status name"
                aria-label="New status name"
              />
              <Select
                value={newColor}
                onValueChange={(next) => {
                  if (typeof next === "string") setNewColor(next)
                }}
              >
                <SelectTrigger size="sm" className="w-28" aria-label="New status color">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_COLORS.map((color) => (
                    <SelectItem key={color} value={color}>
                      <span className="flex items-center gap-2">
                        <span
                          className="size-3 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        {color}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" size="sm" onClick={handleAdd}>
                + Add status
              </Button>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={pendingDelete !== null}
        onOpenChange={(next) => {
          if (!next) {
            setPendingDeleteKey(null)
            setDestinationKey("")
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete status</DialogTitle>
            <DialogDescription>
              {pendingDelete
                ? `Choose a destination for the applications in "${pendingDelete.name}".`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <Select
            value={destinationKey}
            onValueChange={(next) => {
              if (typeof next === "string") setDestinationKey(next)
            }}
          >
            <SelectTrigger className="w-full" aria-label="Destination status">
              <SelectValue placeholder="Select destination status" />
            </SelectTrigger>
            <SelectContent>
              {destinationOptions.map((status) => (
                <SelectItem key={status.key} value={status.key}>
                  <span className="flex items-center gap-2">
                    <span
                      className="size-3 rounded-full"
                      style={{ backgroundColor: status.color }}
                    />
                    {status.name}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPendingDeleteKey(null)
                setDestinationKey("")
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={!destinationKey}
              onClick={handleConfirmDelete}
            >
              Move and delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
