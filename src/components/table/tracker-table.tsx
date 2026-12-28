"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import type {
  Application,
  CellValue,
  Status,
  TrackerColumn,
  TrackerSnapshot,
} from "@/lib/types"
import { isHttpUrl } from "@/lib/validation"

type EditableCellProps = {
  column: TrackerColumn
  value: CellValue | undefined
  onCommit: (value: CellValue) => boolean | Promise<boolean>
}

function columnWidthClass(column: TrackerColumn): string {
  if (column.key === "university") return "min-w-[200px]"
  if (column.type === "long text" || column.type === "link" || column.key === "contact") {
    return "min-w-[220px]"
  }
  if (column.type === "checkbox" || column.type === "number" || column.type === "date") {
    return "min-w-[130px]"
  }
  return "min-w-[150px]"
}

function EditableCell({ column, value, onCommit }: EditableCellProps) {
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(value === undefined ? "" : String(value))
  const [lastValue, setLastValue] = React.useState(value)

  if (value !== lastValue) {
    setLastValue(value)
    setDraft(value === undefined ? "" : String(value))
  }

  async function commit(next: CellValue) {
    const ok = await onCommit(next)
    if (ok) {
      setEditing(false)
    } else {
      setDraft(value === undefined ? "" : String(value))
    }
  }

  if (column.type === "checkbox") {
    return (
      <div className="flex justify-center">
        <Checkbox
          checked={value === true}
          onCheckedChange={(checked) => void commit(checked === true)}
          aria-label={column.name}
        />
      </div>
    )
  }

  if (column.type === "dropdown") {
    const options = ["", ...column.options]
    const items = Object.fromEntries(
      options.map((option) => [option, option === "" ? "—" : option])
    )
    return (
      <Select
        items={items}
        value={typeof value === "string" ? value : ""}
        onValueChange={(next) => {
          if (typeof next === "string") void commit(next)
        }}
      >
        <SelectTrigger size="sm" className="w-full" aria-label={column.name}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option === "" ? "—" : option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }

  if (editing) {
    const commonProps = {
      autoFocus: true,
      value: draft,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setDraft(event.target.value),
      onBlur: () => commit(draft),
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.key === "Enter" && column.type !== "long text") {
          event.preventDefault()
          commit(draft)
        }
        if (event.key === "Escape") {
          setDraft(value === undefined ? "" : String(value))
          setEditing(false)
        }
      },
      "aria-label": column.name,
    }

    if (column.type === "long text") {
      return <Textarea {...commonProps} className="min-h-16 w-full" />
    }
    return (
      <Input
        {...commonProps}
        type={
          column.type === "date"
            ? "date"
            : column.type === "number"
              ? "number"
              : "text"
        }
        className="h-8 w-full"
      />
    )
  }

  const display = value === undefined || value === "" ? "—" : String(value)
  const isSafeLink = column.type === "link" && isHttpUrl(display)

  return (
    <div
      role="button"
      tabIndex={0}
      className="flex min-h-8 w-full cursor-text items-center truncate rounded-md px-1 text-sm hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-ring"
      onClick={() => setEditing(true)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          setEditing(true)
        }
      }}
    >
      {isSafeLink ? (
        <a
          href={display}
          target="_blank"
          rel="noopener noreferrer"
          className="truncate text-primary underline"
          onClick={(event) => event.stopPropagation()}
        >
          {display}
        </a>
      ) : (
        <span className="truncate">{display}</span>
      )}
    </div>
  )
}

export type TrackerTableProps = {
  snapshot: TrackerSnapshot
  authControls: React.ReactNode
  onAdd: (statusKey?: string) => void
  onCellChange: (
    applicationKey: string,
    column: TrackerColumn,
    value: CellValue
  ) => boolean | Promise<boolean>
  onDelete: (applicationKey: string) => void
  onOpenTrash: () => void
}

export function TrackerTable({
  snapshot,
  authControls,
  onAdd,
  onCellChange,
  onDelete,
  onOpenTrash,
}: TrackerTableProps) {
  const [collapsed, setCollapsed] = React.useState<Set<string>>(() => new Set())

  const statuses = React.useMemo(
    () =>
      snapshot.statuses
        .filter((status) => !status.deletedAt)
        .sort((a, b) => a.position - b.position),
    [snapshot.statuses]
  )
  const columns = React.useMemo(
    () =>
      snapshot.columns
        .filter((column) => !column.deletedAt)
        .sort((a, b) => a.position - b.position),
    [snapshot.columns]
  )
  const activeApplications = React.useMemo(
    () => snapshot.applications.filter((app) => !app.deletedAt),
    [snapshot.applications]
  )
  const deletedCount = snapshot.applications.length - activeApplications.length

  function toggleStatus(key: string) {
    setCollapsed((previous) => {
      const next = new Set(previous)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  function renderStatusGroup(status: Status, rows: Application[]) {
    const isCollapsed = collapsed.has(status.key)
    return (
      <React.Fragment key={status.key}>
        <TableRow className="bg-muted/50">
          <TableCell
            colSpan={columns.length + 2}
            className="border-b py-1.5 font-medium"
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="flex items-center gap-2 rounded px-1 py-0.5 hover:bg-muted"
                aria-expanded={!isCollapsed}
                onClick={() => toggleStatus(status.key)}
              >
                <span aria-hidden="true">{isCollapsed ? "▸" : "▾"}</span>
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: status.color }}
                />
                <span>{status.name}</span>
                <span className="text-xs text-muted-foreground">({rows.length})</span>
              </button>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => onAdd(status.key)}
              >
                + Add
              </Button>
            </div>
          </TableCell>
        </TableRow>
        {!isCollapsed
          ? rows.map((app) => (
              <TableRow key={app.key}>
                {columns.map((column, index) => (
                  <TableCell
                    key={column.key}
                    className={
                      index === 0
                        ? `sticky left-0 z-10 bg-background ${columnWidthClass(column)}`
                        : columnWidthClass(column)
                    }
                  >
                    <EditableCell
                      column={column}
                      value={app.values[column.key]}
                      onCommit={(value) => onCellChange(app.key, column, value)}
                    />
                  </TableCell>
                ))}
                <TableCell className="w-10 text-right">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Delete ${app.values.university || "application"}`}
                    onClick={() => onDelete(app.key)}
                  >
                    ×
                  </Button>
                </TableCell>
              </TableRow>
            ))
          : null}
      </React.Fragment>
    )
  }

  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-20 flex flex-wrap items-center gap-2 border-b bg-background px-4 py-2">
        <span className="font-medium">uni-tracker</span>
        <Button type="button" size="sm" onClick={() => onAdd()}>
          New application
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onOpenTrash}>
          Trash{deletedCount > 0 ? ` (${deletedCount})` : ""}
        </Button>
        <div className="ml-auto flex min-w-0 max-w-xl items-center">{authControls}</div>
      </header>

      <div className="min-h-0 flex-1 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((column, index) => (
                <TableHead
                  key={column.key}
                  className={
                    index === 0
                      ? `sticky left-0 z-10 bg-muted ${columnWidthClass(column)}`
                      : columnWidthClass(column)
                  }
                >
                  {column.name}
                </TableHead>
              ))}
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {statuses.map((status) =>
              renderStatusGroup(
                status,
                activeApplications
                  .filter((app) => app.statusKey === status.key)
                  .sort((a, b) => a.position - b.position)
              )
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
