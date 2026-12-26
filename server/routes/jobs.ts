import {
  and,
  countDistinct,
  desc,
  eq,
  getTableColumns,
  gte,
  inArray,
  lte
} from 'drizzle-orm'
import { createSelectSchema } from 'drizzle-orm/zod'
import z from 'zod'

import forge from '../forge'
import {
  ets2RecordEvents,
  ets2RecordJobSummaries,
  ets2RecordJobs,
  ets2RecordSamples,
  ets2RecordScreenshots
} from '../schema.drizzle'
import {
  getJobSummary,
  summaryToView
} from '../utils/jobFinalization'
import { computeJobStats, publicJobStats } from '../utils/jobStats'
import {
  mergeAndFinalizeJob,
  mergeableCountsFor
} from '../utils/jobMerge'
import { buildRouteFeatureCollection } from '../utils/route'

const DEFAULT_PER_PAGE = 20

const jobStatsShape = {
  sample_count: z.number(),
  distance_km: z.number().nullable(),
  max_speed_kmh: z.number().nullable(),
  avg_speed_kmh: z.number().nullable(),
  fuel_used_l: z.number(),
  adblue_used_l: z.number(),
  idle_min: z.number(),
  mergeable_count: z.number()
}

const { sample_archive_key: _sampleArchiveKey, ...jobColumns } =
  getTableColumns(ets2RecordJobs)

void _sampleArchiveKey

const jobDto = createSelectSchema(ets2RecordJobs)
  .omit({ sample_archive_key: true, client_id: true })
  .extend(jobStatsShape)

const featureDto = z.object({
  type: z.literal('Feature'),
  properties: z.record(z.string(), z.unknown()),
  geometry: z.object({
    type: z.string(),
    coordinates: z.unknown()
  })
})

const routeDto = z.object({
  type: z.literal('FeatureCollection'),
  features: z.array(featureDto)
})

type SampleRow = typeof ets2RecordSamples.$inferSelect

function windowSamples(
  jobId: string,
  samplesByJob: Map<string, SampleRow[]>
): SampleRow[] {
  return samplesByJob.get(jobId) ?? []
}

export const list = forge
  .query({
    description: 'List recorded jobs with optional filters.',
    input: {
      query: z.object({
        game: z.enum(['ets2', 'ats', 'unknown']).optional(),
        status: z
          .enum(['active', 'delivered', 'cancelled', 'interrupted'])
          .optional(),
        from: z.string().optional(),
        to: z.string().optional(),
        page: z.string().optional(),
        perPage: z.string().optional()
      })
    },
    output: {
      OK: z.object({
        items: z.array(jobDto),
        page: z.number(),
        perPage: z.number(),
        totalItems: z.number(),
        totalPages: z.number()
      })
    }
  })
  .callback(async ({ db, query, response }) => {
    const filters = [
      ...(query.game ? [eq(ets2RecordJobs.game, query.game)] : []),
      ...(query.status ? [eq(ets2RecordJobs.status, query.status)] : []),
      ...(query.from
        ? [gte(ets2RecordJobs.started_at, new Date(query.from))]
        : []),
      ...(query.to ? [lte(ets2RecordJobs.started_at, new Date(query.to))] : [])
    ]

    const where = filters.length > 0 ? and(...filters) : undefined

    const parsedPage = parseInt(query.page ?? '1', 10) || 1

    const parsedPerPage =
      parseInt(query.perPage ?? String(DEFAULT_PER_PAGE), 10) ||
      DEFAULT_PER_PAGE

    const [countRow] = await db
      .select({ value: countDistinct(ets2RecordJobs.id) })
      .from(ets2RecordJobs)
      .where(where)

    const totalItems = Number(countRow?.value ?? 0)

    const totalPages = Math.max(1, Math.ceil(totalItems / parsedPerPage))

    const rows = await db
      .select(jobColumns)
      .from(ets2RecordJobs)
      .where(where)
      .orderBy(desc(ets2RecordJobs.started_at))
      .limit(parsedPerPage)
      .offset((parsedPage - 1) * parsedPerPage)

    const summaries =
      rows.length > 0
        ? await db
            .select()
            .from(ets2RecordJobSummaries)
            .where(
              inArray(
                ets2RecordJobSummaries.job_id,
                rows.map(row => row.id)
              )
            )
        : []

    const summaryByJob = new Map(
      summaries.map(summary => [summary.job_id, summary])
    )

    const sampleJobIds = rows
      .filter(row => !summaryByJob.has(row.id))
      .map(row => row.id)

    const sampleRows =
      sampleJobIds.length > 0
        ? await db
            .select()
            .from(ets2RecordSamples)
            .where(inArray(ets2RecordSamples.job_id, sampleJobIds))
            .orderBy(ets2RecordSamples.t_ms)
        : []

    const samplesByJob = new Map<string, SampleRow[]>()

    for (const sample of sampleRows) {
      const bucket = samplesByJob.get(sample.job_id) ?? []

      bucket.push(sample)

      samplesByJob.set(sample.job_id, bucket)
    }

    const mergeableCounts = await mergeableCountsFor(db, rows)

    return response.ok({
      items: rows.map(job => {
        const summary = summaryByJob.get(job.id)
        const stats = summary
          ? summaryToView(summary).stats
          : computeJobStats(windowSamples(job.id, samplesByJob))

        return {
          ...job,
          ...publicJobStats(stats),
          mergeable_count: mergeableCounts.get(job.id) ?? 0
        }
      }),
      page: parsedPage,
      perPage: parsedPerPage,
      totalItems,
      totalPages
    })
  })

export const get = forge
  .query({
    description: 'Get a single recorded job by id.',
    input: {
      query: z.object({
        id: forge.existsIn(z.string(), ets2RecordJobs)
      })
    },
    output: {
      OK: jobDto
    }
  })
  .callback(async ({ db, query: { id }, response }) => {
    const [job] = await db
      .select(jobColumns)
      .from(ets2RecordJobs)
      .where(eq(ets2RecordJobs.id, id))
      .limit(1)

    if (!job) {
      return response.notFound()
    }

    const summary = await getJobSummary(db, job.id)

    const mergeableCounts = await mergeableCountsFor(db, [job])

    if (summary) {
      return response.ok({
        ...job,
        ...publicJobStats(summaryToView(summary).stats),
        mergeable_count: mergeableCounts.get(job.id) ?? 0
      })
    }

    const window = await db
      .select()
      .from(ets2RecordSamples)
      .where(eq(ets2RecordSamples.job_id, job.id))
      .orderBy(ets2RecordSamples.t_ms)

    return response.ok({
      ...job,
      ...publicJobStats(computeJobStats(window)),
      mergeable_count: mergeableCounts.get(job.id) ?? 0
    })
  })

export const route = forge
  .query({
    description: 'Get the recorded route of a job as GeoJSON.',
    input: {
      query: z.object({
        jobId: forge.existsIn(z.string(), ets2RecordJobs)
      })
    },
    output: {
      OK: routeDto
    }
  })
  .callback(async ({ db, query: { jobId }, response }) => {
    const summary = await getJobSummary(db, jobId)

    if (summary) {
      return response.ok(summary.route)
    }

    const rows = await db
      .select({
        x: ets2RecordSamples.x,
        z: ets2RecordSamples.z,
        t_ms: ets2RecordSamples.t_ms,
        game_min: ets2RecordSamples.game_min
      })
      .from(ets2RecordSamples)
      .where(eq(ets2RecordSamples.job_id, jobId))
      .orderBy(ets2RecordSamples.t_ms)

    const ferryEvents = await db
      .select({ game_min: ets2RecordEvents.game_min })
      .from(ets2RecordEvents)
      .where(
        and(
          eq(ets2RecordEvents.job_id, jobId),
          inArray(ets2RecordEvents.kind, ['ferry', 'train'])
        )
      )

    return response.ok(
      buildRouteFeatureCollection(
        rows,
        ferryEvents.map(event => event.game_min)
      )
    )
  })

export const merge = forge
  .mutation({
    description:
      'Merge a delivered job with its consecutive interrupted predecessors.',
    input: {
      body: z.object({
        id: forge.existsIn(z.string(), ets2RecordJobs)
      })
    },
    output: {
      OK: z.object({
        merged: z.number()
      })
    }
  })
  .callback(async ({ db, core, body: { id }, response }) => {
    const [job] = await db
      .select(jobColumns)
      .from(ets2RecordJobs)
      .where(eq(ets2RecordJobs.id, id))
      .limit(1)

    if (!job) {
      return response.notFound()
    }

    if (job.status !== 'delivered') {
      return response.badRequest('Only delivered jobs can be merged into')
    }

    const merged = await mergeAndFinalizeJob(db, job, core.storage)

    return response.ok({ merged })
  })

export const clearInterrupted = forge
  .mutation({
    description:
      'Delete all interrupted jobs, keeping screenshots and only unlinking them.',
    output: {
      OK: z.object({
        cleared: z.number()
      })
    }
  })
  .callback(async ({ db, response }) => {
    const rows = await db
      .select({ id: ets2RecordJobs.id })
      .from(ets2RecordJobs)
      .where(eq(ets2RecordJobs.status, 'interrupted'))

    if (rows.length === 0) {
      return response.ok({ cleared: 0 })
    }

    const ids = rows.map(row => row.id)

    await db.transaction(async tx => {
      await tx
        .delete(ets2RecordSamples)
        .where(inArray(ets2RecordSamples.job_id, ids))

      await tx
        .update(ets2RecordScreenshots)
        .set({ job_id: null })
        .where(inArray(ets2RecordScreenshots.job_id, ids))

      await tx
        .update(ets2RecordEvents)
        .set({ job_id: null })
        .where(inArray(ets2RecordEvents.job_id, ids))

      await tx.delete(ets2RecordJobs).where(inArray(ets2RecordJobs.id, ids))
    })

    return response.ok({ cleared: ids.length })
  })
