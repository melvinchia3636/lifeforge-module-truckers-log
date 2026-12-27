import Color from 'color'
import type * as GeoJSON from 'geojson'
import type { Map as MapLibreMap } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useState } from 'react'
import MapGl, {
  AttributionControl,
  Layer,
  NavigationControl
} from 'react-map-gl/maplibre'

import { Box, usePersonalization } from '@lifeforge/ui'

import { forgeAPI } from '@/manifest'

import { BaseMapStyle, GameMapStyle, modeColors } from '../../../lib/ui'
import {
  SPECIAL_EVENT_MAPS,
  type SpecialEventMap
} from '../constants/specialEvents'
import { FitBoundsToRoute } from './FitBoundsToRoute'
import { IconLoader } from './IconLoader'
import { RouteLayers } from './RouteLayers'
import { RouteMarkers } from './RouteMarkers'
import { ScreenshotMarkers } from './ScreenshotMarkers'
import './mapCorners.css'

export const mapStyleNoSprite = {
  version: 8 as const,
  glyphs: 'https://fonts.openmaptiles.org/{fontstack}/{range}.pbf',
  sources: {},
  layers: []
}

export function RouteMap({
  route = {
    type: 'FeatureCollection',
    features: []
  },
  screenshotJobId,
  screenshotRefetchInterval,
  specialEvent
}: {
  route?: GeoJSON.FeatureCollection
  screenshotJobId?: string
  screenshotRefetchInterval?: number | false
  specialEvent?: SpecialEventMap
}) {
  const tileRootUrl = `${forgeAPI.tiles.get.endpoint}?file=`

  const { derivedTheme, derivedThemeColor } = usePersonalization()
  const [map, setMap] = useState<MapLibreMap | null>(null)

  const eventMeta = specialEvent
    ? SPECIAL_EVENT_MAPS[specialEvent]
    : undefined

  const [eventLon = 0, eventLat = 0] = eventMeta?.centerLngLat ?? []

  return (
    <Box
      shadow
      flex="1"
      mb="lg"
      minHeight="70vh"
      overflow="hidden"
      position="relative"
      r="lg"
      style={{ clipPath: 'inset(0 round var(--radius-lg))' }}
      width="100%"
      zIndex="0"
    >
      <MapGl
        key={specialEvent ?? 'default'}
        attributionControl={false}
        initialViewState={
          eventMeta
            ? {
                longitude: eventLon,
                latitude: eventLat,
                zoom: eventMeta.minZoom + 0.5
              }
            : { longitude: 10, latitude: 48, zoom: 5 }
        }
        mapStyle={eventMeta ? eventMeta.mapStyle : mapStyleNoSprite}
        maxBounds={eventMeta?.bounds}
        maxZoom={15}
        minZoom={eventMeta?.minZoom ?? 4}
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 'var(--radius-lg)',
          clipPath: 'inset(0 round var(--radius-lg))',
          overflow: 'hidden'
        }}
        onLoad={e => setMap(e.target)}
      >
        {eventMeta ? (
          <Layer
            id="background"
            paint={{
              'background-color': Color(modeColors[derivedTheme].land)
                .darken(0.2)
                .string()
            }}
            type="background"
          />
        ) : (
          <BaseMapStyle mode={derivedTheme} tileRootUrl={tileRootUrl} />
        )}
        <GameMapStyle
          enableIconAutoHide={!eventMeta}
          game={eventMeta ? 'ats' : 'ets2'}
          mode={derivedTheme}
          specialEvent={eventMeta?.tileEvent}
          tileRootUrl={tileRootUrl}
        />
        <RouteLayers color={derivedThemeColor} route={route} />
        <RouteMarkers route={route} />
        {!eventMeta && (
          <ScreenshotMarkers
            jobId={screenshotJobId}
            refetchInterval={screenshotRefetchInterval}
          />
        )}
        <IconLoader map={map} />
        <FitBoundsToRoute map={map} route={route} />
        <NavigationControl visualizePitch={true} />
        <AttributionControl
          compact={true}
          customAttribution="&copy; Trucker Mudgeon / SCS Software"
        />
      </MapGl>
    </Box>
  )
}
