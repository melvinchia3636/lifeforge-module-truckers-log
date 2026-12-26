import { ModuleHeader, Stack, WithQueryData } from '@lifeforge/ui'

import { forgeAPI } from '@/manifest'

import CityChecklist from './components/CityChecklist'

function Cities() {
  return (
    <>
      <ModuleHeader icon="tabler:building-skyscraper" title="cities" />
      <Stack gap="md" minHeight="0">
        <WithQueryData contract={forgeAPI.cities.visited}>
          {({ visited }) => <CityChecklist visited={visited} />}
        </WithQueryData>
      </Stack>
    </>
  )
}

export default Cities
