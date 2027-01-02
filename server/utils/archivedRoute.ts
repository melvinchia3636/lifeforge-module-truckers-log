import type { FileStorage } from '@lifeforge/file-storage'

import {
  type RouteFeatureCollection,
  buildFullRouteFeatureCollection
} from './route'
import { loadSampleArchive } from './sampleArchive'

const MAX_CACHED_ROUTES = 16

const routeCache = new Map<string, RouteFeatureCollection>()

/**
 * Loads the archived raw samples for a finished job and returns a simplified
 * high-fidelity route. Results are cached per archive key since archives are
 * immutable once written.
 */
export async function getArchivedRoute(
  storage: FileStorage,
  archiveKey: string,
  ferryGameMins: number[]
): Promise<RouteFeatureCollection | null> {
  const cached = routeCache.get(archiveKey)

  if (cached) return cached

  try {
    const rows = await loadSampleArchive(storage, archiveKey)

    if (!rows) return null

    const route = buildFullRouteFeatureCollection(rows, ferryGameMins)

    routeCache.set(archiveKey, route)

    if (routeCache.size > MAX_CACHED_ROUTES) {
      const oldestKey = routeCache.keys().next().value

      if (oldestKey) routeCache.delete(oldestKey)
    }

    return route
  } catch {
    return null
  }
}
