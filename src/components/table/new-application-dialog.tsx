"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Add01Icon } from "@hugeicons/core-free-icons"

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
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "cn"
import type { CellValue, Status, TrackerColumn } from "@/lib/types"
import { validateCellValue } from "@/lib/validation"

type RequiredFieldKey = "status" | "university" | "subject"
type RequiredTextKey = "university" | "subject"

type FieldErrors = Partial<Record<RequiredFieldKey, string>>
type TextValues = Record<RequiredTextKey, string>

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

const STATUS_REQUIRED_MESSAGE =
  "Please select a status before adding an application."

const REQUIRED_TEXT_FIELDS: Array<{
  key: RequiredTextKey
  label: string
  errorMessage: string
}> = [
  {
    key: "university",
    label: "University name",
    errorMessage: "University name is required.",
  },
  {
    key: "subject",
    label: "Subject name",
    errorMessage: "Subject name is required.",
  },
]

function emptyTextValues(): TextValues {
  return { university: "", subject: "" }
}

export function NewApplicationDialog({
  open,
  onOpenChange,
  statuses,
  columns,
  initialStatusKey,
  onCreate,
}: NewApplicationDialogProps) {
  const initialSelection = React.useMemo(() => {
    if (initialStatusKey && statuses.some((s) => s.key === initialStatusKey)) {
      return initialStatusKey
    }
    return ""
  }, [initialStatusKey, statuses])

  const [statusKey, setStatusKey] = React.useState(initialSelection)
  const [textValues, setTextValues] = React.useState<TextValues>(emptyTextValues)
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({})
  const [error, setError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)
  const [wasOpen, setWasOpen] = React.useState(open)

  // Reset the form whenever the dialog transitions from closed to open.
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setStatusKey(initialSelection)
      setTextValues(emptyTextValues())
      setFieldErrors({})
      setError(null)
      setSubmitting(false)
    }
  }

  const statusItems = React.useMemo(
    () => Object.fromEntries(statuses.map((status) => [status.key, status.name])),
    [statuses]
  )
  const statusError = fieldErrors.status

  function clearFieldError(key: RequiredFieldKey) {
    setFieldErrors((previous) => {
      if (!previous[key]) return previous
      const next = { ...previous }
      delete next[key]
      return next
    })
    if (error) setError(null)
  }

  function setTextValue(key: RequiredTextKey, value: string) {
    setTextValues((previous) => ({ ...previous, [key]: value }))
    clearFieldError(key)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const nextErrors: FieldErrors = {}
    if (!statusKey) nextErrors.status = STATUS_REQUIRED_MESSAGE

    const trimmedValues: TextValues = {
      university: textValues.university.trim(),
      subject: textValues.subject.trim(),
    }
    for (const field of REQUIRED_TEXT_FIELDS) {
      if (!trimmedValues[field.key]) nextErrors[field.key] = field.errorMessage
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      setError(null)
      return
    }

    setFieldErrors({})
    setError(null)

    const payload: Record<string, CellValue> = {}
    for (const field of REQUIRED_TEXT_FIELDS) {
      const column = columns.find((candidate) => candidate.key === field.key)
      const normalized = column
        ? validateCellValue(column, trimmedValues[field.key], payload)
        : trimmedValues[field.key]
      if (normalized === null || normalized === "") {
        setError("Please check the university and subject names and try again.")
        return
      }
      payload[field.key] = normalized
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

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && submitting) return
        onOpenChange(next)
      }}
    >
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader className="gap-1.5">
          <div className="mb-1 flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 ring-inset">
            <HugeiconsIcon
              icon={Add01Icon}
              strokeWidth={2}
              className="size-5"
            />
          </div>
          <DialogTitle>New application</DialogTitle>
          <DialogDescription className="leading-relaxed">
            Select a status and enter the university and subject names. All
            three fields are required; you can fill in the remaining details
            from the row after adding.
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
              className="text-xs font-medium text-slate-700"
            >
              Status <span aria-hidden="true" className="text-red-500">*</span>
            </Label>
            <Select
              items={statusItems}
              value={statusKey}
              onValueChange={(next) => {
                if (typeof next !== "string") return
                setStatusKey(next)
                clearFieldError("status")
              }}
            >
              <SelectTrigger
                id="new-application-status"
                className={cn(
                  "w-full",
                  statusError &&
                    "border-red-300 ring-2 ring-red-500/15 focus-visible:border-red-400 focus-visible:ring-red-500/20"
                )}
                aria-label="Status"
                aria-required="true"
                aria-invalid={statusError ? true : undefined}
                aria-describedby={
                  statusError ? "new-application-status-error" : undefined
                }
                disabled={statuses.length === 0}
              >
                <SelectValue placeholder="Select a status" />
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
            {statusError ? (
              <p
                id="new-application-status-error"
                role="alert"
                className="text-xs font-medium text-red-600"
              >
                {statusError}
              </p>
            ) : null}
            {statuses.length === 0 ? (
              <p className="text-xs text-slate-500">
                No statuses available. Add a status from the Statuses menu
                first.
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {REQUIRED_TEXT_FIELDS.map((field) => {
              const id = `new-application-${field.key}`
              const fieldError = fieldErrors[field.key]
              return (
                <div key={field.key} className="grid content-start gap-1.5">
                  <Label
                    htmlFor={id}
                    className="text-xs font-medium text-slate-700"
                  >
                    {field.label}{" "}
                    <span aria-hidden="true" className="text-red-500">*</span>
                  </Label>
                  <Input
                    id={id}
                    type="text"
                    value={textValues[field.key]}
                    onChange={(event) =>
                      setTextValue(field.key, event.target.value)
                    }
                    placeholder={field.label}
                    aria-required="true"
                    aria-invalid={fieldError ? true : undefined}
                    aria-describedby={fieldError ? `${id}-error` : undefined}
                    className={cn(
                      fieldError &&
                        "border-red-300 ring-2 ring-red-500/15 focus-visible:border-red-400 focus-visible:ring-red-500/20"
                    )}
                  />
                  {fieldError ? (
                    <p
                      id={`${id}-error`}
                      role="alert"
                      className="text-xs font-medium text-red-600"
                    >
                      {fieldError}
                    </p>
                  ) : null}
                </div>
              )
            })}
          </div>

          <DialogFooter className="border-t border-slate-200/80 pt-5">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
              className="h-9 border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300 hover:bg-slate-50"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className="h-9 gap-1.5 bg-indigo-600 px-4 text-[13px] font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] hover:bg-indigo-700 focus-visible:ring-indigo-500/30"
            >
              {submitting ? <Spinner className="size-3.5" /> : null}
              {submitting ? "Adding..." : "Add application"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
