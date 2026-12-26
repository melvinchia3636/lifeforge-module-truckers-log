import { useModuleTranslation } from '@lifeforge/localization'
import { SidebarItem, SidebarTitle } from '@lifeforge/ui'

import {
  SPECIAL_TRANSPORT_FILTERS,
  SPECIAL_TRANSPORT_META
} from '@/constants/jobMeta'

import { useLogBook } from '../../../contexts/LogBookContext'

function SpecialTransportSection() {
  const { t } = useModuleTranslation()
  const { special, stats, setSpecial } = useLogBook()

  return (
    <>
      <SidebarTitle label="specialTransport" />
      <SidebarItem
        active={special === 'all'}
        icon="tabler:list"
        label={t('jobs.filters.all')}
        namespace={false}
        number={stats?.total}
        onClick={() => setSpecial('all')}
      />
      {SPECIAL_TRANSPORT_FILTERS.map(id => (
        <SidebarItem
          key={id}
          active={special === id}
          icon={SPECIAL_TRANSPORT_META[id].icon}
          label={t(SPECIAL_TRANSPORT_META[id].labelKey)}
          namespace={false}
          number={stats?.bySpecial[id]}
          onClick={() => setSpecial(id)}
        />
      ))}
    </>
  )
}

export default SpecialTransportSection
