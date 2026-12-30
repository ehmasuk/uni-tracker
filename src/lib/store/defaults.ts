import type { Status, TrackerColumn, TrackerSnapshot } from "@/lib/types"

const DEFAULT_STATUSES: Status[] = [
  { key: "enlisted", name: "Enlisted", color: "#2563eb", position: 1000, isDefault: true, deletedAt: null },
  { key: "eligible", name: "Eligible", color: "#0891b2", position: 2000, isDefault: false, deletedAt: null },
  { key: "not-eligible", name: "Not eligible", color: "#dc2626", position: 3000, isDefault: false, deletedAt: null },
  { key: "will-apply", name: "Will apply", color: "#d97706", position: 4000, isDefault: false, deletedAt: null },
  { key: "applied", name: "Applied", color: "#7c3aed", position: 5000, isDefault: false, deletedAt: null },
  { key: "accepted", name: "Accepted", color: "#16a34a", position: 6000, isDefault: false, deletedAt: null },
  { key: "rejected", name: "Rejected", color: "#991b1b", position: 7000, isDefault: false, deletedAt: null },
  { key: "skipped", name: "Skipped", color: "#64748b", position: 8000, isDefault: false, deletedAt: null },
]

export const DEFAULT_APPLIED_DATE_STATUS_KEYS = ["applied", "accepted", "rejected"]

const DEFAULT_COLUMNS: TrackerColumn[] = [
  { key: "university", name: "University", type: "text", builtIn: true, options: [], statusKeys: [], position: 1000, deletedAt: null },
  { key: "subject", name: "Subject", type: "text", builtIn: true, options: [], statusKeys: [], position: 2000, deletedAt: null },
  { key: "city", name: "City", type: "text", builtIn: true, options: [], statusKeys: [], position: 3000, deletedAt: null },
  { key: "start-date", name: "Start date", type: "date", builtIn: true, options: [], statusKeys: [], position: 4000, deletedAt: null },
  { key: "end-date", name: "End date", type: "date", builtIn: true, options: [], statusKeys: [], position: 5000, deletedAt: null },
  { key: "applied-date", name: "Applied date", type: "date", builtIn: true, options: [], statusKeys: [...DEFAULT_APPLIED_DATE_STATUS_KEYS], position: 6000, deletedAt: null },
  { key: "class-start", name: "Class start", type: "date", builtIn: true, options: [], statusKeys: [], position: 7000, deletedAt: null },
  { key: "type", name: "Type", type: "dropdown", builtIn: true, options: ["Restricted", "Non restricted"], statusKeys: [], position: 8000, deletedAt: null },
  { key: "semester-fee", name: "Semester fee", type: "number", builtIn: true, options: [], statusKeys: [], position: 10000, deletedAt: null },
  { key: "apply-via", name: "Apply via", type: "dropdown", builtIn: true, options: ["uni-assist", "Website", "Both"], statusKeys: [], position: 11000, deletedAt: null },
  { key: "ielts", name: "IELTS", type: "number", builtIn: true, options: [], statusKeys: [], position: 12000, deletedAt: null },
  { key: "late-arrival", name: "Late arrival", type: "long text", builtIn: true, options: [], statusKeys: [], position: 13000, deletedAt: null },
  { key: "deferral", name: "Deferral", type: "long text", builtIn: true, options: [], statusKeys: [], position: 14000, deletedAt: null },
  { key: "link", name: "Link", type: "link", builtIn: true, options: [], statusKeys: [], position: 15000, deletedAt: null },
  { key: "contact", name: "Contact", type: "text", builtIn: true, options: [], statusKeys: [], position: 16000, deletedAt: null },
  { key: "comment", name: "Comment", type: "long text", builtIn: true, options: [], statusKeys: [], position: 17000, deletedAt: null },
]

export function createDefaultSnapshot(): TrackerSnapshot {
  return {
    version: 1,
    statuses: DEFAULT_STATUSES.map((status) => ({ ...status })),
    columns: DEFAULT_COLUMNS.map((column) => ({
      ...column,
      options: [...column.options],
      statusKeys: [...column.statusKeys],
    })),
    applications: [],
  }
}

/** One-time migration: remove the Priority column completely. */
export function removePriorityColumn(snapshot: TrackerSnapshot): TrackerSnapshot {
  const hasPriority = snapshot.columns.some(
    (column) => column.key === "priority" && !column.deletedAt
  )
  if (!hasPriority) return snapshot
  return {
    ...snapshot,
    columns: snapshot.columns.filter((column) => column.key !== "priority"),
  }
}
/** One-time migration: Late arrival and Deferral are long text, not checkbox. */
export function migrateLateArrivalAndDeferralToLongText(
  snapshot: TrackerSnapshot
): TrackerSnapshot {
  const keys = ["late-arrival", "deferral"]
  const needsMigration = keys.some(
    (key) =>
      snapshot.columns.some(
        (column) =>
          column.key === key &&
          column.builtIn &&
          !column.deletedAt &&
          column.type !== "long text"
      )
  )
  if (!needsMigration) return snapshot
  return {
    ...snapshot,
    columns: snapshot.columns.map((column) =>
      keys.includes(column.key) && column.builtIn && !column.deletedAt
        ? { ...column, type: "long text" }
        : column
    ),
  }
}
