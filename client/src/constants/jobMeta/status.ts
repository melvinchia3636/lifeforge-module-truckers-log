export const JOB_STATUS_META = {
  active: {
    color: 'oklch(0.62 0.15 250)',
    icon: 'tabler:truck-delivery'
  },
  delivered: {
    color: 'oklch(0.65 0.16 150)',
    icon: 'tabler:circle-check'
  },
  cancelled: {
    color: 'oklch(0.6 0.2 25)',
    icon: 'tabler:circle-x'
  },
  interrupted: {
    color: 'oklch(0.6 0.03 260)',
    icon: 'tabler:alert-triangle'
  }
} as const

export type JobStatus = keyof typeof JOB_STATUS_META

export const JOB_STATUSES = Object.keys(JOB_STATUS_META) as JobStatus[]

export const STATUS_COLORS: Record<string, string> = Object.fromEntries(
  Object.entries(JOB_STATUS_META).map(([status, { color }]) => [status, color])
)

export const STATUS_ICONS: Record<string, string> = Object.fromEntries(
  Object.entries(JOB_STATUS_META).map(([status, { icon }]) => [status, icon])
)
