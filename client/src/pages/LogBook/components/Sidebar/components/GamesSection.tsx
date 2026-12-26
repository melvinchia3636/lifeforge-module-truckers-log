import { useModuleTranslation } from '@lifeforge/localization'
import { SidebarItem, SidebarTitle } from '@lifeforge/ui'

import { GAME_ICONS, JOB_GAMES } from '@/constants/jobMeta'

import { useLogBook } from '../../../contexts/LogBookContext'

function GamesSection() {
  const { t } = useModuleTranslation()
  const { game, stats, setGame } = useLogBook()

  return (
    <>
      <SidebarTitle label="games" />
      <SidebarItem
        active={game === 'all'}
        icon="tabler:device-gamepad-2"
        label={t('jobs.filters.allGames')}
        namespace={false}
        number={stats?.total}
        onClick={() => setGame('all')}
      />
      {JOB_GAMES.map(value => (
        <SidebarItem
          key={value}
          active={game === value}
          icon={GAME_ICONS[value]}
          label={t(`jobs.game.${value}`)}
          namespace={false}
          number={stats?.byGame[value]}
          onClick={() => setGame(value)}
        />
      ))}
    </>
  )
}

export default GamesSection
