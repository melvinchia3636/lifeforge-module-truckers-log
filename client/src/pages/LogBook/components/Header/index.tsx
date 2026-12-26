import { useModuleTranslation } from '@lifeforge/localization'
import {
  Button,
  Flex,
  SearchInput,
  Text,
  useModuleSidebarState
} from '@lifeforge/ui'

import { useLogBook } from '../../contexts/LogBookContext'
import FilterTags from './components/FilterTags'

function Header() {
  const { t } = useModuleTranslation()
  const { setIsSidebarOpen } = useModuleSidebarState()
  const { count, isFiltered, search, setSearch } = useLogBook()

  return (
    <Flex direction="column" mb="md">
      <Flex align="center" justify="between">
        <Text as="h1" weight="semibold">
          <Text size={{ base: '3xl', md: '4xl' }}>
            {t(isFiltered ? 'jobs.headers.filtered' : 'jobs.filters.all')}
          </Text>{' '}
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
      <FilterTags />
      <SearchInput
        debounceMs={300}
        mt="md"
        searchTarget="job"
        value={search}
        onChange={setSearch}
      />
    </Flex>
  )
}

export default Header
