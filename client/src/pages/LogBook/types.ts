import type {
  JobGame,
  JobMarket,
  JobStatus,
  SpecialTransportFilter
} from '@/constants/jobMeta'

export type StatusFilter = 'all' | JobStatus

export type GameFilter = 'all' | JobGame

export type MarketFilter = 'all' | JobMarket

export type SpecialFilter = 'all' | SpecialTransportFilter

export interface JobStats {
  total: number
  byStatus: {
    active: number
    delivered: number
    cancelled: number
    interrupted: number
  }
  byGame: {
    ets2: number
    ats: number
    unknown: number
  }
  byMarket: {
    quick_job: number
    freight_market: number
    external_contracts: number
  }
  bySpecial: {
    special: number
    regular: number
  }
  byCountry: Record<string, number>
}
