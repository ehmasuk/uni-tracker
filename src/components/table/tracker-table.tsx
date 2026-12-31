"use client"

import * as React from "react"
import { format, isBefore, isValid, startOfDay } from "date-fns"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Add01Icon,
  ArrowUpDownIcon,
  Cancel01Icon,
  ChevronDownIcon,
  ChevronRightIcon,
  Copy01Icon,
  Delete02Icon,
  GraduationCapIcon,
  LayoutTableIcon,
  Menu01Icon,
  Search01Icon,
  TagsIcon,
  Tick02Icon,
  UserIcon,
} from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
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
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { DatePicker } from "@/components/ui/date-picker"
import { NewApplicationDialog } from "@/components/table/new-application-dialog"
import { cn } from "cn"
import type {
  Application,
  CellValue,
  Status,
  TrackerColumn,
  TrackerSnapshot,
} from "@/lib/types"
import {
  filterApplications,
  filterOptions,
  hasActiveFilters,
  type FilterState,
} from "@/lib/table-filters"
import { isHttpUrl } from "@/lib/validation"

const TOOLBAR_BUTTON_CLASS =
  "h-8 shrink-0 gap-1.5 rounded-lg border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-none hover:bg-slate-50 hover:text-slate-900"

const DATE_COLUMN_KEYS = new Set([
  "start-date",
  "end-date",
  "applied-date",
  "class-start",
])

const STATUS_BADGE_STYLES: Record<string, { badge: string; dot: string }> = {
  enlisted: { badge: "bg-blue-50 text-blue-700", dot: "bg-blue-500" },
  eligible: { badge: "bg-cyan-50 text-cyan-700", dot: "bg-cyan-500" },
  "not-eligible": { badge: "bg-red-50 text-red-700", dot: "bg-red-500" },
  "will-apply": { badge: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  applied: { badge: "bg-violet-50 text-violet-700", dot: "bg-violet-500" },
  accepted: { badge: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  rejected: { badge: "bg-rose-50 text-rose-700", dot: "bg-rose-500" },
  skipped: { badge: "bg-slate-100 text-slate-600", dot: "bg-slate-400" },
}

function badgeStyleFor(status: Status | undefined) {
  const known = status ? STATUS_BADGE_STYLES[status.key] : undefined
  if (known) return { ...known, custom: false }
  return {
    badge: "bg-slate-100 text-slate-700",
    dot: "",
    custom: true,
  }
}

function parseDateValue(value: string): Date | null {
  if (!value) return null
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(value)
  return isValid(date) ? date : null
}

function formatDateDisplay(value: string): string {
  const date = parseDateValue(value)
  return date ? format(date, "MMM do, yy") : value
}

function dateToneClass(columnKey: string, value: string): string | undefined {
  if (columnKey === "applied-date") return "text-fuchsia-600"
  if (columnKey !== "start-date" && columnKey !== "end-date") return undefined
  const date = parseDateValue(value)
  if (!date) return undefined
  return isBefore(date, startOfDay(new Date()))
    ? "text-red-600"
    : "text-emerald-600"
}

function dropdownToneClass(
  columnKey: string,
  value: string
): string | undefined {
  const normalized = value.trim().toLowerCase()
  if (columnKey === "type") {
    if (normalized === "restricted") return "text-red-600"
    if (normalized === "non restricted") return "text-emerald-600"
    return undefined
  }
  if (columnKey === "apply-via") {
    if (normalized === "uni-assist") return "text-blue-600"
    if (normalized === "website") return "text-emerald-600"
    if (normalized === "vpd") return "text-amber-600"
  }
  return undefined
}

function formatUpdatedLabel(timestamp: number, reference: number): string {
  if (!timestamp) return "just now"
  const minutes = Math.floor(Math.max(0, reference - timestamp) / 60_000)
  if (minutes < 1) return "just now"
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} ${hours === 1 ? "hr" : "hrs"} ago`
  const days = Math.floor(hours / 24)
  return `${days} ${days === 1 ? "day" : "days"} ago`
}

type MoveToMenuProps = {
  currentStatus: Status | undefined
  statuses: Status[]
  onMove: (statusKey: string) => void
}

function MoveToMenu({ currentStatus, statuses, onMove }: MoveToMenuProps) {
  const badge = badgeStyleFor(currentStatus)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label="Status"
            className={cn(
              "group/status inline-flex h-7 max-w-full items-center gap-1.5 rounded-full px-2.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500/30",
              badge.badge
            )}
          >
            <span
              className={cn("size-1.5 shrink-0 rounded-full", badge.dot)}
              style={
                badge.custom
                  ? { backgroundColor: currentStatus?.color ?? "#64748b" }
                  : undefined
              }
            />
            <span className="truncate">{currentStatus?.name ?? "Status"}</span>
            <HugeiconsIcon
              icon={ChevronDownIcon}
              strokeWidth={2}
              className="size-3 shrink-0 opacity-50 transition-opacity group-hover/status:opacity-100"
            />
          </button>
        }
      />
      <DropdownMenuContent align="start" className="w-52">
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
                className="size-2 rounded-full"
                style={{ backgroundColor: status.color }}
              />
              <span className="flex-1 truncate">{status.name}</span>
              {status.key === currentStatus?.key ? (
                <HugeiconsIcon
                  icon={Tick02Icon}
                  strokeWidth={2}
                  className="size-3.5 text-slate-400"
                />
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

  const active = selected.length > 0

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            size="sm"
            variant="outline"
            className={cn(
              TOOLBAR_BUTTON_CLASS,
              active && "border-indigo-200 bg-indigo-50/60 text-indigo-700 hover:bg-indigo-50"
            )}
          >
            {label}
            {active ? (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-100 px-1 text-[10px] font-semibold text-indigo-700">
                {selected.length}
              </span>
            ) : null}
            <HugeiconsIcon
              icon={ChevronDownIcon}
              strokeWidth={2}
              className={cn(
                "size-3.5",
                active ? "text-indigo-400" : "text-slate-400"
              )}
            />
          </Button>
        }
      />
      <DropdownMenuContent align="start" className="w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Filter by {label.toLowerCase()}</DropdownMenuLabel>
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
            <div className="px-2.5 py-1.5 text-xs text-slate-400">No options</div>
          ) : null}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type MobileTrackerMenuProps = {
  onOpenColumns: () => void
  onOpenStatuses: () => void
  onCreate: () => void
}

function MobileTrackerMenu({
  onOpenColumns,
  onOpenStatuses,
  onCreate,
}: MobileTrackerMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label="Open tracker menu"
            title="Menu"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 outline-none transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-indigo-500/30 lg:hidden"
          >
            <HugeiconsIcon
              icon={Menu01Icon}
              strokeWidth={2}
              className="size-4"
            />
          </button>
        }
      />
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Tracker</DropdownMenuLabel>
          <DropdownMenuItem onClick={onOpenColumns}>
            <HugeiconsIcon
              icon={LayoutTableIcon}
              strokeWidth={1.8}
              className="size-4 text-slate-400"
            />
            Columns
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onOpenStatuses}>
            <HugeiconsIcon
              icon={TagsIcon}
              strokeWidth={1.8}
              className="size-4 text-slate-400"
            />
            Statuses
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={onCreate}
          className="text-indigo-600 focus:bg-indigo-50 focus:text-indigo-700"
        >
          <HugeiconsIcon
            icon={Add01Icon}
            strokeWidth={2}
            className="size-4 text-indigo-500"
          />
          New application
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function GuestProfileMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="flex h-8 items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pr-2 pl-1 text-xs font-medium text-slate-700 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-indigo-500/30"
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <HugeiconsIcon
                icon={UserIcon}
                strokeWidth={2}
                className="size-3.5"
              />
            </span>
            <span className="hidden sm:inline">Guest</span>
            <HugeiconsIcon
              icon={ChevronDownIcon}
              strokeWidth={2}
              className="size-3.5 text-slate-400"
            />
          </button>
        }
      />
      <DropdownMenuContent align="end" className="w-60">
        <div className="px-2.5 pt-1.5 pb-1 text-xs font-semibold text-slate-700">
          Guest session
        </div>
        <div className="px-2.5 pb-1.5 text-xs leading-relaxed text-slate-500">
          Your applications are saved in this browser. Sign in to keep them
          safe across devices.
        </div>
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
  if (column.key === "university") return "min-w-[180px] sm:min-w-[220px]"
  if (DATE_COLUMN_KEYS.has(column.key) || column.type === "date") {
    return "min-w-[165px] whitespace-nowrap"
  }
  if (
    column.type === "long text" ||
    column.type === "link" ||
    column.key === "contact"
  ) {
    return "min-w-[220px]"
  }
  if (column.type === "checkbox" || column.type === "number") {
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
        className="flex min-h-8 w-full items-center rounded-md px-1.5 text-[13px] text-slate-300"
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
    const isEmpty = value === undefined || value === ""
    const selectedValue = typeof value === "string" ? value : ""
    return (
      <Select
        items={items}
        value={selectedValue}
        onValueChange={(next) => {
          if (typeof next === "string") void commit(next)
        }}
      >
        <SelectTrigger
          size="sm"
          className="h-8 w-full rounded-md border-transparent bg-transparent px-1.5 text-[13px] font-normal text-slate-700 shadow-none hover:bg-slate-100/70 focus-visible:border-transparent focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-indigo-500/30 [&_svg]:text-slate-400"
          aria-label={column.name}
        >
          <SelectValue
            className={cn(
              isEmpty && "text-slate-300",
              !isEmpty && dropdownToneClass(column.key, selectedValue)
            )}
          />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem
              key={option}
              value={option}
              className={cn(
                option === "" && "text-slate-400",
                dropdownToneClass(column.key, option)
              )}
            >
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
      return <Textarea {...commonProps} className="min-h-16 w-full text-[13px]" />
    }
    if (column.type === "date") {
      return (
        <DatePicker
          selected={parseDateValue(typeof value === "string" ? value : "")}
          onSelect={(next) => commit(next ? format(next, "yyyy-MM-dd") : "")}
          className={
            typeof value === "string" && value !== ""
              ? dateToneClass(column.key, value)
              : undefined
          }
        />
      )
    }
    return (
      <Input
        {...commonProps}
        type={column.type === "number" ? "number" : "text"}
        className={cn(
          "h-8 w-full px-2 text-[13px] shadow-none",
          column.key === "university" && "font-semibold"
        )}
      />
    )
  }

  const isEmpty = value === undefined || value === ""
  const isDateValue =
    !isEmpty && column.type === "date" && typeof value === "string"
  const display = isEmpty
    ? "—"
    : isDateValue
      ? formatDateDisplay(value)
      : String(value)
  const isSafeLink = !isEmpty && column.type === "link" && isHttpUrl(display)

  return (
    <div
      role="button"
      tabIndex={0}
      title={isEmpty ? undefined : display}
      className={cn(
        "flex min-h-8 w-full cursor-text items-center truncate rounded-md px-1.5 text-[13px] text-slate-700 outline-none transition-colors hover:bg-slate-100/70 focus-visible:ring-2 focus-visible:ring-indigo-500/30",
        isEmpty && "text-slate-300",
        isDateValue && dateToneClass(column.key, value)
      )}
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
          className="truncate text-indigo-600 underline decoration-indigo-200 underline-offset-2 hover:decoration-indigo-400"
          onClick={(event) => event.stopPropagation()}
        >
          {display}
        </a>
      ) : (
        <span
          className={cn(
            "truncate",
            column.key === "university" && !isEmpty && "font-semibold text-slate-800"
          )}
        >
          {display}
        </span>
      )}
    </div>
  )
}

export type TrackerTableProps = {
  snapshot: TrackerSnapshot
  authControls: React.ReactNode
  banner?: React.ReactNode
  onCreate: (
    statusKey: string,
    values: Record<string, CellValue>
  ) => Promise<boolean>
  onCellChange: (
    applicationKey: string,
    column: TrackerColumn,
    value: CellValue
  ) => boolean | Promise<boolean>
  onDelete: (applicationKey: string) => void | Promise<void>
  onDuplicate: (applicationKey: string) => void | Promise<void>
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
  banner,
  onCreate,
  onCellChange,
  onDelete,
  onDuplicate,
  onOpenStatuses,
  onOpenColumns,
  filters,
  onFiltersChange,
  onClearFilters,
  onMove,
}: TrackerTableProps) {
  const [collapsed, setCollapsed] = React.useState<Set<string>>(() => new Set())
  const [scrolledX, setScrolledX] = React.useState(false)
  const [now, setNow] = React.useState(() => Date.now())
  const [createOpen, setCreateOpen] = React.useState(false)
  const [createStatusKey, setCreateStatusKey] = React.useState<string | undefined>()
  const [pendingRowAction, setPendingRowAction] = React.useState<{
    applicationKey: string
    action: "duplicate" | "delete"
  } | null>(null)
  // Status is chosen explicitly in the New application dialog; no preselection
  // unless the dialog was opened from a specific status group.
  const searchRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault()
        searchRef.current?.focus()
        searchRef.current?.select()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  React.useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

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

  const groups = React.useMemo(
    () =>
      statuses
        .map((status) => ({
          status,
          rows: visibleApplications
            .filter((app) => app.statusKey === status.key)
            .sort((a, b) => a.position - b.position),
        }))
        .filter((group) => group.rows.length > 0),
    [statuses, visibleApplications]
  )

  const lastUpdatedAt = React.useMemo(() => {
    let latest = 0
    for (const app of activeApplications) {
      const time = Date.parse(app.updatedAt)
      if (Number.isFinite(time) && time > latest) latest = time
    }
    return latest
  }, [activeApplications])

  function toggleStatus(key: string) {
    setCollapsed((previous) => {
      const next = new Set(previous)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  function openCreateDialog(statusKey?: string) {
    setCreateStatusKey(statusKey)
    setCreateOpen(true)
  }

  async function handleRowAction(
    applicationKey: string,
    action: "duplicate" | "delete"
  ) {
    if (pendingRowAction) return
    setPendingRowAction({ applicationKey, action })
    try {
      if (action === "duplicate") {
        await onDuplicate(applicationKey)
      } else {
        await onDelete(applicationKey)
      }
    } finally {
      setPendingRowAction(null)
    }
  }

  async function handleCreate(
    statusKey: string,
    values: Record<string, CellValue>
  ): Promise<boolean> {
    const ok = await onCreate(statusKey, values)
    if (ok) {
      setCollapsed((previous) => {
        if (!previous.has(statusKey)) return previous
        const next = new Set(previous)
        next.delete(statusKey)
        return next
      })
    }
    return ok
  }

  const stickyFirstColumnClass = cn(
    "sticky left-0 z-10 border-l-[3px] pl-[13px]",
    scrolledX &&
      "border-r-slate-200/80 shadow-[6px_0_12px_-6px_rgba(15,23,42,0.12)]"
  )

  function renderStatusGroup(status: Status, rows: Application[]) {
    const isCollapsed = collapsed.has(status.key)
    return (
      <React.Fragment key={status.key}>
        <TableRow
          className="tracker-status-header border-0"
          style={{ "--status-accent": status.color } as React.CSSProperties}
        >
          <TableCell
            colSpan={columns.length + 2}
            className="border-b border-slate-200/70 px-0 py-0"
          >
            <div className="sticky left-0 flex w-fit items-center gap-2 py-2 pr-4 pl-5">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-md text-xs font-semibold text-slate-700 outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
                aria-expanded={!isCollapsed}
                onClick={() => toggleStatus(status.key)}
              >
                <HugeiconsIcon
                  icon={ChevronDownIcon}
                  strokeWidth={2}
                  className={cn(
                    "size-3.5 text-slate-400 transition-transform duration-150",
                    isCollapsed && "-rotate-90"
                  )}
                />
                <span
                  aria-hidden
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: status.color }}
                />
                <span>{status.name}</span>
                <span className="font-normal text-slate-400">
                  ({rows.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => openCreateDialog(status.key)}
                className="inline-flex h-6 items-center rounded-full border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-600 shadow-xs transition-colors outline-none hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800 focus-visible:ring-2 focus-visible:ring-indigo-500/30"
              >
                + Add
              </button>
            </div>
          </TableCell>
        </TableRow>
        {!isCollapsed
          ? rows.map((app) => {
              const pendingAction =
                pendingRowAction?.applicationKey === app.key
                  ? pendingRowAction.action
                  : null
              const rowBusy = pendingAction !== null
              const isDuplicating = pendingAction === "duplicate"
              const isDeleting = pendingAction === "delete"
              return (
                <TableRow
                  key={app.key}
                  className="group tracker-status-row border-0"
                  style={{ "--status-accent": status.color } as React.CSSProperties}
                >
                  {columns.map((column, index) => (
                    <React.Fragment key={column.key}>
                      <TableCell
                        className={cn(
                          "border-b border-r border-slate-100 py-3.5 align-middle",
                          columnWidthClass(column),
                          index === 0
                            ? cn(stickyFirstColumnClass, "pr-4")
                            : "px-4"
                        )}
                        style={
                          index === 0
                            ? { borderLeftColor: status.color }
                            : undefined
                        }
                      >
                        <EditableCell
                          column={column}
                          value={app.values[column.key]}
                          applicable={
                            column.statusKeys.length === 0 ||
                            column.statusKeys.includes(app.statusKey)
                          }
                          onCommit={(value) =>
                            onCellChange(app.key, column, value)
                          }
                        />
                      </TableCell>
                      {index === 0 ? (
                        <TableCell className="min-w-[130px] border-r border-b border-slate-100 px-4 py-3.5 align-middle sm:min-w-[150px]">
                          <MoveToMenu
                            currentStatus={statuses.find(
                              (item) => item.key === app.statusKey
                            )}
                            statuses={statuses}
                            onMove={(nextStatusKey) =>
                              void onMove(app.key, nextStatusKey)
                            }
                          />
                        </TableCell>
                      ) : null}
                    </React.Fragment>
                  ))}
                  <TableCell className="w-[80px] border-b border-slate-100 px-2 py-3.5 text-right align-middle sm:w-[196px] sm:px-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        aria-label={`Duplicate ${app.values.university || "application"}`}
                        aria-busy={isDuplicating}
                        title="Duplicate application"
                        disabled={rowBusy}
                        onClick={() =>
                          void handleRowAction(app.key, "duplicate")
                        }
                        className="h-7 w-7 gap-1.5 rounded-lg border-slate-200 bg-white px-0 text-[11px] font-medium text-slate-600 shadow-xs hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:border-indigo-400 focus-visible:ring-indigo-500/20 sm:w-auto sm:px-2.5"
                      >
                        {isDuplicating ? (
                          <Spinner className="size-3.5 text-slate-500" />
                        ) : (
                          <HugeiconsIcon
                            icon={Copy01Icon}
                            strokeWidth={1.8}
                            className="size-3.5"
                          />
                        )}
                        <span className="hidden sm:inline">Duplicate</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        aria-label={`Delete ${app.values.university || "application"}`}
                        aria-busy={isDeleting}
                        title="Delete application"
                        disabled={rowBusy}
                        onClick={() => void handleRowAction(app.key, "delete")}
                        className="h-7 w-7 gap-1.5 rounded-lg border-red-200/80 bg-white px-0 text-[11px] font-medium text-red-600 shadow-xs hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus-visible:border-red-400 focus-visible:ring-red-500/20 sm:w-auto sm:px-2.5"
                      >
                        {isDeleting ? (
                          <Spinner className="size-3.5 text-red-600" />
                        ) : (
                          <HugeiconsIcon
                            icon={Delete02Icon}
                            strokeWidth={1.8}
                            className="size-3.5"
                          />
                        )}
                        <span className="hidden sm:inline">Delete</span>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })
          : null}
      </React.Fragment>
    )
  }

  return (
    <div className="flex min-h-svh flex-col bg-[#F4F5F7] px-3 sm:px-6">
      <div className="mx-auto my-3 w-full max-w-[1440px] overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm sm:my-6">
        <header className="flex h-14 items-center justify-between gap-3 border-b border-slate-200/80 px-4 sm:gap-4 sm:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <HugeiconsIcon
                icon={GraduationCapIcon}
                strokeWidth={2}
                className="size-4"
              />
            </span>
            <span className="truncate text-[15px] font-semibold tracking-tight text-slate-900">
              uni-tracker
            </span>
            <HugeiconsIcon
              icon={ChevronRightIcon}
              strokeWidth={2}
              className="hidden size-3.5 shrink-0 text-slate-300 sm:block"
            />
            <span className="hidden shrink-0 items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600 sm:inline-flex">
              Applications
            </span>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2">
            <MobileTrackerMenu
              onOpenColumns={onOpenColumns}
              onOpenStatuses={onOpenStatuses}
              onCreate={() => openCreateDialog()}
            />
            {authControls ?? <GuestProfileMenu />}
          </div>
        </header>

        <div className="flex flex-col gap-2.5 border-b border-slate-100 px-4 py-3 sm:px-5 sm:py-3.5 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:flex-1">
            <div className="relative w-full sm:w-64">
              <HugeiconsIcon
                icon={Search01Icon}
                strokeWidth={2}
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-slate-400"
              />
              <Input
                ref={searchRef}
                value={filters.search}
                onChange={(event) =>
                  onFiltersChange({ ...filters, search: event.target.value })
                }
                placeholder="Search applications..."
                aria-label="Search applications"
                className="h-8 w-full rounded-lg border-slate-200 bg-slate-50 pr-10 pl-8 text-sm text-slate-700 shadow-none transition-colors placeholder:text-slate-400 focus-visible:border-slate-300 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-indigo-500/15 sm:pr-12"
              />
              <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 items-center rounded border border-slate-200 bg-white px-1.5 py-0.5 font-sans text-[10px] leading-none font-medium text-slate-400 select-none sm:inline-flex">
                ⌘K
              </kbd>
            </div>
            <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:overflow-visible sm:pb-0">
              <FilterMenu
                label="Status"
                options={filterChoices.statuses.map((status) => ({
                  value: status.key,
                  label: status.name,
                }))}
                selected={filters.statuses}
                onChange={(nextStatuses) =>
                  onFiltersChange({ ...filters, statuses: nextStatuses })
                }
              />
              <FilterMenu
                label="Type"
                options={filterChoices.types.map((value) => ({
                  value,
                  label: value,
                }))}
                selected={filters.types}
                onChange={(types) => onFiltersChange({ ...filters, types })}
              />
              {filtersActive ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={onClearFilters}
                  className="h-8 shrink-0 gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                >
                  <HugeiconsIcon
                    icon={Cancel01Icon}
                    strokeWidth={2}
                    className="size-3.5"
                  />
                  Clear
                </Button>
              ) : null}
            </div>
          </div>

          <div className="hidden flex-wrap items-center gap-2 lg:flex">
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-haspopup="dialog"
              onClick={onOpenColumns}
              className={TOOLBAR_BUTTON_CLASS}
            >
              Columns
              <HugeiconsIcon
                icon={ChevronDownIcon}
                strokeWidth={2}
                className="size-3.5 text-slate-400"
              />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-haspopup="dialog"
              onClick={onOpenStatuses}
              className={TOOLBAR_BUTTON_CLASS}
            >
              Statuses
              <HugeiconsIcon
                icon={ChevronDownIcon}
                strokeWidth={2}
                className="size-3.5 text-slate-400"
              />
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => openCreateDialog()}
              className="h-8 shrink-0 gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white shadow-xs hover:bg-indigo-700 focus-visible:ring-indigo-500/30"
            >
              + New application
            </Button>
          </div>
        </div>

        <div className="relative">
          <div
            className="tracker-scroll relative overflow-auto"
            style={{ height: "clamp(300px, calc(100svh - 15rem), 520px)" }}
            onScroll={(event) =>
              setScrolledX(event.currentTarget.scrollLeft > 0)
            }
          >
            <Table
              containerClassName="relative w-full"
              className="w-max min-w-full border-separate border-spacing-0 text-[13px]"
            >
              <TableHeader className="sticky top-0 z-20 border-b border-slate-200 bg-white">
                <TableRow className="border-0 bg-white hover:bg-white">
                  {columns.map((column, index) => (
                    <React.Fragment key={column.key}>
                      <TableHead
                        className={cn(
                          "sticky top-0 h-10 border-r border-b border-slate-200 bg-white px-4 text-center text-[12px] font-medium text-slate-500",
                          columnWidthClass(column),
                          index === 0
                            ? cn(
                                "left-0 z-30",
                                scrolledX &&
                                  "shadow-[6px_0_12px_-6px_rgba(15,23,42,0.12)]"
                              )
                            : "z-20"
                        )}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          {column.name}
                          <HugeiconsIcon
                            icon={ArrowUpDownIcon}
                            strokeWidth={1.8}
                            aria-hidden="true"
                            className="size-3 text-slate-300"
                          />
                        </span>
                      </TableHead>
                      {index === 0 ? (
                        <TableHead className="sticky top-0 z-20 h-10 min-w-[130px] border-r border-b border-slate-200 bg-white px-4 text-center text-[12px] font-medium text-slate-500 sm:min-w-[150px]">
                          <span className="inline-flex items-center gap-1.5">
                            Status
                            <HugeiconsIcon
                              icon={ArrowUpDownIcon}
                              strokeWidth={1.8}
                              aria-hidden="true"
                              className="size-3 text-slate-300"
                            />
                          </span>
                        </TableHead>
                      ) : null}
                    </React.Fragment>
                  ))}
                  <TableHead className="sticky top-0 z-20 h-10 w-[80px] border-b border-slate-200 bg-white px-2 text-center text-[12px] font-medium text-slate-500 sm:w-[196px] sm:px-3">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {groups.map(({ status, rows }) =>
                  renderStatusGroup(status, rows)
                )}
              </TableBody>
            </Table>
          </div>

          {groups.length === 0 ? (
            <div className="pointer-events-none absolute inset-x-0 top-10 bottom-0 flex items-center justify-center px-6">
              <div className="pointer-events-auto flex max-w-xs flex-col items-center gap-1 text-center">
                {activeApplications.length === 0 ? (
                  <>
                    <p className="text-sm font-medium text-slate-700">
                      No applications yet
                    </p>
                    <p className="text-xs text-slate-500">
                      Add your first university application to start tracking.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => openCreateDialog()}
                      className="mt-3 h-8 gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white shadow-xs hover:bg-indigo-700 focus-visible:ring-indigo-500/30"
                    >
                      + New application
                    </Button>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-medium text-slate-700">
                      No matching applications
                    </p>
                    <p className="text-xs text-slate-500">
                      Try a different search or clear the active filters.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={onClearFilters}
                      className="mt-3 h-8 rounded-lg border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Clear filters
                    </Button>
                  </>
                )}
              </div>
            </div>
          ) : null}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 text-xs text-slate-500 sm:px-5">
          <span>
            {activeApplications.length}{" "}
            {activeApplications.length === 1 ? "application" : "applications"}{" "}
            total
            <span className="mx-1.5 text-slate-300">•</span>
            Updated {formatUpdatedLabel(lastUpdatedAt, now)}
          </span>
          {banner}
        </footer>
      </div>

      <NewApplicationDialog
        open={createOpen}
        onOpenChange={(next) => {
          setCreateOpen(next)
          if (!next) setCreateStatusKey(undefined)
        }}
        statuses={statuses}
        columns={columns}
        initialStatusKey={createStatusKey}
        onCreate={handleCreate}
      />
    </div>
  )
}
