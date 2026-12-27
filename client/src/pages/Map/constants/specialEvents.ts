import type { StyleSpecification } from 'maplibre-gl'

import { christmasMapStyle, halloweenMapStyle } from '@/lib/ui'

export type SpecialEventMap = 'halloween' | 'winterland'

interface SpecialEventMapMeta {
  icon: string
  labelKey: string
  locationLabelKey: string
  locations: readonly string[]
  tileEvent: 'halloween' | 'christmas'
  centerLngLat: [number, number]
  bounds: [number, number, number, number]
  minZoom: number
  mapStyle: StyleSpecification
}

export const SPECIAL_EVENT_MAPS = {
  halloween: {
    icon: 'tabler:pumpkin-scary',
    labelKey: 'map.events.halloween',
    locationLabelKey: 'map.events.halloweenLocation',
    locations: ['Brackenreach', 'Halloween', 'h_bracken'],
    tileEvent: 'halloween',
    centerLngLat: [-120.6266, 18.5926],
    bounds: [-120.795068, 18.490931, -120.481977, 19.315839],
    minZoom: 10,
    mapStyle: halloweenMapStyle
  },
  winterland: {
    icon: 'tabler:christmas-tree',
    labelKey: 'map.events.winterland',
    locationLabelKey: 'map.events.winterlandLocation',
    locations: [
      'Winterland',
      'x_village',
      'Post Office',
      'Arts Workshop',
      'Town Square',
      'Mountain Resort',
      'Chocolate Factory'
    ],
    tileEvent: 'christmas',
    centerLngLat: [-123.075, 13.5243],
    bounds: [-123.320139, 13.11606, -122.747291, 14.108518],
    minZoom: 8,
    mapStyle: christmasMapStyle
  }
} as const satisfies Record<SpecialEventMap, SpecialEventMapMeta>

export const SPECIAL_EVENT_MAP_IDS = Object.keys(
  SPECIAL_EVENT_MAPS
) as SpecialEventMap[]

export function normalizeLocation(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

export function getSpecialEventForLocation(
  cityId: string,
  name: string
): SpecialEventMap | null {
  const token = normalizeLocation(cityId.split('.')[0] ?? cityId)
  const cityName = normalizeLocation(name)

  for (const event of SPECIAL_EVENT_MAP_IDS) {
    const locations = SPECIAL_EVENT_MAPS[event].locations.map(normalizeLocation)

    if (
      cityName &&
      (locations.includes(cityName) || locations.includes(token))
    ) {
      return event
    }
  }

  return null
}

export function getSpecialEventForJob(
  srcId: string,
  srcName: string,
  dstId: string,
  dstName: string
): SpecialEventMap | null {
  return (
    getSpecialEventForLocation(srcId, srcName) ??
    getSpecialEventForLocation(dstId, dstName)
  )
}
