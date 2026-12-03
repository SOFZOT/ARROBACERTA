import { NewsRadarPayload } from '../types/cattle';

export async function fetchNewsRadar(forceRefresh = false): Promise<NewsRadarPayload> {
  const url = forceRefresh ? '/api/news-radar?refresh=true' : '/api/news-radar';
  const res = await fetch(url, { signal: AbortSignal.timeout(14000) });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ao consultar /api/news-radar`);
  }
  return res.json();
}
