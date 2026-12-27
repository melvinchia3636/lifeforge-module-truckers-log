import { parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs'

import { SPECIAL_EVENT_MAP_IDS } from '../constants/specialEvents'

export default function useFilter() {
  const [filter, setFilter] = useQueryStates({
    id: parseAsString.withDefault(''),
    event: parseAsStringLiteral([
      'auto',
      'none',
      ...SPECIAL_EVENT_MAP_IDS
    ] as const).withDefault('auto')
  })

  function updateFilter<K extends keyof typeof filter>(
    keyOrUpdates: K | Partial<typeof filter>,
    value?: (typeof filter)[K]
  ) {
    if (typeof keyOrUpdates === 'string') {
      setFilter(prev => ({
        ...prev,
        [keyOrUpdates]: value
      }))
    } else {
      setFilter(prev => ({
        ...prev,
        ...keyOrUpdates
      }))
    }
  }

  return {
    ...filter,
    updateFilter
  }
}
