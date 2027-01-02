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

interface RoutePoint {
  coord: [number, number]
  u: [number, number]
  t: number
  g: number
}

const MAX_ROUTE_POINTS = 1500

/** Maximum points returned for full-fidelity archived routes. */
const MAX_FULL_ROUTE_POINTS = 20000

/** Base simplification tolerance in degrees (~1m) for archived routes. */
const FULL_ROUTE_TOLERANCE = 0.00001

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

function segmentExtent(points: RoutePoint[]): number {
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

function projectRoutePoints(rows: RouteSample[], step = 1): RoutePoint[] {
  const points: RoutePoint[] = []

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

  return points
}

function splitRoutePoints(points: RoutePoint[], ferryGameMins: number[]) {
  // Split into segments at teleports so quick-job jumps don't draw a straight
  // line across the map. Ferry/train crossings are split out as their own
  // `transit` segments (drawn dashed) instead of being skipped.
  const segments: RoutePoint[][] = []

  const transits: [number, number][][] = []

  let current: RoutePoint[] = []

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

  return { kept, transits }
}

function createRouteFeatureCollection(
  kept: RoutePoint[][],
  transits: [number, number][][],
  lineCoordinates: (segment: RoutePoint[], index: number) => [number, number][]
): RouteFeatureCollection {
  const first = kept[0]?.[0]

  const last = kept[kept.length - 1]?.at(-1)

  return {
    type: 'FeatureCollection',
    features: [
      ...kept.map((segment, index) => ({
        type: 'Feature' as const,
        properties: { kind: 'session' },
        geometry: {
          type: 'LineString',
          coordinates: lineCoordinates(segment, index)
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

export function buildRouteFeatureCollection(
  rows: RouteSample[],
  ferryGameMins: number[]
): RouteFeatureCollection {
  const step = Math.max(1, Math.ceil(rows.length / MAX_ROUTE_POINTS))

  const points = projectRoutePoints(rows, step)

  const { kept, transits } = splitRoutePoints(points, ferryGameMins)

  return createRouteFeatureCollection(kept, transits, segment =>
    segment.map(point => point.coord)
  )
}

function perpendicularDistanceSq(
  point: [number, number],
  start: [number, number],
  end: [number, number]
): number {
  const dx = end[0] - start[0]
  const dy = end[1] - start[1]

  if (dx === 0 && dy === 0) {
    return (point[0] - start[0]) ** 2 + (point[1] - start[1]) ** 2
  }

  const t = Math.max(
    0,
    Math.min(
      1,
      ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) /
        (dx * dx + dy * dy)
    )
  )

  const px = start[0] + t * dx
  const py = start[1] + t * dy

  return (point[0] - px) ** 2 + (point[1] - py) ** 2
}

/** Douglas-Peucker simplification, preserving segment endpoints. */
function simplifyLine(points: RoutePoint[], toleranceSq: number): RoutePoint[] {
  if (points.length <= 2) return points

  const keep = new Uint8Array(points.length)

  keep[0] = 1
  keep[points.length - 1] = 1

  const stack: [number, number][] = [[0, points.length - 1]]

  while (stack.length > 0) {
    const range = stack.pop()

    if (!range) continue

    const [start, end] = range
    const startCoord = points[start]!.coord
    const endCoord = points[end]!.coord

    let maxDistanceSq = toleranceSq
    let index = -1

    for (let i = start + 1; i < end; i++) {
      const distanceSq = perpendicularDistanceSq(
        points[i]!.coord,
        startCoord,
        endCoord
      )

      if (distanceSq > maxDistanceSq) {
        maxDistanceSq = distanceSq
        index = i
      }
    }

    if (index !== -1) {
      keep[index] = 1
      stack.push([start, index], [index, end])
    }
  }

  return points.filter((_, index) => keep[index] === 1)
}

function countPoints(segments: RoutePoint[][]): number {
  return segments.reduce((total, segment) => total + segment.length, 0)
}

/**
 * Builds a high-fidelity route from raw samples using Douglas-Peucker
 * simplification instead of uniform striding, preserving curves while still
 * bounding the returned point count.
 */
export function buildFullRouteFeatureCollection(
  rows: RouteSample[],
  ferryGameMins: number[]
): RouteFeatureCollection {
  const points = projectRoutePoints(rows)

  const { kept, transits } = splitRoutePoints(points, ferryGameMins)

  let tolerance = FULL_ROUTE_TOLERANCE

  let simplified = kept.map(segment =>
    simplifyLine(segment, tolerance * tolerance)
  )

  while (
    countPoints(simplified) > MAX_FULL_ROUTE_POINTS &&
    tolerance < 0.01
  ) {
    tolerance *= 2
    simplified = kept.map(segment =>
      simplifyLine(segment, tolerance * tolerance)
    )
  }

  if (countPoints(simplified) > MAX_FULL_ROUTE_POINTS) {
    const step = Math.ceil(
      countPoints(simplified) / MAX_FULL_ROUTE_POINTS
    )

    simplified = simplified.map(segment =>
      segment.filter(
        (_, index) => index % step === 0 || index === segment.length - 1
      )
    )
  }

  return createRouteFeatureCollection(kept, transits, (_, index) =>
    (simplified[index] ?? []).map(point => point.coord)
  )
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
