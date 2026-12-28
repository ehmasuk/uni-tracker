export type CellValue = string | number | boolean

export type ColumnType =
  | "text"
  | "long text"
  | "number"
  | "date"
  | "dropdown"
  | "checkbox"
  | "link"

export interface Status {
  key: string
  name: string
  color: string
  position: number
  isDefault: boolean
  deletedAt: string | null
}

export interface TrackerColumn {
  key: string
  name: string
  type: ColumnType
  builtIn: boolean
  options: string[]
  statusKeys: string[]
  position: number
  deletedAt: string | null
}

export interface Application {
  key: string
  statusKey: string
  position: number
  values: Record<string, CellValue>
  updatedAt: string
  deletedAt: string | null
}

export interface TrackerSnapshot {
  version: 1
  statuses: Status[]
  columns: TrackerColumn[]
  applications: Application[]
}
