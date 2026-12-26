import { useModuleTranslation } from '@lifeforge/localization'
import {
  Button,
  Flex,
  TagsFilter,
  Text,
  useModuleSidebarState,
  usePersonalization
} from '@lifeforge/ui'

import type { CountryStat } from '../types'
import { getRegionName } from '../utils/regionName'

type CityFilter = 'all' | 'visited' | 'unvisited'

function Header({
  filter,
  countryCode,
  count,
  countryStats,
  onFilterChange,
  onCountryChange
}: {
  filter: CityFilter
  countryCode: string | null
  count: number
  countryStats: CountryStat[]
  onFilterChange: (filter: CityFilter) => void
  onCountryChange: (countryCode: string | null) => void
}) {
  const { t } = useModuleTranslation()
  const { language } = usePersonalization()
  const { setIsSidebarOpen } = useModuleSidebarState()

  const title = countryCode
    ? getRegionName(countryCode, language)
    : t(`cities.headers.${filter}`)

  return (
    <Flex align="center" justify="between" px="md">
      <Flex direction="column" gap="sm">
        <Text as="h1" weight="semibold">
          <Text size={{ base: '3xl', md: '4xl' }}>{title}</Text>{' '}
          <Text as="span" color="muted">
            ({count})
          </Text>
        </Text>
        <TagsFilter
          availableFilters={{
            status: {
              data: [
                {
                  id: 'visited',
                  icon: 'tabler:circle-check',
                  label: t('cities.filters.visited')
                },
                {
                  id: 'unvisited',
                  icon: 'tabler:circle',
                  label: t('cities.filters.unvisited')
                }
              ]
            },
            country: {
              data: countryStats.map(country => ({
                id: country.countryCode,
                icon: `circle-flags:${country.countryCode}`,
                label: getRegionName(country.countryCode, language)
              }))
            }
          }}
          values={{
            status: filter === 'all' ? null : filter,
            country: countryCode
          }}
          onChange={{
            status: value => {
              onFilterChange(
                (value as CityFilter | null) ?? 'all'
              )
            },
            country: value => {
              onCountryChange(value)
            }
          }}
        />
      </Flex>
      <Button
        display={{ base: 'flex', xl: 'none' }}
        icon="tabler:menu"
        variant="plain"
        onClick={() => {
          setIsSidebarOpen(true)
        }}
      />
    </Flex>
  )
}

export default Header
