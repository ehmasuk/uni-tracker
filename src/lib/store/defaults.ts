import type { Status, TrackerColumn, TrackerSnapshot } from "@/lib/types"

const DEFAULT_STATUSES: Status[] = [
  { key: "will-apply", name: "Will apply", color: "#d97706", position: 1000, deletedAt: null },
  { key: "applied", name: "Applied", color: "#7c3aed", position: 2000, deletedAt: null },
  { key: "accepted", name: "Accepted", color: "#16a34a", position: 3000, deletedAt: null },
  { key: "rejected", name: "Rejected", color: "#991b1b", position: 4000, deletedAt: null },
]

const REMOVED_DEFAULT_STATUS_NAMES: Record<string, string> = {
  enlisted: "Enlisted",
  eligible: "Eligible",
  "not-eligible": "Not eligible",
  skipped: "Skipped",
}

export const DEFAULT_APPLIED_DATE_STATUS_KEYS = ["applied", "accepted", "rejected"]
export const LANGUAGE_OPTIONS = ["5.5", "6", "6.5", "7", "7.5", "8", "MOI"]
export const APPLY_VIA_OPTIONS = ["uni-assist", "Website", "VPD"]

const DEFAULT_COLUMNS: TrackerColumn[] = [
  { key: "university", name: "University", type: "text", builtIn: true, options: [], statusKeys: [], position: 1000, deletedAt: null },
  { key: "subject", name: "Subject", type: "text", builtIn: true, options: [], statusKeys: [], position: 2000, deletedAt: null },
  { key: "city", name: "City", type: "text", builtIn: true, options: [], statusKeys: [], position: 3000, deletedAt: null },
  { key: "start-date", name: "Application start", type: "date", builtIn: true, options: [], statusKeys: [], position: 4000, deletedAt: null },
  { key: "end-date", name: "Application end", type: "date", builtIn: true, options: [], statusKeys: [], position: 5000, deletedAt: null },
  { key: "applied-date", name: "Applied", type: "date", builtIn: true, options: [], statusKeys: [...DEFAULT_APPLIED_DATE_STATUS_KEYS], position: 6000, deletedAt: null },
  { key: "class-start", name: "Class start", type: "date", builtIn: true, options: [], statusKeys: [], position: 7000, deletedAt: null },
  { key: "type", name: "Type", type: "dropdown", builtIn: true, options: ["Restricted", "Non restricted"], statusKeys: [], position: 8000, deletedAt: null },
  { key: "semester-fee", name: "Semester fee", type: "number", builtIn: true, options: [], statusKeys: [], position: 10000, deletedAt: null },
  { key: "apply-via", name: "Apply via", type: "dropdown", builtIn: true, options: [...APPLY_VIA_OPTIONS], statusKeys: [], position: 11000, deletedAt: null },
  { key: "ielts", name: "Language", type: "dropdown", builtIn: true, options: [...LANGUAGE_OPTIONS], statusKeys: [], position: 12000, deletedAt: null },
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

/** One-time migration: remove the old unused default statuses. */
export function pruneRemovedDefaultStatuses(
  snapshot: TrackerSnapshot
): TrackerSnapshot {
  const usedStatusKeys = new Set(
    snapshot.applications
      .filter((app) => !app.deletedAt)
      .map((app) => app.statusKey)
  )
  let changed = false
  const statuses = snapshot.statuses.filter((status) => {
    const removedDefaultName = REMOVED_DEFAULT_STATUS_NAMES[status.key]
    if (!removedDefaultName) return true
    // Keep statuses the user renamed or still uses for active applications.
    if (status.name !== removedDefaultName) return true
    if (usedStatusKeys.has(status.key)) return true
    changed = true
    return false
  })
  return changed ? { ...snapshot, statuses } : snapshot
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
/** One-time migration: IELTS (number) becomes Language (dropdown), keeping existing scores. */
export function migrateIeltsToLanguage(snapshot: TrackerSnapshot): TrackerSnapshot {
  const target = snapshot.columns.find(
    (column) => column.key === "ielts" && column.builtIn
  )
  if (!target) return snapshot

  const optionsMatch =
    target.options.length === LANGUAGE_OPTIONS.length &&
    target.options.every((option, index) => option === LANGUAGE_OPTIONS[index])
  const needsColumnMigration = target.type !== "dropdown" || !optionsMatch
  const needsValuesMigration = snapshot.applications.some(
    (app) => typeof app.values["ielts"] === "number"
  )
  if (!needsColumnMigration && !needsValuesMigration) return snapshot

  return {
    ...snapshot,
    columns: needsColumnMigration
      ? snapshot.columns.map((column) =>
          column.key === "ielts" && column.builtIn
            ? {
                ...column,
                name: "Language",
                type: "dropdown",
                options: [...LANGUAGE_OPTIONS],
              }
            : column
        )
      : snapshot.columns,
    applications: needsValuesMigration
      ? snapshot.applications.map((app) => {
          const value = app.values["ielts"]
          if (typeof value !== "number") return app
          return {
            ...app,
            values: { ...app.values, ielts: String(value) },
          }
        })
      : snapshot.applications,
  }
}

const RENAMED_DATE_COLUMNS: Record<string, { from: string; to: string }> = {
  "start-date": { from: "Start date", to: "Application start" },
  "end-date": { from: "End date", to: "Application end" },
  "applied-date": { from: "Applied date", to: "Applied" },
}

/** One-time migration: rename default date columns to their updated labels. */
export function renameDefaultDateColumns(
  snapshot: TrackerSnapshot
): TrackerSnapshot {
  let changed = false
  const columns = snapshot.columns.map((column) => {
    const rename = column.builtIn ? RENAMED_DATE_COLUMNS[column.key] : undefined
    if (!rename || column.name !== rename.from) return column
    changed = true
    return { ...column, name: rename.to }
  })
  return changed ? { ...snapshot, columns } : snapshot
}

/** One-time migration: rename the "Both" Apply via option to "VPD". */
export function migrateApplyViaBothToVpd(
  snapshot: TrackerSnapshot
): TrackerSnapshot {
  const column = snapshot.columns.find(
    (candidate) => candidate.key === "apply-via" && candidate.builtIn
  )
  const needsOptionsMigration = column?.options.includes("Both") ?? false
  const needsValuesMigration = snapshot.applications.some(
    (app) => app.values["apply-via"] === "Both"
  )
  if (!needsOptionsMigration && !needsValuesMigration) return snapshot

  return {
    ...snapshot,
    columns: needsOptionsMigration
      ? snapshot.columns.map((candidate) =>
          candidate.key === "apply-via" && candidate.builtIn
            ? {
                ...candidate,
                options: candidate.options.map((option) =>
                  option === "Both" ? "VPD" : option
                ),
              }
            : candidate
        )
      : snapshot.columns,
    applications: needsValuesMigration
      ? snapshot.applications.map((app) =>
          app.values["apply-via"] === "Both"
            ? {
                ...app,
                values: { ...app.values, "apply-via": "VPD" },
              }
            : app
        )
      : snapshot.applications,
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
