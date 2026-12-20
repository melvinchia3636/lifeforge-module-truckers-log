import { useLocation, useNavigate } from 'react-router'

import { useModuleTranslation } from '@lifeforge/localization'
import { Button, MetadataRow, MetadataSection, Text } from '@lifeforge/ui'

import CityLabel from '@/pages/LogBook/components/JobItem/components/CityLabel'

import {
  useCloseJobDetailsModal,
  useJobDetails
} from '../contexts/JobDetailsContext'

function RouteSection() {
  const job = useJobDetails()
  const { t } = useModuleTranslation()
  const closeModal = useCloseJobDetailsModal()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  function showInMap() {
    const base = `/${pathname.split('/').filter(Boolean)[0] ?? ''}`

    closeModal()
    navigate(`${base}/map?id=${job.id}`)
  }

  const rows = [
    {
      icon: 'tabler:map-pin',
      label: 'origin',
      children: (
        <CityLabel stacked cityId={job.city_src_id} name={job.city_src} />
      )
    },
    {
      icon: 'tabler:flag',
      label: 'destination',
      children: (
        <CityLabel stacked cityId={job.city_dst_id} name={job.city_dst} />
      )
    },
    {
      icon: 'tabler:building-factory-2',
      label: 'sender',
      children: <Text>{job.comp_src || '-'}</Text>
    },
    {
      icon: 'tabler:building-warehouse',
      label: 'receiver',
      children: <Text>{job.comp_dst || '-'}</Text>
    }
  ]

  return (
    <>
      <MetadataSection title={t('details.sections.route')}>
        {rows.map((row, index) => (
          <MetadataRow
            key={index}
            icon={row.icon}
            label={t(`details.${row.label}`)}
          >
            {row.children}
          </MetadataRow>
        ))}
      </MetadataSection>
      <Button
        icon="tabler:map"
        variant="secondary"
        width="100%"
        onClick={showInMap}
      >
        showInMap
      </Button>
    </>
  )
}

export default RouteSection
