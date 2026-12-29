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
import type { TrackerSnapshot } from "@/lib/types"

export type ColumnTrashDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  snapshot: TrackerSnapshot
  onRestore: (columnKey: string) => void
}

export function ColumnTrashDialog({
  open,
  onOpenChange,
  snapshot,
  onRestore,
}: ColumnTrashDialogProps) {
  const deleted = snapshot.columns.filter(
    (column) => column.deletedAt && !column.builtIn
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Column Trash</DialogTitle>
          <DialogDescription>
            Deleted custom columns stay here for 30 days with their values, then are removed permanently.
          </DialogDescription>
        </DialogHeader>
        {deleted.length === 0 ? (
          <p className="text-sm text-muted-foreground">Column Trash is empty.</p>
        ) : (
          <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
            {deleted.map((column) => (
              <li
                key={column.key}
                className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2 text-sm"
              >
                <span className="truncate">
                  {column.name}{" "}
                  <span className="text-xs text-muted-foreground">({column.type})</span>
                </span>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => onRestore(column.key)}
                >
                  Restore
                </Button>
              </li>
            ))}
          </ul>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
