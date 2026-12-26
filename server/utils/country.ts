import { ETS2_CITIES } from '../constants/ets2Cities'

const countryByToken = new Map(
  ETS2_CITIES.map(city => [city.token, city.countryCode])
)

const tokensByCountry = new Map<string, string[]>()

for (const city of ETS2_CITIES) {
  const tokens = tokensByCountry.get(city.countryCode) ?? []

  tokens.push(city.token)
  tokensByCountry.set(city.countryCode, tokens)
}

export function tokensForCountry(country: string): string[] {
  return tokensByCountry.get(country.toLowerCase()) ?? []
}

export function countryForCity(cityId: string): string | null {
  if (!cityId) return null

  const token = cityId.split('.')[0] ?? cityId

  return countryByToken.get(token) ?? null
}
