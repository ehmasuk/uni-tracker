import { Skeleton } from "@/components/ui/skeleton"

const SKELETON_COLUMNS = ["w-36", "w-28", "w-32", "w-24", "w-28", "w-24"]
const SKELETON_ROWS = [0, 1, 2, 3]

export function TrackerLoading() {
  return (
    <div className="flex min-h-svh flex-col bg-canvas px-3 sm:px-6">
      <div className="mx-auto my-3 w-full max-w-[1440px] overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_14px_36px_-18px_rgba(15,23,42,0.16)] sm:my-6">
        <div
          role="status"
          aria-live="polite"
          className="flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 px-4 sm:px-5"
        >
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-8 rounded-[10px] bg-slate-200/80" />
            <Skeleton className="h-3.5 w-[76px] rounded-md bg-slate-200/80" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="size-9 rounded-lg bg-slate-200/70" />
            <Skeleton className="h-9 w-24 rounded-full bg-slate-200/70" />
          </div>
          <span className="sr-only">Loading your tracker...</span>
        </div>

        <div className="flex flex-col gap-2.5 border-b border-slate-200/80 px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Skeleton className="h-9 w-full rounded-lg bg-slate-200/60 sm:w-72" />
            <Skeleton className="h-9 w-24 rounded-lg bg-slate-200/50" />
            <Skeleton className="h-9 w-24 rounded-lg bg-slate-200/50" />
          </div>
          <Skeleton className="h-9 w-36 rounded-lg bg-slate-200/70" />
        </div>

        <div aria-hidden className="overflow-hidden">
          <div className="flex h-11 items-center gap-3 border-b border-b-tracker-grid-strong bg-slate-50 px-4 sm:px-5">
            {SKELETON_COLUMNS.map((width, index) => (
              <Skeleton
                key={index}
                className={`h-2.5 ${width} max-w-[18%] rounded-sm bg-slate-200`}
              />
            ))}
          </div>
          {SKELETON_ROWS.map((row) => (
            <div key={row} className="border-b border-b-tracker-grid-soft">
              <div className="flex h-10 items-center gap-3 border-b border-b-tracker-grid-soft bg-slate-50/60 px-4 sm:px-5">
                <Skeleton className="h-3 w-20 rounded-sm bg-slate-200/80" />
                <Skeleton className="h-4 w-8 rounded-full bg-slate-200/70" />
              </div>
              <div className="flex h-[52px] items-center gap-3 px-4 sm:px-5">
                {SKELETON_COLUMNS.map((width, colIndex) => (
                  <Skeleton
                    key={colIndex}
                    className={`h-2.5 max-w-[18%] rounded-sm bg-slate-100 ${
                      colIndex === 0 ? "w-40" : width
                    }`}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 bg-slate-50/70 px-4 py-3 sm:px-5">
          <Skeleton className="h-3 w-40 rounded-sm bg-slate-200/60" />
          <Skeleton className="h-3 w-28 rounded-sm bg-slate-200/50" />
        </div>
      </div>
    </div>
  )
}
