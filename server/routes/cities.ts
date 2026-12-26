import { inArray } from 'drizzle-orm'
import z from 'zod'

import { ETS2_CITIES } from '../constants/ets2Cities'
import forge from '../forge'
import { ets2RecordJobs } from '../schema.drizzle'

export const list = forge
  .query({
    description: 'List all ETS2 cities.',
    output: {
      OK: z.object({
        cities: z.array(
          z.object({
            token: z.string(),
            name: z.string(),
            countryCode: z.string()
          })
        )
      })
    }
  })
  .callback(async ({ response }) =>
    response.ok({
      cities: ETS2_CITIES
    })
  )

export const visited = forge
  .query({
    description:
      'List ETS2 city tokens that appeared in recorded jobs as an origin or destination.',
    output: {
      OK: z.object({
        visited: z.array(z.string())
      })
    }
  })
  .callback(async ({ db, response }) => {
    const rows = await db
      .select({
        src: ets2RecordJobs.city_src_id,
        dst: ets2RecordJobs.city_dst_id
      })
      .from(ets2RecordJobs)
      .where(inArray(ets2RecordJobs.game, ['ets2', 'unknown']))

    const visited = new Set<string>()

    for (const row of rows) {
      for (const id of [row.src, row.dst]) {
        const token = id.split('.')[0]

        if (token) visited.add(token)
      }
    }

    return response.ok({
      visited: [...visited].sort()
    })
  })
