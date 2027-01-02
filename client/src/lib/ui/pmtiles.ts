import type { Extent } from '../base/geom';
import { getAccessToken, subscribeToAccessToken } from '@lifeforge/api';
import maplibregl from 'maplibre-gl';
import * as pmtiles from 'pmtiles';

function createAuthHeaders(token: string | null): Headers {
  const headers = new Headers();

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  return headers;
}

/**
 * Manages authenticated PMTiles archives for MapLibre.
 *
 * Registers the `pmtiles://` protocol with MapLibre, attaches the current
 * access token to archive requests, refreshes those headers when the token
 * rotates, and caches archive bounds lookups.
 */
export class PmTilesClient {
  private readonly protocol = new pmtiles.Protocol();
  private readonly instances = new Map<string, pmtiles.PMTiles>();
  private readonly boundsCache = new Map<string, Promise<Extent>>();

  constructor() {
    maplibregl.addProtocol('pmtiles', (params, abortController) => {
      const url = this.extractPmTilesUrl(params.url, params.type);

      if (url) {
        this.protocol.add(this.getInstance(url));
      }

      return this.protocol.tile(params, abortController);
    });

    subscribeToAccessToken(token => {
      const headers = createAuthHeaders(token);

      for (const instance of this.instances.values()) {
        if (instance.source instanceof pmtiles.FetchSource) {
          instance.source.setHeaders(new Headers(headers));
        }
      }
    });
  }

  /**
   * Returns the geographic bounds of a PMTiles archive, caching the result per
   * URL so repeated map setups do not refetch the archive header.
   *
   * @param url Archive URL to read the bounds from.
   * @returns Promise resolving to `[minLon, minLat, maxLon, maxLat]`.
   */
  getBounds(url: string): Promise<Extent> {
    const cached = this.boundsCache.get(url);

    if (cached) {
      return cached;
    }

    const extentPromise = this.getInstance(url)
      .getHeader()
      .then(
        ({ minLon, minLat, maxLon, maxLat }): Extent => [
          minLon,
          minLat,
          maxLon,
          maxLat,
        ],
      );
    this.boundsCache.set(url, extentPromise);

    return extentPromise;
  }

  /**
   * Returns the authenticated PMTiles instance for a URL, creating and caching
   * it on first use.
   */
  private getInstance(url: string): pmtiles.PMTiles {
    const existing = this.instances.get(url);

    if (existing) {
      return existing;
    }

    const instance = new pmtiles.PMTiles(
      new pmtiles.FetchSource(url, createAuthHeaders(getAccessToken())),
    );

    this.instances.set(url, instance);

    return instance;
  }

  /**
   * Extracts the archive URL from a `pmtiles://` protocol request URL,
   * stripping the `/{z}/{x}/{y}` suffix for tile requests.
   */
  private extractPmTilesUrl(
    url: string,
    type: string | undefined,
  ): string | undefined {
    if (!url.startsWith('pmtiles://')) {
      return undefined;
    }

    const rawUrl = url.slice('pmtiles://'.length);

    if (type === 'json') {
      return rawUrl;
    }

    return rawUrl.match(/^(.+)\/\d+\/\d+\/\d+$/)?.[1];
  }
}

/** Shared PMTiles client instance for the module. */
export const pmTiles = new PmTilesClient();
