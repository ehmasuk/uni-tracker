"use client"

import * as React from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import {
  addColumnToSnapshot,
  reorderColumnInSnapshot,
  setColumnDeletedAt,
  updateColumnInSnapshot,
  type ColumnDefinition,
} from "@/lib/store/tracker-store"
import type { ColumnType, TrackerColumn, TrackerSnapshot } from "@/lib/types"

const COLUMN_TYPES: ColumnType[] = [
  "text",
  "long text",
  "number",
  "date",
  "dropdown",
  "checkbox",
  "link",
]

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
  onOpenTrash: () => void
}

function parseOptions(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((option) => option.trim())
    .filter(Boolean)
}

export function ColumnManager({
  open,
  onOpenChange,
  snapshot,
  onChange,
  onOpenTrash,
}: ColumnManagerProps) {
  const [editingKey, setEditingKey] = React.useState<string | null>(null)
  const [editDraft, setEditDraft] = React.useState<ColumnDefinition>(EMPTY_DRAFT)
  const [editOptionsText, setEditOptionsText] = React.useState("")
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
  const deletedColumnCount = snapshot.columns.filter(
    (column) => column.deletedAt && !column.builtIn
  ).length

  function resetFeedback() {
    setError(null)
  }

  function startEditing(column: TrackerColumn) {
    resetFeedback()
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
      setError("Enter a name of 1–100 characters and valid dropdown options.")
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
      setError("Enter a name of 1–100 characters and valid options, or free column space.")
      return
    }
    onChange(next)
    setAddDraft(EMPTY_DRAFT)
    setAddOptionsText("")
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
      <div className="space-y-1.5">
        <span className="text-xs text-muted-foreground">
          Used for statuses (none selected = all statuses)
        </span>
        <div className="flex flex-wrap gap-x-3 gap-y-1.5">
          {statuses.map((status) => (
            <label key={status.key} className="flex items-center gap-1.5 text-xs">
              <Checkbox
                checked={draft.statusKeys.includes(status.key)}
                onCheckedChange={() => {
                  setDraft((prev) => ({
                    ...prev,
                    statusKeys: prev.statusKeys.includes(status.key)
                      ? prev.statusKeys.filter((key) => key !== status.key)
                      : [...prev.statusKeys, status.key],
                  }))
                  resetFeedback()
                }}
                aria-label={`Use for ${status.name}`}
              />
              {status.name}
            </label>
          ))}
        </div>
      </div>
    )
  }

  function renderTypeAndOptions(
    isBuiltIn: boolean,
    draft: ColumnDefinition,
    setDraft: React.Dispatch<React.SetStateAction<ColumnDefinition>>,
    optionsText: string,
    setOptionsText: React.Dispatch<React.SetStateAction<string>>
  ) {
    return (
      <>
        {!isBuiltIn ? (
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Type</span>
            <Select
              value={draft.type}
              onValueChange={(next) => {
                if (typeof next === "string" && COLUMN_TYPES.includes(next as ColumnType)) {
                  setDraft((prev) => ({ ...prev, type: next as ColumnType }))
                  resetFeedback()
                }
              }}
            >
              <SelectTrigger size="sm" className="w-32" aria-label="Column type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COLUMN_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
        {!isBuiltIn && draft.type === "dropdown" ? (
          <Textarea
            value={optionsText}
            onChange={(event) => {
              setOptionsText(event.target.value)
              resetFeedback()
            }}
            className="min-h-16 w-full text-sm"
            placeholder="One dropdown option per line"
            aria-label="Dropdown options"
          />
        ) : null}
      </>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Columns</DialogTitle>
          <DialogDescription>
            Rename or reorder built-in columns, add custom columns, and choose which statuses each column applies to.
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <div className="space-y-2">
          {columns.map((column, index) => {
            const isEditing = editingKey === column.key
            return (
              <div
                key={column.key}
                className="space-y-2 rounded-lg border border-input bg-input/50 p-2.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    disabled={index === 0}
                    aria-label={`Move ${column.name} up`}
                    onClick={() => handleReorder(column.key, -1)}
                  >
                    ▲
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    disabled={index === columns.length - 1}
                    aria-label={`Move ${column.name} down`}
                    onClick={() => handleReorder(column.key, 1)}
                  >
                    ▼
                  </Button>
                  {isEditing ? (
                    <Input
                      value={editDraft.name}
                      onChange={(event) => {
                        setEditDraft((prev) => ({ ...prev, name: event.target.value }))
                        resetFeedback()
                      }}
                      className="min-w-28 flex-1 text-sm"
                      aria-label="Column name"
                      placeholder="Column name"
                    />
                  ) : (
                    <>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">
                        {column.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {column.builtIn ? "built-in" : column.type}
                      </span>
                      {column.statusKeys.length > 0 ? (
                        <span className="text-xs text-muted-foreground">
                          ({column.statusKeys.length} statuses)
                        </span>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => startEditing(column)}
                      >
                        Edit
                      </Button>
                      {!column.builtIn ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(column.key)}
                        >
                          Delete
                        </Button>
                      ) : null}
                    </>
                  )}
                </div>
                {isEditing ? (
                  <div className="space-y-2 pl-8">
                    {renderTypeAndOptions(
                      Boolean(columns.find((c) => c.key === editingKey)?.builtIn),
                      editDraft,
                      setEditDraft,
                      editOptionsText,
                      setEditOptionsText
                    )}
                    {renderStatusPicker(editDraft, setEditDraft)}
                    <div className="flex gap-2">
                      <Button type="button" size="sm" onClick={() => handleSave(editingKey)}>
                        Save
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={cancelEditing}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            )
          })}

          <div className="space-y-2 rounded-lg border border-dashed border-input p-3">
            <span className="text-sm font-medium">Add custom column</span>
            <Input
              value={addDraft.name}
              onChange={(event) => {
                setAddDraft((prev) => ({ ...prev, name: event.target.value }))
                resetFeedback()
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && editingKey === null) {
                  event.preventDefault()
                  handleAdd()
                }
              }}
              placeholder="Column name"
              aria-label="New column name"
            />
            {renderTypeAndOptions(
              false,
              addDraft,
              setAddDraft,
              addOptionsText,
              setAddOptionsText
            )}
            {renderStatusPicker(addDraft, setAddDraft)}
            <Button type="button" size="sm" onClick={handleAdd}>
              + Add column
            </Button>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onOpenChange(false)
              onOpenTrash()
            }}
          >
            Column Trash{deletedColumnCount > 0 ? ` (${deletedColumnCount})` : ""}
          </Button>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
