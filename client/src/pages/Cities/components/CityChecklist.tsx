import { useMemo, useState } from 'react'

import { useModuleTranslation } from '@lifeforge/localization'
import {
  Box,
  ContentWrapperWithSidebar,
  EmptyStateScreen,
  LayoutWithSidebar,
  Scrollbar,
  SearchInput,
  Stack,
  usePersonalization
} from '@lifeforge/ui'

import { ETS2_CITIES } from '@/constants/ets2Cities'

import CityItem from './CityItem'
import Header from './Header'
import Sidebar from './Sidebar'
import type { CountryStat } from '../types'
import { getRegionName } from '../utils/regionName'

type CityFilter = 'all' | 'visited' | 'unvisited'

function CityChecklist({ visited }: { visited: string[] }) {
  const { t } = useModuleTranslation()
  const { language } = usePersonalization()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<CityFilter>('all')
  const [countryCode, setCountryCode] = useState<string | null>(null)
  const visitedSet = useMemo(() => new Set(visited), [visited])

  const total = ETS2_CITIES.length
  const visitedCount = useMemo(
    () => ETS2_CITIES.filter(city => visitedSet.has(city.token)).length,
    [visitedSet]
  )

  const countryStats = useMemo<CountryStat[]>(() => {
    const stats = new Map<string, CountryStat>()

    for (const city of ETS2_CITIES) {
      const current = stats.get(city.countryCode) ?? {
        countryCode: city.countryCode,
        visited: 0,
        total: 0
      }

      current.total++

      if (visitedSet.has(city.token)) current.visited++

      stats.set(city.countryCode, current)
    }

    return [...stats.values()].sort((a, b) =>
      getRegionName(a.countryCode, language).localeCompare(
        getRegionName(b.countryCode, language)
      )
    )
  }, [language, visitedSet])

  const filteredCities = useMemo(() => {
    const query = search.trim().toLowerCase()

    return ETS2_CITIES.filter(city => {
      if (countryCode && city.countryCode !== countryCode) return false

      const isVisited = visitedSet.has(city.token)

      if (filter === 'visited' && !isVisited) return false
      if (filter === 'unvisited' && isVisited) return false

      return !query || city.name.toLowerCase().includes(query)
    }).sort((a, b) => a.name.localeCompare(b.name))
  }, [countryCode, filter, search, visitedSet])

  return (
    <LayoutWithSidebar>
      <Sidebar
        countryCode={countryCode}
        countryStats={countryStats}
        filter={filter}
        total={total}
        visitedCount={visitedCount}
        onCountryChange={setCountryCode}
        onFilterChange={setFilter}
      />
      <ContentWrapperWithSidebar>
        <Header
          count={filteredCities.length}
          countryCode={countryCode}
          countryStats={countryStats}
          filter={filter}
          onCountryChange={setCountryCode}
          onFilterChange={setFilter}
        />
        <Box px="md" width="100%">
          <SearchInput
            debounceMs={150}
            mt="md"
            searchTarget="city"
            value={search}
            onChange={setSearch}
          />
        </Box>
        <Box flex="1" minHeight="0" mt="md">
          {filteredCities.length > 0 ? (
            <Scrollbar pb={{ base: 'xl', md: 'none' }}>
              <Stack as="ul" gap="sm" px="md">
                {filteredCities.map(city => (
                  <CityItem
                    key={city.token}
                    city={city}
                    visited={visitedSet.has(city.token)}
                  />
                ))}
              </Stack>
            </Scrollbar>
          ) : (
            <EmptyStateScreen
              icon="tabler:search-off"
              message={{
                title: t('cities.noResults.title'),
                description: t('cities.noResults.description')
              }}
            />
          )}
        </Box>
      </ContentWrapperWithSidebar>
    </LayoutWithSidebar>
  )
}

export default CityChecklist
