"use client"

import * as React from "react"
import { format, isValid } from "date-fns"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { DatePicker } from "@/components/ui/date-picker"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "cn"
import type {
  CellValue,
  Status,
  TrackerColumn,
} from "@/lib/types"
import { validateCellValue } from "@/lib/validation"

type DraftValue = string | boolean
type DraftValues = Record<string, DraftValue | undefined>

type NewApplicationDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  statuses: Status[]
  columns: TrackerColumn[]
  initialStatusKey?: string
  onCreate: (
    statusKey: string,
    values: Record<string, CellValue>
  ) => Promise<boolean>
}

function parseDateValue(value: string): Date | null {
  if (!value) return null
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(value)
  return isValid(date) ? date : null
}

function fieldId(columnKey: string) {
  return `new-application-${columnKey}`
}

export function NewApplicationDialog({
  open,
  onOpenChange,
  statuses,
  columns,
  initialStatusKey,
  onCreate,
}: NewApplicationDialogProps) {
  const defaultStatusKey = React.useMemo(() => {
    if (initialStatusKey && statuses.some((s) => s.key === initialStatusKey)) {
      return initialStatusKey
    }
    return (
      statuses.find((status) => status.isDefault)?.key ?? statuses[0]?.key ?? ""
    )
  }, [initialStatusKey, statuses])

  const [statusKey, setStatusKey] = React.useState(defaultStatusKey)
  const [draftValues, setDraftValues] = React.useState<DraftValues>({})
  const [error, setError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(open)

  // Reset the form whenever the dialog transitions from closed to open.
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setStatusKey(defaultStatusKey)
      setDraftValues({})
      setError(null)
      setSubmitting(false)
    }
  }

  const applicableColumns = React.useMemo(
    () =>
      columns.filter(
        (column) =>
          column.statusKeys.length === 0 ||
          column.statusKeys.includes(statusKey)
      ),
    [columns, statusKey]
  )

  const statusItems = React.useMemo(
    () => Object.fromEntries(statuses.map((status) => [status.key, status.name])),
    [statuses]
  )

  function setValue(columnKey: string, value: DraftValue) {
    setDraftValues((previous) => ({ ...previous, [columnKey]: value }))
    if (error) setError(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting || !statusKey) return
    setError(null)

    const payload: Record<string, CellValue> = {}
    for (const column of applicableColumns) {
      const raw = draftValues[column.key]
      if (raw === undefined) continue
      if (column.type === "checkbox") {
        if (raw !== true) continue
      } else if (raw === "") {
        continue
      }

      const normalized = validateCellValue(column, raw, payload)
      if (normalized === null) {
        setError(`"${column.name}" has an invalid value.`)
        return
      }
      if (normalized === "") continue
      payload[column.key] = normalized
    }

    setSubmitting(true)
    try {
      const ok = await onCreate(statusKey, payload)
      if (ok) {
        onOpenChange(false)
      } else {
        setError("Could not add the application. Please try again.")
      }
    } catch {
      setError("Could not add the application. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  function renderField(column: TrackerColumn) {
    const id = fieldId(column.key)
    const value = draftValues[column.key]

    if (column.type === "checkbox") {
      return (
        <div className="flex h-9 items-center gap-2">
          <Checkbox
            id={id}
            checked={value === true}
            onCheckedChange={(checked) => setValue(column.key, checked === true)}
            aria-label={column.name}
          />
          <span className="text-[13px] text-slate-500">Yes</span>
        </div>
      )
    }

    if (column.type === "dropdown") {
      const options = ["", ...column.options]
      const items = Object.fromEntries(
        options.map((option) => [option, option === "" ? "—" : option])
      )
      const current = typeof value === "string" ? value : ""
      return (
        <Select
          items={items}
          value={current}
          onValueChange={(next) => {
            if (typeof next === "string") setValue(column.key, next)
          }}
        >
          <SelectTrigger id={id} className="w-full" aria-label={column.name}>
            <SelectValue
              className={cn(current === "" && "text-slate-400")}
            />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem
                key={option}
                value={option}
                className={cn(option === "" && "text-slate-400")}
              >
                {option === "" ? "—" : option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )
    }

    if (column.type === "date") {
      const date = typeof value === "string" ? parseDateValue(value) : null
      return (
        <DatePicker
          selected={date}
          onSelect={(next) =>
            setValue(column.key, next ? format(next, "yyyy-MM-dd") : "")
          }
          className="h-9 text-sm"
        />
      )
    }

    if (column.type === "long text") {
      return (
        <Textarea
          id={id}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => setValue(column.key, event.target.value)}
          placeholder={column.name}
          className="min-h-20"
        />
      )
    }

    const inputType =
      column.type === "number" ? "number" : column.type === "link" ? "url" : "text"
    return (
      <Input
        id={id}
        type={inputType}
        step={column.type === "number" ? "any" : undefined}
        inputMode={column.type === "number" ? "decimal" : undefined}
        value={typeof value === "string" ? value : ""}
        onChange={(event) => setValue(column.key, event.target.value)}
        placeholder={column.name}
      />
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && submitting) return
        onOpenChange(next)
      }}
    >
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New application</DialogTitle>
          <DialogDescription>
            Choose a status and fill in the details to add a new row to the
            tracker. You can edit any field later.
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit} className="grid gap-5">
          <div className="grid gap-1.5">
            <Label
              htmlFor="new-application-status"
              className="text-xs font-medium text-slate-600"
            >
              Status
            </Label>
            <Select
              items={statusItems}
              value={statusKey}
              onValueChange={(next) => {
                if (typeof next !== "string") return
                setStatusKey(next)
                if (error) setError(null)
              }}
            >
              <SelectTrigger
                id="new-application-status"
                className="w-full"
                aria-label="Status"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statuses.map((status) => (
                  <SelectItem key={status.key} value={status.key}>
                    <span className="flex items-center gap-2">
                      <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: status.color }}
                      />
                      {status.name}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {applicableColumns.map((column) => {
              const wide =
                column.type === "long text" || column.type === "link"
              return (
                <div
                  key={column.key}
                  className={cn(
                    "grid content-start gap-1.5",
                    wide && "sm:col-span-2"
                  )}
                >
                  <Label
                    htmlFor={fieldId(column.key)}
                    className="text-xs font-medium text-slate-600"
                  >
                    {column.name}
                  </Label>
                  {renderField(column)}
                </div>
              )
            })}
          </div>

          <DialogFooter className="border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || !statusKey}
              className="bg-indigo-600 text-white hover:bg-indigo-700 focus-visible:ring-indigo-500/30"
            >
              {submitting ? "Adding..." : "Add application"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
