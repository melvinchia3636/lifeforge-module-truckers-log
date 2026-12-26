import { COLORS, type ColorValue } from '@lifeforge/ui'

export const JOB_MARKET_META = {
  quick_job: { color: 'amber-500', icon: 'tabler:bolt' },
  freight_market: { color: 'blue-500', icon: 'tabler:building-warehouse' },
  external_contracts: { color: 'purple-500', icon: 'tabler:world' }
} as const satisfies Record<string, { color: ColorValue; icon: string }>

export type JobMarket = keyof typeof JOB_MARKET_META

export const JOB_MARKETS = Object.keys(JOB_MARKET_META) as JobMarket[]

const MARKET_META_BY_KEY: Record<
  string,
  { readonly color: ColorValue; readonly icon: string }
> = JOB_MARKET_META

export const MARKET_STRIP_COLORS: Record<string, string> = Object.fromEntries(
  Object.entries(JOB_MARKET_META).map(([market, { color }]) => [
    market,
    COLORS[color]
  ])
)

export function marketColor(market: string): ColorValue {
  return MARKET_META_BY_KEY[market]?.color ?? 'custom-500'
}

export function marketIcon(market: string): string {
  return MARKET_META_BY_KEY[market]?.icon ?? 'tabler:briefcase'
}
