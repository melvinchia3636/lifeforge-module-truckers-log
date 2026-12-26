import {
  Card,
  Checkbox,
  Flex,
  Icon,
  Text,
  colorWithOpacity,
  surface
} from '@lifeforge/ui'

import type { Ets2City } from '@/constants/ets2Cities'

function CityItem({
  city,
  visited
}: {
  city: Ets2City
  visited: boolean
}) {
  return (
    <Card
      align="center"
      as="li"
      bg={visited ? colorWithOpacity('primary', '10%') : surface.light}
      direction="row"
      gap="md"
      justify="between"
      minWidth="0"
      r="md"
      shadow={false}
    >
      <Flex align="center" gap="sm" minWidth="0">
        <Icon icon={`circle-flags:${city.countryCode}`} />
        <Text
          truncate
          color={visited ? undefined : 'muted'}
          size="lg"
          weight={visited ? 'medium' : undefined}
        >
          {city.name}
        </Text>
      </Flex>
      <Checkbox checked={visited} />
    </Card>
  )
}

export default CityItem
