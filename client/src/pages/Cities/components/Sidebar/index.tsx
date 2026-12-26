import { useModuleTranslation } from '@lifeforge/localization'
import {
  SidebarDivider,
  SidebarItem,
  SidebarTitle,
  SidebarWrapper,
  usePersonalization
} from '@lifeforge/ui'

import type { CountryStat } from '../../types'
import { getRegionName } from '../../utils/regionName'

type CityFilter = 'all' | 'visited' | 'unvisited'

function Sidebar({
  total,
  visitedCount,
  countryStats,
  filter,
  countryCode,
  onFilterChange,
  onCountryChange
}: {
  total: number
  visitedCount: number
  countryStats: CountryStat[]
  filter: CityFilter
  countryCode: string | null
  onFilterChange: (filter: CityFilter) => void
  onCountryChange: (countryCode: string | null) => void
}) {
  const { t } = useModuleTranslation()
  const { language } = usePersonalization()

  const unvisitedCount = total - visitedCount

  return (
    <SidebarWrapper>
      <SidebarTitle label="status" />
      <SidebarItem
        active={filter === 'all'}
        icon="tabler:list"
        label={t('cities.filters.all')}
        namespace={false}
        number={total}
        onClick={() => onFilterChange('all')}
      />
      <SidebarItem
        active={filter === 'visited'}
        icon="tabler:circle-check"
        label={t('cities.filters.visited')}
        namespace={false}
        number={visitedCount}
        onClick={() => onFilterChange('visited')}
      />
      <SidebarItem
        active={filter === 'unvisited'}
        icon="tabler:circle"
        label={t('cities.filters.unvisited')}
        namespace={false}
        number={unvisitedCount}
        onClick={() => onFilterChange('unvisited')}
      />
      <SidebarDivider />
      <SidebarTitle label="countries" />
      <SidebarItem
        active={countryCode === null}
        icon="tabler:world"
        label={t('cities.filters.allCountries')}
        namespace={false}
        number={countryStats.length}
        onCancelButtonClick={() => onCountryChange(null)}
        onClick={() => onCountryChange(null)}
      />
      {countryStats.map(country => (
        <SidebarItem
          key={country.countryCode}
          active={countryCode === country.countryCode}
          icon={`circle-flags:${country.countryCode}`}
          label={getRegionName(country.countryCode, language)}
          namespace={false}
          number={country.total}
          onCancelButtonClick={() => onCountryChange(null)}
          onClick={() => onCountryChange(country.countryCode)}
        />
      ))}
    </SidebarWrapper>
  )
}

export default Sidebar
