import { CrowdsourceDeal, RegionKey, WazeDealsPayload } from '../types/cattle';

export interface SubmitWazeDealInput {
  city: string;
  region: RegionKey;
  animalType: CrowdsourceDeal['animalType'];
  pricePerArrobaOrHead: number;
  quantityHead: number;
  paymentTermDays: number;
  buyerType: CrowdsourceDeal['buyerType'];
}

export async function fetchWazeDeals(): Promise<WazeDealsPayload> {
  const res = await fetch('/api/waze-deals', { signal: AbortSignal.timeout(10000) });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ao carregar negócios do balcão`);
  }
  return res.json();
}

export async function submitWazeDeal(
  input: SubmitWazeDealInput
): Promise<{ deal: CrowdsourceDeal; payload: WazeDealsPayload }> {
  const res = await fetch('/api/waze-deals', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `HTTP ${res.status} ao registrar negócio`);
  }
  return data;
}

export async function deleteWazeDeal(id: string): Promise<WazeDealsPayload> {
  const res = await fetch(`/api/waze-deals/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ao remover registro`);
  }
  return res.json();
}
