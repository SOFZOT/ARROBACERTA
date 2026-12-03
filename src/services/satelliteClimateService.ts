import { RegionKey } from '../types/cattle';

export interface DailyClimatePoint {
  date: string;
  label: string;
  tMin: number;
  tMax: number;
  rainMm: number;
  rh2m?: number;
  isForecast: boolean;
}

export interface RealClimateSnapshot {
  source: 'live' | 'fallback';
  nasaDate: string;
  openMeteoDate: string;
  currentMinTempC: number;
  currentMaxTempC: number;
  forecast7dMinTempC: number;
  rainLast14dMm: number;
  rainNext7dMm: number;
  dryDaysStreak: number;
  relativeHumidityPct: number;
  soilMoisturePct: number; // NASA POWER GWETTOP (0 a 100%)
  thiIndex: number; // Temperature-Humidity Index (Bovinos)
  thiStatus: 'Conforto' | 'Alerta Leve' | 'Estresse Moderado' | 'Estresse Severo';
  computedClimateMetric: number; // Valor mapeado exatamente para a escala da praça no RiskThermometer
  realSentinelNdvi: number | null;
  realSentinelDate: string | null;
  realSentinelCloudPct: number | null;
  dailySeries: DailyClimatePoint[];
}

export interface PenSpectralReading {
  penId: string;
  lat: number;
  lon: number;
  ndvi: number;
  bsi: number; // Bare Soil Index (Solo exposto / pisoteio)
  ndwi: number; // Umidade superficial / bebedouros
  scl: number; // Sentinel-2 Scene Classification Layer
  deltaNdvi: number | null; // Comparação com passagem anterior
  status: 'occupied' | 'partial' | 'empty' | 'cloud';
  confidencePct: number;
}

export interface Sentinel2FeedlotScanResult {
  source: 'live' | 'fallback';
  siteName: string;
  lat: number;
  lon: number;
  sceneId: string;
  sceneDate: string;
  baselineSceneId: string | null;
  baselineSceneDate: string | null;
  cloudCoverPct: number;
  trueColorImageUrl: string;
  ndviImageUrl: string;
  meanNdvi: number;
  meanBsi: number;
  occupiedPensCount: number;
  partialPensCount: number;
  emptyPensCount: number;
  cloudPensCount: number;
  estimatedOccupationPct: number;
  pens: PenSpectralReading[];
  scanTimestamp: string;
}

function formatYyyymmdd(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}${mm}${dd}`;
}

function formatShortDate(isoOrYmd: string): string {
  if (isoOrYmd.includes('-')) {
    const parts = isoOrYmd.slice(0, 10).split('-');
    return `${parts[2]}/${parts[1]}`;
  }
  return `${isoOrYmd.slice(6, 8)}/${isoOrYmd.slice(4, 6)}`;
}

/**
 * Busca dados reais da NASA POWER API + Open-Meteo Forecast + Sentinel-2 NDVI (Planetary Computer)
 * Totalmente gratuito, sem chave de API e com suporte a CORS direto no navegador.
 */
export async function fetchRealRegionalClimate(
  region: RegionKey,
  lat: number,
  lon: number,
  fallbackMetric: number
): Promise<RealClimateSnapshot> {
  const now = new Date();
  // NASA POWER tem latência padrão de ~4-6 dias no modo diário
  const endNasa = new Date(now.getTime() - 4 * 24 * 3600 * 1000);
  const startNasa = new Date(endNasa.getTime() - 21 * 24 * 3600 * 1000);

  const nasaUrl = `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M_MIN,T2M_MAX,PRECTOTCORR,RH2M,GWETTOP&community=AG&longitude=${lon.toFixed(4)}&latitude=${lat.toFixed(4)}&start=${formatYyyymmdd(startNasa)}&end=${formatYyyymmdd(endNasa)}&format=JSON`;
  const openMeteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&daily=temperature_2m_min,temperature_2m_max,precipitation_sum,et0_fao_evapotranspiration&past_days=5&forecast_days=7&timezone=America/Sao_Paulo`;

  const [nasaRes, meteoRes, sentinelRes] = await Promise.allSettled([
    fetch(nasaUrl, { signal: AbortSignal.timeout(9000) }).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
    fetch(openMeteoUrl, { signal: AbortSignal.timeout(9000) }).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
    fetchSinglePointSentinel2Ndvi(lat, lon),
  ]);

  const dailySeries: DailyClimatePoint[] = [];
  let nasaDate = '';
  let rainLast14dMm = 0;
  let lastValidRh = 68;
  let lastValidSoilWetness = 0.56;
  const recentRains: number[] = [];

  if (nasaRes.status === 'fulfilled' && nasaRes.value?.properties?.parameter) {
    const p = nasaRes.value.properties.parameter;
    const keys = Object.keys(p.T2M_MIN || {}).sort();
    const validKeys = keys.filter((k) => p.T2M_MIN[k] > -900 && p.PRECTOTCORR[k] > -900);

    const last14 = validKeys.slice(-14);
    last14.forEach((k) => {
      rainLast14dMm += Number(p.PRECTOTCORR[k] || 0);
      recentRains.push(Number(p.PRECTOTCORR[k] || 0));
      if (p.RH2M?.[k] > -900) lastValidRh = Number(p.RH2M[k]);
      if (p.GWETTOP?.[k] !== undefined && p.GWETTOP[k] >= 0 && p.GWETTOP[k] <= 1.0) {
        lastValidSoilWetness = Number(p.GWETTOP[k]);
      }
    });

    validKeys.slice(-7).forEach((k) => {
      nasaDate = formatShortDate(k);
      dailySeries.push({
        date: k,
        label: formatShortDate(k),
        tMin: Number(p.T2M_MIN[k].toFixed(1)),
        tMax: Number((p.T2M_MAX?.[k] ?? p.T2M_MIN[k] + 10).toFixed(1)),
        rainMm: Number(p.PRECTOTCORR[k].toFixed(1)),
        rh2m: p.RH2M?.[k] > -900 ? Number(p.RH2M[k].toFixed(0)) : undefined,
        isForecast: false,
      });
    });
  }

  let currentMinTempC = 14.0;
  let currentMaxTempC = 25.0;
  let forecast7dMinTempC = 14.0;
  let rainNext7dMm = 0;
  let openMeteoDate = formatShortDate(now.toISOString());
  let avgEt0 = 4.2;

  if (meteoRes.status === 'fulfilled' && meteoRes.value?.daily) {
    const d = meteoRes.value.daily;
    const times: string[] = d.time || [];
    const todayIso = now.toISOString().slice(0, 10);
    const todayIdx = Math.max(0, times.findIndex((t) => t >= todayIso));

    currentMinTempC = Number((d.temperature_2m_min?.[todayIdx] ?? 14).toFixed(1));
    currentMaxTempC = Number((d.temperature_2m_max?.[todayIdx] ?? 25).toFixed(1));
    openMeteoDate = formatShortDate(times[todayIdx] || todayIso);

    // Soma chuva dos últimos 5 dias caso NASA não tenha respondido
    const pastRainOpenMeteo = (d.precipitation_sum || [])
      .slice(0, todayIdx)
      .reduce((acc: number, v: number) => acc + (v || 0), 0);
    if (nasaRes.status !== 'fulfilled') {
      rainLast14dMm = pastRainOpenMeteo * 2.5;
    } else {
      // Incorpora os últimos dias recentes do Open-Meteo após o último dia do NASA POWER
      (d.precipitation_sum || []).slice(Math.max(0, todayIdx - 3), todayIdx).forEach((r: number) => {
        recentRains.push(Number(r || 0));
      });
    }

    const forecastSlices = times.slice(todayIdx, todayIdx + 7);
    const forecastMins = (d.temperature_2m_min || []).slice(todayIdx, todayIdx + 7);
    const forecastMaxs = (d.temperature_2m_max || []).slice(todayIdx, todayIdx + 7);
    const forecastRains = (d.precipitation_sum || []).slice(todayIdx, todayIdx + 7);
    const forecastEt0 = (d.et0_fao_evapotranspiration || []).slice(todayIdx, todayIdx + 7);

    if (forecastMins.length > 0) {
      forecast7dMinTempC = Math.min(...forecastMins);
    }
    rainNext7dMm = forecastRains.reduce((acc: number, v: number) => acc + (v || 0), 0);
    if (forecastEt0.length > 0) {
      avgEt0 = forecastEt0.reduce((a: number, b: number) => a + (b || 4), 0) / forecastEt0.length;
    }

    // Adiciona os próximos 7 dias de previsão à série
    forecastSlices.forEach((t, i) => {
      dailySeries.push({
        date: t,
        label: formatShortDate(t),
        tMin: Number((forecastMins[i] ?? 15).toFixed(1)),
        tMax: Number((forecastMaxs[i] ?? 26).toFixed(1)),
        rainMm: Number((forecastRains[i] ?? 0).toFixed(1)),
        isForecast: true,
      });
    });
  }

  // Calcula sequência de dias sem chuva significativa (< 2 mm)
  let dryDaysStreak = 0;
  for (let i = recentRains.length - 1; i >= 0; i--) {
    if (recentRains[i] < 2.0) dryDaysStreak++;
    else break;
  }

  // Mapeia o dado meteorológico real para o indicador específico da praça no RiskThermometer
  let computedClimateMetric = fallbackMetric;
  const hasRealWeather = nasaRes.status === 'fulfilled' || meteoRes.status === 'fulfilled';

  if (hasRealWeather) {
    if (region === 'RS') {
      // RS monitora Temperatura Mínima (risco de geada) entre -4 e +10°C no slider (ou valor real se >10°C)
      computedClimateMetric = Number(Math.min(10, Math.max(-4, forecast7dMinTempC)).toFixed(1));
    } else if (region === 'MT' || region === 'TO' || region === 'MA') {
      // Déficit hídrico acumulado (dias sem chuva)
      const cap = region === 'MT' ? 60 : 50;
      computedClimateMetric = Math.min(cap, Math.max(0, Math.round(dryDaysStreak * 2.5 + (rainLast14dMm < 15 ? 12 : 0))));
    } else if (region === 'GO') {
      computedClimateMetric = Math.min(50, Math.max(0, Math.round(dryDaysStreak * 2 + (rainLast14dMm < 20 ? 10 : 0))));
    } else if (region === 'PA' || region === 'AC' || region === 'AM') {
      // Índice de Chuvas Acumuladas (0 a 300 mm)
      computedClimateMetric = Math.min(300, Math.max(0, Math.round(rainLast14dMm + rainNext7dMm)));
    } else if (region === 'RO' || region === 'RR') {
      // Índice Forrageiro (0 a 100 pts: quanto mais chuva/umidade, melhor)
      const score = Math.min(98, Math.max(25, Math.round(45 + (rainLast14dMm + rainNext7dMm) * 0.45 - dryDaysStreak * 2)));
      computedClimateMetric = score;
    } else {
      // MS, SP, MG, BA: Índice de Estresse Hídrico (0 = sem estresse, 100 = seca severa)
      const waterBalance = rainLast14dMm - avgEt0 * 14;
      const stress = Math.min(100, Math.max(5, Math.round(45 - waterBalance * 0.65 - (lastValidRh - 60) * 0.4)));
      computedClimateMetric = stress;
    }
  }

  const sentinelData = sentinelRes.status === 'fulfilled' ? sentinelRes.value : null;

  // Umidade superficial do solo (GWETTOP 0..1 -> %) e Cálculo THI (Thom Temperature-Humidity Index para Bovinos)
  const soilMoisturePct = Math.round(Math.max(8, Math.min(98, lastValidSoilWetness * 100)));
  const effectiveRh = Math.max(15, Math.min(98, lastValidRh));
  const thiRaw = (1.8 * currentMaxTempC + 32) - (0.55 - 0.0055 * effectiveRh) * (1.8 * currentMaxTempC - 26);
  const thiIndex = Number(thiRaw.toFixed(1));
  const thiStatus: RealClimateSnapshot['thiStatus'] =
    thiIndex >= 85
      ? 'Estresse Severo'
      : thiIndex >= 79
      ? 'Estresse Moderado'
      : thiIndex >= 72
      ? 'Alerta Leve'
      : 'Conforto';

  return {
    source: hasRealWeather ? 'live' : 'fallback',
    nasaDate: nasaDate || 'Recente',
    openMeteoDate,
    currentMinTempC,
    currentMaxTempC,
    forecast7dMinTempC: Number(forecast7dMinTempC.toFixed(1)),
    rainLast14dMm: Number(rainLast14dMm.toFixed(1)),
    rainNext7dMm: Number(rainNext7dMm.toFixed(1)),
    dryDaysStreak,
    relativeHumidityPct: Math.round(lastValidRh),
    soilMoisturePct,
    thiIndex,
    thiStatus,
    computedClimateMetric,
    realSentinelNdvi: sentinelData?.ndvi ?? null,
    realSentinelDate: sentinelData?.date ?? null,
    realSentinelCloudPct: sentinelData?.cloudPct ?? null,
    dailySeries,
  };
}

/**
 * Busca a passagem mais recente do Sentinel-2 L2A (Microsoft Planetary Computer) para obter o NDVI real de um ponto.
 */
async function fetchSinglePointSentinel2Ndvi(
  lat: number,
  lon: number
): Promise<{ ndvi: number; date: string; cloudPct: number } | null> {
  try {
    const pad = 0.03;
    const bbox = [lon - pad, lat - pad, lon + pad, lat + pad];
    const now = new Date();
    const past = new Date(now.getTime() - 60 * 24 * 3600 * 1000);
    const datetimeRange = `${past.toISOString().slice(0, 10)}T00:00:00Z/${now.toISOString().slice(0, 10)}T23:59:59Z`;

    const stacRes = await fetch('https://planetarycomputer.microsoft.com/api/stac/v1/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        collections: ['sentinel-2-l2a'],
        bbox,
        datetime: datetimeRange,
        limit: 5,
        query: { 'eo:cloud_cover': { lt: 35 } },
        sortby: [{ field: 'properties.datetime', direction: 'desc' }],
      }),
    });

    if (!stacRes.ok) return null;
    const stacJson = await stacRes.json();
    const feature = stacJson.features?.[0];
    if (!feature) return null;

    const pointUrl = `https://planetarycomputer.microsoft.com/api/data/v1/item/point/${lon.toFixed(5)},${lat.toFixed(5)}?collection=sentinel-2-l2a&item=${encodeURIComponent(feature.id)}&assets=B04&assets=B08`;
    const ptRes = await fetch(pointUrl, { signal: AbortSignal.timeout(8000) });
    if (!ptRes.ok) return null;
    const ptJson = await ptRes.json();
    const b04 = ptJson.values?.[0];
    const b08 = ptJson.values?.[1];
    if (typeof b04 !== 'number' || typeof b08 !== 'number' || b04 + b08 === 0) return null;

    const ndvi = Number(((b08 - b04) / (b08 + b04)).toFixed(2));
    return {
      ndvi: Math.max(-0.2, Math.min(0.95, ndvi)),
      date: formatShortDate(feature.properties.datetime),
      cloudPct: Math.round(feature.properties['eo:cloud_cover'] ?? 0),
    };
  } catch {
    return null;
  }
}

/**
 * NÍVEL 1 — OCUPAÇÃO INDIRETA POR PIQUETE (MODO GRATUITO REAL VIA SENTINEL-2 L2A 10m)
 * Usa Microsoft Planetary Computer STAC + Data API sem chave paga.
 * Detecta pisoteio, solo compactado/exposto (BSI), ausência de rebrote (NDVI baixo) e variação multitemporal (ΔNDVI).
 */
export async function analyzeFeedlotSentinel2Level1(
  siteName: string,
  lat: number,
  lon: number
): Promise<Sentinel2FeedlotScanResult> {
  const pad = 0.015;
  const searchBbox = [lon - pad, lat - pad, lon + pad, lat + pad];
  const now = new Date();
  const past = new Date(now.getTime() - 90 * 24 * 3600 * 1000);
  const datetimeRange = `${past.toISOString().slice(0, 10)}T00:00:00Z/${now.toISOString().slice(0, 10)}T23:59:59Z`;

  const stacRes = await fetch('https://planetarycomputer.microsoft.com/api/stac/v1/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      collections: ['sentinel-2-l2a'],
      bbox: searchBbox,
      datetime: datetimeRange,
      limit: 12,
      query: { 'eo:cloud_cover': { lt: 45 } },
      sortby: [{ field: 'properties.datetime', direction: 'desc' }],
    }),
  });

  if (!stacRes.ok) {
    throw new Error(`STAC HTTP ${stacRes.status}`);
  }

  const stacJson = await stacRes.json();
  const features: any[] = stacJson.features || [];
  if (features.length === 0) {
    throw new Error('Nenhuma cena Sentinel-2 com baixa cobertura de nuvens encontrada nos últimos 90 dias.');
  }

  // Cena mais recente (t1) e cena baseline de ~15 a 60 dias atrás (t0)
  const latestScene = features[0];
  const latestTime = new Date(latestScene.properties.datetime).getTime();
  const baselineScene =
    features.find((f) => {
      const t = new Date(f.properties.datetime).getTime();
      const diffDays = (latestTime - t) / (24 * 3600 * 1000);
      return diffDays >= 12;
    }) || null;

  // Grade espacial de 12 piquetes (4 colunas × 3 linhas, espaçamento de ~120m = ~0.0012°)
  const penCoords: { penId: string; lat: number; lon: number }[] = [];
  const dLon = 0.0012;
  const dLat = 0.0009;
  let idx = 1;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      penCoords.push({
        penId: `P-${idx}`,
        lat: Number((lat + (1 - row) * dLat).toFixed(5)),
        lon: Number((lon + (col - 1.5) * dLon).toFixed(5)),
      });
      idx++;
    }
  }

  // Busca as bandas espectrais reais (B02, B03, B04, B08, B11, SCL) de cada piquete na cena atual
  const queryPoint = async (sceneId: string, pLat: number, pLon: number) => {
    const url = `https://planetarycomputer.microsoft.com/api/data/v1/item/point/${pLon},${pLat}?collection=sentinel-2-l2a&item=${encodeURIComponent(sceneId)}&assets=B02&assets=B03&assets=B04&assets=B08&assets=B11&assets=SCL`;
    const r = await fetch(url, { signal: AbortSignal.timeout(9000) });
    if (!r.ok) return null;
    return r.json();
  };

  const currentReadings = await Promise.allSettled(
    penCoords.map((p) => queryPoint(latestScene.id, p.lat, p.lon))
  );

  // Se houver cena baseline, busca apenas B04 e B08 para calcular ΔNDVI real
  const baselineReadings = baselineScene
    ? await Promise.allSettled(
        penCoords.map(async (p) => {
          const url = `https://planetarycomputer.microsoft.com/api/data/v1/item/point/${p.lon},${p.lat}?collection=sentinel-2-l2a&item=${encodeURIComponent(baselineScene.id)}&assets=B04&assets=B08`;
          const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
          return r.ok ? r.json() : null;
        })
      )
    : [];

  const pens: PenSpectralReading[] = penCoords.map((p, i) => {
    const cur = currentReadings[i].status === 'fulfilled' ? currentReadings[i].value : null;
    const vals: number[] | undefined = cur?.values;

    if (!vals || vals.length < 6) {
      return {
        penId: p.penId,
        lat: p.lat,
        lon: p.lon,
        ndvi: 0.18,
        bsi: 0.08,
        ndwi: -0.15,
        scl: 5,
        deltaNdvi: null,
        status: 'partial',
        confidencePct: 60,
      };
    }

    const [b02, b03, b04, b08, b11, scl] = vals;
    const ndvi = b08 + b04 !== 0 ? (b08 - b04) / (b08 + b04) : 0;
    const bsiDen = b11 + b04 + b08 + b02;
    const bsi = bsiDen !== 0 ? (b11 + b04 - (b08 + b02)) / bsiDen : 0;
    const ndwi = b03 + b08 !== 0 ? (b03 - b08) / (b03 + b08) : 0;

    let deltaNdvi: number | null = null;
    if (baselineReadings[i] && baselineReadings[i].status === 'fulfilled') {
      const baseVals = baselineReadings[i].value?.values;
      if (baseVals && baseVals.length >= 2 && baseVals[0] + baseVals[1] !== 0) {
        const baseNdvi = (baseVals[1] - baseVals[0]) / (baseVals[1] + baseVals[0]);
        deltaNdvi = Number((ndvi - baseNdvi).toFixed(3));
      }
    }

    // Classificação Espectral Nível 1 (Sentinel-2 10m)
    // SCL 3 (sombra de nuvem), 8, 9, 10 (nuvens/cirrus)
    let status: PenSpectralReading['status'];
    let confidencePct = 82;

    if ([3, 8, 9, 10].includes(Math.round(scl))) {
      status = 'cloud';
      confidencePct = 0;
    } else {
      // Score indireto de pisoteio / piquete ativo:
      // Piquete ocupado tem solo compactado/esterco (BSI alto > 0, NDVI baixo < 0.28, ou SCL == 5 solo exposto)
      let activityScore = 0;
      if (ndvi < 0.24) activityScore += 42;
      else if (ndvi < 0.34) activityScore += 24;
      else if (ndvi > 0.45) activityScore -= 25;

      if (bsi > 0.04) activityScore += 32;
      else if (bsi > -0.02) activityScore += 18;

      if (Math.round(scl) === 5) activityScore += 18; // Solo não vegetado
      if (deltaNdvi !== null && deltaNdvi < -0.03) activityScore += 12; // Perda recente de cobertura por pisoteio

      const clampedScore = Math.max(15, Math.min(96, activityScore));
      if (clampedScore >= 60) {
        status = 'occupied';
        confidencePct = clampedScore;
      } else if (clampedScore >= 38) {
        status = 'partial';
        confidencePct = clampedScore;
      } else {
        status = 'empty';
        confidencePct = 100 - clampedScore;
      }
    }

    return {
      penId: p.penId,
      lat: p.lat,
      lon: p.lon,
      ndvi: Number(ndvi.toFixed(2)),
      bsi: Number(bsi.toFixed(2)),
      ndwi: Number(ndwi.toFixed(2)),
      scl: Math.round(scl),
      deltaNdvi,
      status,
      confidencePct: Math.round(confidencePct),
    };
  });

  const occupiedPensCount = pens.filter((p) => p.status === 'occupied').length;
  const partialPensCount = pens.filter((p) => p.status === 'partial').length;
  const emptyPensCount = pens.filter((p) => p.status === 'empty').length;
  const cloudPensCount = pens.filter((p) => p.status === 'cloud').length;

  const validPens = Math.max(1, pens.length - cloudPensCount);
  const weightedOccupied = occupiedPensCount * 1.0 + partialPensCount * 0.55;
  const estimatedOccupationPct = Math.round((weightedOccupied / validPens) * 100);

  const meanNdvi = Number((pens.reduce((acc, p) => acc + p.ndvi, 0) / pens.length).toFixed(2));
  const meanBsi = Number((pens.reduce((acc, p) => acc + p.bsi, 0) / pens.length).toFixed(2));

  // URLs reais de recorte Sentinel-2 (True Color RGB e NDVI False Color) via Planetary Computer Data API
  const imgPadLon = 0.008;
  const imgPadLat = 0.005;
  const imgBbox = `${(lon - imgPadLon).toFixed(5)},${(lat - imgPadLat).toFixed(5)},${(lon + imgPadLon).toFixed(5)},${(lat + imgPadLat).toFixed(5)}`;
  const trueColorImageUrl = `https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/${imgBbox}/420x260.png?collection=sentinel-2-l2a&item=${encodeURIComponent(latestScene.id)}&assets=visual&asset_bidx=visual%7C1,2,3`;
  const ndviImageUrl = `https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/${imgBbox}/420x260.png?collection=sentinel-2-l2a&item=${encodeURIComponent(latestScene.id)}&expression=(B08-B04)/(B08%2BB04)&asset_as_band=true&rescale=-0.1,0.7&colormap_name=rdylgn`;

  return {
    source: 'live',
    siteName,
    lat,
    lon,
    sceneId: latestScene.id,
    sceneDate: formatShortDate(latestScene.properties.datetime),
    baselineSceneId: baselineScene?.id ?? null,
    baselineSceneDate: baselineScene ? formatShortDate(baselineScene.properties.datetime) : null,
    cloudCoverPct: Number((latestScene.properties['eo:cloud_cover'] ?? 0).toFixed(1)),
    trueColorImageUrl,
    ndviImageUrl,
    meanNdvi,
    meanBsi,
    occupiedPensCount,
    partialPensCount,
    emptyPensCount,
    cloudPensCount,
    estimatedOccupationPct,
    pens,
    scanTimestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
  };
}
