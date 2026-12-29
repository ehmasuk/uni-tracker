"use client"

import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
import { dateColor, dateLabel, type DateColor } from "@/lib/dates"
import {
  filterApplications,
  filterOptions,
  hasActiveFilters,
  type FilterState,
} from "@/lib/table-filters"
import { END_DATE_KEY, isHttpUrl, START_DATE_KEY } from "@/lib/validation"
import { format } from "date-fns"
import { DatePicker } from "@/components/ui/date-picker"

const DATE_COLOR_CLASS: Record<DateColor, string> = {
  green: "text-green-700",
  yellow: "text-yellow-700",
  red: "text-red-700",
}

type MoveToMenuProps = {
  currentStatus: Status | undefined
  statuses: Status[]
  onMove: (statusKey: string) => void
}

function MoveToMenu({ currentStatus, statuses, onMove }: MoveToMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="xs"
            aria-label="Move to"
            className="max-w-48 gap-1.5"
          >
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: currentStatus?.color ?? "#64748b" }}
            />
            <span className="truncate">{currentStatus?.name ?? "Move to"}</span>
          </Button>
        }
      />
      <DropdownMenuContent align="start">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Move to</DropdownMenuLabel>
          {statuses.map((status) => (
            <DropdownMenuItem
              key={status.key}
              onClick={() => {
                if (status.key !== currentStatus?.key) onMove(status.key)
              }}
            >
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: status.color }}
              />
              <span className="flex-1 truncate">{status.name}</span>
              {status.key === currentStatus?.key ? (
                <span aria-hidden="true">✓</span>
              ) : null}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type FilterMenuProps = {
  label: string
  options: { value: string; label: string }[]
  selected: string[]
  onChange: (next: string[]) => void
}

function FilterMenu({ label, options, selected, onChange }: FilterMenuProps) {
  function toggle(value: string) {
    onChange(
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value]
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button type="button" size="sm" variant="outline" className="gap-1.5">
            {label}
            {selected.length > 0 ? (
              <Badge variant="secondary">{selected.length}</Badge>
            ) : null}
          </Button>
        }
      />
      <DropdownMenuContent align="start">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{label}</DropdownMenuLabel>
          {options.map((option) => (
            <DropdownMenuCheckboxItem
              key={option.value}
              checked={selected.includes(option.value)}
              onCheckedChange={() => toggle(option.value)}
            >
              {option.label}
            </DropdownMenuCheckboxItem>
          ))}
          {options.length === 0 ? (
            <DropdownMenuLabel>No options</DropdownMenuLabel>
          ) : null}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type EditableCellProps = {
  column: TrackerColumn
  value: CellValue | undefined
  applicable: boolean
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

function EditableCell({ column, value, applicable, onCommit }: EditableCellProps) {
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

  if (!applicable) {
    return (
      <div
        aria-disabled="true"
        className="flex min-h-8 w-full items-center truncate rounded-md px-1 text-sm text-muted-foreground/50"
      >
        —
      </div>
    )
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
    if (column.type === "date") {
      return (
        <DatePicker
          selected={
            typeof value === "string" ? new Date(value) : null
          }
          onSelect={(next) =>
            commit(next ? format(next, "yyyy-MM-dd") : "")
          }
          defaultMonth={
            typeof value === "string" ? new Date(value) : undefined
          }
        />
      )
    }
    return (
      <Input
        {...commonProps}
        type={column.type === "number" ? "number" : "text"}
        className="h-8 w-full"
      />
    )
  }

  const display = value === undefined || value === "" ? "—" : String(value)
  const isSafeLink = column.type === "link" && isHttpUrl(display)
  const isTrackedDate =
    column.key === START_DATE_KEY || column.key === END_DATE_KEY
  const tone = isTrackedDate ? dateColor(value, column.key) : null
  const label = isTrackedDate ? dateLabel(value, column.key) : ""
  const colorClass = tone ? ` ${DATE_COLOR_CLASS[tone]} font-medium` : ""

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
      {isTrackedDate ? (
        <span className={`flex min-w-0 items-center gap-1.5 truncate${colorClass}`}>
          <span className="truncate">{display}</span>
          {label ? <span className="shrink-0 text-xs">{label}</span> : null}
        </span>
      ) : isSafeLink ? (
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
  onOpenStatuses: () => void
  onOpenColumns: () => void
  filters: FilterState
  onFiltersChange: (filters: FilterState) => void
  onClearFilters: () => void
  onMove: (applicationKey: string, statusKey: string) => boolean | Promise<boolean>
}

export function TrackerTable({
  snapshot,
  authControls,
  onAdd,
  onCellChange,
  onDelete,
  onOpenStatuses,
  onOpenColumns,
  filters,
  onFiltersChange,
  onClearFilters,
  onMove,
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
  const visibleApplications = React.useMemo(
    () => filterApplications(activeApplications, snapshot, filters),
    [activeApplications, snapshot, filters]
  )
  const filterChoices = React.useMemo(() => filterOptions(snapshot), [snapshot])
  const filtersActive = hasActiveFilters(filters)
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
                  <React.Fragment key={column.key}>
                    <TableCell
                      className={
                        index === 0
                          ? `sticky left-0 z-10 bg-background ${columnWidthClass(column)}`
                          : columnWidthClass(column)
                      }
                    >
                      <EditableCell
                        column={column}
                        value={app.values[column.key]}
                        applicable={
                          column.statusKeys.length === 0 ||
                          column.statusKeys.includes(app.statusKey)
                        }
                        onCommit={(value) => onCellChange(app.key, column, value)}
                      />
                    </TableCell>
                    {index === 0 ? (
                      <TableCell className="min-w-[150px]">
                        <MoveToMenu
                          currentStatus={statuses.find((s) => s.key === app.statusKey)}
                          statuses={statuses}
                          onMove={(nextStatusKey) =>
                            void onMove(app.key, nextStatusKey)
                          }
                        />
                      </TableCell>
                    ) : null}
                  </React.Fragment>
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
        <Input
          value={filters.search}
          onChange={(event) =>
            onFiltersChange({ ...filters, search: event.target.value })
          }
          placeholder="Search applications"
          aria-label="Search applications"
          className="h-8 w-44 sm:w-56"
        />
        <FilterMenu
          label="Status"
          options={filterChoices.statuses.map((status) => ({
            value: status.key,
            label: status.name,
          }))}
          selected={filters.statuses}
          onChange={(statuses) => onFiltersChange({ ...filters, statuses })}
        />
        <FilterMenu
          label="Type"
          options={filterChoices.types.map((value) => ({ value, label: value }))}
          selected={filters.types}
          onChange={(types) => onFiltersChange({ ...filters, types })}
        />
        <FilterMenu
          label="Priority"
          options={filterChoices.priorities.map((value) => ({ value, label: value }))}
          selected={filters.priorities}
          onChange={(priorities) => onFiltersChange({ ...filters, priorities })}
        />
        {filtersActive ? (
          <Button type="button" size="sm" variant="ghost" onClick={onClearFilters}>
            Clear
          </Button>
        ) : null}
        <Button type="button" size="sm" onClick={() => onAdd()}>
          New application
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onOpenColumns}>
          Columns
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onOpenStatuses}>
          Statuses
        </Button>
        <div className="ml-auto flex min-w-0 max-w-xl items-center">{authControls}</div>
      </header>

      <div className="min-h-0 flex-1 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((column, index) => (
                <React.Fragment key={column.key}>
                  <TableHead
                    className={
                      index === 0
                        ? `sticky left-0 z-10 bg-muted ${columnWidthClass(column)}`
                        : columnWidthClass(column)
                    }
                  >
                    {column.name}
                  </TableHead>
                  {index === 0 ? (
                    <TableHead className="min-w-[150px]">Move to</TableHead>
                  ) : null}
                </React.Fragment>
              ))}
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {statuses.map((status) => {
              const rows = visibleApplications
                .filter((app) => app.statusKey === status.key)
                .sort((a, b) => a.position - b.position)
              if (rows.length === 0) return null
              return renderStatusGroup(status, rows)
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
