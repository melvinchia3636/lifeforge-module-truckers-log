import { useModuleTranslation } from '@lifeforge/localization'
import {
  Flex,
  Icon,
  MetadataRow,
  MetadataSection,
  Stack,
  Text,
  WithQueryData
} from '@lifeforge/ui'

import { currencyFor } from '@/constants/jobMeta'
import { forgeAPI } from '@/manifest'

import { useJobDetails } from '../contexts/JobDetailsContext'
import EventDetail from './EventDetail'

const EVENT_ICONS: Record<string, string> = {
  fine: 'tabler:gavel',
  refuel: 'tabler:gas-station',
  tollgate: 'tabler:barrier-block',
  ferry: 'tabler:ship',
  train: 'tabler:train'
}

function EventsSection() {
  const job = useJobDetails()
  const { t } = useModuleTranslation()

  const currency = currencyFor(job.game)

  return (
    <WithQueryData contract={forgeAPI.events.list.input({ jobId: job.id })}>
      {events => {
        const rows = events.map(event => ({
          icon: EVENT_ICONS[event.kind] ?? 'tabler:flag',
          label: event.kind,
          children: (
            <Stack align={{ sm: 'end' }} gap="xs">
              {event.detail && <EventDetail detail={event.detail} />}
              {event.amount !== 0 && (
                <Text align={{ sm: 'right' }} color="dangerous" size="sm">
                  {`-${currency}${Math.abs(event.amount).toLocaleString()}`}
                </Text>
              )}
              {event.kind === 'tollgate' &&
                event.x != null &&
                event.z != null && (
                  <Flex align="center" gap="xs">
                    <Icon color="muted" icon="tabler:map-pin" size="0.9rem" />
                    <Text color="muted" size="sm">
                      {`${event.x.toFixed(0)}, ${event.z.toFixed(0)}`}
                    </Text>
                  </Flex>
                )}
              {event.amount === 0 && !event.detail && (
                <Text align={{ sm: 'right' }}>{t('details.yes')}</Text>
              )}
            </Stack>
          )
        }))

        return events.length === 0 ? null : (
          <MetadataSection title={t('details.sections.events')}>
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
      }}
    </WithQueryData>
  )
}

export default EventsSection
