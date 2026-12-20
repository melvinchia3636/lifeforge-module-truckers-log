import { useModuleTranslation } from '@lifeforge/localization'
import { Flex, Icon, MetadataRow, MetadataSection, Text } from '@lifeforge/ui'

import { brandIcon } from '@/constants/jobMeta'

import { useJobDetails } from '../contexts/JobDetailsContext'

function VehicleSection() {
  const job = useJobDetails()
  const { t } = useModuleTranslation()

  const truck = [job.truck_brand, job.truck_name].filter(Boolean).join(' ')

  const rows = [
    {
      icon: 'tabler:truck',
      label: 'truck',
      children: (
        <Flex align="center" gap="sm" justify={{ sm: 'end' }}>
          <Icon icon={brandIcon(job.truck_brand)} />
          <Text align={{ sm: 'right' }}>{truck || '-'}</Text>
        </Flex>
      )
    },
    Boolean(job.truck_plate) && {
      icon: 'tabler:id',
      label: 'plate',
      children: (
        <Text align={{ sm: 'right' }} style={{ fontFamily: 'monospace' }}>
          {job.truck_plate}
        </Text>
      )
    }
  ]

  return (
    <MetadataSection title={t('details.sections.vehicle')}>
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

export default VehicleSection
