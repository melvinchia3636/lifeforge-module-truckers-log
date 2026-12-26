export function getRegionName(iso: string, language: string): string {
  const code = iso.toUpperCase()

  const display = () => new Intl.DisplayNames([language], { type: 'region' })

  try {
    return display().of(code) ?? code
  } catch {
    const parent = code.split('-')[0] ?? code

    try {
      return display().of(parent) ?? parent
    } catch {
      return code
    }
  }
}
