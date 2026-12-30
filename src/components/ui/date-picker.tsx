"use client"

import * as React from "react"
import { format, isValid } from "date-fns"
import { HugeiconsIcon } from "@hugeicons/react"
import { Calendar01Icon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "cn"

export function DatePicker({
  selected,
  onSelect,
  className,
}: {
  selected: Date | null | undefined
  onSelect: (date: Date | null) => void
  className?: string
}) {
  const date =
    selected && isValid(new Date(selected)) ? new Date(selected) : null

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            data-empty={!date}
            className={cn(
              "h-8 w-full justify-start gap-1.5 rounded-md border-slate-200 bg-white px-2 text-left text-[13px] font-normal text-slate-700 shadow-none hover:bg-slate-50 data-[empty=true]:text-slate-400",
              className
            )}
          >
            <HugeiconsIcon
              icon={Calendar01Icon}
              className="size-3.5 shrink-0 text-slate-400"
              strokeWidth={1.8}
            />
            {date ? format(date, "MMM do, yy") : <span>Pick a date</span>}
          </Button>
        }
      />
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={date ?? undefined}
          onSelect={(next) =>
            onSelect(Array.isArray(next) ? (next[0] ?? null) : next)
          }
        />
      </PopoverContent>
    </Popover>
  )
}
