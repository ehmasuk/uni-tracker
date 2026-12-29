import type { TrackerSnapshot } from "@/lib/types"

const CACHE_KEY_PREFIX = "uni-tracker:user:"

export function cacheKey(userId: string): string {
  return `${CACHE_KEY_PREFIX}${userId}`
}

export class UserCache {
  private cache = new Map<string, { snapshot: TrackerSnapshot; timestamp: number }>()

  get(userId: string): TrackerSnapshot | null {
    const entry = this.cache.get(cacheKey(userId))
    if (!entry) return null
    return entry.snapshot
  }

  set(userId: string, snapshot: TrackerSnapshot): void {
    this.cache.set(cacheKey(userId), { snapshot, timestamp: Date.now() })
  }

  clear(userId: string): void {
    this.cache.delete(cacheKey(userId))
  }

  has(userId: string): boolean {
    return this.cache.has(cacheKey(userId))
  }
}

export const userCache = new UserCache()
