"use client"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { Application, TrackerSnapshot } from "@/lib/types"

export type TrashDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  snapshot: TrackerSnapshot
  onRestore: (applicationKey: string) => void
}

export function TrashDialog({
  open,
  onOpenChange,
  snapshot,
  onRestore,
}: TrashDialogProps) {
  const deleted = snapshot.applications.filter((app) => app.deletedAt)
  const statusNames = new Map<string, string>(
    snapshot.statuses.map((status) => [status.key, status.name])
  )

  function describe(app: Application): string {
    const university = app.values.university
    if (typeof university === "string" && university !== "") return university
    return statusNames.get(app.statusKey) ?? "Application"
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Trash</DialogTitle>
          <DialogDescription>
            Deleted applications stay here for 30 days, then are removed.
          </DialogDescription>
        </DialogHeader>
        {deleted.length === 0 ? (
          <p className="text-sm text-muted-foreground">Trash is empty.</p>
        ) : (
          <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
            {deleted.map((app) => (
              <li
                key={app.key}
                className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2 text-sm"
              >
                <span className="truncate">{describe(app)}</span>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => onRestore(app.key)}
                >
                  Restore
                </Button>
              </li>
            ))}
          </ul>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
