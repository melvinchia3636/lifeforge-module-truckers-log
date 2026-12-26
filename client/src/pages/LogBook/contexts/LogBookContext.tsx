import { type UseQueryResult, useQuery } from '@tanstack/react-query'
import { type ReactNode, createContext, useContext } from 'react'

import { type InferOutput, useForgeMutation } from '@lifeforge/api'
import { useModuleTranslation } from '@lifeforge/localization'
import { ConfirmationModal, toast, useModalStore } from '@lifeforge/ui'

import { forgeAPI } from '@/manifest'

import useFilter from '../hooks/useFilter'
import type {
  GameFilter,
  JobStats,
  MarketFilter,
  SpecialFilter,
  StatusFilter
} from '../types'

export const NAMESPACE = 'apps.melvinchia3636--truckers-log'

interface LogBookContextValue {
  status: StatusFilter
  game: GameFilter
  market: MarketFilter
  special: SpecialFilter
  country: string
  search: string
  stats: JobStats | undefined
  countries: string[]
  count: number
  isFiltered: boolean
  jobsQuery: UseQueryResult<InferOutput<typeof forgeAPI.jobs.list>>
  interruptedCount: number
  setPage: (page: number) => void
  setStatus: (status: StatusFilter) => void
  setGame: (game: GameFilter) => void
  setMarket: (market: MarketFilter) => void
  setSpecial: (special: SpecialFilter) => void
  setCountry: (country: string) => void
  setSearch: (search: string) => void
  openClearInterruptedModal: () => void
}

const LogBookContext = createContext<LogBookContextValue | null>(null)

export function LogBookProvider({ children }: { children: ReactNode }) {
  const { t } = useModuleTranslation()
  const { open } = useModalStore()

  const { page, status, game, market, special, country, search, updateFilter } =
    useFilter()

  const jobsQuery = useQuery(
    forgeAPI.jobs.list
      .input({
        page: String(page),
        status: status === 'all' ? undefined : status,
        game: game === 'all' ? undefined : game,
        market: market === 'all' ? undefined : market,
        special:
          special === 'all'
            ? undefined
            : special === 'special'
              ? 'true'
              : 'false',
        country: country || undefined,
        search: search.trim() || undefined
      })
      .queryOptions()
  )

  const statsQuery = useQuery(forgeAPI.jobs.stats.queryOptions())

  const stats = statsQuery.data
  const countries = Object.keys(stats?.byCountry ?? {})
  const count = jobsQuery.data?.totalItems ?? 0
  const interruptedCount = stats?.byStatus.interrupted ?? 0

  const isFiltered =
    status !== 'all' ||
    game !== 'all' ||
    market !== 'all' ||
    special !== 'all' ||
    country !== '' ||
    search.trim() !== ''

  const clearMutation = useForgeMutation(forgeAPI.jobs.clearInterrupted, {
    action: 'delete',
    queryKey: [
      forgeAPI.jobs.list.key,
      forgeAPI.jobs.get.key,
      forgeAPI.jobs.stats.key,
      forgeAPI.screenshots.list.key
    ]
  })

  function setPage(value: number) {
    updateFilter('page', value)
  }

  function setStatus(value: StatusFilter) {
    updateFilter({ status: value, page: 1 })
  }

  function setGame(value: GameFilter) {
    updateFilter({ game: value, page: 1 })
  }

  function setMarket(value: MarketFilter) {
    updateFilter({ market: value, page: 1 })
  }

  function setSpecial(value: SpecialFilter) {
    updateFilter({ special: value, page: 1 })
  }

  function setCountry(value: string) {
    updateFilter({ country: value, page: 1 })
  }

  function setSearch(value: string) {
    updateFilter({ search: value, page: 1 })
  }

  async function handleClear() {
    const result = await clearMutation.mutateAsync(undefined)

    toast.success(
      t('modals.clearInterrupted.success', { count: result.cleared })
    )
  }

  function openClearInterruptedModal() {
    open(ConfirmationModal, {
      title: t('modals.clearInterrupted.title'),
      description: t('modals.clearInterrupted.description', {
        count: interruptedCount
      }),
      confirmationButton: {
        children: 'buttons.clearInterrupted',
        icon: 'tabler:trash',
        namespace: NAMESPACE,
        tProps: { count: interruptedCount },
        dangerous: true
      },
      onConfirm: handleClear
    })
  }

  return (
    <LogBookContext
      value={{
        status,
        game,
        market,
        special,
        country,
        search,
        stats,
        countries,
        count,
        isFiltered,
        jobsQuery,
        interruptedCount,
        setPage,
        setStatus,
        setGame,
        setMarket,
        setSpecial,
        setCountry,
        setSearch,
        openClearInterruptedModal
      }}
    >
      {children}
    </LogBookContext>
  )
}

export function useLogBook() {
  const context = useContext(LogBookContext)

  if (!context) {
    throw new Error('useLogBook must be used within a LogBookProvider')
  }

  return context
}
