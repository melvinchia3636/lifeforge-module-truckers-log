export const BRAND_ICONS: Record<string, string> = {
  daf: 'simple-icons:daf',
  iveco: 'simple-icons:iveco',
  man: 'simple-icons:man',
  mercedes: 'simple-icons:mercedes',
  'mercedes-benz': 'simple-icons:mercedes',
  renault: 'simple-icons:renault',
  scania: 'simple-icons:scania',
  volvo: 'simple-icons:volvo'
}

export function brandIcon(brand: string | null): string {
  if (!brand) return 'tabler:truck'

  return BRAND_ICONS[brand.trim().toLowerCase()] ?? 'tabler:truck'
}
