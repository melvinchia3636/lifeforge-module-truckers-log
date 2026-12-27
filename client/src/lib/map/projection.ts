import proj4 from 'proj4'

type Position = [number, number]

const earthRadiusMeters = 6_370_997

const lengthOfDegree = (earthRadiusMeters * Math.PI) / 180

const atsDefData = {
  standardParalel1: 33,
  standardParalel2: 45,
  mapOrigin: [39, -96],
  mapFactor: [-0.00017706234, 0.000176689948]
} as const

const atsProjection = [
  '+proj=lcc',
  `+R=${earthRadiusMeters}`,
  `+lat_1=${atsDefData.standardParalel1}`,
  `+lat_2=${atsDefData.standardParalel2}`,
  `+lat_0=${atsDefData.mapOrigin[0]}`,
  `+lon_0=${atsDefData.mapOrigin[1]}`
].join(' ')

const fromWgs84ToAtsConverter = proj4(atsProjection)

const ets2DefData = {
  standardParalel1: 37,
  standardParalel2: 65,
  mapOrigin: [50, 15],
  mapOffset: [16660, 4150],
  mapFactor: [-0.000171570875, 0.0001729241463]
} as const

const ets2Projection = [
  '+proj=lcc',
  `+R=${earthRadiusMeters}`,
  `+lat_1=${ets2DefData.standardParalel1}`,
  `+lat_2=${ets2DefData.standardParalel2}`,
  `+lat_0=${ets2DefData.mapOrigin[0]}`,
  `+lon_0=${ets2DefData.mapOrigin[1]}`
].join(' ')

const fromWgs84ToEts2Converter = proj4(ets2Projection)

export function fromAtsCoordsToWgs84([x, y]: Position): Position {
  const lccCoords: Position = [
    x * atsDefData.mapFactor[1] * lengthOfDegree,
    y * atsDefData.mapFactor[0] * lengthOfDegree
  ]

  return fromWgs84ToAtsConverter.inverse(lccCoords)
}

export function fromWgs84ToEts2Coords([lon, lat]: Position): Position {
  const unscaled = fromWgs84ToEts2Converter.forward([lon, lat])

  const [unscaledX = 0, unscaledY = 0] = unscaled

  let x = unscaledX / ets2DefData.mapFactor[1] / lengthOfDegree
  let y = unscaledY / ets2DefData.mapFactor[0] / lengthOfDegree

  const ukScaleFactor = 0.75
  const calais: [number, number] = [-31100, -5500]
  const xIfUk = x / ukScaleFactor - calais[0] / 2 + ets2DefData.mapOffset[0]
  const yIfUk = y / ukScaleFactor - calais[1] / 2 + ets2DefData.mapOffset[1]
  const sx = Math.floor(xIfUk / 4000)
  const sy = Math.floor(yIfUk / 4000)
  const isUk = sx <= -8 && sy <= -2 && !(sx === -8 && sy === -2) && sy >= -14

  if (isUk) {
    x = x / ukScaleFactor - calais[0] / 2
    y = y / ukScaleFactor - calais[1] / 2
  }

  return [
    x + ets2DefData.mapOffset[0],
    y + ets2DefData.mapOffset[1]
  ] as Position
}

export function reprojectEts2Wgs84ToAtsWgs84(point: Position): Position {
  return fromAtsCoordsToWgs84(fromWgs84ToEts2Coords(point))
}
