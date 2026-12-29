import type { Application, CellValue, TrackerSnapshot } from "@/lib/types"

export type FilterState = {
  search: string
  statuses: string[]
  types: string[]
  priorities: string[]
}

export const EMPTY_FILTERS: FilterState = {
  search: "",
  statuses: [],
  types: [],
  priorities: [],
}

export type FilterOptions = {
  statuses: { key: string; name: string }[]
  types: string[]
  priorities: string[]
}

export function hasActiveFilters(filters: FilterState): boolean {
  return (
    filters.search.trim().length > 0 ||
    filters.statuses.length > 0 ||
    filters.types.length > 0 ||
    filters.priorities.length > 0
  )
}

function collectOptions(
  configured: string[] | undefined,
  applications: Application[],
  columnKey: string
): string[] {
  const options = new Set<string>()
  for (const option of configured ?? []) {
    if (option !== "") options.add(option)
  }
  for (const app of applications) {
    if (app.deletedAt) continue
    const value = app.values[columnKey]
    if (typeof value === "string" && value !== "") options.add(value)
  }
  return [...options]
}

export function filterOptions(snapshot: TrackerSnapshot): FilterOptions {
  const statuses = snapshot.statuses
    .filter((status) => !status.deletedAt)
    .sort((a, b) => a.position - b.position)
    .map((status) => ({ key: status.key, name: status.name }))

  const typeColumn = snapshot.columns.find(
    (column) => column.key === "type" && !column.deletedAt
  )
  const priorityColumn = snapshot.columns.find(
    (column) => column.key === "priority" && !column.deletedAt
  )

  return {
    statuses,
    types: collectOptions(typeColumn?.options, snapshot.applications, "type"),
    priorities: collectOptions(priorityColumn?.options, snapshot.applications, "priority"),
  }
}

function matchesSearch(app: Application, query: string): boolean {
  if (query === "") return true
  return Object.values(app.values).some((value: CellValue) =>
    String(value).toLowerCase().includes(query)
  )
}

function matchesSelection(
  value: CellValue | undefined,
  selected: string[]
): boolean {
  if (selected.length === 0) return true
  return typeof value === "string" && selected.includes(value)
}

export function filterApplications(
  applications: Application[],
  snapshot: TrackerSnapshot,
  filters: FilterState
): Application[] {
  const activeOnly = applications.filter((app) => !app.deletedAt)
  if (!hasActiveFilters(filters)) return activeOnly

  const query = filters.search.trim().toLowerCase()
  const activeStatuses = new Set(
    snapshot.statuses
      .filter((status) => !status.deletedAt)
      .map((status) => status.key)
  )
  return activeOnly.filter((app) => {
    if (!matchesSearch(app, query)) return false
    if (
      filters.statuses.length > 0 &&
      (!activeStatuses.has(app.statusKey) ||
        !filters.statuses.includes(app.statusKey))
    ) {
      return false
    }
    if (!matchesSelection(app.values["type"], filters.types)) return false
    if (!matchesSelection(app.values["priority"], filters.priorities)) return false
    return true
  })
}
