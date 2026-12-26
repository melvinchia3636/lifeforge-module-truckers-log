import { eq } from 'drizzle-orm'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'

import type { BuiltModuleSchema } from '@lifeforge/drizzle'
import type { FileStorage } from '@lifeforge/file-storage'

import * as schema from '../schema.drizzle'
import {
  ets2RecordEvents,
  ets2RecordJobs,
  ets2RecordSamples
} from '../schema.drizzle'
import { finalizeJob } from './jobFinalization'
import { mergeJobInTransaction } from './jobMerge'
import type { IngestMessage } from './schemas'

export type ModuleDb = PostgresJsDatabase<BuiltModuleSchema<typeof schema>>

/** Age after which an idle active job is considered interrupted. */
const STALE_MS = Number(process.env.ETS2_RECORD_STALE_MS ?? 10 * 60 * 1000)

export interface ProcessIngestInput {
  clientId: string
  messages: IngestMessage[]
}

/**
 * Applies a batch of telemetry messages for a client, deriving the active
 * job from the database so the endpoint stays stateless.
 */
export async function processIngest(
  db: ModuleDb,
  { clientId, messages }: ProcessIngestInput,
  storage: FileStorage
): Promise<number> {
  await db.transaction(async tx => {
    const txDb = tx as unknown as ModuleDb
    const cutoff = Date.now() - STALE_MS

    const activeJobs = await tx.query.jobs.findMany({
      where: { client_id: clientId, status: 'active' }
    })

    for (const stale of activeJobs) {
      const latest = await tx.query.samples.findFirst({
        where: { job_id: stale.id },
        orderBy: { t_ms: 'desc' }
      })

      const lastT = latest?.t_ms ?? stale.started_at.getTime()

      if (lastT < cutoff) {
        await tx
          .update(ets2RecordJobs)
          .set({
            status: 'interrupted',
            finished_at: new Date(),
            updated: new Date()
          })
          .where(eq(ets2RecordJobs.id, stale.id))
      }
    }

    let job =
      (await tx.query.jobs.findFirst({
        where: { client_id: clientId, status: 'active' },
        orderBy: { started_at: 'desc' }
      })) ?? null

    let lastFrameT: number | null = null
    let lastPos: { x: number; z: number } | null = null

    for (const msg of messages) {
      if (msg.type === 'connected') {
        continue
      }

      if (msg.type === 'disconnected') {
        if (job) {
          await tx
            .update(ets2RecordJobs)
            .set({
              status: 'interrupted',
              finished_at: new Date(),
              updated: new Date()
            })
            .where(eq(ets2RecordJobs.id, job.id))
          job = null
        }

        continue
      }

      if (msg.type === 'frame') {
        const {
          game,
          truck_id,
          truck_name,
          truck_brand,
          truck_plate,
          ...sample
        } = msg.frame

        lastFrameT = sample.t_ms

        if (typeof sample.x === 'number' && typeof sample.z === 'number') {
          lastPos = { x: sample.x, z: sample.z }
        }

        if (!job) continue

        const jobGame = job.game === 'unknown' ? (game ?? 'unknown') : job.game
        const jobTruck = {
          truck_id: truck_id ?? job.truck_id,
          truck_name: truck_name ?? job.truck_name,
          truck_brand: truck_brand ?? job.truck_brand,
          truck_plate: truck_plate ?? job.truck_plate
        }

        const truckChanged =
          jobGame !== job.game ||
          jobTruck.truck_id !== job.truck_id ||
          jobTruck.truck_name !== job.truck_name ||
          jobTruck.truck_brand !== job.truck_brand ||
          jobTruck.truck_plate !== job.truck_plate

        if (truckChanged) {
          await tx
            .update(ets2RecordJobs)
            .set({ game: jobGame, ...jobTruck, updated: new Date() })
            .where(eq(ets2RecordJobs.id, job.id))

          job = { ...job, game: jobGame, ...jobTruck }
        }

        await tx
          .insert(ets2RecordSamples)
          .values({ job_id: job.id, ...sample })

        continue
      }

      if (msg.type === 'job-started') {
        if (job) {
          await tx
            .update(ets2RecordJobs)
            .set({
              status: 'interrupted',
              finished_at: new Date(),
              updated: new Date()
            })
            .where(eq(ets2RecordJobs.id, job.id))
        }

        const jobRows = await tx
          .insert(ets2RecordJobs)
          .values({
            client_id: clientId,
            status: 'active',
            started_at: new Date(lastFrameT ?? Date.now()),
            ...msg.job
          })
          .returning()

        const createdJob = jobRows[0]

        if (!createdJob) {
          throw new Error('Failed to create job')
        }

        job = createdJob

        continue
      }

      if (msg.type === 'job-delivered') {
        if (!job) continue

        const [deliveredJob] = await tx
          .update(ets2RecordJobs)
          .set({
            ...msg.job,
            status: 'delivered',
            finished_at: new Date(),
            updated: new Date()
          })
          .where(eq(ets2RecordJobs.id, job.id))
          .returning()

        if (deliveredJob) {
          await mergeJobInTransaction(txDb, deliveredJob)

          const [mergedJob] = await tx
            .select()
            .from(ets2RecordJobs)
            .where(eq(ets2RecordJobs.id, deliveredJob.id))
            .limit(1)

          if (mergedJob) {
            await finalizeJob(txDb, mergedJob, storage)
          }
        }

        job = null

        continue
      }

      if (msg.type === 'job-cancelled') {
        if (!job) continue

        const [cancelledJob] = await tx
          .update(ets2RecordJobs)
          .set({
            ...msg.job,
            status: 'cancelled',
            finished_at: new Date(),
            updated: new Date()
          })
          .where(eq(ets2RecordJobs.id, job.id))
          .returning()

        if (cancelledJob) {
          await finalizeJob(txDb, cancelledJob, storage)
        }

        job = null

        continue
      }

      if (!job) continue

      let eventPos = lastPos

      if (!eventPos) {
        const latest = await tx.query.samples.findFirst({
          where: { job_id: job.id },
          orderBy: { t_ms: 'desc' }
        })

        if (latest) {
          eventPos = { x: latest.x, z: latest.z }
        }
      }

      await tx.insert(ets2RecordEvents).values({
        job_id: job.id,
        x: eventPos?.x ?? null,
        z: eventPos?.z ?? null,
        ...msg.event
      })
    }
  })

  return messages.length
}
