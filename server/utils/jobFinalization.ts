import { and, asc, eq, inArray, isNull, or } from 'drizzle-orm'

import type { FileStorage } from '@lifeforge/file-storage'

import {
  ets2RecordEvents,
  ets2RecordJobSummaries,
  ets2RecordJobs,
  ets2RecordSamples
} from '../schema.drizzle'
import {
  type JobStatsSnapshot,
  combineJobStats,
  computeJobStats,
  emptyJobStats
} from './jobStats'
import type { ModuleDb } from './processIngest'
import {
  type RouteFeatureCollection,
  buildRouteFeatureCollection,
  combineRoutes,
  emptyRoute
} from './route'
import { encodeSampleArchive, loadSampleArchive } from './sampleArchive'

export type JobRecord = Omit<
  typeof ets2RecordJobs.$inferSelect,
  'sample_archive_key'
> & {
  sample_archive_key?: string | null
}

type SummaryRow = typeof ets2RecordJobSummaries.$inferSelect

export interface JobSummaryView {
  stats: JobStatsSnapshot
  route: RouteFeatureCollection
}

export function summaryToView(summary: SummaryRow): JobSummaryView {
  return {
    stats: {
      sample_count: summary.sample_count,
      distance_km: summary.distance_km,
      max_speed_kmh: summary.max_speed_kmh,
      avg_speed_kmh: summary.avg_speed_kmh,
      fuel_used_l: summary.fuel_used_l,
      adblue_used_l: summary.adblue_used_l,
      idle_min: summary.idle_min,
      speed_sum_kmh: summary.speed_sum_kmh,
      speed_sample_count: summary.speed_sample_count
    },
    route: summary.route
  }
}

export function combineSummaryViews(
  views: (JobSummaryView | null | undefined)[]
): JobSummaryView {
  const valid = views.filter((view): view is JobSummaryView => Boolean(view))

  if (valid.length === 0) {
    return { stats: emptyJobStats(), route: emptyRoute() }
  }

  const stats = valid.reduce(
    (acc, view) => combineJobStats(acc, view.stats),
    emptyJobStats()
  )

  return {
    stats,
    route: combineRoutes(valid.map(view => view.route))
  }
}

export async function getJobSummary(
  db: ModuleDb,
  jobId: string
): Promise<SummaryRow | undefined> {
  const [summary] = await db
    .select()
    .from(ets2RecordJobSummaries)
    .where(eq(ets2RecordJobSummaries.job_id, jobId))
    .limit(1)

  return summary
}

export async function upsertJobSummary(
  db: ModuleDb,
  jobId: string,
  view: JobSummaryView
): Promise<void> {
  const fields = {
    sample_count: view.stats.sample_count,
    distance_km: view.stats.distance_km,
    max_speed_kmh: view.stats.max_speed_kmh,
    avg_speed_kmh: view.stats.avg_speed_kmh,
    speed_sum_kmh: view.stats.speed_sum_kmh,
    speed_sample_count: view.stats.speed_sample_count,
    fuel_used_l: view.stats.fuel_used_l,
    adblue_used_l: view.stats.adblue_used_l,
    idle_min: view.stats.idle_min,
    route: view.route
  }

  await db
    .insert(ets2RecordJobSummaries)
    .values({
      job_id: jobId,
      ...fields
    })
    .onConflictDoUpdate({
      target: ets2RecordJobSummaries.job_id,
      set: fields
    })
}

export async function fetchJobSamples(
  db: ModuleDb,
  job: JobRecord
): Promise<(typeof ets2RecordSamples.$inferSelect)[]> {
  return db
    .select()
    .from(ets2RecordSamples)
    .where(eq(ets2RecordSamples.job_id, job.id))
    .orderBy(asc(ets2RecordSamples.t_ms))
}

async function updateNearestEventCoordinates(
  db: ModuleDb,
  events: { id: string; game_min: number }[],
  samples: { game_min: number; x: number; z: number }[]
): Promise<void> {
  if (samples.length === 0) return

  for (const event of events) {
    if (event.game_min <= 0) continue

    let nearest = samples[0]
    let nearestDelta = Infinity

    for (const sample of samples) {
      const delta = Math.abs(sample.game_min - event.game_min)

      if (delta < nearestDelta) {
        nearest = sample
        nearestDelta = delta
      }
    }

    if (!nearest || nearestDelta === Infinity) continue

    await db
      .update(ets2RecordEvents)
      .set({ x: nearest.x, z: nearest.z })
      .where(eq(ets2RecordEvents.id, event.id))
  }
}

async function populateEventCoordinates(
  db: ModuleDb,
  job: JobRecord,
  samples: { game_min: number; x: number; z: number }[]
): Promise<void> {
  if (samples.length === 0) return

  const events = await db
    .select({
      id: ets2RecordEvents.id,
      game_min: ets2RecordEvents.game_min
    })
    .from(ets2RecordEvents)
    .where(
      and(
        eq(ets2RecordEvents.job_id, job.id),
        or(isNull(ets2RecordEvents.x), isNull(ets2RecordEvents.z))
      )
    )

  await updateNearestEventCoordinates(db, events, samples)
}

export async function finalizeJob(
  db: ModuleDb,
  job: JobRecord,
  storage: FileStorage
): Promise<JobSummaryView | null> {
  if (job.status === 'active' || job.status === 'interrupted') return null

  const samples = await fetchJobSamples(db, job)

  await populateEventCoordinates(db, job, samples)

  const existing = await getJobSummary(db, job.id)

  // Re-finalizing a job (e.g. after merging in interrupted predecessors) only
  // fetches the newly attached samples. Keep previously archived samples so the
  // new archive still represents the complete route.
  const previousSamples = job.sample_archive_key
    ? await loadSampleArchive(storage, job.sample_archive_key).catch(() => null)
    : null

  const archiveSamples = previousSamples
    ? [...previousSamples, ...samples].sort((a, b) => a.t_ms - b.t_ms)
    : samples

  const rawStats = computeJobStats(samples)

  const ferryEvents = await db
    .select({ game_min: ets2RecordEvents.game_min })
    .from(ets2RecordEvents)
    .where(
      and(
        eq(ets2RecordEvents.job_id, job.id),
        inArray(ets2RecordEvents.kind, ['ferry', 'train'])
      )
    )

  const rawView: JobSummaryView = {
    stats: rawStats,
    route: buildRouteFeatureCollection(
      samples,
      ferryEvents.map(event => event.game_min)
    )
  }

  const combined = combineSummaryViews([
    existing ? summaryToView(existing) : null,
    rawView
  ])

  let uploadedKey: string | null = null

  try {
    if (archiveSamples.length > 0) {
      const archive = encodeSampleArchive(archiveSamples)

      if (archive) {
        const ref = await storage.save({
          file: {
            buffer: archive.payload,
            originalName: `${job.id}.tlsa`,
            mimeType: 'application/octet-stream'
          }
        })

        if (!ref) {
          throw new Error('Failed to store job sample archive')
        }

        uploadedKey = ref.key

        await db
          .update(ets2RecordJobs)
          .set({ sample_archive_key: uploadedKey, updated: new Date() })
          .where(eq(ets2RecordJobs.id, job.id))
      }
    }

    await upsertJobSummary(db, job.id, combined)

    await db
      .delete(ets2RecordSamples)
      .where(eq(ets2RecordSamples.job_id, job.id))

    if (
      uploadedKey &&
      job.sample_archive_key &&
      job.sample_archive_key !== uploadedKey
    ) {
      await storage.delete(job.sample_archive_key).catch(() => {})
    }
  } catch (error) {
    if (uploadedKey) {
      await storage.delete(uploadedKey).catch(() => {})
    }

    throw error
  }

  return combined
}
