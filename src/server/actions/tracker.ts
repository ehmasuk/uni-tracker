"use server"

import { requireUserId } from "@/server/auth"
import { prisma } from "@/server/db"
import type {
  Application,
  CellValue,
  TrackerColumn,
  TrackerSnapshot,
} from "@/lib/types"
import type { ColumnDefinition } from "@/lib/validation"
import { LIMITS, validateCellValue, validateColumnDefinition } from "@/lib/validation"

async function requireUser(): Promise<string> {
  return requireUserId()
}

function toClientStatus(record: {
  key: string
  name: string
  color: string
  position: number
  isDefault: boolean
  deletedAt: Date | null
}) {
  return {
    key: record.key,
    name: record.name,
    color: record.color,
    position: record.position,
    isDefault: record.isDefault,
    deletedAt: record.deletedAt?.toISOString() ?? null,
  }
}

function toClientColumn(record: {
  key: string
  name: string
  type: string
  builtIn: boolean
  options: string[]
  statusKeys: string[]
  position: number
  deletedAt: Date | null
}): TrackerColumn {
  return {
    key: record.key,
    name: record.name,
    type: record.type as TrackerColumn["type"],
    builtIn: record.builtIn,
    options: record.options,
    statusKeys: record.statusKeys as string[],
    position: record.position,
    deletedAt: record.deletedAt?.toISOString() ?? null,
  }
}

function toClientApplication(record: {
  key: string
  statusKey: string
  position: number
  values: unknown
  updatedAt: Date
  deletedAt: Date | null
}): Application {
  return {
    key: record.key,
    statusKey: record.statusKey,
    position: record.position,
    values: (record.values as Record<string, CellValue>) ?? {},
    updatedAt: record.updatedAt.toISOString(),
    deletedAt: record.deletedAt?.toISOString() ?? null,
  }
}

async function getUserSnapshot(): Promise<TrackerSnapshot> {
  const userId = await requireUser()

  const [statuses, columns, applications] = await Promise.all([
    prisma.status.findMany({ where: { userId } }),
    prisma.column.findMany({ where: { userId } }),
    prisma.application.findMany({ where: { userId } }),
  ])

  return {
    version: 1,
    statuses: statuses.map(toClientStatus),
    columns: columns.map(toClientColumn),
    applications: applications.map(toClientApplication),
  }
}

export async function getSnapshotAction(): Promise<TrackerSnapshot> {
  return getUserSnapshot()
}

export async function addApplicationAction(
  snapshot: TrackerSnapshot,
  statusKey?: string
): Promise<{ snapshot: TrackerSnapshot; application: Application } | null> {
  const userId = await requireUser()

  const resolvedStatusKey =
    statusKey &&
    snapshot.statuses.some((s) => s.key === statusKey && !s.deletedAt)
      ? statusKey
      : snapshot.statuses.find((s) => s.isDefault && !s.deletedAt)?.key

  if (!resolvedStatusKey) return null

  if (snapshot.applications.length >= LIMITS.APPLICATIONS) return null

  const positions = snapshot.applications
    .filter((app) => app.statusKey === resolvedStatusKey)
    .map((app) => app.position)
  const position = positions.length === 0 ? 1000 : Math.max(...positions) + 1000

  const applicationKey = crypto.randomUUID()
  const now = new Date()

  await prisma.application.create({
    data: {
      key: applicationKey,
      userId,
      statusKey: resolvedStatusKey,
      position,
      values: {},
      updatedAt: now,
      deletedAt: null,
    },
  })

  const application: Application = {
    key: applicationKey,
    statusKey: resolvedStatusKey,
    position,
    values: {},
    updatedAt: now.toISOString(),
    deletedAt: null,
  }

  return {
    snapshot: {
      ...snapshot,
      applications: [...snapshot.applications, application],
    },
    application,
  }
}

export async function updateCellAction(
  snapshot: TrackerSnapshot,
  applicationKey: string,
  column: TrackerColumn,
  value: CellValue
): Promise<TrackerSnapshot | null> {
  const userId = await requireUser()

  const target = snapshot.applications.find((app) => app.key === applicationKey)
  if (!target || target.deletedAt) return null

  const normalized = validateCellValue(column, value, target.values)
  if (normalized === null) return null

  await prisma.application.update({
    where: { userId_key: { userId, key: target.key } },
    data: {
      values: { ...target.values, [column.key]: normalized },
      updatedAt: new Date(),
    },
  })

  return {
    ...snapshot,
    applications: snapshot.applications.map((app) =>
      app.key === applicationKey
        ? {
            ...app,
            values: { ...app.values, [column.key]: normalized },
            updatedAt: new Date().toISOString(),
          }
        : app
    ),
  }
}

export async function addColumnAction(
  snapshot: TrackerSnapshot,
  definition: ColumnDefinition
): Promise<TrackerSnapshot | null> {
  const userId = await requireUser()

  if (!validateColumnDefinition(definition)) return null

  const activeStatusKeys = new Set(
    snapshot.statuses.filter((s) => !s.deletedAt).map((s) => s.key)
  )

  if (snapshot.columns.length >= LIMITS.COLUMNS) return null

  const positions = snapshot.columns.map((c) => c.position)
  const baseKey =
    definition.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 90) || "column"

  let key = baseKey
  let counter = 1
  while (snapshot.columns.some((c) => c.key === key)) {
    const suffix = `-${counter}`
    key = `${baseKey.slice(0, 100 - suffix.length)}${suffix}`
    counter += 1
  }

  const statusKeys = [
    ...new Set(definition.statusKeys.filter((k) => activeStatusKeys.has(k))),
  ] as string[]

  await prisma.column.create({
    data: {
      key,
      userId,
      name: definition.name.trim(),
      type: definition.type,
      builtIn: false,
      options: definition.type === "dropdown" ? definition.options : [],
      statusKeys,
      position: positions.length === 0 ? 1000 : Math.max(...positions) + 1000,
      deletedAt: null,
    },
  })

  const column: TrackerColumn = {
    key,
    name: definition.name.trim(),
    type: definition.type,
    builtIn: false,
    options: definition.type === "dropdown" ? [...definition.options] : [],
    statusKeys,
    position: positions.length === 0 ? 1000 : Math.max(...positions) + 1000,
    deletedAt: null,
  }

  return {
    ...snapshot,
    columns: [...snapshot.columns, column],
  }
}

export async function updateColumnAction(
  snapshot: TrackerSnapshot,
  columnKey: string,
  patch: Partial<ColumnDefinition>
): Promise<TrackerSnapshot | null> {
  const userId = await requireUser()

  const target = snapshot.columns.find((c) => c.key === columnKey)
  if (!target || target.deletedAt) return null

  const activeStatusKeys = new Set(
    snapshot.statuses.filter((s) => !s.deletedAt).map((s) => s.key)
  )

  const candidate: ColumnDefinition = {
    name: patch.name ?? target.name,
    type: target.builtIn ? target.type : (patch.type ?? target.type),
    options: target.builtIn ? target.options : (patch.options ?? target.options),
    statusKeys: patch.statusKeys ?? target.statusKeys,
  }

  if (!validateColumnDefinition(candidate)) return null

  const newStatusKeys = [
    ...new Set(candidate.statusKeys.filter((k: string) => activeStatusKeys.has(k))),
  ] as string[]

  await prisma.column.update({
    where: { userId_key: { userId, key: columnKey } },
    data: {
      name: candidate.name.trim(),
      type: candidate.type,
      options:
        candidate.type === "dropdown" ? [...candidate.options] : target.options,
      statusKeys: newStatusKeys,
    },
  })

  return {
    ...snapshot,
    columns: snapshot.columns.map((c) =>
      c.key === columnKey
        ? {
            ...c,
            name: candidate.name.trim(),
            type: candidate.type,
            options:
              candidate.type === "dropdown" ? [...candidate.options] : [],
            statusKeys: newStatusKeys,
          }
        : c
    ),
  }
}

export async function reorderColumnAction(
  snapshot: TrackerSnapshot,
  columnKey: string,
  delta: number
): Promise<TrackerSnapshot | null> {
  const userId = await requireUser()

  const ordered = snapshot.columns
    .filter((c) => !c.deletedAt)
    .sort((a, b) => a.position - b.position)
  const index = ordered.findIndex((c) => c.key === columnKey)
  const targetIndex = index + delta
  if (index === -1 || targetIndex < 0 || targetIndex >= ordered.length) {
    return null
  }

  const reordered = [...ordered]
  const [moved] = reordered.splice(index, 1)
  reordered.splice(targetIndex, 0, moved)

  const updates = reordered.map((c, i) => ({
    key: c.key,
    position: (i + 1) * 1000,
  }))

  await prisma.$transaction(
    updates.map((u) =>
      prisma.column.update({
        where: { userId_key: { userId, key: u.key } },
        data: { position: u.position },
      })
    )
  )

  const positions = new Map(updates.map((u) => [u.key, u.position]))
  return {
    ...snapshot,
    columns: snapshot.columns.map((c) =>
      positions.has(c.key) ? { ...c, position: positions.get(c.key)! } : c
    ),
  }
}

export async function setColumnDeletedAtAction(
  snapshot: TrackerSnapshot,
  columnKey: string,
  deletedAt: string | null
): Promise<TrackerSnapshot> {
  const userId = await requireUser()

  const target = snapshot.columns.find((c) => c.key === columnKey)
  if (!target || target.builtIn) return snapshot

  await prisma.column.update({
    where: { userId_key: { userId, key: columnKey } },
    data: { deletedAt: deletedAt ? new Date(deletedAt) : null },
  })

  return {
    ...snapshot,
    columns: snapshot.columns.map((c) =>
      c.key === columnKey ? { ...c, deletedAt } : c
    ),
  }
}

export async function moveApplicationAction(
  snapshot: TrackerSnapshot,
  applicationKey: string,
  statusKey: string
): Promise<TrackerSnapshot | null> {
  const userId = await requireUser()

  const target = snapshot.applications.find((app) => app.key === applicationKey)
  const status = snapshot.statuses.find((s) => s.key === statusKey && !s.deletedAt)
  if (!target || target.deletedAt || !status) return null
  if (target.statusKey === statusKey) return snapshot

  const positions = snapshot.applications
    .filter((app) => app.statusKey === statusKey)
    .map((app) => app.position)
  const position = positions.length === 0 ? 1000 : Math.max(...positions) + 1000

  await prisma.application.update({
    where: { userId_key: { userId, key: applicationKey } },
    data: {
      statusKey,
      position,
      updatedAt: new Date(),
    },
  })

  return {
    ...snapshot,
    applications: snapshot.applications.map((app) =>
      app.key === applicationKey
        ? { ...app, statusKey, position, updatedAt: new Date().toISOString() }
        : app
    ),
  }
}

export async function deleteApplicationAction(
  snapshot: TrackerSnapshot,
  applicationKey: string
): Promise<TrackerSnapshot> {
  const userId = await requireUser()

  await prisma.application.update({
    where: { userId_key: { userId, key: applicationKey } },
    data: {
      deletedAt: new Date(),
      updatedAt: new Date(),
    },
  })

  return {
    ...snapshot,
    applications: snapshot.applications.map((app) =>
      app.key === applicationKey
        ? {
            ...app,
            deletedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }
        : app
    ),
  }
}

export async function restoreApplicationAction(
  snapshot: TrackerSnapshot,
  applicationKey: string
): Promise<TrackerSnapshot> {
  const userId = await requireUser()

  await prisma.application.update({
    where: { userId_key: { userId, key: applicationKey } },
    data: { deletedAt: null, updatedAt: new Date() },
  })

  return {
    ...snapshot,
    applications: snapshot.applications.map((app) =>
      app.key === applicationKey
        ? { ...app, deletedAt: null, updatedAt: new Date().toISOString() }
        : app
    ),
  }
}

export async function purgeExpiredTrashAction(
  snapshot: TrackerSnapshot,
  now?: Date
): Promise<TrackerSnapshot> {
  const userId = await requireUser()
  const nowDate = now ?? new Date()
  const TRASH_TTL_MS = 30 * 24 * 60 * 60 * 1000
  const cutoffDate = new Date(nowDate.getTime() - TRASH_TTL_MS)

  await prisma.application.deleteMany({
    where: {
      userId,
      deletedAt: { lt: cutoffDate },
    },
  })

  await prisma.column.deleteMany({
    where: {
      userId,
      deletedAt: { lt: cutoffDate },
      builtIn: false,
    },
  })

  return getUserSnapshot()
}

export async function importGuestAction(
  snapshot: TrackerSnapshot
): Promise<TrackerSnapshot | null> {
  const userId = await requireUser()

  // Merge statuses by key
  const existingStatuses = await prisma.status.findMany({ where: { userId } })
  const existingStatusKeys = new Set(existingStatuses.map((s) => s.key))

  const newStatuses = snapshot.statuses.filter((s) => !existingStatusKeys.has(s.key))
  for (const status of newStatuses) {
    await prisma.status.create({
      data: {
        key: status.key,
        userId,
        name: status.name,
        color: status.color,
        position: status.position,
        isDefault: status.isDefault,
        deletedAt: status.deletedAt ? new Date(status.deletedAt) : null,
      },
    })
  }

  // Merge columns by key
  const existingColumns = await prisma.column.findMany({ where: { userId } })
  const existingColumnKeys = new Set(existingColumns.map((c) => c.key))

  const newColumns = snapshot.columns.filter((c) => !existingColumnKeys.has(c.key))
  for (const column of newColumns) {
    await prisma.column.create({
      data: {
        key: column.key,
        userId,
        name: column.name,
        type: column.type,
        builtIn: column.builtIn,
        options: column.options,
        statusKeys: column.statusKeys,
        position: column.position,
        deletedAt: column.deletedAt ? new Date(column.deletedAt) : null,
      },
    })
  }

  // Add guest applications under new positions (never overwrite existing keys)
  const existingApps = await prisma.application.findMany({ where: { userId } })
  const existingAppKeys = new Set(existingApps.map((a) => a.key))

  const newApps = snapshot.applications.filter((a) => !existingAppKeys.has(a.key))
  for (const app of newApps) {
    await prisma.application.create({
      data: {
        key: app.key,
        userId,
        statusKey: app.statusKey,
        position: app.position,
        values: app.values,
        updatedAt: new Date(app.updatedAt),
        deletedAt: app.deletedAt ? new Date(app.deletedAt) : null,
      },
    })
  }

  return getUserSnapshot()
}

export async function clearCacheAction(): Promise<void> {
  // Cache is client-side (in-memory/sessionStorage), so server-side clear is a no-op.
  // The client is responsible for clearing its own cache on logout.
  return
}

export async function deleteAccountAction(): Promise<void> {
  const userId = await requireUser()

  await prisma.$transaction([
    prisma.status.deleteMany({ where: { userId } }),
    prisma.column.deleteMany({ where: { userId } }),
    prisma.application.deleteMany({ where: { userId } }),
    prisma.session.deleteMany({ where: { userId } }),
    prisma.account.deleteMany({ where: { userId } }),
    prisma.user.delete({ where: { id: userId } }),
  ])
}

export async function saveSnapshotAction(snapshot: TrackerSnapshot): Promise<TrackerSnapshot> {
  const userId = await requireUser()

  await prisma.$transaction([
    prisma.status.deleteMany({ where: { userId } }),
    prisma.column.deleteMany({ where: { userId } }),
    prisma.application.deleteMany({ where: { userId } }),
    ...snapshot.statuses.map((s) =>
      prisma.status.create({
        data: {
          key: s.key,
          userId,
          name: s.name,
          color: s.color,
          position: s.position,
          isDefault: s.isDefault,
          deletedAt: s.deletedAt ? new Date(s.deletedAt) : null,
        },
      })
    ),
    ...snapshot.columns.map((c) =>
      prisma.column.create({
        data: {
          key: c.key,
          userId,
          name: c.name,
          type: c.type,
          builtIn: c.builtIn,
          options: c.options,
          statusKeys: c.statusKeys,
          position: c.position,
          deletedAt: c.deletedAt ? new Date(c.deletedAt) : null,
        },
      })
    ),
    ...snapshot.applications.map((a) =>
      prisma.application.create({
        data: {
          key: a.key,
          userId,
          statusKey: a.statusKey,
          position: a.position,
          values: a.values,
          updatedAt: new Date(a.updatedAt),
          deletedAt: a.deletedAt ? new Date(a.deletedAt) : null,
        },
      })
    ),
  ])

  return getUserSnapshot()
}
