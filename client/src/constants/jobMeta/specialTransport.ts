export const SPECIAL_TRANSPORT_META = {
  special: {
    icon: 'tabler:alert-triangle',
    labelKey: 'jobs.filters.specialTransport'
  },
  regular: {
    icon: 'tabler:truck',
    labelKey: 'jobs.filters.regularJobs'
  }
} as const

export type SpecialTransportFilter = keyof typeof SPECIAL_TRANSPORT_META

export const SPECIAL_TRANSPORT_FILTERS = Object.keys(
  SPECIAL_TRANSPORT_META
) as SpecialTransportFilter[]
