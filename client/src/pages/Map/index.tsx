import { useQuery } from '@tanstack/react-query'
import type * as GeoJSON from 'geojson'
import { type ReactElement, useState } from 'react'

import {
  ContextMenu,
  ContextMenuItem,
  ModuleHeader,
  WithQuery,
  createTabbedView
} from '@lifeforge/ui'

import { forgeAPI } from '@/manifest'

import { RouteMap } from './components/RouteMap'
import {
  getSpecialEventForJob,
  SPECIAL_EVENT_MAPS
} from './constants/specialEvents'
import useFilter from './hooks/useFilter'
import { splitRouteByMap } from './utils/routeMaps'

const NAMESPACE = 'apps.melvinchia3636--truckers-log'

const AUTO_REFRESH_MS = 15_000

const EMPTY_ROUTE: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: []
}

const MAP_TABS = [
  {
    id: 'ets2',
    name: 'map.events.default',
    icon: 'tabler:map'
  },
  {
    id: 'halloween',
    name: SPECIAL_EVENT_MAPS.halloween.labelKey,
    icon: SPECIAL_EVENT_MAPS.halloween.icon
  },
  {
    id: 'winterland',
    name: SPECIAL_EVENT_MAPS.winterland.labelKey,
    icon: SPECIAL_EVENT_MAPS.winterland.icon
  }
] as const

type MapTabId = (typeof MAP_TABS)[number]['id']

const MapTabs = createTabbedView({
  tabs: MAP_TABS
})

function Map(): ReactElement {
  const { id: jobId, event, updateFilter } = useFilter()
  const [autoRefresh, setAutoRefresh] = useState(false)

  const jobQuery = useQuery({
    ...forgeAPI.jobs.get.input({ id: jobId }).queryOptions(),
    enabled: Boolean(jobId)
  })

  const job = jobQuery.data

  const jobSpecialEvent = job
    ? getSpecialEventForJob(
        job.city_src_id,
        job.city_src,
        job.city_dst_id,
        job.city_dst
      )
    : null

  const activeTab: MapTabId =
    event === 'auto'
      ? jobSpecialEvent ?? 'ets2'
      : event === 'none'
        ? 'ets2'
        : event

  const refetchInterval = autoRefresh ? AUTO_REFRESH_MS : false

  const routeQuery = useQuery({
    ...forgeAPI.jobs.route
      .input({
        jobId: job?.id ?? ''
      })
      .queryOptions(),
    enabled: Boolean(job),
    refetchInterval
  })

  function handleTabChange(tab: MapTabId) {
    updateFilter('event', tab === 'ets2' ? 'none' : tab)
  }

  function renderMap(tab: MapTabId) {
    if (!jobId) {
      return (
        <RouteMap
          key={tab}
          specialEvent={tab === 'ets2' ? undefined : tab}
        />
      )
    }

    return (
      <WithQuery query={jobQuery}>
        {() => (
          <WithQuery key={jobId} query={routeQuery}>
            {routeData => {
              const route = routeData as GeoJSON.FeatureCollection
              const split = jobSpecialEvent
                ? splitRouteByMap(route, jobSpecialEvent)
                : null

              const shownRoute =
                tab === 'ets2'
                  ? split?.main ?? route
                  : jobSpecialEvent === tab
                    ? split?.event ?? EMPTY_ROUTE
                    : EMPTY_ROUTE

              return (
                <RouteMap
                  key={`${tab}-${jobId}`}
                  route={shownRoute}
                  screenshotJobId={tab === 'ets2' ? jobId : undefined}
                  screenshotRefetchInterval={
                    tab === 'ets2' ? refetchInterval : false
                  }
                  specialEvent={tab === 'ets2' ? undefined : tab}
                />
              )
            }}
          </WithQuery>
        )}
      </WithQuery>
    )
  }

  return (
    <>
      <ModuleHeader
        icon="tabler:map"
        title="map"
        trailing={
          jobId ? (
            <ContextMenu>
              <ContextMenuItem
                checked={autoRefresh}
                icon="tabler:refresh"
                label="autoRefresh"
                namespace={NAMESPACE}
                shouldCloseMenuOnClick={false}
                onClick={() => setAutoRefresh(value => !value)}
              />
            </ContextMenu>
          ) : undefined
        }
      />
      <MapTabs.Root currentTab={activeTab} onTabChange={handleTabChange}>
        <MapTabs.Selector mb="md" />
        {MAP_TABS.map(({ id }) => (
          <MapTabs.When key={id} tabId={id}>
            {renderMap(id)}
          </MapTabs.When>
        ))}
      </MapTabs.Root>
    </>
  )
}

export default Map
