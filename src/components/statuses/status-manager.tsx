"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  CheckListIcon,
  Delete02Icon,
  PencilEdit01Icon,
  PlusSignIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"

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
import { cn } from "cn"
import type { Application, Status, TrackerSnapshot } from "@/lib/types"
import { LIMITS } from "@/lib/validation"

const STATUS_COLORS = [
  { name: "Blue", value: "#2563eb" },
  { name: "Cyan", value: "#0891b2" },
  { name: "Red", value: "#dc2626" },
  { name: "Amber", value: "#d97706" },
  { name: "Violet", value: "#7c3aed" },
  { name: "Green", value: "#16a34a" },
  { name: "Maroon", value: "#991b1b" },
  { name: "Slate", value: "#64748b" },
] as const

const DEFAULT_STATUS_COLOR: string = STATUS_COLORS[0].value
const STATUS_COLOR_VALUES = new Set<string>(
  STATUS_COLORS.map((color) => color.value)
)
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

function ColorSwatches({
  value,
  onChange,
  label,
}: {
  value: string
  onChange: (color: string) => void
  label: string
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap items-center gap-1.5 sm:gap-2"
    >
      {STATUS_COLORS.map((color) => {
        const selected = value.toLowerCase() === color.value
        return (
          <button
            key={color.value}
            type="button"
            aria-label={color.name}
            aria-pressed={selected}
            title={color.name}
            onClick={() => onChange(color.value)}
            className={cn(
              "relative flex size-7 items-center justify-center rounded-full outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-indigo-500/40 focus-visible:ring-offset-2",
              selected && "ring-2 ring-slate-500 ring-offset-2"
            )}
            style={{ backgroundColor: color.value }}
          >
            {selected ? (
              <HugeiconsIcon
                icon={Tick02Icon}
                strokeWidth={2.4}
                className="size-3.5 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]"
              />
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

export function StatusManager({
  open,
  onOpenChange,
  snapshot,
  onChange,
}: StatusManagerProps) {
  const [editingKey, setEditingKey] = React.useState<string | null>(null)
  const [draft, setDraft] = React.useState<EditDraft>({
    name: "",
    color: DEFAULT_STATUS_COLOR,
  })
  const [newName, setNewName] = React.useState("")
  const [newColor, setNewColor] = React.useState(DEFAULT_STATUS_COLOR)
  const [error, setError] = React.useState<string | null>(null)
  const [pendingDeleteKey, setPendingDeleteKey] = React.useState<string | null>(
    null
  )
  const [destinationKey, setDestinationKey] = React.useState<string>("")

  const statuses = React.useMemo(
    () =>
      snapshot.statuses
        .filter((s) => !s.deletedAt)
        .sort((a, b) => a.position - b.position),
    [snapshot.statuses]
  )

  const rowCounts = React.useMemo(
    () =>
      snapshot.applications.reduce<Record<string, number>>((acc, app) => {
        if (app.deletedAt) return acc
        acc[app.statusKey] = (acc[app.statusKey] ?? 0) + 1
        return acc
      }, {}),
    [snapshot.applications]
  )

  const pendingDelete = statuses.find((s) => s.key === pendingDeleteKey) || null
  const pendingDeleteCount = pendingDeleteKey
    ? (rowCounts[pendingDeleteKey] ?? 0)
    : 0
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
      color: STATUS_COLOR_VALUES.has(newColor)
        ? newColor
        : DEFAULT_STATUS_COLOR,
      position:
        (statuses.length > 0
          ? Math.max(...statuses.map((s) => s.position))
          : 0) + POSITION_STEP,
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

  function cancelEditing() {
    setEditingKey(null)
    resetFeedback()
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

  function handleDeleteRequest(key: string) {
    resetFeedback()
    const status = statuses.find((s) => s.key === key)
    if (!status) return

    const count = rowCounts[key] ?? 0
    if (count === 0) {
      deleteStatus(key)
      return
    }

    if (statuses.length <= 1) {
      setError(
        "Add another status before deleting this one so its applications can be moved."
      )
      return
    }

    setDestinationKey("")
    setPendingDeleteKey(key)
  }

  function deleteStatus(key: string, destination?: string) {
    const next: TrackerSnapshot = { ...snapshot }

    if (destination) {
      const remaining = snapshot.applications.filter(
        (a) => a.statusKey !== key
      )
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
    deleteStatus(pendingDeleteKey, destinationKey)
    setPendingDeleteKey(null)
    setDestinationKey("")
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[88vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
          <div className="flex shrink-0 items-start gap-3 border-b border-slate-200/70 px-6 pt-6 pb-5 pr-14">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 ring-inset">
              <HugeiconsIcon
                icon={CheckListIcon}
                strokeWidth={1.8}
                className="size-5"
              />
            </div>
            <DialogHeader className="gap-1">
              <DialogTitle className="text-base font-semibold text-slate-900">
                Manage statuses
              </DialogTitle>
              <DialogDescription className="text-[13px] leading-relaxed text-slate-500">
                Reorder, rename, or recolor the stages of your application
                pipeline.
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-6 py-5">
            {error ? (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            {statuses.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No statuses yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Add a status below to start organizing your applications.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {statuses.map((status, index) => {
                  const isEditing = editingKey === status.key
                  const count = rowCounts[status.key] ?? 0

                  if (isEditing) {
                    return (
                      <div
                        key={status.key}
                        className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-8 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: draft.color }}
                          />
                          <Input
                            value={draft.name}
                            autoFocus
                            onChange={(event) => {
                              setDraft((prev) => ({
                                ...prev,
                                name: event.target.value,
                              }))
                              resetFeedback()
                            }}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault()
                                handleSave(status.key)
                              }
                              if (event.key === "Escape") {
                                cancelEditing()
                              }
                            }}
                            className="h-8 flex-1 bg-white text-[13px] font-medium"
                            aria-label={`Name for ${status.name}`}
                            placeholder="Status name"
                          />
                        </div>
                        <div className="space-y-3 sm:pl-4">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="text-[11px] font-medium text-slate-500">
                              Color
                            </span>
                            <ColorSwatches
                              value={draft.color}
                              onChange={(color) => {
                                setDraft((prev) => ({ ...prev, color }))
                                resetFeedback()
                              }}
                              label={`Color for ${status.name}`}
                            />
                          </div>
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={cancelEditing}
                              className="h-7 rounded-lg border-slate-200 bg-white px-3 text-[11px] font-medium text-slate-600 shadow-[0_1px_1px_rgba(15,23,42,0.04)] hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              size="xs"
                              onClick={() => handleSave(status.key)}
                              className="h-7 rounded-lg bg-indigo-600 px-3 text-[11px] font-medium text-white hover:bg-indigo-700"
                            >
                              Save changes
                            </Button>
                          </div>
                        </div>
                      </div>
                    )
                  }

                  return (
                    <div
                      key={status.key}
                      className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-slate-300/80 hover:bg-slate-50/60"
                    >
                      <div className="flex shrink-0 flex-col items-center gap-0.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          disabled={index === 0}
                          aria-label={`Move ${status.name} up`}
                          title="Move up"
                          onClick={() => handleReorder(status.key, -1)}
                          className="size-5 rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-800 disabled:opacity-30"
                        >
                          <HugeiconsIcon
                            icon={ArrowUp01Icon}
                            strokeWidth={2}
                            className="size-3.5"
                          />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          disabled={index === statuses.length - 1}
                          aria-label={`Move ${status.name} down`}
                          title="Move down"
                          onClick={() => handleReorder(status.key, 1)}
                          className="size-5 rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-800 disabled:opacity-30"
                        >
                          <HugeiconsIcon
                            icon={ArrowDown01Icon}
                            strokeWidth={2}
                            className="size-3.5"
                          />
                        </Button>
                      </div>

                      <span
                        className="h-9 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: status.color }}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-slate-800">
                          {status.name}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {count === 0
                            ? "No applications"
                            : `${count} ${count === 1 ? "application" : "applications"}`}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          aria-label={`Edit ${status.name}`}
                          title="Edit status"
                          onClick={() => startEditing(status)}
                          className="h-7 w-7 gap-1.5 rounded-lg border-slate-200 bg-white px-0 text-[11px] font-medium text-slate-600 shadow-[0_1px_1px_rgba(15,23,42,0.04)] hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 sm:w-auto sm:px-2.5"
                        >
                          <HugeiconsIcon
                            icon={PencilEdit01Icon}
                            strokeWidth={1.8}
                            className="size-3.5"
                          />
                          <span className="hidden sm:inline">Edit</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          aria-label={`Delete ${status.name}`}
                          title="Delete status"
                          onClick={() => handleDeleteRequest(status.key)}
                          className="h-7 w-7 gap-1.5 rounded-lg border-red-200/80 bg-white px-0 text-[11px] font-medium text-red-600 shadow-[0_1px_1px_rgba(15,23,42,0.04)] hover:border-red-300 hover:bg-red-50 hover:text-red-700 sm:w-auto sm:px-2.5"
                        >
                          <HugeiconsIcon
                            icon={Delete02Icon}
                            strokeWidth={1.8}
                            className="size-3.5"
                          />
                          <span className="hidden sm:inline">Delete</span>
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="shrink-0 space-y-2.5 border-t border-slate-200/70 bg-slate-50/50 px-6 py-4">
            <div className="text-xs font-semibold text-slate-700">
              Add a status
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                value={newName}
                onChange={(event) => {
                  setNewName(event.target.value)
                  resetFeedback()
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault()
                    handleAdd()
                  }
                }}
                className="h-9 flex-1 bg-white text-[13px]"
                placeholder="Status name, e.g. Shortlisted"
                aria-label="New status name"
              />
              <Button
                type="button"
                onClick={handleAdd}
                className="h-9 gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] hover:bg-indigo-700"
              >
                <HugeiconsIcon
                  icon={PlusSignIcon}
                  strokeWidth={2}
                  className="size-3.5"
                />
                Add status
              </Button>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-xs text-slate-500">Color</span>
              <ColorSwatches
                value={newColor}
                onChange={(color) => {
                  setNewColor(color)
                  resetFeedback()
                }}
                label="New status color"
              />
            </div>
          </div>

          <DialogFooter className="flex shrink-0 flex-row items-center justify-between gap-2 border-t border-slate-200/70 bg-slate-50/50 px-6 py-4 sm:justify-between">
            <span className="text-xs text-slate-500">
              {statuses.length}{" "}
              {statuses.length === 1 ? "status" : "statuses"}
            </span>
            <Button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-9 rounded-lg bg-indigo-600 px-4 text-[13px] font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] hover:bg-indigo-700"
            >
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
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mb-1 flex size-10 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-red-100 ring-inset">
              <HugeiconsIcon
                icon={Delete02Icon}
                strokeWidth={1.8}
                className="size-5"
              />
            </div>
            <DialogTitle>Delete status</DialogTitle>
            <DialogDescription className="leading-relaxed">
              {pendingDelete
                ? `Choose where to move the ${pendingDeleteCount} ${pendingDeleteCount === 1 ? "application" : "applications"} in "${pendingDelete.name}" before deleting this status.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <Select
            value={destinationKey}
            onValueChange={(next) => {
              if (typeof next === "string") setDestinationKey(next)
            }}
          >
            <SelectTrigger
              className="w-full"
              aria-label="Destination status"
            >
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
          <DialogFooter className="border-t border-slate-200/70 pt-5">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPendingDeleteKey(null)
                setDestinationKey("")
              }}
              className="h-9 border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300 hover:bg-slate-50"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={!destinationKey}
              onClick={handleConfirmDelete}
              className="h-9 px-4 text-[13px] font-medium"
            >
              Move and delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
