"use client"

import * as React from "react"
import { format } from "date-fns"
import { HugeiconsIcon } from "@hugeicons/react"
import { Calendar01Icon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

export function DatePicker({
  selected,
  onSelect,
}: {
  selected: Date | null | undefined
  onSelect: (date: Date | null) => void
}) {
  const date = selected ? new Date(selected) : null

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            data-empty={!date}
            className="justify-start text-left font-normal data-[empty=true]:text-muted-foreground"
          >
            <HugeiconsIcon
              icon={Calendar01Icon}
              className="size-4 inline-end"
              strokeWidth={2}
            />
            {date ? format(date, "PPP") : <span>Pick a date</span>}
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
