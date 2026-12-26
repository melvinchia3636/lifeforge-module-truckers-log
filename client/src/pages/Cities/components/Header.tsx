import { useModuleTranslation } from '@lifeforge/localization'
import {
  Button,
  Flex,
  Text,
  useModuleSidebarState,
  usePersonalization
} from '@lifeforge/ui'

import { getRegionName } from '../utils/regionName'

type CityFilter = 'all' | 'visited' | 'unvisited'

function Header({
  filter,
  countryCode,
  count
}: {
  filter: CityFilter
  countryCode: string | null
  count: number
}) {
  const { t } = useModuleTranslation()
  const { language } = usePersonalization()
  const { setIsSidebarOpen } = useModuleSidebarState()

  const title = countryCode
    ? getRegionName(countryCode, language)
    : t(`cities.headers.${filter}`)

  return (
    <Flex align="center" justify="between" px="md">
      <Text as="h1" weight="semibold">
        <Text size={{ base: '3xl', md: '4xl' }}>{title}</Text>{' '}
        <Text as="span" color="muted">
          ({count})
        </Text>
      </Text>
      <Button
        display={{ base: 'flex', xl: 'none' }}
        icon="tabler:menu"
        variant="plain"
        onClick={() => {
          setIsSidebarOpen(true)
        }}
      />
    </Flex>
  )
}

export default Header
