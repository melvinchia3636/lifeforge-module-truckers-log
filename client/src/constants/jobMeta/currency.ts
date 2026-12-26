export function currencyFor(game: string): string {
  return game === 'ats' ? '$' : '€'
}
