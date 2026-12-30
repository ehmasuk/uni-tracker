import { Spinner } from "@/components/ui/spinner"

export function TrackerLoading() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-[#F4F5F7] px-4">
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-8 py-8 shadow-sm"
      >
        <Spinner className="size-6 text-indigo-600" />
        <p className="text-sm font-medium text-slate-600">
          Loading your tracker...
        </p>
      </div>
    </div>
  )
}
