import { useModuleTranslation } from '@lifeforge/localization'
import { SidebarItem, SidebarTitle, usePersonalization } from '@lifeforge/ui'

import { getRegionName } from '@/pages/Cities/utils/regionName'

import { useLogBook } from '../../../contexts/LogBookContext'

function CountriesSection() {
  const { t } = useModuleTranslation()
  const { language } = usePersonalization()
  const { country, stats, setCountry } = useLogBook()

  const countries = Object.entries(stats?.byCountry ?? {}).sort(([a], [b]) =>
    getRegionName(a, language).localeCompare(getRegionName(b, language))
  )

  return (
    <>
      <SidebarTitle label="countries" />
      <SidebarItem
        active={country === ''}
        icon="tabler:world"
        label={t('jobs.filters.allCountries')}
        namespace={false}
        number={stats?.total}
        onClick={() => setCountry('')}
      />
      {countries.map(([code, count]) => (
        <SidebarItem
          key={code}
          active={country === code}
          icon={`circle-flags:${code}`}
          label={getRegionName(code, language)}
          namespace={false}
          number={count}
          onCancelButtonClick={() => setCountry('')}
          onClick={() => setCountry(code)}
        />
      ))}
    </>
  )
}

export default CountriesSection
