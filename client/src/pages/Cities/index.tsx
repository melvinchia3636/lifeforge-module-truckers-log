import { ModuleHeader, Stack, WithQueryData } from '@lifeforge/ui'

import { forgeAPI } from '@/manifest'

import CityChecklist from './components/CityChecklist'

function Cities() {
  return (
    <>
      <ModuleHeader icon="tabler:building-skyscraper" title="cities" />
      <Stack gap="md" minHeight="0">
        <WithQueryData contract={forgeAPI.cities.list}>
          {({ cities }) => (
            <WithQueryData contract={forgeAPI.cities.visited}>
              {({ visited }) => (
                <CityChecklist cities={cities} visited={visited} />
              )}
            </WithQueryData>
          )}
        </WithQueryData>
      </Stack>
    </>
  )
}

export default Cities
