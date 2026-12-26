import { useModuleTranslation } from '@lifeforge/localization'
import { SidebarItem, SidebarTitle } from '@lifeforge/ui'

import { JOB_STATUSES, STATUS_ICONS } from '@/constants/jobMeta'

import { useLogBook } from '../../../contexts/LogBookContext'

function StatusSection() {
  const { t } = useModuleTranslation()
  const { status, stats, setStatus } = useLogBook()

  return (
    <>
      <SidebarTitle label="status" />
      <SidebarItem
        active={status === 'all'}
        icon="tabler:list"
        label={t('jobs.filters.all')}
        namespace={false}
        number={stats?.total}
        onClick={() => setStatus('all')}
      />
      {JOB_STATUSES.map(value => (
        <SidebarItem
          key={value}
          active={status === value}
          icon={STATUS_ICONS[value]}
          label={t(`jobs.status.${value}`)}
          namespace={false}
          number={stats?.byStatus[value]}
          onClick={() => setStatus(value)}
        />
      ))}
    </>
  )
}

export default StatusSection
