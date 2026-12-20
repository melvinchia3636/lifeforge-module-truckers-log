import { useModuleTranslation } from '@lifeforge/localization'
import { MetadataRow, MetadataSection, Text } from '@lifeforge/ui'

import { currencyFor } from '@/constants/jobMeta'

import { useJobDetails } from '../contexts/JobDetailsContext'

function EconomySection() {
  const job = useJobDetails()
  const { t } = useModuleTranslation()

  const currency = currencyFor(job.game)

  const rows = [
    {
      icon: 'tabler:cash',
      label: 'revenue',
      children: (
        <Text align={{ sm: 'right' }} weight="medium">
          {`${currency}${job.revenue.toLocaleString()}`}
        </Text>
      )
    },
    job.income !== 0 && {
      icon: 'tabler:arrow-down-circle',
      label: 'income',
      children: (
        <Text align={{ sm: 'right' }}>
          {`${currency}${job.income.toLocaleString()}`}
        </Text>
      )
    },
    job.penalty !== 0 && {
      icon: 'tabler:arrow-up-circle',
      label: 'penalty',
      children: (
        <Text align={{ sm: 'right' }} color="dangerous">
          {`-${currency}${job.penalty.toLocaleString()}`}
        </Text>
      )
    },
    {
      icon: 'tabler:star',
      label: 'xp',
      children: <Text align={{ sm: 'right' }}>{job.xp.toLocaleString()}</Text>
    }
  ]

  return (
    <MetadataSection title={t('details.sections.economy')}>
      {rows.map(
        (row, index) =>
          row && (
            <MetadataRow
              key={index}
              icon={row.icon}
              label={t(`details.${row.label}`)}
            >
              {row.children}
            </MetadataRow>
          )
      )}
    </MetadataSection>
  )
}

export default EconomySection
