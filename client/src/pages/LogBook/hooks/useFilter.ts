import {
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates
} from 'nuqs'

import {
  JOB_GAMES,
  JOB_MARKETS,
  JOB_STATUSES,
  SPECIAL_TRANSPORT_FILTERS
} from '@/constants/jobMeta'

export default function useFilter() {
  const [filter, setFilter] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    status: parseAsStringLiteral(['all', ...JOB_STATUSES] as const).withDefault(
      'all'
    ),
    game: parseAsStringLiteral(['all', ...JOB_GAMES] as const).withDefault(
      'all'
    ),
    market: parseAsStringLiteral(['all', ...JOB_MARKETS] as const).withDefault(
      'all'
    ),
    special: parseAsStringLiteral([
      'all',
      ...SPECIAL_TRANSPORT_FILTERS
    ] as const).withDefault('all'),
    country: parseAsString.withDefault(''),
    search: parseAsString.withDefault('')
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
