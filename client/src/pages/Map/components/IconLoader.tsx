import type { Map as MapLibreMap } from 'maplibre-gl'
import { useEffect } from 'react'

const MAP_ICON_URLS = import.meta.glob('/public/map-icons/*.png', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>

const MAP_ICONS = new Map(
  Object.entries(MAP_ICON_URLS).map(([path, url]) => {
    const fileName = path.slice(path.lastIndexOf('/') + 1)

    return [fileName.replace(/\.png$/, ''), url]
  })
)

/**
 * Feed the individual `public/map-icons/*.png` files to MapLibre whenever it
 * reports a missing image (the generated sprite sheet isn't in the repo).
 */
export function IconLoader(props: { map: MapLibreMap | null }) {
  useEffect(() => {
    const map = props.map

    if (!map) return

    const onMissing = async (event: { id: string }) => {
      const id = event.id

      if (!id || map.hasImage(id) || id === 'exit-sign') return

      const url = MAP_ICONS.get(id)

      if (!url) return

      try {
        const res = await fetch(url)

        if (!res.ok) return

        const bitmap = await createImageBitmap(await res.blob())

        if (!map.hasImage(id)) map.addImage(id, bitmap)
      } catch {
        // ignore missing icons
      }
    }
    map.on('styleimagemissing', onMissing)

    return () => {
      map.off('styleimagemissing', onMissing)
    }
  }, [props.map])

  return null
}
