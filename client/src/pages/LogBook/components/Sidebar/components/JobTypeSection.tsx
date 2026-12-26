import { useModuleTranslation } from '@lifeforge/localization'
import { SidebarItem, SidebarTitle } from '@lifeforge/ui'

import {
  JOB_MARKETS,
  MARKET_STRIP_COLORS,
  marketIcon
} from '@/constants/jobMeta'

import { useLogBook } from '../../../contexts/LogBookContext'

function JobTypeSection() {
  const { t } = useModuleTranslation()
  const { market, stats, setMarket } = useLogBook()

  return (
    <>
      <SidebarTitle label="jobType" />
      <SidebarItem
        active={market === 'all'}
        icon="tabler:briefcase"
        label={t('jobs.filters.allJobTypes')}
        namespace={false}
        number={stats?.total}
        onClick={() => setMarket('all')}
      />
      {JOB_MARKETS.map(value => (
        <SidebarItem
          key={value}
          active={market === value}
          icon={marketIcon(value)}
          label={t(`jobs.market.${value}`)}
          namespace={false}
          number={stats?.byMarket[value]}
          sideStripColor={MARKET_STRIP_COLORS[value]}
          onClick={() => setMarket(value)}
        />
      ))}
    </>
  )
}

export default JobTypeSection
