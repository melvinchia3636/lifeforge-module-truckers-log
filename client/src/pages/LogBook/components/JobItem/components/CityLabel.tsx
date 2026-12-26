import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

import { Flex, Icon, Stack, Text, usePersonalization } from '@lifeforge/ui'

import { forgeAPI } from '@/manifest'
import { getRegionName } from '@/pages/Cities/utils/regionName'

interface CityLabelProps {
  cityId: string
  name: string
  muted?: boolean
  stacked?: boolean
}

function CityLabel({
  cityId,
  name,
  muted = true,
  stacked = false
}: CityLabelProps) {
  const { language } = usePersonalization()
  const citiesQuery = useQuery(forgeAPI.cities.list.queryOptions())

  const token = cityId.split('.')[0] ?? cityId
  const iso = citiesQuery.data?.cities.find(
    city => city.token === token
  )?.countryCode

  const country = useMemo(
    () => (iso ? getRegionName(iso, language) : null),
    [iso, language]
  )

  if (stacked) {
    return (
      <Stack align={{ base: 'start', sm: 'end' }} gap="none">
        {iso && (
          <Flex align="center" gap="xs">
            <Icon icon={`circle-flags:${iso}`} size="1rem" />
            <Text color="muted" size="sm">
              {country}
            </Text>
          </Flex>
        )}
        <Text>{name}</Text>
      </Stack>
    )
  }

  return (
    <Flex align="center" gap="xs" minWidth="0">
      {iso && <Icon icon={`circle-flags:${iso}`} size="1rem" />}
      <Text
        truncate
        color={muted ? 'muted' : undefined}
        size={muted ? 'sm' : undefined}
      >
        {name}
      </Text>
    </Flex>
  )
}

export default CityLabel
