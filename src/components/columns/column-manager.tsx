"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  Columns3CogIcon,
  Delete02Icon,
  PencilEdit01Icon,
  PlusSignIcon,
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
import { Textarea } from "@/components/ui/textarea"
import { cn } from "cn"
import {
  addColumnToSnapshot,
  reorderColumnInSnapshot,
  setColumnDeletedAt,
  updateColumnInSnapshot,
  type ColumnDefinition,
} from "@/lib/store/tracker-store"
import type {
  ColumnType,
  Status,
  TrackerColumn,
  TrackerSnapshot,
} from "@/lib/types"

const COLUMN_TYPES: ColumnType[] = [
  "text",
  "long text",
  "number",
  "date",
  "dropdown",
  "checkbox",
  "link",
]

const COLUMN_TYPE_LABELS: Record<ColumnType, string> = {
  text: "Text",
  "long text": "Long text",
  number: "Number",
  date: "Date",
  dropdown: "Dropdown",
  checkbox: "Checkbox",
  link: "Link",
}

const EMPTY_DRAFT: ColumnDefinition = {
  name: "",
  type: "text",
  options: [],
  statusKeys: [],
}

type ColumnManagerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  snapshot: TrackerSnapshot
  onChange: (snapshot: TrackerSnapshot) => void
}

function parseOptions(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((option) => option.trim())
    .filter(Boolean)
}

function statusSummary(column: TrackerColumn, statuses: Status[]): string {
  if (column.statusKeys.length === 0) return "All statuses"
  const names = statuses
    .filter((status) => column.statusKeys.includes(status.key))
    .map((status) => status.name)
  if (names.length === 0) return "No statuses"
  if (names.length <= 2) return names.join(", ")
  return `${names.length} statuses`
}

export function ColumnManager({
  open,
  onOpenChange,
  snapshot,
  onChange,
}: ColumnManagerProps) {
  const [editingKey, setEditingKey] = React.useState<string | null>(null)
  const [editDraft, setEditDraft] =
    React.useState<ColumnDefinition>(EMPTY_DRAFT)
  const [editOptionsText, setEditOptionsText] = React.useState("")
  const [adding, setAdding] = React.useState(false)
  const [addDraft, setAddDraft] = React.useState<ColumnDefinition>(EMPTY_DRAFT)
  const [addOptionsText, setAddOptionsText] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)

  const columns = React.useMemo(
    () =>
      snapshot.columns
        .filter((column) => !column.deletedAt)
        .sort((a, b) => a.position - b.position),
    [snapshot.columns]
  )
  const statuses = React.useMemo(
    () =>
      snapshot.statuses
        .filter((status) => !status.deletedAt)
        .sort((a, b) => a.position - b.position),
    [snapshot.statuses]
  )

  function resetFeedback() {
    setError(null)
  }

  function startEditing(column: TrackerColumn) {
    resetFeedback()
    setAdding(false)
    setEditingKey(column.key)
    setEditDraft({
      name: column.name,
      type: column.type,
      options: [...column.options],
      statusKeys: [...column.statusKeys],
    })
    setEditOptionsText(column.options.join("\n"))
  }

  function cancelEditing() {
    setEditingKey(null)
    resetFeedback()
  }

  function cancelAdding() {
    setAdding(false)
    setAddDraft(EMPTY_DRAFT)
    setAddOptionsText("")
    resetFeedback()
  }

  function handleReorder(key: string, delta: number) {
    resetFeedback()
    const next = reorderColumnInSnapshot(snapshot, key, delta)
    if (next) onChange(next)
  }

  function handleSave(key: string) {
    resetFeedback()
    const candidate: ColumnDefinition = {
      ...editDraft,
      options:
        editDraft.type === "dropdown" ? parseOptions(editOptionsText) : [],
    }
    const next = updateColumnInSnapshot(snapshot, key, candidate)
    if (!next) {
      setError(
        "Enter a name of 1–100 characters and valid dropdown options."
      )
      return
    }
    onChange(next)
    setEditingKey(null)
  }

  function handleAdd() {
    resetFeedback()
    const candidate: ColumnDefinition = {
      ...addDraft,
      options: addDraft.type === "dropdown" ? parseOptions(addOptionsText) : [],
    }
    const next = addColumnToSnapshot(snapshot, candidate)
    if (!next) {
      setError(
        "Enter a name of 1–100 characters and valid options, or free column space."
      )
      return
    }
    onChange(next)
    setAddDraft(EMPTY_DRAFT)
    setAddOptionsText("")
    setAdding(false)
  }

  function handleDelete(key: string) {
    resetFeedback()
    const next = setColumnDeletedAt(snapshot, key, new Date().toISOString())
    onChange(next)
  }

  function renderStatusPicker(
    draft: ColumnDefinition,
    setDraft: React.Dispatch<React.SetStateAction<ColumnDefinition>>
  ) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-slate-500">
            Applies to statuses
          </span>
          <span className="text-[11px] text-slate-500">
            {draft.statusKeys.length === 0
              ? "All statuses"
              : `${draft.statusKeys.length} selected`}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {statuses.map((status) => {
            const selected = draft.statusKeys.includes(status.key)
            return (
              <button
                key={status.key}
                type="button"
                aria-label={`Use for ${status.name}`}
                aria-pressed={selected}
                onClick={() => {
                  setDraft((prev) => ({
                    ...prev,
                    statusKeys: prev.statusKeys.includes(status.key)
                      ? prev.statusKeys.filter((key) => key !== status.key)
                      : [...prev.statusKeys, status.key],
                  }))
                  resetFeedback()
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500/30",
                  selected
                    ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-700"
                )}
              >
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: status.color }}
                />
                {status.name}
              </button>
            )
          })}
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500">
          Leave all unselected to show this column for every status.
        </p>
      </div>
    )
  }

  function renderTypeSelect(
    draft: ColumnDefinition,
    setDraft: React.Dispatch<React.SetStateAction<ColumnDefinition>>
  ) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-medium text-slate-500">Type</span>
        <Select
          value={draft.type}
          onValueChange={(next) => {
            if (
              typeof next === "string" &&
              COLUMN_TYPES.includes(next as ColumnType)
            ) {
              setDraft((prev) => ({ ...prev, type: next as ColumnType }))
              resetFeedback()
            }
          }}
        >
          <SelectTrigger
            size="sm"
            className="h-8 w-32 rounded-lg border-slate-200 bg-white text-xs"
            aria-label="Column type"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {COLUMN_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {COLUMN_TYPE_LABELS[type]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <div className="flex shrink-0 items-start gap-3 border-b border-slate-200/70 px-6 pt-6 pb-5 pr-14">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 ring-inset">
            <HugeiconsIcon
              icon={Columns3CogIcon}
              strokeWidth={1.8}
              className="size-5"
            />
          </div>
          <DialogHeader className="gap-1">
            <DialogTitle className="text-base font-semibold text-slate-900">
              Manage columns
            </DialogTitle>
            <DialogDescription className="text-[13px] leading-relaxed text-slate-500">
              Reorder, rename, or customize columns, or add your own to track
              more details.
            </DialogDescription>
          </DialogHeader>
        </div>

        {error ? (
          <div className="shrink-0 px-6 pt-4">
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          </div>
        ) : null}

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {adding ? (
            <div className="space-y-3 rounded-xl border border-dashed border-indigo-300/70 bg-indigo-50/40 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                <span className="flex size-6 items-center justify-center rounded-lg bg-white text-indigo-600 ring-1 ring-indigo-100">
                  <HugeiconsIcon
                    icon={PlusSignIcon}
                    strokeWidth={2}
                    className="size-3.5"
                  />
                </span>
                Add custom column
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Input
                  value={addDraft.name}
                  autoFocus
                  onChange={(event) => {
                    setAddDraft((prev) => ({
                      ...prev,
                      name: event.target.value,
                    }))
                    resetFeedback()
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault()
                      handleAdd()
                    }
                  }}
                  className="h-9 flex-1 bg-white text-[13px]"
                  placeholder="Column name"
                  aria-label="New column name"
                />
                {renderTypeSelect(addDraft, setAddDraft)}
                <Button
                  type="button"
                  onClick={handleAdd}
                  className="h-9 gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  <HugeiconsIcon
                    icon={PlusSignIcon}
                    strokeWidth={2}
                    className="size-3.5"
                  />
                  Add column
                </Button>
              </div>
              {addDraft.type === "dropdown" ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-500">
                      Dropdown options
                    </span>
                    <span className="text-[11px] text-slate-500">
                      One per line
                    </span>
                  </div>
                  <Textarea
                    value={addOptionsText}
                    onChange={(event) => {
                      setAddOptionsText(event.target.value)
                      resetFeedback()
                    }}
                    className="min-h-16 w-full bg-white text-[13px]"
                    placeholder="One dropdown option per line"
                    aria-label="Dropdown options"
                  />
                </div>
              ) : null}
              {renderStatusPicker(addDraft, setAddDraft)}
              <div className="flex items-center justify-end gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={cancelAdding}
                  className="h-7 rounded-lg border-slate-200 bg-white px-3 text-[11px] font-medium text-slate-600 shadow-[0_1px_1px_rgba(15,23,42,0.04)] hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : null}

          <div className="divide-y divide-slate-200/70 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            {columns.map((column, index) => {
              const isEditing = editingKey === column.key
              const isBuiltIn = column.builtIn

              if (isEditing) {
                return (
                  <div
                    key={column.key}
                    className="space-y-3 bg-indigo-50/40 p-3.5"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <Input
                        value={editDraft.name}
                        autoFocus
                        onChange={(event) => {
                          setEditDraft((prev) => ({
                            ...prev,
                            name: event.target.value,
                          }))
                          resetFeedback()
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault()
                            handleSave(column.key)
                          }
                          if (event.key === "Escape") {
                            cancelEditing()
                          }
                        }}
                        className="h-8 flex-1 bg-white text-[13px] font-medium"
                        aria-label={`Name for ${column.name}`}
                        placeholder="Column name"
                      />
                      {isBuiltIn ? (
                        <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-500">
                          {COLUMN_TYPE_LABELS[column.type]}
                          <span className="text-slate-300">•</span>
                          Built-in
                        </span>
                      ) : (
                        renderTypeSelect(editDraft, setEditDraft)
                      )}
                    </div>
                    {!isBuiltIn && editDraft.type === "dropdown" ? (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-slate-500">
                            Dropdown options
                          </span>
                          <span className="text-[11px] text-slate-500">
                            One per line
                          </span>
                        </div>
                        <Textarea
                          value={editOptionsText}
                          onChange={(event) => {
                            setEditOptionsText(event.target.value)
                            resetFeedback()
                          }}
                          className="min-h-16 w-full bg-white text-[13px]"
                          placeholder="One dropdown option per line"
                          aria-label="Dropdown options"
                        />
                      </div>
                    ) : null}
                    {renderStatusPicker(editDraft, setEditDraft)}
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
                        onClick={() => handleSave(column.key)}
                        className="h-7 rounded-lg bg-indigo-600 px-3 text-[11px] font-medium text-white hover:bg-indigo-700"
                      >
                        Save changes
                      </Button>
                    </div>
                  </div>
                )
              }

              return (
                <div
                  key={column.key}
                  className="flex items-center gap-2.5 px-3 py-2.5 transition-colors hover:bg-slate-50/80"
                >
                  <div className="flex shrink-0 flex-col items-center gap-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      disabled={index === 0}
                      aria-label={`Move ${column.name} up`}
                      title="Move up"
                      onClick={() => handleReorder(column.key, -1)}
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
                      disabled={index === columns.length - 1}
                      aria-label={`Move ${column.name} down`}
                      title="Move down"
                      onClick={() => handleReorder(column.key, 1)}
                      className="size-5 rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-800 disabled:opacity-30"
                    >
                      <HugeiconsIcon
                        icon={ArrowDown01Icon}
                        strokeWidth={2}
                        className="size-3.5"
                      />
                    </Button>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-medium text-slate-800">
                        {column.name}
                      </span>
                      {isBuiltIn ? (
                        <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          Built-in
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-600/10 ring-inset">
                          Custom
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-slate-500">
                      {COLUMN_TYPE_LABELS[column.type]} ·{" "}
                      {statusSummary(column, statuses)}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      aria-label={`Edit ${column.name}`}
                      title="Edit column"
                      onClick={() => startEditing(column)}
                      className="h-7 w-7 gap-1.5 rounded-lg border-slate-200 bg-white px-0 text-[11px] font-medium text-slate-600 shadow-[0_1px_1px_rgba(15,23,42,0.04)] hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 sm:w-auto sm:px-2.5"
                    >
                      <HugeiconsIcon
                        icon={PencilEdit01Icon}
                        strokeWidth={1.8}
                        className="size-3.5"
                      />
                      <span className="hidden sm:inline">Edit</span>
                    </Button>
                    {!isBuiltIn ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        aria-label={`Delete ${column.name}`}
                        title="Delete column"
                        onClick={() => handleDelete(column.key)}
                        className="h-7 w-7 gap-1.5 rounded-lg border-red-200/80 bg-white px-0 text-[11px] font-medium text-red-600 shadow-[0_1px_1px_rgba(15,23,42,0.04)] hover:border-red-300 hover:bg-red-50 hover:text-red-700 sm:w-auto sm:px-2.5"
                      >
                        <HugeiconsIcon
                          icon={Delete02Icon}
                          strokeWidth={1.8}
                          className="size-3.5"
                        />
                        <span className="hidden sm:inline">Delete</span>
                      </Button>
                    ) : null}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <DialogFooter className="flex shrink-0 flex-row items-center justify-between gap-2 border-t border-slate-200/70 bg-slate-50/50 px-6 py-4 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={adding}
            aria-expanded={adding}
            onClick={() => {
              resetFeedback()
              setEditingKey(null)
              setAdding(true)
            }}
            className="h-9 gap-1.5 rounded-lg border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
          >
            <HugeiconsIcon
              icon={PlusSignIcon}
              strokeWidth={2}
              className="size-3.5"
            />
            Add custom column
          </Button>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-slate-500 sm:inline">
              {columns.length} {columns.length === 1 ? "column" : "columns"}
            </span>
            <Button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-9 rounded-lg bg-indigo-600 px-4 text-[13px] font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] hover:bg-indigo-700"
            >
              Done
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
