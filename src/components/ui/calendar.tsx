import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Calendar01Icon } from "@hugeicons/core-free-icons"
import { cn } from "cn"

export interface CalendarProps {
  mode?: "single" | "multiple" | "range"
  selected?: Date | Date[]
  onSelect?: (date: Date | Date[]) => void
  defaultMonth?: Date
  className?: string
  disabledDate?: (date: Date) => boolean
}

export function Calendar({
  mode = "single",
  selected,
  onSelect,
  defaultMonth,
  className,
  disabledDate,
}: CalendarProps) {
  const [month, setMonth] = React.useState<Date>(
    defaultMonth ? new Date(defaultMonth) : new Date()
  )

  const navigateMonth = (direction: "prev" | "next") => {
    setMonth((prev) => {
      const newMonth = new Date(prev)
      newMonth.setMonth(prev.getMonth() + (direction === "next" ? 1 : -1))
      return newMonth
    })
  }

  const selectedList = Array.isArray(selected)
    ? selected
    : selected
      ? [selected]
      : []

  const getSelectedDate = (day: Date): boolean => {
    if (mode === "single") {
      const single = selectedList[0]
      return Boolean(
        single &&
          day.getFullYear() === single.getFullYear() &&
          day.getMonth() === single.getMonth() &&
          day.getDate() === single.getDate()
      )
    }
    if (mode === "multiple") {
      return selectedList.some(
        (d) =>
          d.getFullYear() === day.getFullYear() &&
          d.getMonth() === day.getMonth() &&
          d.getDate() === day.getDate()
      )
    }
    if (mode === "range") {
      const [start, end] = selectedList
      return Boolean(start && end && day >= start && day <= end)
    }
    return false
  }

  const renderDay = (day: Date) => {
    const isSelected = getSelectedDate(day)
    const isDisabled = disabledDate ? disabledDate(day) : false

    return (
      <button
        key={`${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`}
        className={cn(
          "rounded-full w-8 h-8 flex items-center justify-center text-sm",
          isSelected ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted/50",
          isDisabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
          "data-[selected=true]:bg-primary data-[selected=true]:text-primary-foreground"
        )}
        onClick={() => {
          if (!isDisabled) {
            onSelect?.(
              mode === "range"
                ? [day]
                : mode === "multiple"
                  ? [...selectedList, day]
                  : day
            )
          }
        }}
      >
        {day.getDate()}
      </button>
    )
  }

  const firstDayOfMonth = new Date(month.getFullYear(), month.getMonth(), 1)
  const lastDayOfMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0)
  const firstDayIndex = firstDayOfMonth.getDay()
  const lastDayIndex = lastDayOfMonth.getDay()

  const daysInMonth = lastDayOfMonth.getDate()
  const daysFromPrevMonth = firstDayIndex === 0 ? 6 : firstDayIndex - 1

  const renderDayFromPrevMonth = (day: number) => (
    <span key={day} className="text-muted-foreground opacity-40">{day}</span>
  )

  const renderDayFromNextMonth = (day: number) => (
    <span key={day} className="text-muted-foreground opacity-40">{day}</span>
  )

  return (
    <div className={cn("calendar-container", className)}>
      <div className="calendar-header">
        <button
          className="prev-btn rounded-lg p-1 hover:bg-muted/50 transition-colors"
          onClick={() => navigateMonth("prev")}
        >
          <HugeiconsIcon icon={Calendar01Icon} className="size-4" />
        </button>
        <span className="calendar-month">{month.toLocaleString("en-US", { month: "long" })} {month.getFullYear()}</span>
        <button
          className="next-btn rounded-lg p-1 hover:bg-muted/50 transition-colors"
          onClick={() => navigateMonth("next")}
        >
          <HugeiconsIcon icon={Calendar01Icon} className="size-4" />
        </button>
      </div>

      <div className="calendar-grid">
        <div className="calendar-weekday">Sun</div>
        <div className="calendar-weekday">Mon</div>
        <div className="calendar-weekday">Tue</div>
        <div className="calendar-weekday">Wed</div>
        <div className="calendar-weekday">Thu</div>
        <div className="calendar-weekday">Fri</div>
        <div className="calendar-weekday">Sat</div>
      </div>

      <div className="calendar-days">
        {[...Array(daysFromPrevMonth).keys()].map(renderDayFromPrevMonth)}
        {[...Array(daysInMonth).keys()].map((_, i) => renderDay(new Date(month.getFullYear(), month.getMonth(), i + 1)))}
        {[...Array(lastDayIndex).keys()].map(renderDayFromNextMonth)}
      </div>
    </div>
  )
}