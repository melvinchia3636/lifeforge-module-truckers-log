import { and, asc, eq, isNotNull, sql } from 'drizzle-orm'
import { createSelectSchema } from 'drizzle-orm/zod'
import z from 'zod'

import forge from '../forge'
import { ets2RecordEvents, ets2RecordSamples } from '../schema.drizzle'

const eventDto = createSelectSchema(ets2RecordEvents)

export const list = forge
  .query({
    description: 'List recorded game events with optional filters.',
    input: {
      query: z.object({
        jobId: z.string().optional(),
        kind: z
          .enum(['fine', 'refuel', 'tollgate', 'ferry', 'train'])
          .optional()
      })
    },
    output: {
      OK: z.array(eventDto)
    }
  })
  .callback(async ({ db, query, response }) => {
    const filters = [
      ...(query.jobId ? [eq(ets2RecordEvents.job_id, query.jobId)] : []),
      ...(query.kind ? [eq(ets2RecordEvents.kind, query.kind)] : [])
    ]

    const rows = await db
      .select()
      .from(ets2RecordEvents)
      .where(filters.length > 0 ? and(...filters) : undefined)
      .orderBy(asc(ets2RecordEvents.created))

    // Events recorded before coordinates were stored fall back to the closest
    // sample's position, when raw samples are still available.
    const events = await Promise.all(
      rows.map(async event => {
        if (event.x !== null && event.z !== null) return event

        if (!event.job_id || event.game_min <= 0) return event

        const [nearest] = await db
          .select({ x: ets2RecordSamples.x, z: ets2RecordSamples.z })
          .from(ets2RecordSamples)
          .where(
            and(
              eq(ets2RecordSamples.job_id, event.job_id),
              isNotNull(ets2RecordSamples.game_min)
            )
          )
          .orderBy(sql`abs(${ets2RecordSamples.game_min} - ${event.game_min})`)
          .limit(1)

        return nearest ? { ...event, x: nearest.x, z: nearest.z } : event
      })
    )

    return response.ok(events)
  })
