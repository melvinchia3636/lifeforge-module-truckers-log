import { fromEts2CoordsToWgs84 } from './projection'

export interface RouteFeature {
  type: 'Feature'
  properties: Record<string, unknown>
  geometry: {
    type: string
    coordinates: unknown
  }
}

export interface RouteFeatureCollection {
  type: 'FeatureCollection'
  features: RouteFeature[]
}

export interface RouteSample {
  x: number
  z: number
  t_ms: number
  game_min: number
}

const MAX_ROUTE_POINTS = 1500

/**
 * A jump faster than this many game-units per second is treated as a teleport
 * (e.g. quick jobs relocate the truck to the pickup). Normal driving is well
 * under this (the map is scaled), so it reliably separates teleports from
 * driving without depending on the projection's scale.
 */
const TELEPORT_UNITS_PER_SEC = 250

/** Segments this small are stationary clusters (e.g. the pre-teleport moment). */
const MIN_SEGMENT_UNITS = 100

/**
 * A break longer than this in the recording means the game wasn't streaming
 * (e.g. a job that was interrupted and later resumed in a new session). Cut the
 * route there so the two halves aren't joined by a straight line.
 */
const MAX_GAP_SECONDS = 60

const EMPTY_ROUTE: RouteFeatureCollection = {
  type: 'FeatureCollection',
  features: []
}

export function emptyRoute(): RouteFeatureCollection {
  return { type: 'FeatureCollection', features: [] }
}

function segmentExtent(points: { u: [number, number] }[]): number {
  let minX = Infinity
  let minZ = Infinity
  let maxX = -Infinity
  let maxZ = -Infinity

  for (const { u } of points) {
    minX = Math.min(minX, u[0])
    maxX = Math.max(maxX, u[0])
    minZ = Math.min(minZ, u[1])
    maxZ = Math.max(maxZ, u[1])
  }

  return Math.hypot(maxX - minX, maxZ - minZ)
}

export function buildRouteFeatureCollection(
  rows: RouteSample[],
  ferryGameMins: number[]
): RouteFeatureCollection {
  const step = Math.max(1, Math.ceil(rows.length / MAX_ROUTE_POINTS))

  const points: {
    coord: [number, number]
    u: [number, number]
    t: number
    g: number
  }[] = []

  for (let i = 0; i < rows.length; i += step) {
    const sample = rows[i]

    if (!sample || (sample.x === 0 && sample.z === 0)) continue

    const [lon, lat] = fromEts2CoordsToWgs84([sample.x, sample.z])

    points.push({
      coord: [Number(lon.toFixed(5)), Number(lat.toFixed(5))],
      u: [sample.x, sample.z],
      t: sample.t_ms,
      g: sample.game_min
    })
  }

  // Split into segments at teleports so quick-job jumps don't draw a straight
  // line across the map. Ferry/train crossings are split out as their own
  // `transit` segments (drawn dashed) instead of being skipped.
  const segments: (typeof points)[] = []

  const transits: [number, number][][] = []

  let current: typeof points = []

  for (let i = 0; i < points.length; i++) {
    const point = points[i]

    if (!point) continue

    const prev = points[i - 1]

    if (prev) {
      const seconds = (point.t - prev.t) / 1000

      const unitsPerSec =
        seconds > 0
          ? Math.hypot(point.u[0] - prev.u[0], point.u[1] - prev.u[1]) / seconds
          : Infinity

      const isGap = seconds > MAX_GAP_SECONDS

      if (isGap || unitsPerSec > TELEPORT_UNITS_PER_SEC) {
        // Ferry/train crossings are only detected within a continuous stream;
        // a recording gap is never one.
        const crossedByFerry =
          !isGap &&
          prev.g > 0 &&
          point.g > 0 &&
          ferryGameMins.some(g => g >= prev.g && g <= point.g)

        if (current.length >= 2) segments.push(current)

        if (crossedByFerry) transits.push([prev.coord, point.coord])

        current = []
      }
    }

    current.push(point)
  }

  if (current.length >= 2) segments.push(current)

  // Drop stationary clusters (e.g. the moment before a quick-job teleport).
  const kept = segments.filter(
    segment => segmentExtent(segment) >= MIN_SEGMENT_UNITS
  )

  const first = kept[0]?.[0]

  const last = kept[kept.length - 1]?.at(-1)

  return {
    type: 'FeatureCollection',
    features: [
      ...kept.map(segment => ({
        type: 'Feature' as const,
        properties: { kind: 'session' },
        geometry: {
          type: 'LineString',
          coordinates: segment.map(point => point.coord)
        }
      })),
      ...transits.map(coordinates => ({
        type: 'Feature' as const,
        properties: { kind: 'transit' },
        geometry: { type: 'LineString', coordinates }
      })),
      ...(first
        ? [
            {
              type: 'Feature' as const,
              properties: { color: '#22c55e' },
              geometry: { type: 'Point', coordinates: first.coord }
            }
          ]
        : []),
      ...(last && last !== first
        ? [
            {
              type: 'Feature' as const,
              properties: { color: '#ef4444' },
              geometry: { type: 'Point', coordinates: last.coord }
            }
          ]
        : [])
    ]
  }
}

/**
 * Combines route snapshots from several job segments, keeping every line
 * feature and only the earliest start marker and latest end marker.
 */
export function combineRoutes(
  routes: (RouteFeatureCollection | null | undefined)[]
): RouteFeatureCollection {
  const valid = routes.filter(
    (route): route is RouteFeatureCollection =>
      route !== null && route !== undefined && route.features.length > 0
  )

  if (valid.length === 0) return { ...EMPTY_ROUTE }

  const features = valid.flatMap(route => route.features)

  const lines = features.filter(
    feature => feature.geometry.type !== 'Point'
  )

  const startMarker = features.find(
    feature =>
      feature.geometry.type === 'Point' &&
      feature.properties.color === '#22c55e'
  )

  const endMarker = [...features].reverse().find(
    feature =>
      feature.geometry.type === 'Point' &&
      feature.properties.color === '#ef4444'
  )

  return {
    type: 'FeatureCollection',
    features: [
      ...lines,
      ...(startMarker ? [startMarker] : []),
      ...(endMarker && endMarker !== startMarker ? [endMarker] : [])
    ]
  }
}
