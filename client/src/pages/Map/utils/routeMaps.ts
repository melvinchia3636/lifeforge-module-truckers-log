import type * as GeoJSON from 'geojson'

import { reprojectEts2Wgs84ToAtsWgs84 } from '@/lib/map/projection'

import {
  SPECIAL_EVENT_MAPS,
  type SpecialEventMap
} from '../constants/specialEvents'

type Position = [number, number]

const BOUNDS_PADDING = 0.1

function transformCoordinates(value: unknown): unknown {
  if (
    Array.isArray(value) &&
    typeof value[0] === 'number' &&
    typeof value[1] === 'number'
  ) {
    return reprojectEts2Wgs84ToAtsWgs84([value[0], value[1]])
  }

  if (Array.isArray(value)) {
    return value.map(transformCoordinates)
  }

  return value
}

function collectPositions(value: unknown, result: Position[] = []): Position[] {
  if (
    Array.isArray(value) &&
    typeof value[0] === 'number' &&
    typeof value[1] === 'number'
  ) {
    result.push([value[0], value[1]])

    return result
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      collectPositions(item, result)
    }
  }

  return result
}

function isInsideBounds(
  position: Position,
  [minLon, minLat, maxLon, maxLat]: readonly [number, number, number, number]
): boolean {
  const [lon, lat] = position

  return (
    lon >= minLon - BOUNDS_PADDING &&
    lon <= maxLon + BOUNDS_PADDING &&
    lat >= minLat - BOUNDS_PADDING &&
    lat <= maxLat + BOUNDS_PADDING
  )
}

export function splitRouteByMap(
  route: GeoJSON.FeatureCollection,
  specialEvent: SpecialEventMap
): {
  main: GeoJSON.FeatureCollection
  event: GeoJSON.FeatureCollection
} {
  const bounds = SPECIAL_EVENT_MAPS[specialEvent].bounds
  const mainFeatures: GeoJSON.Feature[] = []
  const eventFeatures: GeoJSON.Feature[] = []

  for (const feature of route.features) {
    if (!('coordinates' in feature.geometry)) {
      mainFeatures.push(feature)

      continue
    }

    const transformed = transformCoordinates(feature.geometry.coordinates)
    const positions = collectPositions(transformed)
    const isEventFeature =
      positions.length > 0 &&
      positions.every(position => isInsideBounds(position, bounds))

    if (isEventFeature) {
      eventFeatures.push({
        ...feature,
        geometry: {
          ...feature.geometry,
          coordinates: transformed
        }
      } as GeoJSON.Feature)
    } else {
      mainFeatures.push(feature)
    }
  }

  return {
    main: { type: 'FeatureCollection', features: mainFeatures },
    event: { type: 'FeatureCollection', features: eventFeatures }
  }
}
