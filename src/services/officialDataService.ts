import { OfficialMarketDataPayload } from '../types/cattle';

export async function fetchOfficialMarketData(forceRefresh = false): Promise<OfficialMarketDataPayload> {
  const url = forceRefresh ? '/api/official-data?refresh=true' : '/api/official-data';
  const res = await fetch(url, {
    signal: AbortSignal.timeout(14000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ao consultar /api/official-data`);
  }
  return res.json();
}
