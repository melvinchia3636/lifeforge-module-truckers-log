import { useModuleTranslation } from '@lifeforge/localization'
import { TagsFilter, usePersonalization } from '@lifeforge/ui'

import {
  GAME_ICONS,
  JOB_GAMES,
  JOB_MARKETS,
  JOB_STATUSES,
  MARKET_STRIP_COLORS,
  marketIcon,
  SPECIAL_TRANSPORT_FILTERS,
  SPECIAL_TRANSPORT_META,
  STATUS_COLORS,
  STATUS_ICONS
} from '@/constants/jobMeta'
import { getRegionName } from '@/pages/Cities/utils/regionName'

import { useLogBook } from '../../../contexts/LogBookContext'

function FilterTags() {
  const { t } = useModuleTranslation()
  const { language } = usePersonalization()

  const {
    status,
    game,
    market,
    special,
    country,
    countries,
    setStatus,
    setGame,
    setMarket,
    setSpecial,
    setCountry
  } = useLogBook()

  return (
    <TagsFilter
      availableFilters={{
        status: {
          data: JOB_STATUSES.map(value => ({
            id: value,
            icon: STATUS_ICONS[value],
            label: t(`jobs.status.${value}`),
            color: STATUS_COLORS[value]
          })),
          isColored: true
        },
        game: {
          data: JOB_GAMES.map(value => ({
            id: value,
            icon: GAME_ICONS[value],
            label: t(`jobs.game.${value}`)
          }))
        },
        market: {
          data: JOB_MARKETS.map(value => ({
            id: value,
            icon: marketIcon(value),
            label: t(`jobs.market.${value}`),
            color: MARKET_STRIP_COLORS[value]
          })),
          isColored: true
        },
        special: {
          data: SPECIAL_TRANSPORT_FILTERS.map(id => ({
            id,
            icon: SPECIAL_TRANSPORT_META[id].icon,
            label: t(SPECIAL_TRANSPORT_META[id].labelKey)
          }))
        },
        country: {
          data: countries.map(code => ({
            id: code,
            icon: `circle-flags:${code}`,
            label: getRegionName(code, language)
          }))
        }
      }}
      mt="sm"
      values={{
        status: status === 'all' ? null : status,
        game: game === 'all' ? null : game,
        market: market === 'all' ? null : market,
        special: special === 'all' ? null : special,
        country: country || null
      }}
      onChange={{
        status: value => setStatus(value ?? 'all'),
        game: value => setGame(value ?? 'all'),
        market: value => setMarket(value ?? 'all'),
        special: value => setSpecial(value ?? 'all'),
        country: value => setCountry(value ?? '')
      }}
    />
  )
}

export default FilterTags
