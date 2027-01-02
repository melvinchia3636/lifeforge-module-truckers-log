import { zstdCompressSync, zstdDecompressSync } from 'node:zlib'

import type { FileStorage } from '@lifeforge/file-storage'

const MAGIC = 'TLSA'
const HEADER_SIZE = 24

export interface SampleArchiveRow {
  t_ms: number
  game_min: number
  speed_kmh: number
  rpm: number
  gear: number
  throttle: number
  brake: number
  steer: number
  clutch: number
  fuel_l: number
  adblue_l: number
  odometer_km: number
  cargo_damage: number
  x: number
  y: number
  z: number
  heading_deg: number
  cruise_control: boolean
  engine_on: boolean
  park_brake: boolean
}

export interface EncodedSampleArchive {
  payload: Buffer
}

interface ArchiveLayout {
  totalBytes: number
  offsets: {
    tRel: number
    gameMin: number
    speed: number
    rpm: number
    gear: number
    throttle: number
    brake: number
    steer: number
    clutch: number
    fuel: number
    adblue: number
    odometer: number
    cargoDamage: number
    x: number
    y: number
    z: number
    heading: number
    flags: number
  }
}

function getLayout(sampleCount: number): ArchiveLayout {
  let offset = HEADER_SIZE

  const place = (bytesPerSample: number, align: number) => {
    offset = Math.ceil(offset / align) * align

    const start = offset

    offset += bytesPerSample * sampleCount

    return start
  }

  const offsets = {
    tRel: place(4, 4),
    gameMin: place(4, 4),
    speed: place(4, 4),
    rpm: place(4, 4),
    gear: place(1, 1),
    throttle: place(4, 4),
    brake: place(4, 4),
    steer: place(4, 4),
    clutch: place(4, 4),
    fuel: place(4, 4),
    adblue: place(4, 4),
    odometer: place(8, 8),
    cargoDamage: place(4, 4),
    x: place(4, 4),
    y: place(4, 4),
    z: place(4, 4),
    heading: place(4, 4),
    flags: place(1, 1)
  }

  return { totalBytes: offset, offsets }
}

function setColumn<T>(
  buffer: ArrayBuffer,
  offset: number,
  sampleCount: number,
  Ctor: {
    new (buffer: ArrayBuffer, byteOffset: number, length: number): T
  }
): T {
  return new Ctor(buffer, offset, sampleCount)
}

export function encodeSampleArchive(
  rows: SampleArchiveRow[]
): EncodedSampleArchive | null {
  if (rows.length === 0) return null

  let startMs = Infinity
  let endMs = -Infinity

  for (const row of rows) {
    if (row.t_ms < startMs) startMs = row.t_ms
    if (row.t_ms > endMs) endMs = row.t_ms
  }

  if (endMs - startMs > 0xffff_ffff) {
    throw new Error('Sample segment is too long to archive')
  }

  const count = rows.length
  const layout = getLayout(count)
  const buffer = new ArrayBuffer(layout.totalBytes)
  const bytes = new Uint8Array(buffer)
  const view = new DataView(buffer)

  for (let i = 0; i < MAGIC.length; i++) {
    view.setUint8(i, MAGIC.charCodeAt(i))
  }

  view.setUint8(4, 1)
  view.setUint32(8, count, true)
  view.setFloat64(16, startMs, true)

  const tRel = setColumn(buffer, layout.offsets.tRel, count, Uint32Array)
  const gameMin = setColumn(buffer, layout.offsets.gameMin, count, Float32Array)
  const speed = setColumn(buffer, layout.offsets.speed, count, Float32Array)
  const rpm = setColumn(buffer, layout.offsets.rpm, count, Float32Array)
  const gear = setColumn(buffer, layout.offsets.gear, count, Int8Array)
  const throttle = setColumn(
    buffer,
    layout.offsets.throttle,
    count,
    Float32Array
  )
  const brake = setColumn(buffer, layout.offsets.brake, count, Float32Array)
  const steer = setColumn(buffer, layout.offsets.steer, count, Float32Array)
  const clutch = setColumn(buffer, layout.offsets.clutch, count, Float32Array)
  const fuel = setColumn(buffer, layout.offsets.fuel, count, Float32Array)
  const adblue = setColumn(buffer, layout.offsets.adblue, count, Float32Array)
  const odometer = setColumn(
    buffer,
    layout.offsets.odometer,
    count,
    Float64Array
  )
  const cargoDamage = setColumn(
    buffer,
    layout.offsets.cargoDamage,
    count,
    Float32Array
  )
  const xCol = setColumn(buffer, layout.offsets.x, count, Float32Array)
  const yCol = setColumn(buffer, layout.offsets.y, count, Float32Array)
  const zCol = setColumn(buffer, layout.offsets.z, count, Float32Array)
  const heading = setColumn(buffer, layout.offsets.heading, count, Float32Array)
  const flags = setColumn(buffer, layout.offsets.flags, count, Uint8Array)

  for (let i = 0; i < count; i++) {
    const row = rows[i]!

    tRel[i] = row.t_ms - startMs
    gameMin[i] = row.game_min
    speed[i] = row.speed_kmh
    rpm[i] = row.rpm
    gear[i] = row.gear
    throttle[i] = row.throttle
    brake[i] = row.brake
    steer[i] = row.steer
    clutch[i] = row.clutch
    fuel[i] = row.fuel_l
    adblue[i] = row.adblue_l
    odometer[i] = row.odometer_km
    cargoDamage[i] = row.cargo_damage
    xCol[i] = row.x
    yCol[i] = row.y
    zCol[i] = row.z
    heading[i] = row.heading_deg
    flags[i] =
      (row.cruise_control ? 1 : 0) |
      (row.engine_on ? 2 : 0) |
      (row.park_brake ? 4 : 0)
  }

  const payload = Buffer.from(zstdCompressSync(Buffer.from(bytes)))

  return { payload }
}

export async function loadSampleArchive(
  storage: FileStorage,
  key: string
): Promise<SampleArchiveRow[] | null> {
  const file = await storage.get(key)

  if (!file) return null

  const chunks: Buffer[] = []

  for await (const chunk of file.stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }

  return decodeSampleArchive(Buffer.concat(chunks))
}

export function decodeSampleArchive(payload: Buffer): SampleArchiveRow[] {
  const raw = zstdDecompressSync(payload)
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength)

  let magic = ''

  for (let i = 0; i < 4; i++) {
    magic += String.fromCharCode(view.getUint8(i))
  }

  if (magic !== MAGIC) {
    throw new Error('Invalid sample archive header')
  }

  const count = view.getUint32(8, true)
  const startMs = view.getFloat64(16, true)
  const layout = getLayout(count)
  const offsets = layout.offsets
  const rows: SampleArchiveRow[] = []

  for (let i = 0; i < count; i++) {
    const flags = view.getUint8(offsets.flags + i)

    rows.push({
      t_ms: startMs + view.getUint32(offsets.tRel + i * 4, true),
      game_min: view.getFloat32(offsets.gameMin + i * 4, true),
      speed_kmh: view.getFloat32(offsets.speed + i * 4, true),
      rpm: view.getFloat32(offsets.rpm + i * 4, true),
      gear: view.getInt8(offsets.gear + i),
      throttle: view.getFloat32(offsets.throttle + i * 4, true),
      brake: view.getFloat32(offsets.brake + i * 4, true),
      steer: view.getFloat32(offsets.steer + i * 4, true),
      clutch: view.getFloat32(offsets.clutch + i * 4, true),
      fuel_l: view.getFloat32(offsets.fuel + i * 4, true),
      adblue_l: view.getFloat32(offsets.adblue + i * 4, true),
      odometer_km: view.getFloat64(offsets.odometer + i * 8, true),
      cargo_damage: view.getFloat32(offsets.cargoDamage + i * 4, true),
      x: view.getFloat32(offsets.x + i * 4, true),
      y: view.getFloat32(offsets.y + i * 4, true),
      z: view.getFloat32(offsets.z + i * 4, true),
      heading_deg: view.getFloat32(offsets.heading + i * 4, true),
      cruise_control: (flags & 1) !== 0,
      engine_on: (flags & 2) !== 0,
      park_brake: (flags & 4) !== 0
    })
  }

  return rows
}
