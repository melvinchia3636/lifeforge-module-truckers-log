export const JOB_GAME_META = {
  ets2: { icon: 'circle-flags:eu' },
  ats: { icon: 'circle-flags:us' },
  unknown: { icon: 'tabler:world' }
} as const

export type JobGame = keyof typeof JOB_GAME_META

export const JOB_GAMES = Object.keys(JOB_GAME_META) as JobGame[]

export const GAME_ICONS: Record<JobGame, string> = Object.fromEntries(
  Object.entries(JOB_GAME_META).map(([game, { icon }]) => [game, icon])
) as Record<JobGame, string>
