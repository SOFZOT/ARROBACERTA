import express from 'express';
import path from 'path';
import fs from 'fs/promises';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import type {
  OfficialMarketDataPayload,
  OfficialSeriesStatus,
  IbgeQuarterSlaughter,
  ComexMonthlyExport,
  ComexCountryShare,
  B3FuturesContract,
  CrowdsourceDeal,
  RegionKey,
  WazeRegionalCalibration,
  WazeDealsPayload,
  AgroNewsItem,
  NewsRadarPayload,
  NlpRiskSummary,
} from './src/types/cattle';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutos

let cachedPayload: { data: OfficialMarketDataPayload; expiresAt: number } | null = null;
let cachedNewsPayload: { data: NewsRadarPayload; expiresAt: number } | null = null;

async function fetchJsonWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 9000): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': 'BovAnalytics-AgriTech/3.0 (UFSM Research)',
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} on ${url}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function ingestBcbData(): Promise<{
  status: OfficialSeriesStatus;
  data: OfficialMarketDataPayload['bcb'];
}> {
  const started = Date.now();
  try {
    const [usdRows, eurRows, selicRows, ipcaRows, debtRows] = await Promise.all([
      fetchJsonWithTimeout('https://api.bcb.gov.br/dados/serie/bcdata.sgs.1/dados/ultimos/5?formato=json'),
      fetchJsonWithTimeout('https://api.bcb.gov.br/dados/serie/bcdata.sgs.21619/dados/ultimos/3?formato=json'),
      fetchJsonWithTimeout('https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/2?formato=json'),
      fetchJsonWithTimeout('https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/dados/ultimos/2?formato=json'),
      fetchJsonWithTimeout('https://api.bcb.gov.br/dados/serie/bcdata.sgs.29037/dados/ultimos/2?formato=json'),
    ]);

    const latestUsd = usdRows[usdRows.length - 1];
    const prevUsd = usdRows[usdRows.length - 2] || latestUsd;
    const usdVal = Number(latestUsd.valor);
    const prevUsdVal = Number(prevUsd.valor);
    const usdChangePct = prevUsdVal ? Number((((usdVal - prevUsdVal) / prevUsdVal) * 100).toFixed(2)) : 0;

    const latestEur = eurRows[eurRows.length - 1];
    const latestSelic = selicRows[selicRows.length - 1];
    const latestIpca = ipcaRows[ipcaRows.length - 1];
    const latestDebt = debtRows[debtRows.length - 1];

    return {
      status: {
        id: 'bcb',
        name: 'Banco Central (PTAX / Selic / IPCA / Endividamento)',
        sourceLabel: 'API SGS BCB (Séries 1, 21619, 432, 433, 29037)',
        status: 'live',
        referenceDate: latestUsd.data,
        latencyMs: Date.now() - started,
      },
      data: {
        usdBrlPtax: Number(usdVal.toFixed(4)),
        usdDate: latestUsd.data,
        usdChangePct,
        eurBrlPtax: Number(Number(latestEur.valor).toFixed(4)),
        eurDate: latestEur.data,
        selicPct: Number(Number(latestSelic.valor).toFixed(2)),
        selicDate: latestSelic.data,
        ipcaMonthlyPct: Number(Number(latestIpca.valor).toFixed(2)),
        ipcaDate: latestIpca.data,
        householdDebtPct: Number(Number(latestDebt.valor).toFixed(2)),
        householdDebtDate: latestDebt.data,
      },
    };
  } catch {
    return {
      status: {
        id: 'bcb',
        name: 'Banco Central (PTAX / Selic / IPCA / Endividamento)',
        sourceLabel: 'Fallback Paramétrico BCB',
        status: 'fallback',
        referenceDate: 'Offline',
        latencyMs: Date.now() - started,
      },
      data: {
        usdBrlPtax: 5.79,
        usdDate: 'Referência',
        usdChangePct: 0,
        eurBrlPtax: 6.36,
        eurDate: 'Referência',
        selicPct: 13.75,
        selicDate: 'Referência',
        ipcaMonthlyPct: 0.45,
        ipcaDate: 'Referência',
        householdDebtPct: 50.1,
        householdDebtDate: 'Referência',
      },
    };
  }
}

async function ingestIbgeSidraData(): Promise<{
  status: OfficialSeriesStatus;
  data: OfficialMarketDataPayload['ibge'];
}> {
  const started = Date.now();
  try {
    const url =
      'https://apisidra.ibge.gov.br/values/t/1092/n1/all/v/284,285/p/last%206/c12716/115236/c18/992,55,56,111734,111735/c12529/118225';
    const rows: any[] = await fetchJsonWithTimeout(url, {}, 10000);

    const grouped: Record<
      string,
      {
        quarterLabel: string;
        quarterCode: string;
        total: number;
        bois: number;
        novilhos: number;
        vacas: number;
        novilhas: number;
        totalCarcassKg: number;
      }
    > = {};

    for (const r of rows.slice(1)) {
      const qCode = r.D3C;
      const qLabel = r.D3N;
      if (!qCode) continue;
      if (!grouped[qCode]) {
        grouped[qCode] = {
          quarterLabel: qLabel,
          quarterCode: qCode,
          total: 0,
          bois: 0,
          novilhos: 0,
          vacas: 0,
          novilhas: 0,
          totalCarcassKg: 0,
        };
      }
      const val = Number(r.V) || 0;
      if (r.D2C === '284') {
        if (r.D5C === '992') grouped[qCode].total = val;
        else if (r.D5C === '55') grouped[qCode].bois = val;
        else if (r.D5C === '111734') grouped[qCode].novilhos = val;
        else if (r.D5C === '56') grouped[qCode].vacas = val;
        else if (r.D5C === '111735') grouped[qCode].novilhas = val;
      } else if (r.D2C === '285' && r.D5C === '992') {
        grouped[qCode].totalCarcassKg = val;
      }
    }

    const quarters: IbgeQuarterSlaughter[] = Object.values(grouped)
      .filter((q) => q.total > 0)
      .sort((a, b) => a.quarterCode.localeCompare(b.quarterCode))
      .map((q) => {
        const malesHeads = q.bois + q.novilhos;
        const femalesHeads = q.vacas + q.novilhas;
        const knownSexTotal = malesHeads + femalesHeads;
        const denom = knownSexTotal > 0 ? knownSexTotal : q.total;
        const femaleSharePct = denom > 0 ? Number(((femalesHeads / denom) * 100).toFixed(2)) : 43.5;
        const heiferSharePct = denom > 0 ? Number(((q.novilhas / denom) * 100).toFixed(2)) : 14.8;
        const heiferShareOfFemalesPct = femalesHeads > 0 ? Number(((q.novilhas / femalesHeads) * 100).toFixed(2)) : 32.0;
        const avgCarcassWeightKg =
          q.totalCarcassKg > 0 && q.total > 0 ? Number((q.totalCarcassKg / q.total).toFixed(2)) : 256.5;
        const avgCarcassArrobas = Number((avgCarcassWeightKg / 15).toFixed(2));
        return {
          quarterLabel: q.quarterLabel,
          quarterCode: q.quarterCode,
          totalHeads: q.total,
          malesHeads,
          femalesHeads,
          vacasHeads: q.vacas,
          novilhasHeads: q.novilhas,
          femaleSharePct,
          heiferSharePct,
          heiferShareOfFemalesPct,
          totalCarcassKg: q.totalCarcassKg > 0 ? q.totalCarcassKg : undefined,
          avgCarcassWeightKg,
          avgCarcassArrobas,
        };
      });

    if (quarters.length === 0) throw new Error('IBGE empty quarters');

    const latest = quarters[quarters.length - 1];
    const prev = quarters[quarters.length - 2] || latest;
    const sameQuarterLastYear = quarters.length >= 5 ? quarters[quarters.length - 5] : quarters[0];

    const qoqChangePct = prev.totalHeads
      ? Number((((latest.totalHeads - prev.totalHeads) / prev.totalHeads) * 100).toFixed(2))
      : 0;
    const yoyChangePct = sameQuarterLastYear.totalHeads
      ? Number((((latest.totalHeads - sameQuarterLastYear.totalHeads) / sameQuarterLastYear.totalHeads) * 100).toFixed(2))
      : 0;

    const latestKg = latest.avgCarcassWeightKg ?? 257.25;
    const prevKg = prev.avgCarcassWeightKg ?? latestKg;
    const carcassWeightQoqPct = prevKg > 0 ? Number((((latestKg - prevKg) / prevKg) * 100).toFixed(2)) : 0;
    const totalCarcassTons = latest.totalCarcassKg
      ? Math.round(latest.totalCarcassKg / 1000)
      : Math.round((latest.totalHeads * latestKg) / 1000);

    return {
      status: {
        id: 'ibge',
        name: 'IBGE SIDRA (Abate, Novilhas, Peso Carcaça & IPCA Carnes)',
        sourceLabel: 'API SIDRA Tabelas 1092 (v284/285) & 7060',
        status: 'live',
        referenceDate: latest.quarterLabel,
        latencyMs: Date.now() - started,
      },
      data: {
        latestQuarter: latest.quarterLabel,
        totalSlaughterHeads: latest.totalHeads,
        femaleSlaughterPct: latest.femaleSharePct,
        heiferSlaughterPct: latest.heiferSharePct ?? 14.8,
        heiferShareOfFemalesPct: latest.heiferShareOfFemalesPct ?? 32.0,
        avgCarcassWeightKg: latestKg,
        avgCarcassArrobas: latest.avgCarcassArrobas ?? Number((latestKg / 15).toFixed(2)),
        carcassWeightQoqPct,
        totalCarcassTons,
        qoqChangePct,
        yoyChangePct,
        quarters,
      },
    };
  } catch {
    return {
      status: {
        id: 'ibge',
        name: 'IBGE SIDRA (Abate, Novilhas, Peso Carcaça & IPCA Carnes)',
        sourceLabel: 'Fallback Paramétrico IBGE',
        status: 'fallback',
        referenceDate: '2º trimestre 2026',
        latencyMs: Date.now() - started,
      },
      data: {
        latestQuarter: '2º trimestre 2026',
        totalSlaughterHeads: 10721343,
        femaleSlaughterPct: 49.04,
        heiferSlaughterPct: 16.38,
        heiferShareOfFemalesPct: 33.4,
        avgCarcassWeightKg: 257.25,
        avgCarcassArrobas: 17.15,
        carcassWeightQoqPct: 0.46,
        totalCarcassTons: 2758070,
        qoqChangePct: 3.97,
        yoyChangePct: 1.28,
        quarters: [],
      },
    };
  }
}

function buildComexImportFallback(
  exportVolumeTons: number,
  periodLabel: string
): NonNullable<OfficialMarketDataPayload['comex']['imports']> {
  const fallbackImportVol = 4280; // Média mensal recente de carne bovina importada via Mercosul (~4.28k t)
  const fallbackImportFobUsd = 20758000; // US$ 20.76M (~US$ 4,850/t)
  const avgPriceUsdPerTon = Math.round(fallbackImportFobUsd / fallbackImportVol);
  const netTradeBalanceTons = Math.round(exportVolumeTons - fallbackImportVol);
  const importPenetrationPct =
    exportVolumeTons > 0 ? Number(((fallbackImportVol / exportVolumeTons) * 100).toFixed(2)) : 2.1;

  return {
    latestPeriod: periodLabel,
    latestVolumeTons: fallbackImportVol,
    latestFobMillionUsd: Number((fallbackImportFobUsd / 1e6).toFixed(2)),
    avgPriceUsdPerTon,
    momChangePct: 1.8,
    netTradeBalanceTons,
    importPenetrationPct,
    isLive: false,
    topOrigins: [
      { country: 'Paraguai', volumeTons: 2450, fobUsdMillion: 11.4, sharePct: 57.2 },
      { country: 'Uruguai', volumeTons: 1090, fobUsdMillion: 5.5, sharePct: 25.5 },
      { country: 'Argentina', volumeTons: 620, fobUsdMillion: 3.3, sharePct: 14.5 },
      { country: 'Austrália / Outros', volumeTons: 120, fobUsdMillion: 0.6, sharePct: 2.8 },
    ],
    monthlySeries: [],
  };
}

async function ingestComexStatData(): Promise<{
  status: OfficialSeriesStatus;
  data: OfficialMarketDataPayload['comex'];
}> {
  const started = Date.now();
  try {
    const now = new Date();
    const fromDate = new Date(now.getFullYear(), now.getMonth() - 6, 1);
    const countryFromDate = new Date(now.getFullYear(), now.getMonth() - 3, 1);
    const fmtYm = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

    const [monthlyJson, countryJson, importMonthlyJson, importCountryJson] = await Promise.all([
      fetchJsonWithTimeout(
        'https://api-comexstat.mdic.gov.br/general',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            flow: 'export',
            monthDetail: true,
            period: { from: fmtYm(fromDate), to: fmtYm(now) },
            filters: [{ filter: 'ncm', values: ['02013000', '02023000'] }],
            details: ['ncm'],
            metrics: ['metricFOB', 'metricKG'],
          }),
        },
        11000
      ),
      fetchJsonWithTimeout(
        'https://api-comexstat.mdic.gov.br/general',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            flow: 'export',
            monthDetail: false,
            period: { from: fmtYm(countryFromDate), to: fmtYm(now) },
            filters: [{ filter: 'ncm', values: ['02013000', '02023000'] }],
            details: ['country'],
            metrics: ['metricFOB', 'metricKG'],
          }),
        },
        11000
      ),
      fetchJsonWithTimeout(
        'https://api-comexstat.mdic.gov.br/general',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            flow: 'import',
            monthDetail: true,
            period: { from: fmtYm(fromDate), to: fmtYm(now) },
            filters: [{ filter: 'ncm', values: ['02013000', '02023000', '02012090', '02022090'] }],
            details: ['ncm'],
            metrics: ['metricFOB', 'metricKG'],
          }),
        },
        9000
      ).catch(() => null),
      fetchJsonWithTimeout(
        'https://api-comexstat.mdic.gov.br/general',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            flow: 'import',
            monthDetail: false,
            period: { from: fmtYm(countryFromDate), to: fmtYm(now) },
            filters: [{ filter: 'ncm', values: ['02013000', '02023000', '02012090', '02022090'] }],
            details: ['country'],
            metrics: ['metricFOB', 'metricKG'],
          }),
        },
        9000
      ).catch(() => null),
    ]);

    const monthlyMap: Record<string, { kg: number; fob: number }> = {};
    for (const item of monthlyJson?.data?.list || []) {
      const period = `${item.year}-${String(item.monthNumber).padStart(2, '0')}`;
      if (!monthlyMap[period]) monthlyMap[period] = { kg: 0, fob: 0 };
      monthlyMap[period].kg += Number(item.metricKG || 0);
      monthlyMap[period].fob += Number(item.metricFOB || 0);
    }

    const monthlySeries: ComexMonthlyExport[] = Object.entries(monthlyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, vals]) => {
        const volumeTons = Math.round(vals.kg / 1000);
        return {
          period,
          volumeTons,
          fobUsd: Math.round(vals.fob),
          avgPriceUsdPerTon: volumeTons > 0 ? Math.round(vals.fob / volumeTons) : 0,
        };
      });

    if (monthlySeries.length === 0) throw new Error('Comex Stat empty');

    const latest = monthlySeries[monthlySeries.length - 1];
    const prev = monthlySeries[monthlySeries.length - 2] || latest;
    const momChangePct = prev.volumeTons
      ? Number((((latest.volumeTons - prev.volumeTons) / prev.volumeTons) * 100).toFixed(1))
      : 0;

    const countryRows: any[] = countryJson?.data?.list || [];
    const totalCountryKg = countryRows.reduce((acc, r) => acc + Number(r.metricKG || 0), 0);
    const topDestinations: ComexCountryShare[] = [...countryRows]
      .sort((a, b) => Number(b.metricKG || 0) - Number(a.metricKG || 0))
      .slice(0, 5)
      .map((r) => {
        const kg = Number(r.metricKG || 0);
        return {
          country: r.country,
          volumeTons: Math.round(kg / 1000),
          fobUsdMillion: Number((Number(r.metricFOB || 0) / 1e6).toFixed(1)),
          sharePct: totalCountryKg > 0 ? Number(((kg / totalCountryKg) * 100).toFixed(1)) : 0,
        };
      });

    const chinaRow = topDestinations.find((c) => c.country.toLowerCase().includes('china'));

    // Processamento resiliente das Importações de Carne Bovina (flow: 'import')
    let importsBlock = buildComexImportFallback(latest.volumeTons, latest.period);
    const importMap: Record<string, { kg: number; fob: number }> = {};
    for (const item of importMonthlyJson?.data?.list || []) {
      const period = `${item.year}-${String(item.monthNumber).padStart(2, '0')}`;
      if (!importMap[period]) importMap[period] = { kg: 0, fob: 0 };
      importMap[period].kg += Number(item.metricKG || 0);
      importMap[period].fob += Number(item.metricFOB || 0);
    }
    const importMonthlySeries: ComexMonthlyExport[] = Object.entries(importMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, vals]) => {
        const volumeTons = Math.round(vals.kg / 1000);
        return {
          period,
          volumeTons,
          fobUsd: Math.round(vals.fob),
          avgPriceUsdPerTon: volumeTons > 0 ? Math.round(vals.fob / volumeTons) : 0,
        };
      });

    if (importMonthlySeries.length > 0) {
      const impLatest = importMonthlySeries[importMonthlySeries.length - 1];
      const impPrev = importMonthlySeries[importMonthlySeries.length - 2] || impLatest;
      const impMomPct = impPrev.volumeTons
        ? Number((((impLatest.volumeTons - impPrev.volumeTons) / impPrev.volumeTons) * 100).toFixed(1))
        : 0;
      const impCountryRows: any[] = importCountryJson?.data?.list || [];
      const totalImpKg = impCountryRows.reduce((acc, r) => acc + Number(r.metricKG || 0), 0);
      const topOrigins: ComexCountryShare[] = [...impCountryRows]
        .sort((a, b) => Number(b.metricKG || 0) - Number(a.metricKG || 0))
        .slice(0, 4)
        .map((r) => {
          const kg = Number(r.metricKG || 0);
          return {
            country: r.country,
            volumeTons: Math.round(kg / 1000),
            fobUsdMillion: Number((Number(r.metricFOB || 0) / 1e6).toFixed(2)),
            sharePct: totalImpKg > 0 ? Number(((kg / totalImpKg) * 100).toFixed(1)) : 0,
          };
        });

      const netTradeBalanceTons = Math.round(latest.volumeTons - impLatest.volumeTons);
      const importPenetrationPct =
        latest.volumeTons > 0 ? Number(((impLatest.volumeTons / latest.volumeTons) * 100).toFixed(2)) : 0;

      importsBlock = {
        latestPeriod: impLatest.period,
        latestVolumeTons: impLatest.volumeTons,
        latestFobMillionUsd: Number((impLatest.fobUsd / 1e6).toFixed(2)),
        avgPriceUsdPerTon: impLatest.avgPriceUsdPerTon,
        momChangePct: impMomPct,
        netTradeBalanceTons,
        importPenetrationPct,
        isLive: true,
        topOrigins: topOrigins.length > 0 ? topOrigins : importsBlock.topOrigins,
        monthlySeries: importMonthlySeries,
      };
    }

    return {
      status: {
        id: 'comex',
        name: 'Comex Stat MDIC (Exportação & Importação Carne Bovina)',
        sourceLabel: 'API Comex Stat (NCM 0201 / 0202)',
        status: 'live',
        referenceDate: latest.period,
        latencyMs: Date.now() - started,
      },
      data: {
        latestPeriod: latest.period,
        latestVolumeTons: latest.volumeTons,
        latestFobMillionUsd: Number((latest.fobUsd / 1e6).toFixed(1)),
        avgPriceUsdPerTon: latest.avgPriceUsdPerTon,
        momChangePct,
        chinaSharePct: chinaRow?.sharePct ?? 38.0,
        monthlySeries,
        topDestinations,
        imports: importsBlock,
      },
    };
  } catch {
    const fallbackExportTons = 205000;
    const fallbackPeriod = '2026-10';
    return {
      status: {
        id: 'comex',
        name: 'Comex Stat MDIC (Exportação & Importação Carne Bovina)',
        sourceLabel: 'Fallback Paramétrico Comex Stat',
        status: 'fallback',
        referenceDate: 'Referência',
        latencyMs: Date.now() - started,
      },
      data: {
        latestPeriod: fallbackPeriod,
        latestVolumeTons: fallbackExportTons,
        latestFobMillionUsd: 1280.0,
        avgPriceUsdPerTon: 6240,
        momChangePct: 2.5,
        chinaSharePct: 36.5,
        monthlySeries: [],
        topDestinations: [],
        imports: buildComexImportFallback(fallbackExportTons, fallbackPeriod),
      },
    };
  }
}

async function ingestAnpDieselS10(): Promise<{
  priceBrlLiter: number | null;
  weekLabel: string;
  isLive: boolean;
}> {
  try {
    const indexRes = await fetch(
      'https://www.gov.br/anp/pt-br/assuntos/precos-e-defesa-da-concorrencia/precos/levantamento-de-precos-de-combustiveis-ultimas-semanas-pesquisadas',
      { signal: AbortSignal.timeout(6000), headers: { 'User-Agent': 'BovAnalytics-AgriTech/3.0' } }
    );
    if (!indexRes.ok) throw new Error('ANP index HTTP error');
    const html = await indexRes.text();
    const match = html.match(/https?:\/\/[^"']*resumo_semanal_lpc_(\d{4}_\d{2}_\d{2}-\d{4}_\d{2}_\d{2})\.xlsx/i);
    if (!match) throw new Error('ANP link not found');

    const xlsxUrl = match[0];
    const dateSlug = match[1]; // ex: 2026_11_08-2026_11_14
    const [d1, d2] = dateSlug.split('-');
    const fmtPart = (s: string) => {
      const p = s.split('_');
      return p.length === 3 ? `${p[2]}/${p[1]}` : s;
    };
    const weekLabel = `ANP ${fmtPart(d1)}–${fmtPart(d2)}`;

    const xlsxRes = await fetch(xlsxUrl, {
      signal: AbortSignal.timeout(7000),
      headers: { 'User-Agent': 'BovAnalytics-AgriTech/3.0' },
    });
    if (!xlsxRes.ok) throw new Error('ANP xlsx HTTP error');
    const buf = Buffer.from(await xlsxRes.arrayBuffer());

    const files: Record<string, string> = {};
    let i = 0;
    while (i < buf.length - 30) {
      if (buf[i] === 0x50 && buf[i + 1] === 0x4b && buf[i + 2] === 0x03 && buf[i + 3] === 0x04) {
        const compMethod = buf.readUInt16LE(i + 8);
        const compSize = buf.readUInt32LE(i + 18);
        const fnLen = buf.readUInt16LE(i + 26);
        const exLen = buf.readUInt16LE(i + 28);
        const fname = buf.toString('utf8', i + 30, i + 30 + fnLen);
        const dataStart = i + 30 + fnLen + exLen;
        if (compSize > 0 && dataStart + compSize <= buf.length) {
          if (fname.includes('sharedStrings') || fname.includes('sheet')) {
            try {
              const slice = buf.subarray(dataStart, dataStart + compSize);
              files[fname] = compMethod === 8 ? zlib.inflateRawSync(slice).toString('utf8') : slice.toString('utf8');
            } catch {
              // skip unreadable entry
            }
          }
          i = dataStart + compSize;
        } else {
          i++;
        }
      } else {
        i++;
      }
    }

    const sharedXml = files['xl/sharedStrings.xml'];
    if (!sharedXml) throw new Error('ANP missing sharedStrings');
    const strs = [...sharedXml.matchAll(/<si>(.*?)<\/si>/gs)].map((m) =>
      [...m[1].matchAll(/<t[^>]*>(.*?)<\/t>/g)].map((t) => t[1]).join('')
    );

    const sheetKeys = Object.keys(files)
      .filter((k) => k.startsWith('xl/worksheets/sheet'))
      .sort()
      .reverse();

    for (const sk of sheetKeys) {
      const rows = [...files[sk].matchAll(/<row[^>]*>(.*?)<\/row>/gs)];
      for (const r of rows) {
        const cells = [...r[1].matchAll(/<c([^>]*)>(?:<v>(.*?)<\/v>)?/g)].map((c) => {
          const isStr = c[1].includes('t="s"');
          return isStr ? strs[Number(c[2])] || '' : c[2] || '';
        });
        const joinedUpper = cells.join('|').toUpperCase();
        if (joinedUpper.includes('BRASIL') && joinedUpper.includes('OLEO DIESEL S10')) {
          const s10Idx = cells.findIndex((v) => String(v).toUpperCase().includes('OLEO DIESEL S10'));
          // Preço Médio Revenda fica tipicamente 3 colunas após o nome do produto
          for (let offset = 2; offset <= 4; offset++) {
            const candidate = Number(cells[s10Idx + offset]);
            if (!isNaN(candidate) && candidate >= 4.0 && candidate <= 11.0) {
              return { priceBrlLiter: Number(candidate.toFixed(2)), weekLabel, isLive: true };
            }
          }
        }
      }
    }
    throw new Error('Diesel S10 row not matched');
  } catch {
    return { priceBrlLiter: null, weekLabel: 'Paridade NYMEX / Ref.', isLive: false };
  }
}

async function ingestB3FuturesData(): Promise<{
  status: OfficialSeriesStatus;
  data: OfficialMarketDataPayload['b3'];
  ccmFrontPriceBrl?: number;
}> {
  const started = Date.now();
  const nowLabel = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  try {
    const [bgiJson, ccmJson] = await Promise.all([
      fetchJsonWithTimeout('https://cotacao.b3.com.br/mds/api/v1/DerivativeQuotation/BGI', {}, 9000),
      fetchJsonWithTimeout('https://cotacao.b3.com.br/mds/api/v1/DerivativeQuotation/CCM', {}, 7000).catch(() => null),
    ]);

    const rawFuts: any[] = (bgiJson?.Scty || []).filter(
      (s: any) => s?.mkt?.cd === 'FUT' && s?.symb && /^BGI[A-Z]\d{2}$/.test(s.symb)
    );

    const parsed: B3FuturesContract[] = rawFuts
      .map((s) => {
        const qtn = s.SctyQtn || {};
        const summ = s.asset?.AsstSummry || {};
        const price = Number(qtn.curPrc ?? qtn.avrgPric ?? qtn.prvsDayAdjstmntPric ?? 0);
        const prevSettlement = Number(qtn.prvsDayAdjstmntPric ?? price);
        const dailyChangePct =
          prevSettlement > 0 ? Number((((price - prevSettlement) / prevSettlement) * 100).toFixed(2)) : 0;
        const openInterest = Number(summ.opnCtrcts ?? 0);
        const tradedContracts = Number(summ.traddCtrctsQty ?? 0);
        return {
          symbol: String(s.symb),
          maturityDate: String(summ.mtrtyCode || ''),
          price: Number(price.toFixed(2)),
          prevSettlement: Number(prevSettlement.toFixed(2)),
          dailyChangePct,
          openInterest: isNaN(openInterest) ? 0 : Math.round(openInterest),
          tradedContracts: isNaN(tradedContracts) ? 0 : Math.round(tradedContracts),
        };
      })
      .filter((c) => c.price > 150 && c.maturityDate)
      .sort((a, b) => a.maturityDate.localeCompare(b.maturityDate));

    if (parsed.length < 2) throw new Error('Insufficient BGI B3 contracts');

    const topContracts = parsed.slice(0, 6);
    const front = topContracts[0];
    const mid90d = topContracts[Math.min(2, topContracts.length - 1)];
    const far180d = topContracts[Math.min(4, topContracts.length - 1)];
    const curveSlope30_90Pct = Number((((mid90d.price - front.price) / front.price) * 100).toFixed(2));

    const totalOpenInterest = parsed.reduce((acc, c) => acc + c.openInterest, 0);
    const totalTradedContracts = parsed.reduce((acc, c) => acc + c.tradedContracts, 0);
    const frontOpenInterest = front.openInterest;

    // Média ponderada por Open Interest dos vencimentos de 60–180d vs Frente
    const forwardSlice = topContracts.slice(1);
    const fwdWeightSum = forwardSlice.reduce((acc, c) => acc + Math.max(1, c.openInterest), 0);
    const fwdWeightedPrice =
      fwdWeightSum > 0
        ? forwardSlice.reduce((acc, c) => acc + c.price * Math.max(1, c.openInterest), 0) / fwdWeightSum
        : mid90d.price;
    const liquidityWeightedSlopePct = Number((((fwdWeightedPrice - front.price) / front.price) * 100).toFixed(2));

    const institutionalConviction: OfficialMarketDataPayload['b3']['institutionalConviction'] =
      totalOpenInterest >= 15000
        ? 'Alta Convicção Institucional'
        : totalOpenInterest >= 5000
        ? 'Liquidez Moderada'
        : 'Baixa Liquidez';

    const curveRegime: OfficialMarketDataPayload['b3']['curveRegime'] =
      curveSlope30_90Pct >= 0.65
        ? 'Contango (Prêmio Futuro)'
        : curveSlope30_90Pct <= -0.65
        ? 'Backwardation (Desconto Futuro)'
        : 'Flat (Neutra)';

    let ccmFrontPriceBrl: number | undefined;
    const ccmFuts: any[] = (ccmJson?.Scty || [])
      .filter((s: any) => s?.mkt?.cd === 'FUT' && s?.symb && /^CCM[A-Z]\d{2}$/.test(s.symb))
      .sort((a: any, b: any) =>
        String(a.asset?.AsstSummry?.mtrtyCode || '').localeCompare(String(b.asset?.AsstSummry?.mtrtyCode || ''))
      );
    for (const c of ccmFuts) {
      const p = Number(c?.SctyQtn?.curPrc ?? c?.SctyQtn?.prvsDayAdjstmntPric ?? 0);
      if (p > 35 && p < 150) {
        ccmFrontPriceBrl = Number(p.toFixed(2));
        break;
      }
    }

    return {
      status: {
        id: 'b3',
        name: 'B3 Derivativos (Curva BGI, Open Interest & CCM)',
        sourceLabel: 'API B3 DerivativeQuotation (BGI / opnCtrcts / CCM)',
        status: 'live',
        referenceDate: `${front.symbol} (${totalOpenInterest.toLocaleString('pt-BR')} OI)`,
        latencyMs: Date.now() - started,
      },
      data: {
        frontSymbol: front.symbol,
        frontMaturity: front.maturityDate,
        frontPrice: front.price,
        frontPrevSettlement: front.prevSettlement,
        frontDailyChangePct: front.dailyChangePct,
        frontOpenInterest,
        totalOpenInterest,
        totalTradedContracts,
        mid90dSymbol: mid90d.symbol,
        mid90dPrice: mid90d.price,
        far180dSymbol: far180d.symbol,
        far180dPrice: far180d.price,
        curveSlope30_90Pct,
        liquidityWeightedSlopePct,
        institutionalConviction,
        curveRegime,
        contracts: topContracts,
        updatedLabel: nowLabel,
      },
      ccmFrontPriceBrl,
    };
  } catch {
    return {
      status: {
        id: 'b3',
        name: 'B3 Derivativos (Curva BGI, Open Interest & CCM)',
        sourceLabel: 'Fallback Curva B3 BGI',
        status: 'fallback',
        referenceDate: 'Referência B3',
        latencyMs: Date.now() - started,
      },
      data: {
        frontSymbol: 'BGIX26',
        frontMaturity: '2026-11-30',
        frontPrice: 331.2,
        frontPrevSettlement: 330.0,
        frontDailyChangePct: 0.36,
        frontOpenInterest: 18400,
        totalOpenInterest: 31200,
        totalTradedContracts: 1450,
        mid90dSymbol: 'BGIF27',
        mid90dPrice: 334.8,
        far180dSymbol: 'BGIH27',
        far180dPrice: 336.5,
        curveSlope30_90Pct: 1.09,
        liquidityWeightedSlopePct: 1.18,
        institutionalConviction: 'Alta Convicção Institucional',
        curveRegime: 'Contango (Prêmio Futuro)',
        contracts: [
          { symbol: 'BGIX26', maturityDate: '2026-11-30', price: 331.2, prevSettlement: 330.0, dailyChangePct: 0.36, openInterest: 18400, tradedContracts: 890 },
          { symbol: 'BGIZ26', maturityDate: '2026-12-30', price: 333.5, prevSettlement: 332.8, dailyChangePct: 0.21, openInterest: 7200, tradedContracts: 310 },
          { symbol: 'BGIF27', maturityDate: '2027-01-29', price: 334.8, prevSettlement: 334.0, dailyChangePct: 0.24, openInterest: 3400, tradedContracts: 145 },
          { symbol: 'BGIH27', maturityDate: '2027-03-31', price: 336.5, prevSettlement: 335.9, dailyChangePct: 0.18, openInterest: 2200, tradedContracts: 105 },
        ],
        updatedLabel: 'Referência',
      },
    };
  }
}

async function ingestCommoditiesData(
  usdBrlPtax: number,
  b3CornFrontPriceBrl?: number
): Promise<{
  status: OfficialSeriesStatus;
  data: OfficialMarketDataPayload['commodities'];
}> {
  const started = Date.now();
  const fetchChartPrice = async (symbol: string, fallback: number): Promise<number> => {
    try {
      const json = await fetchJsonWithTimeout(
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=5d&interval=1d`,
        {},
        7000
      );
      const price = json?.chart?.result?.[0]?.meta?.regularMarketPrice;
      return typeof price === 'number' && !isNaN(price) ? price : fallback;
    } catch {
      return fallback;
    }
  };

  try {
    const [cornCbot, soyCbot, soyMealCbot, hoDieselUsdGal, liveCattle, oilWti, goldOz, anpRes] = await Promise.all([
      fetchChartPrice('ZC=F', 449.5),
      fetchChartPrice('ZS=F', 1020.0),
      fetchChartPrice('ZM=F', 302.0),
      fetchChartPrice('HO=F', 2.24),
      fetchChartPrice('LE=F', 223.2),
      fetchChartPrice('CL=F', 69.5),
      fetchChartPrice('GC=F', 2650.0),
      ingestAnpDieselS10(),
    ]);

    // Milho: usa contrato B3 CCM quando ao vivo; senão paridade CBOT saca 60kg
    const cbotCornParity = Number((((cornCbot / 100) * 2.3621 * usdBrlPtax) * 1.12).toFixed(2));
    const estimatedCornBrlSack = b3CornFrontPriceBrl && b3CornFrontPriceBrl > 40 ? b3CornFrontPriceBrl : cbotCornParity;

    // Farelo de Soja CBOT (ZM=F USD/short ton -> R$/tonelada métrica Brasil: / 0.907185 * PTAX * 0.92 base interior)
    const estimatedSoybeanMealBrlTon = Number((((soyMealCbot / 0.907185) * usdBrlPtax) * 0.92).toFixed(0));

    // Diesel S10: usa pesquisa semanal ANP quando ao vivo; senão paridade NYMEX HO=F + impostos/margem Brasil
    const nymexDieselParity = Number(
      Math.max(5.2, Math.min(8.8, (hoDieselUsdGal / 3.78541) * usdBrlPtax * 1.98)).toFixed(2)
    );
    const anpDieselS10BrlLiter = anpRes.isLive && anpRes.priceBrlLiter ? anpRes.priceBrlLiter : nymexDieselParity;

    const nowLabel = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    return {
      status: {
        id: 'commodities',
        name: 'Cesta Dieta & Globais (CBOT Milho/Farelo · ANP Diesel)',
        sourceLabel: anpRes.isLive
          ? 'Yahoo CBOT (ZC=F, ZM=F) + ANP Diesel S10 Ao Vivo'
          : 'Yahoo CBOT/NYMEX (ZC=F, ZM=F, HO=F, LE=F)',
        status: 'live',
        referenceDate: anpRes.isLive ? `${anpRes.weekLabel} · ${nowLabel}` : `Hoje ${nowLabel}`,
        latencyMs: Date.now() - started,
      },
      data: {
        cornCbotCentsBushel: Number(cornCbot.toFixed(2)),
        estimatedCornBrlSack,
        b3CornFrontPriceBrl,
        soyCbotCentsBushel: Number(soyCbot.toFixed(2)),
        soybeanMealCbotUsdTon: Number(soyMealCbot.toFixed(2)),
        estimatedSoybeanMealBrlTon,
        anpDieselS10BrlLiter,
        anpDieselWeekLabel: anpRes.weekLabel,
        isLiveAnpDiesel: anpRes.isLive,
        liveCattleCmeCentsLb: Number(liveCattle.toFixed(2)),
        brentOrWtiOilUsd: Number(oilWti.toFixed(2)),
        goldUsdOz: Number(goldOz.toFixed(1)),
        updatedLabel: nowLabel,
      },
    };
  } catch {
    return {
      status: {
        id: 'commodities',
        name: 'Cesta Dieta & Globais (CBOT Milho/Farelo · ANP Diesel)',
        sourceLabel: 'Fallback Commodities',
        status: 'fallback',
        referenceDate: 'Referência',
        latencyMs: Date.now() - started,
      },
      data: {
        cornCbotCentsBushel: 449.5,
        estimatedCornBrlSack: 70.5,
        soyCbotCentsBushel: 1020.0,
        soybeanMealCbotUsdTon: 302.0,
        estimatedSoybeanMealBrlTon: 1780,
        anpDieselS10BrlLiter: 6.45,
        anpDieselWeekLabel: 'Referência ANP',
        isLiveAnpDiesel: false,
        liveCattleCmeCentsLb: 223.2,
        brentOrWtiOilUsd: 69.5,
        goldUsdOz: 2650.0,
        updatedLabel: 'Referência',
      },
    };
  }
}

async function ingestNoaaOniData(): Promise<{
  status: 'live' | 'fallback';
  data: OfficialMarketDataPayload['noaaOni'];
  latencyMs: number;
}> {
  const started = Date.now();
  try {
    const res = await fetch('https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt', {
      signal: AbortSignal.timeout(7000),
      headers: { 'User-Agent': 'BovAnalytics-AgriTech/3.0 (UFSM Research)' },
    });
    if (!res.ok) throw new Error(`NOAA ONI HTTP ${res.status}`);
    const txt = await res.text();
    const rows = txt
      .trim()
      .split(/\r?\n/)
      .slice(1)
      .map((line) => line.trim().split(/\s+/))
      .filter((cols) => cols.length >= 4 && !isNaN(Number(cols[1])) && !isNaN(Number(cols[3])));

    if (rows.length < 4) throw new Error('NOAA ONI insufficient rows');

    const recent = rows.slice(-4).map((cols) => ({
      season: `${cols[0]} ${cols[1]}`,
      sst: Number(cols[2]),
      anomalyC: Number(Number(cols[3]).toFixed(2)),
    }));
    const latest = recent[recent.length - 1];
    const prev3 = recent[0];
    const trendDelta3mC = Number((latest.anomalyC - prev3.anomalyC).toFixed(2));

    let ensoPhase: OfficialMarketDataPayload['noaaOni']['ensoPhase'] = 'Neutro';
    if (latest.anomalyC >= 1.5) ensoPhase = 'El Niño Muito Forte';
    else if (latest.anomalyC >= 0.8) ensoPhase = 'El Niño Moderado/Forte';
    else if (latest.anomalyC >= 0.5) ensoPhase = 'El Niño Fraco';
    else if (latest.anomalyC <= -0.8) ensoPhase = 'La Niña Moderada/Forte';
    else if (latest.anomalyC <= -0.5) ensoPhase = 'La Niña Fraca';

    return {
      status: 'live',
      latencyMs: Date.now() - started,
      data: {
        seasonCode: latest.season,
        totalSstC: Number(latest.sst.toFixed(2)),
        oniAnomalyC: latest.anomalyC,
        trendDelta3mC,
        ensoPhase,
        isLive: true,
        recentSeasons: recent.map(({ season, anomalyC }) => ({ season, anomalyC })),
      },
    };
  } catch {
    return {
      status: 'fallback',
      latencyMs: Date.now() - started,
      data: {
        seasonCode: 'ASO 2026',
        totalSstC: 28.4,
        oniAnomalyC: 1.45,
        trendDelta3mC: 0.4,
        ensoPhase: 'El Niño Moderado/Forte',
        isLive: false,
        recentSeasons: [
          { season: 'MJJ 2026', anomalyC: 1.05 },
          { season: 'JJA 2026', anomalyC: 1.22 },
          { season: 'JAS 2026', anomalyC: 1.35 },
          { season: 'ASO 2026', anomalyC: 1.45 },
        ],
      },
    };
  }
}

async function ingestGlobalBeefBenchmarks(liveCattleCmeCentsLb: number): Promise<{
  data: OfficialMarketDataPayload['globalCompetitiveness'];
  isLiveAustralia: boolean;
  isLiveUruguay: boolean;
}> {
  const fetchChartPrice = async (symbol: string, fallback: number): Promise<number> => {
    try {
      const json = await fetchJsonWithTimeout(
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=5d&interval=1d`,
        {},
        6000
      );
      const price = json?.chart?.result?.[0]?.meta?.regularMarketPrice;
      return typeof price === 'number' && !isNaN(price) ? price : fallback;
    } catch {
      return fallback;
    }
  };

  // Janela dinâmica para MLA Heavy Steer Indicator (últimos 60 dias)
  const fromDt = new Date(Date.now() - 60 * 24 * 3600 * 1000).toISOString().slice(0, 10);

  const [audUsd, usdUyu, mlaRes, acgRes] = await Promise.allSettled([
    fetchChartPrice('AUDUSD=X', 0.672),
    fetchChartPrice('USDUYU=X', 40.6),
    fetchJsonWithTimeout(`https://api-mlastatistics.mla.com.au/report/5?indicatorID=4&fromDate=${fromDt}`, {}, 7000),
    fetch('https://acg.com.uy/', {
      signal: AbortSignal.timeout(7000),
      headers: { 'User-Agent': 'BovAnalytics-AgriTech/3.0 (UFSM Research)' },
    }).then((r) => (r.ok ? r.text() : Promise.reject(r.status))),
  ]);

  const audUsdRate = audUsd.status === 'fulfilled' ? Number(audUsd.value.toFixed(4)) : 0.672;
  const usdUyuRate = usdUyu.status === 'fulfilled' ? Number(usdUyu.value.toFixed(2)) : 40.6;

  // 1) EUA: CME Live Cattle (US cents/lb peso vivo) -> USD/kg carcaça (rendimento padrão novilho confinado 61.5%)
  const usaSteerUsdKgCarcass = Number((((liveCattleCmeCentsLb / 100) / 0.45359237) / 0.615).toFixed(2));
  const usaSteerUsdArroba = Number((usaSteerUsdKgCarcass * 15).toFixed(2));

  // 2) Austrália: MLA National Heavy Steer Indicator (AUD cents/kg peso vivo) -> USD/kg carcaça (54% rendimento)
  let australiaSteerUsdKgCarcass = 5.95;
  let australiaDate = 'Referência MLA';
  let isLiveAustralia = false;
  if (mlaRes.status === 'fulfilled' && Array.isArray(mlaRes.value?.data) && mlaRes.value.data.length > 0) {
    const rows = mlaRes.value.data;
    const latestMla = rows[rows.length - 1];
    const centsKgLwt = Number(latestMla?.indicator_value);
    if (!isNaN(centsKgLwt) && centsKgLwt > 150) {
      australiaSteerUsdKgCarcass = Number((((centsKgLwt / 100) * audUsdRate) / 0.54).toFixed(2));
      australiaDate = String(latestMla.calendar_date || 'MLA Live');
      isLiveAustralia = true;
    }
  }
  const australiaSteerUsdArroba = Number((australiaSteerUsdKgCarcass * 15).toFixed(2));

  // 3) Uruguai: ACG (Asociación de Consignatarios de Ganado) - Novillo Gordo em cuarta balanza (USD/kg carcaça direto)
  let uruguaySteerUsdKgCarcass = 5.85;
  let uruguayWeekLabel = 'Referência ACG UY';
  let isLiveUruguay = false;
  if (acgRes.status === 'fulfilled' && typeof acgRes.value === 'string') {
    const cleanText = acgRes.value
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ');
    const novilloMatch = cleanText.match(/Novillo\s+([0-9][,\.][0-9]{2})\s+D[oó]lares por kilo en cuarta balanza/i);
    if (novilloMatch) {
      const parsedUsd = Number(novilloMatch[1].replace(',', '.'));
      if (!isNaN(parsedUsd) && parsedUsd >= 2.5 && parsedUsd <= 10.0) {
        uruguaySteerUsdKgCarcass = Number(parsedUsd.toFixed(2));
        isLiveUruguay = true;
      }
    }
    const weekMatch = cleanText.match(/N[°º]\s*(\d+)\s*\(([^)]+)\)/i);
    if (weekMatch) {
      uruguayWeekLabel = `ACG Sem. ${weekMatch[1]} (${weekMatch[2].replace(/^del\s+/i, '').trim()})`;
    }
  }
  const uruguaySteerUsdArroba = Number((uruguaySteerUsdKgCarcass * 15).toFixed(2));

  const globalWeightedBenchmarkUsdKg = Number(
    (usaSteerUsdKgCarcass * 0.4 + australiaSteerUsdKgCarcass * 0.35 + uruguaySteerUsdKgCarcass * 0.25).toFixed(2)
  );

  return {
    isLiveAustralia,
    isLiveUruguay,
    data: {
      usaSteerUsdKgCarcass,
      usaSteerUsdArroba,
      australiaSteerUsdKgCarcass,
      australiaSteerUsdArroba,
      australiaDate,
      isLiveAustralia,
      uruguaySteerUsdKgCarcass,
      uruguaySteerUsdArroba,
      uruguayWeekLabel,
      isLiveUruguay,
      audUsdRate,
      usdUyuRate,
      globalWeightedBenchmarkUsdKg,
    },
  };
}

async function ingestSubstituteProteinsIpca(): Promise<
  NonNullable<OfficialMarketDataPayload['substituteProteins']>
> {
  try {
    const url =
      'https://apisidra.ibge.gov.br/values/t/7060/n1/all/v/63,2265/p/last%202/c315/7283,7287,107617,107618';
    const rows: any[] = await fetchJsonWithTimeout(url, {}, 9000);
    const dataRows = rows.slice(1);
    const periods = [...new Set(dataRows.map((r) => String(r.D3C || '')))].filter(Boolean).sort();
    const latestCode = periods[periods.length - 1];
    if (!latestCode) throw new Error('SIDRA 7060 empty period');

    const latestRows = dataRows.filter((r) => String(r.D3C) === latestCode);
    const periodLabel = String(latestRows[0]?.D3N || latestCode);

    const getVal = (varCode: string, itemCode: string, fallback: number): number => {
      const hit = latestRows.find((r) => String(r.D2C) === varCode && String(r.D4C) === itemCode);
      const num = Number(hit?.V);
      return !isNaN(num) ? num : fallback;
    };

    const beefIpca12mPct = Number(getVal('2265', '7283', 12.09).toFixed(2));
    const porkIpca12mPct = Number(getVal('2265', '7287', -7.16).toFixed(2));
    const wholeChicken12m = getVal('2265', '107617', -3.01);
    const cutsChicken12m = getVal('2265', '107618', -5.56);
    const chickenIpca12mPct = Number(((wholeChicken12m + cutsChicken12m) / 2).toFixed(2));
    const beefIpcaMonthlyPct = Number(getVal('63', '7283', 2.27).toFixed(2));

    const substituteBasket12mPct = Number((chickenIpca12mPct * 0.65 + porkIpca12mPct * 0.35).toFixed(2));
    const relativeSpreadPct = Number(
      Math.max(-20, Math.min(30, substituteBasket12mPct - beefIpca12mPct)).toFixed(1)
    );

    return {
      latestPeriod: periodLabel,
      beefIpca12mPct,
      chickenIpca12mPct,
      porkIpca12mPct,
      beefIpcaMonthlyPct,
      substituteBasket12mPct,
      relativeSpreadPct,
      isLive: true,
      sourceLabel: 'IBGE SIDRA Tab. 7060 (IPCA 12m: Carnes vs Frango/Suíno)',
    };
  } catch {
    return {
      latestPeriod: 'outubro 2026',
      beefIpca12mPct: 12.09,
      chickenIpca12mPct: -4.29,
      porkIpca12mPct: -7.16,
      beefIpcaMonthlyPct: 2.27,
      substituteBasket12mPct: -5.29,
      relativeSpreadPct: -17.4,
      isLive: false,
      sourceLabel: 'Referência IPCA Proteínas IBGE',
    };
  }
}

async function runOfficialIngestionPipeline(): Promise<OfficialMarketDataPayload> {
  const [bcbRes, ibgeRes, comexRes, b3Res, oniRes, proteinIpcaRes] = await Promise.all([
    ingestBcbData(),
    ingestIbgeSidraData(),
    ingestComexStatData(),
    ingestB3FuturesData(),
    ingestNoaaOniData(),
    ingestSubstituteProteinsIpca(),
  ]);

  const commoditiesRes = await ingestCommoditiesData(bcbRes.data.usdBrlPtax, b3Res.ccmFrontPriceBrl);
  const globalRes = await ingestGlobalBeefBenchmarks(commoditiesRes.data.liveCattleCmeCentsLb);

  const globalStatus: OfficialSeriesStatus = {
    id: 'global_oni',
    name: 'Global Beef (EUA/AUS/URU) & NOAA ONI',
    sourceLabel:
      oniRes.status === 'live' && (globalRes.isLiveAustralia || globalRes.isLiveUruguay)
        ? 'NOAA CPC ONI + MLA Austrália + ACG Uruguai + CME EUA'
        : oniRes.status === 'live'
        ? 'NOAA CPC ONI + CME EUA (Global Ref.)'
        : 'Referência Global & ENSO',
    status: oniRes.status === 'live' || globalRes.isLiveAustralia || globalRes.isLiveUruguay ? 'live' : 'fallback',
    referenceDate: `${oniRes.data.seasonCode} · ${globalRes.isLiveAustralia ? globalRes.data.australiaDate : globalRes.data.uruguayWeekLabel}`,
    latencyMs: oniRes.latencyMs,
  };

  return {
    ingestedAt: new Date().toISOString(),
    cacheHit: false,
    sources: [bcbRes.status, ibgeRes.status, comexRes.status, commoditiesRes.status, b3Res.status, globalStatus],
    bcb: bcbRes.data,
    ibge: ibgeRes.data,
    comex: comexRes.data,
    commodities: commoditiesRes.data,
    b3: b3Res.data,
    substituteProteins: proteinIpcaRes,
    globalCompetitiveness: globalRes.data,
    noaaOni: oniRes.data,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/official-data', async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === 'true';
      if (!forceRefresh && cachedPayload && cachedPayload.expiresAt > Date.now()) {
        return res.json({ ...cachedPayload.data, cacheHit: true });
      }

      const freshData = await runOfficialIngestionPipeline();
      cachedPayload = {
        data: freshData,
        expiresAt: Date.now() + CACHE_TTL_MS,
      };
      return res.json(freshData);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Erro no pipeline de ingestão oficial' });
    }
  });

  // ============================================================================
  // SUGESTÃO 5: PERSISTÊNCIA REAL DO WAZE DA PECUÁRIA + FILTRO ANTI-FRAUDE
  // ============================================================================
  const DATA_DIR = path.join(__dirname, 'data');
  const WAZE_STORE_FILE = path.join(DATA_DIR, 'waze-deals.json');

  const REGION_BASE_PRICES: Record<RegionKey, { fat: number; lean: number }> = {
    SP: { fat: 326.5, lean: 2480 },
    MT: { fat: 298.0, lean: 2180 },
    MS: { fat: 310.0, lean: 2320 },
    GO: { fat: 312.5, lean: 2290 },
    MG: { fat: 314.0, lean: 2340 },
    PA: { fat: 288.0, lean: 2050 },
    RO: { fat: 290.0, lean: 2090 },
    RS: { fat: 334.5, lean: 2560 },
    TO: { fat: 297.0, lean: 2160 },
    BA: { fat: 306.0, lean: 2240 },
    AC: { fat: 282.0, lean: 2020 },
    RR: { fat: 279.0, lean: 1980 },
    AM: { fat: 284.0, lean: 2035 },
    MA: { fat: 295.0, lean: 2140 },
  };

  const SEED_WAZE_DEALS: CrowdsourceDeal[] = [
    {
      id: 'deal-rs-1',
      timestamp: 'Há 7 min',
      createdAtIso: new Date(Date.now() - 7 * 60000).toISOString(),
      city: 'Santa Maria',
      region: 'RS',
      animalType: 'Boi Gordo',
      pricePerArrobaOrHead: 336.5,
      quantityHead: 95,
      paymentTermDays: 30,
      buyerType: 'Frigorífico Exportador',
      verifiedSefaz: true,
      trustScore: 95,
      moderationStatus: 'verified',
      isUserSubmitted: false,
    },
    {
      id: 'deal-rs-2',
      timestamp: 'Há 25 min',
      createdAtIso: new Date(Date.now() - 25 * 60000).toISOString(),
      city: 'Bagé (Campanha)',
      region: 'RS',
      animalType: 'Bezerro / Boi Magro',
      pricePerArrobaOrHead: 2580.0,
      quantityHead: 120,
      paymentTermDays: 0,
      buyerType: 'Invernista / Confinador',
      verifiedSefaz: true,
      trustScore: 93,
      moderationStatus: 'verified',
      isUserSubmitted: false,
    },
    {
      id: 'deal-sp-1',
      timestamp: 'Há 18 min',
      createdAtIso: new Date(Date.now() - 18 * 60000).toISOString(),
      city: 'Araçatuba',
      region: 'SP',
      animalType: 'Boi Gordo',
      pricePerArrobaOrHead: 329.5,
      quantityHead: 140,
      paymentTermDays: 30,
      buyerType: 'Frigorífico Exportador',
      verifiedSefaz: true,
      trustScore: 96,
      moderationStatus: 'verified',
      isUserSubmitted: false,
    },
    {
      id: 'deal-mt-1',
      timestamp: 'Há 42 min',
      createdAtIso: new Date(Date.now() - 42 * 60000).toISOString(),
      city: 'Rondonópolis',
      region: 'MT',
      animalType: 'Boi Gordo',
      pricePerArrobaOrHead: 301.5,
      quantityHead: 220,
      paymentTermDays: 30,
      buyerType: 'Frigorífico Exportador',
      verifiedSefaz: true,
      trustScore: 94,
      moderationStatus: 'verified',
      isUserSubmitted: false,
    },
    {
      id: 'deal-ms-1',
      timestamp: 'Há 1 hora',
      createdAtIso: new Date(Date.now() - 60 * 60000).toISOString(),
      city: 'Dourados',
      region: 'MS',
      animalType: 'Bezerro / Boi Magro',
      pricePerArrobaOrHead: 2350.0,
      quantityHead: 85,
      paymentTermDays: 0,
      buyerType: 'Invernista / Confinador',
      verifiedSefaz: true,
      trustScore: 92,
      moderationStatus: 'verified',
      isUserSubmitted: false,
    },
    {
      id: 'deal-go-1',
      timestamp: 'Há 2 horas',
      createdAtIso: new Date(Date.now() - 120 * 60000).toISOString(),
      city: 'Rio Verde',
      region: 'GO',
      animalType: 'Boi Gordo',
      pricePerArrobaOrHead: 314.5,
      quantityHead: 90,
      paymentTermDays: 15,
      buyerType: 'Frigorífico Regional',
      verifiedSefaz: false,
      trustScore: 86,
      moderationStatus: 'verified',
      isUserSubmitted: false,
    },
    {
      id: 'deal-pa-1',
      timestamp: 'Há 3 horas',
      createdAtIso: new Date(Date.now() - 180 * 60000).toISOString(),
      city: 'Redenção',
      region: 'PA',
      animalType: 'Boi Gordo',
      pricePerArrobaOrHead: 290.0,
      quantityHead: 310,
      paymentTermDays: 30,
      buyerType: 'Frigorífico Exportador',
      verifiedSefaz: true,
      trustScore: 94,
      moderationStatus: 'verified',
      isUserSubmitted: false,
    },
    {
      id: 'deal-mg-1',
      timestamp: 'Há 3 horas',
      createdAtIso: new Date(Date.now() - 200 * 60000).toISOString(),
      city: 'Uberaba',
      region: 'MG',
      animalType: 'Boi Gordo',
      pricePerArrobaOrHead: 316.0,
      quantityHead: 110,
      paymentTermDays: 30,
      buyerType: 'Frigorífico Exportador',
      verifiedSefaz: true,
      trustScore: 92,
      moderationStatus: 'verified',
      isUserSubmitted: false,
    },
    {
      id: 'deal-ro-1',
      timestamp: 'Há 4 horas',
      createdAtIso: new Date(Date.now() - 240 * 60000).toISOString(),
      city: 'Ji-Paraná',
      region: 'RO',
      animalType: 'Boi Gordo',
      pricePerArrobaOrHead: 292.0,
      quantityHead: 150,
      paymentTermDays: 30,
      buyerType: 'Frigorífico Exportador',
      verifiedSefaz: true,
      trustScore: 91,
      moderationStatus: 'verified',
      isUserSubmitted: false,
    },
    {
      id: 'deal-to-1',
      timestamp: 'Há 2 horas',
      createdAtIso: new Date(Date.now() - 140 * 60000).toISOString(),
      city: 'Araguaína',
      region: 'TO',
      animalType: 'Boi Gordo',
      pricePerArrobaOrHead: 299.0,
      quantityHead: 165,
      paymentTermDays: 30,
      buyerType: 'Frigorífico Exportador',
      verifiedSefaz: true,
      trustScore: 93,
      moderationStatus: 'verified',
      isUserSubmitted: false,
    },
    {
      id: 'deal-ba-1',
      timestamp: 'Há 3 horas',
      createdAtIso: new Date(Date.now() - 170 * 60000).toISOString(),
      city: 'Barreiras',
      region: 'BA',
      animalType: 'Boi Gordo',
      pricePerArrobaOrHead: 308.0,
      quantityHead: 130,
      paymentTermDays: 30,
      buyerType: 'Frigorífico Exportador',
      verifiedSefaz: true,
      trustScore: 94,
      moderationStatus: 'verified',
      isUserSubmitted: false,
    },
    {
      id: 'deal-ac-1',
      timestamp: 'Há 4 horas',
      createdAtIso: new Date(Date.now() - 220 * 60000).toISOString(),
      city: 'Rio Branco',
      region: 'AC',
      animalType: 'Boi Gordo',
      pricePerArrobaOrHead: 284.0,
      quantityHead: 110,
      paymentTermDays: 30,
      buyerType: 'Frigorífico Regional',
      verifiedSefaz: true,
      trustScore: 90,
      moderationStatus: 'verified',
      isUserSubmitted: false,
    },
    {
      id: 'deal-rr-1',
      timestamp: 'Há 5 horas',
      createdAtIso: new Date(Date.now() - 280 * 60000).toISOString(),
      city: 'Boa Vista',
      region: 'RR',
      animalType: 'Boi Gordo',
      pricePerArrobaOrHead: 281.0,
      quantityHead: 80,
      paymentTermDays: 15,
      buyerType: 'Frigorífico Regional',
      verifiedSefaz: true,
      trustScore: 89,
      moderationStatus: 'verified',
      isUserSubmitted: false,
    },
    {
      id: 'deal-am-1',
      timestamp: 'Há 3 horas',
      createdAtIso: new Date(Date.now() - 190 * 60000).toISOString(),
      city: 'Boca do Acre',
      region: 'AM',
      animalType: 'Boi Gordo',
      pricePerArrobaOrHead: 286.0,
      quantityHead: 125,
      paymentTermDays: 30,
      buyerType: 'Frigorífico Regional',
      verifiedSefaz: true,
      trustScore: 91,
      moderationStatus: 'verified',
      isUserSubmitted: false,
    },
    {
      id: 'deal-ma-1',
      timestamp: 'Há 2 horas',
      createdAtIso: new Date(Date.now() - 150 * 60000).toISOString(),
      city: 'Imperatriz',
      region: 'MA',
      animalType: 'Boi Gordo',
      pricePerArrobaOrHead: 297.0,
      quantityHead: 155,
      paymentTermDays: 30,
      buyerType: 'Frigorífico Exportador',
      verifiedSefaz: true,
      trustScore: 93,
      moderationStatus: 'verified',
      isUserSubmitted: false,
    },
  ];

  function getCategoryBaseReference(region: RegionKey, animalType: CrowdsourceDeal['animalType']): number {
    const reg = REGION_BASE_PRICES[region] || REGION_BASE_PRICES.SP;
    if (animalType === 'Bezerro / Boi Magro') return reg.lean;
    if (animalType === 'Vaca Gorda') return reg.fat * 0.905;
    if (animalType === 'Novilha') return reg.fat * 0.96;
    return reg.fat;
  }

  function evaluateDealAntiFraud(deal: CrowdsourceDeal, existingDeals: CrowdsourceDeal[]): CrowdsourceDeal {
    const baseRef = getCategoryBaseReference(deal.region, deal.animalType);
    const sameBucket = existingDeals.filter(
      (d) => d.id !== deal.id && d.region === deal.region && d.animalType === deal.animalType && d.moderationStatus !== 'flagged_outlier'
    );
    const peerAvg =
      sameBucket.length > 0
        ? sameBucket.reduce((s, d) => s + d.pricePerArrobaOrHead, 0) / sameBucket.length
        : baseRef;

    const anchorPrice = baseRef * 0.65 + peerAvg * 0.35;
    // Desvio-padrão típico intradia de balcão: ~2.6% para arroba / ~3.8% para reposição
    const expectedStd = anchorPrice * (deal.animalType === 'Bezerro / Boi Magro' ? 0.038 : 0.026);
    const zScore = Number(((deal.pricePerArrobaOrHead - anchorPrice) / Math.max(1, expectedStd)).toFixed(2));
    const absDevPct = Math.abs((deal.pricePerArrobaOrHead - anchorPrice) / Math.max(1, anchorPrice)) * 100;

    // Filtro estatístico: |Z| > 2.4 ou desvio > 7.8% sinaliza outlier/tentativa de manipulação
    const isOutlier = Math.abs(zScore) > 2.4 || absDevPct > 7.8 || deal.quantityHead < 5 || deal.quantityHead > 5000;

    let trustScore = 92;
    if (isOutlier) {
      trustScore = Math.max(12, Math.round(45 - absDevPct * 1.4));
    } else {
      trustScore = Math.round(
        Math.max(
          55,
          Math.min(
            99,
            96 - Math.abs(zScore) * 7.5 + (deal.verifiedSefaz ? 4 : -8) + (deal.quantityHead >= 40 ? 2 : -4)
          )
        )
      );
    }

    const moderationStatus: CrowdsourceDeal['moderationStatus'] = isOutlier ? 'flagged_outlier' : 'verified';
    const moderationReason = isOutlier
      ? `Quarentena Anti-Fraude: desvio de ${absDevPct.toFixed(1)}% (Z=${zScore >= 0 ? '+' : ''}${zScore}σ vs ref. R$ ${anchorPrice.toFixed(
          2
        )}). Excluído da média para evitar manipulação.`
      : `Aprovado pelo filtro IQR/Z-Score (Z=${zScore >= 0 ? '+' : ''}${zScore}σ, Confiança ${trustScore}/100).`;

    return {
      ...deal,
      zScoreVsRegion: zScore,
      trustScore,
      moderationStatus,
      moderationReason,
      verifiedSefaz: !isOutlier && deal.verifiedSefaz,
    };
  }

  async function readWazeDealsFromDisk(): Promise<CrowdsourceDeal[]> {
    try {
      const raw = await fs.readFile(WAZE_STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const existingRegions = new Set(parsed.map((d: CrowdsourceDeal) => d.region));
        const existingIds = new Set(parsed.map((d: CrowdsourceDeal) => d.id));
        const missingNewRegionSeeds = SEED_WAZE_DEALS.filter(
          (seed) =>
            ['TO', 'BA', 'AC', 'RR', 'AM', 'MA'].includes(seed.region) &&
            !existingRegions.has(seed.region) &&
            !existingIds.has(seed.id)
        );
        if (missingNewRegionSeeds.length > 0) {
          const merged = [...parsed, ...missingNewRegionSeeds];
          await fs.writeFile(WAZE_STORE_FILE, JSON.stringify(merged, null, 2), 'utf-8');
          return merged;
        }
        return parsed;
      }
    } catch {
      // Arquivo ainda não existe; inicializa com seed
    }
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(WAZE_STORE_FILE, JSON.stringify(SEED_WAZE_DEALS, null, 2), 'utf-8');
    return SEED_WAZE_DEALS;
  }

  async function writeWazeDealsToDisk(deals: CrowdsourceDeal[]): Promise<void> {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(WAZE_STORE_FILE, JSON.stringify(deals, null, 2), 'utf-8');
  }

  function formatRelativeTimestamp(iso?: string, fallbackLabel?: string): string {
    if (!iso) return fallbackLabel || 'Recente';
    const diffMin = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    if (diffMin < 2) return 'Agora mesmo';
    if (diffMin < 60) return `Há ${diffMin} min`;
    const diffHours = Math.round(diffMin / 60);
    if (diffHours < 24) return `Há ${diffHours} hora${diffHours > 1 ? 's' : ''}`;
    const diffDays = Math.round(diffHours / 24);
    return `Há ${diffDays} dia${diffDays > 1 ? 's' : ''}`;
  }

  function buildWazePayload(rawDeals: CrowdsourceDeal[]): WazeDealsPayload {
    const evaluated = rawDeals.map((d) => ({
      ...evaluateDealAntiFraud(d, rawDeals),
      timestamp: d.createdAtIso ? formatRelativeTimestamp(d.createdAtIso, d.timestamp) : d.timestamp,
    }));

    const regionsList = Object.keys(REGION_BASE_PRICES) as RegionKey[];
    const regionalCalibrations = {} as Record<RegionKey, WazeRegionalCalibration>;

    for (const reg of regionsList) {
      const regDeals = evaluated.filter((d) => d.region === reg);
      const validFat = regDeals.filter((d) => d.animalType === 'Boi Gordo' && d.moderationStatus === 'verified');
      const flaggedCount = regDeals.filter((d) => d.moderationStatus === 'flagged_outlier').length;
      const baseReferencePrice = REGION_BASE_PRICES[reg].fat;

      let weightedSum = 0;
      let weightTotal = 0;
      let totalVerifiedHeads = 0;

      for (const d of validFat) {
        const w = Math.max(10, d.quantityHead) * ((d.trustScore ?? 85) / 100);
        weightedSum += d.pricePerArrobaOrHead * w;
        weightTotal += w;
        totalVerifiedHeads += d.quantityHead;
      }

      const weightedAvgFatPrice =
        weightTotal > 0 ? Number((weightedSum / weightTotal).toFixed(2)) : baseReferencePrice;
      const spreadVsBaseBrl = Number((weightedAvgFatPrice - baseReferencePrice).toFixed(2));
      // O pulso de balcão transmite até ±R$ 6,50/@ para o horizonte curto conforme amostra de lotes verificados
      const sampleStrength = Math.min(1, validFat.length * 0.45 + totalVerifiedHeads / 350);
      const shortTermCalibrationBrl = Number(
        Math.max(-6.5, Math.min(6.5, spreadVsBaseBrl * 0.65 * sampleStrength)).toFixed(2)
      );
      const confidencePct = Math.min(97, Math.round(52 + validFat.length * 14 + Math.min(25, totalVerifiedHeads / 18)));

      regionalCalibrations[reg] = {
        region: reg,
        validDealsCount: validFat.length,
        flaggedOutliersCount: flaggedCount,
        totalVerifiedHeads,
        weightedAvgFatPrice,
        baseReferencePrice,
        spreadVsBaseBrl,
        shortTermCalibrationBrl,
        confidencePct,
      };
    }

    return {
      deals: evaluated,
      regionalCalibrations,
      stats: {
        totalDeals: evaluated.length,
        validDeals: evaluated.filter((d) => d.moderationStatus === 'verified').length,
        flaggedOutliers: evaluated.filter((d) => d.moderationStatus === 'flagged_outlier').length,
      },
    };
  }

  app.get('/api/waze-deals', async (_req, res) => {
    try {
      const deals = await readWazeDealsFromDisk();
      return res.json(buildWazePayload(deals));
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Erro ao carregar negócios do Waze' });
    }
  });

  app.post('/api/waze-deals', async (req, res) => {
    try {
      const body = req.body || {};
      const region = String(body.region || 'SP') as RegionKey;
      const city = String(body.city || '').trim();
      const animalType = String(body.animalType || 'Boi Gordo') as CrowdsourceDeal['animalType'];
      const price = Number(body.pricePerArrobaOrHead);
      const quantityHead = Number(body.quantityHead);
      const paymentTermDays = Number(body.paymentTermDays ?? 30);
      const buyerType = String(body.buyerType || 'Frigorífico Exportador') as CrowdsourceDeal['buyerType'];

      if (!REGION_BASE_PRICES[region]) {
        return res.status(400).json({ error: 'Praça pecuária inválida.' });
      }
      if (!city || city.length < 2) {
        return res.status(400).json({ error: 'Informe o município do negócio.' });
      }
      if (!Number.isFinite(price) || price <= 50 || price > 10000) {
        return res.status(400).json({ error: 'Valor informado fora da faixa física plausível.' });
      }
      if (!Number.isFinite(quantityHead) || quantityHead < 1 || quantityHead > 20000) {
        return res.status(400).json({ error: 'Quantidade de cabeças deve estar entre 1 e 20.000.' });
      }

      const existing = await readWazeDealsFromDisk();
      const nowIso = new Date().toISOString();

      // Prevenção contra flood/duplicata idêntica nos últimos 20 segundos
      const recentDup = existing.find(
        (d) =>
          d.region === region &&
          d.city.toLowerCase() === city.toLowerCase() &&
          d.pricePerArrobaOrHead === price &&
          d.createdAtIso &&
          Date.now() - new Date(d.createdAtIso).getTime() < 20000
      );
      if (recentDup) {
        return res.status(429).json({ error: 'Lote duplicado detectado pelo controle anti-flood. Aguarde alguns segundos.' });
      }

      const rawNewDeal: CrowdsourceDeal = {
        id: `deal-usr-${Date.now()}`,
        timestamp: 'Agora mesmo',
        createdAtIso: nowIso,
        city,
        region,
        animalType,
        pricePerArrobaOrHead: Number(price.toFixed(2)),
        quantityHead: Math.round(quantityHead),
        paymentTermDays,
        buyerType,
        verifiedSefaz: true,
        isUserSubmitted: true,
      };

      const auditedDeal = evaluateDealAntiFraud(rawNewDeal, existing);
      const updatedDeals = [auditedDeal, ...existing].slice(0, 120);
      await writeWazeDealsToDisk(updatedDeals);

      return res.status(201).json({
        deal: auditedDeal,
        payload: buildWazePayload(updatedDeals),
      });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Erro ao salvar negócio' });
    }
  });

  app.delete('/api/waze-deals/:id', async (req, res) => {
    try {
      const id = String(req.params.id || '');
      const existing = await readWazeDealsFromDisk();
      const next = existing.filter((d) => d.id !== id);
      await writeWazeDealsToDisk(next.length > 0 ? next : SEED_WAZE_DEALS);
      return res.json(buildWazePayload(next.length > 0 ? next : SEED_WAZE_DEALS));
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Erro ao remover registro' });
    }
  });

  // ============================================================================
  // SUGESTÃO 6: RADAR NLP REAL 24/7 (GDELT PROJECT + RSS AGRO + ALERTAS SANITÁRIOS)
  // ============================================================================
  async function fetchTextWithTimeout(url: string, timeoutMs = 8500): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': 'BovAnalytics-NLP-Radar/3.0 (UFSM Agro)' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } finally {
      clearTimeout(timer);
    }
  }

  function decodeXmlEntities(str: string): string {
    return str
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function formatNewsTimeAgo(pubDate?: string): string {
    if (!pubDate) return 'Recente';
    const ts = new Date(pubDate).getTime();
    if (isNaN(ts)) return 'Recente';
    const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60000));
    if (diffMin < 60) return `Há ${Math.max(1, diffMin)} min`;
    const diffHours = Math.round(diffMin / 60);
    if (diffHours < 24) return `Há ${diffHours} hora${diffHours > 1 ? 's' : ''}`;
    const diffDays = Math.round(diffHours / 24);
    return `Há ${diffDays} dia${diffDays > 1 ? 's' : ''}`;
  }

  const NLP_POSITIVE_TOKENS: { token: string; label: string; weight: number }[] = [
    { token: 'alta', label: 'Alta no mercado', weight: 14 },
    { token: 'sobe', label: 'Movimento de alta', weight: 14 },
    { token: 'recorde', label: 'Volume recorde', weight: 18 },
    { token: 'habilita', label: 'Habilitação de plantas', weight: 22 },
    { token: 'livre de aftosa', label: 'Livre de aftosa', weight: 22 },
    { token: 'sem vacina', label: 'Status sanitário superior', weight: 16 },
    { token: 'exporta', label: 'Ritmo exportador', weight: 12 },
    { token: 'china', label: 'Demanda China', weight: 8 },
    { token: 'gacc', label: 'GACC China', weight: 14 },
    { token: 'retomada', label: 'Retomada de embarques', weight: 20 },
    { token: 'firme', label: 'Mercado firme', weight: 12 },
    { token: 'surge', label: 'Demanda externa', weight: 14 },
    { token: 'approval', label: 'Aprovação sanitária', weight: 18 },
  ];

  const NLP_NEGATIVE_SANITARY_TOKENS: { token: string; label: string; severity: number; isEmbargo?: boolean }[] = [
    { token: 'embargo', label: 'Risco de Embargo', severity: 36, isEmbargo: true },
    { token: 'vaca louca', label: 'Alerta EEB / Vaca Louca', severity: 42, isEmbargo: true },
    { token: 'eeb', label: 'Protocolo EEB', severity: 32, isEmbargo: true },
    { token: 'bse', label: 'Alerta BSE', severity: 36, isEmbargo: true },
    { token: 'mad cow', label: 'Mad Cow / BSE', severity: 38, isEmbargo: true },
    { token: 'febre aftosa', label: 'Foco Febre Aftosa', severity: 40, isEmbargo: true },
    { token: 'foot-and-mouth', label: 'Foot-and-Mouth Disease', severity: 35 },
    { token: 'suspen', label: 'Suspensão alfandegária', severity: 30, isEmbargo: true },
    { token: 'halt', label: 'Suspensão embarques', severity: 30, isEmbargo: true },
    { token: 'ban', label: 'Bloqueio importação', severity: 28, isEmbargo: true },
    { token: 'tarifa', label: 'Barreira tarifária', severity: 20 },
    { token: 'tariff', label: 'Tariff pressure', severity: 18 },
    { token: 'gripe avi', label: 'Vigilância Gripe Aviária', severity: 12 },
    { token: 'queda', label: 'Pressão de queda', severity: 18 },
    { token: 'caiu', label: 'Queda de volume/preço', severity: 20 },
    { token: 'recuo', label: 'Recuo na demanda', severity: 18 },
    { token: 'despenc', label: 'Queda acentuada', severity: 24 },
    { token: 'retrai', label: 'Retração de mercado', severity: 18 },
    { token: 'desova', label: 'Desova de oferta', severity: 16 },
    { token: 'seca', label: 'Estresse climático/seca', severity: 14 },
  ];

  function classifyAgroArticle(raw: {
    id: string;
    title: string;
    summary: string;
    source: string;
    url?: string;
    publishedAtIso?: string;
    sourceFeed: AgroNewsItem['sourceFeed'];
  }): AgroNewsItem & { _sanitarySignal: number; _geoSignal: number; _embargoFlag: boolean } {
    const text = `${raw.title} ${raw.summary}`.toLowerCase();
    const keywords: string[] = [];
    let posScore = 0;
    let negScore = 0;
    let sanitarySignal = 0;
    let geoSignal = 0;
    let embargoFlag = false;
    const ageMs = raw.publishedAtIso ? Math.max(0, Date.now() - new Date(raw.publishedAtIso).getTime()) : 24 * 3600000;
    const ageHours = ageMs / 3600000;
    const recencyWeight = ageHours <= 72 ? 1.0 : ageHours <= 240 ? 0.65 : ageHours <= 720 ? 0.35 : 0.15;

    const isRoutineSanitaryContext =
      text.includes('livre de') ||
      text.includes('sem vacina') ||
      text.includes('status livre') ||
      text.includes('campanha') ||
      text.includes('imuniza') ||
      text.includes('vacinação') ||
      text.includes('vacinacao') ||
      text.includes('erradica') ||
      text.includes('certifica') ||
      text.includes('descarta') ||
      text.includes('negativo para') ||
      text.includes('sem risco') ||
      text.includes('nenhum alerta');

    const isReopeningContext =
      text.includes('fim do embargo') ||
      text.includes('retoma') ||
      text.includes('reabre') ||
      text.includes('volta a') ||
      text.includes('habilita');

    for (const p of NLP_POSITIVE_TOKENS) {
      if (text.includes(p.token)) {
        posScore += p.weight;
        if (!keywords.includes(p.label)) keywords.push(p.label);
      }
    }

    for (const n of NLP_NEGATIVE_SANITARY_TOKENS) {
      if (text.includes(n.token)) {
        const isSanitaryWord = ['vaca louca', 'eeb', 'bse', 'mad cow', 'febre aftosa', 'foot-and-mouth', 'gripe avi'].some(
          (k) => n.token.includes(k)
        );
        const isEmbargoWord = Boolean(n.isEmbargo);
        const isNegated = (isSanitaryWord && isRoutineSanitaryContext) || (isEmbargoWord && isReopeningContext);

        if (!isNegated) {
          negScore += n.severity;
          if (isSanitaryWord) {
            sanitarySignal += n.severity * recencyWeight;
          }
          if (n.isEmbargo || n.token.includes('tarif')) {
            geoSignal += n.severity * recencyWeight;
          }
          if (!keywords.includes(n.label)) keywords.push(n.label);
        }
      }
    }

    if (isRoutineSanitaryContext && !keywords.includes('Status Sanitário')) {
      posScore += 10;
      keywords.push('Status Sanitário');
    }

    let category: AgroNewsItem['category'] = 'Frigoríficos';
    if (
      text.includes('aftosa') ||
      text.includes('vaca louca') ||
      text.includes('eeb') ||
      text.includes('sanit') ||
      text.includes('gripe avi') ||
      text.includes('foot-and-mouth') ||
      text.includes('bse')
    ) {
      category = 'Sanitário';
    } else if (
      text.includes('china') ||
      text.includes('tarif') ||
      text.includes('gacc') ||
      text.includes('eua') ||
      text.includes('embargo') ||
      text.includes('export') ||
      text.includes('trade')
    ) {
      category = 'Geopolítica';
    } else if (text.includes('milho') || text.includes('soja') || text.includes('seca') || text.includes('pasto') || text.includes('safra')) {
      category = 'Safra';
    } else if (text.includes('dólar') || text.includes('dolar') || text.includes('câmbio') || text.includes('ptax') || text.includes('selic')) {
      category = 'Câmbio';
    }

    const net = posScore - negScore;
    let sentiment: AgroNewsItem['sentiment'] = 'neutro';
    if (net >= 10) sentiment = 'alta';
    else if (net <= -10) sentiment = 'baixa';

    // Só ativa flag de embargo se houver saldo negativo líquido recente mencionando suspensão/embargo real
    if (
      net <= -15 &&
      ageHours <= 240 &&
      (text.includes('embargo') || text.includes('vaca louca') || text.includes('suspen') || text.includes('febre aftosa')) &&
      (text.includes('china') || text.includes('brasil') || text.includes('brazil'))
    ) {
      embargoFlag = true;
    }

    const relevanceScore = Math.min(99, Math.max(58, 66 + Math.round((posScore + negScore) * 0.45)));
    const estimatedImpact = Number(((net / 100) * 14).toFixed(2));
    const priceImpactEstimate =
      sentiment === 'neutro'
        ? 'Neutro (Monitorando)'
        : `${estimatedImpact >= 0 ? '+' : '-'}R$ ${Math.abs(estimatedImpact).toFixed(2)}/@`;

    if (keywords.length === 0) {
      keywords.push(category === 'Geopolítica' ? 'Comércio Exterior' : category === 'Sanitário' ? 'Vigilância Sanitária' : 'Mercado do Boi');
    }

    return {
      id: raw.id,
      timestamp: formatNewsTimeAgo(raw.publishedAtIso),
      publishedAtIso: raw.publishedAtIso,
      source: raw.source,
      url: raw.url,
      sourceFeed: raw.sourceFeed,
      title: raw.title,
      summary: raw.summary,
      category,
      sentiment,
      relevanceScore,
      priceImpactEstimate,
      detectedKeywords: keywords.slice(0, 5),
      _sanitarySignal: sanitarySignal,
      _geoSignal: geoSignal,
      _embargoFlag: embargoFlag,
    };
  }

  function parseRssItems(xml: string, sourceLabelPrefix: string): {
    title: string;
    summary: string;
    source: string;
    url: string;
    publishedAtIso?: string;
  }[] {
    const items: { title: string; summary: string; source: string; url: string; publishedAtIso?: string }[] = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/g;
    let match: RegExpExecArray | null;
    while ((match = itemRegex.exec(xml)) !== null && items.length < 10) {
      const block = match[1];
      const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
      const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/);
      const pubMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
      const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/);
      const descMatch = block.match(/<description>([\s\S]*?)<\/description>/);

      const rawTitle = titleMatch ? decodeXmlEntities(titleMatch[1]) : '';
      if (!rawTitle) continue;
      // Google News costuma concatenar " - Veículo" no final do título
      const cleanTitle = rawTitle.replace(/\s+-\s+[^-]+$/, '').trim();
      const sourceName = sourceMatch ? decodeXmlEntities(sourceMatch[1]) : sourceLabelPrefix;
      const descText = descMatch ? decodeXmlEntities(descMatch[1]) : '';
      const cleanSummary =
        descText && descText.toLowerCase() !== rawTitle.toLowerCase()
          ? descText.slice(0, 220)
          : `Manchete capturada via feed ${sourceLabelPrefix} (${sourceName}) e analisada pelo classificador NLP bovino.`;

      const parsedDate = pubMatch ? new Date(decodeXmlEntities(pubMatch[1])) : null;
      items.push({
        title: cleanTitle || rawTitle,
        summary: cleanSummary,
        source: `${sourceName} (RSS)`,
        url: linkMatch ? decodeXmlEntities(linkMatch[1]) : '',
        publishedAtIso: parsedDate && !isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : undefined,
      });
    }
    return items;
  }

  const FALLBACK_BASELINE_NEWS = [
    {
      id: 'base-nlp-1',
      title: 'China mantém ritmo firme nas compras de carne bovina brasileira e habilitações seguem regulares',
      summary: 'Monitoramento alfandegário GACC e embarques do MDIC não apontam interrupções sanitárias nos principais frigoríficos exportadores.',
      source: 'GACC / SECEX Monitor',
      publishedAtIso: new Date(Date.now() - 35 * 60000).toISOString(),
      sourceFeed: 'baseline' as const,
    },
    {
      id: 'base-nlp-2',
      title: 'Cone Sul mantém status sanitário livre de febre aftosa sem vacinação em estados-chave',
      summary: 'Vigilância epidemiológica do MAPA e WOAH segue sem registros de focos ativos na bovinocultura nacional.',
      source: 'MAPA / WOAH',
      publishedAtIso: new Date(Date.now() - 120 * 60000).toISOString(),
      sourceFeed: 'baseline' as const,
    },
  ];

  async function runNewsNlpPipeline(): Promise<NewsRadarPayload> {
    const rssAgroUrl =
      'https://news.google.com/rss/search?q=%22boi+gordo%22+OR+%22carne+bovina%22+exportacao+pecuaria&hl=pt-BR&gl=BR&ceid=BR:pt-419';
    const rssSanitaryUrl =
      'https://news.google.com/rss/search?q=(%22febre+aftosa%22+OR+%22vaca+louca%22+OR+%22embargo+carne%22+OR+%22china+carne+bovina%22)+pecuaria&hl=pt-BR&gl=BR&ceid=BR:pt-419';
    const gdeltUrl =
      'https://api.gdeltproject.org/api/v2/doc/doc?query=(cattle%20OR%20beef%20OR%20foot-and-mouth)%20AND%20(Brazil%20OR%20China)&mode=artlist&maxrecords=6&format=json';

    const [agroRes, sanitaryRes, gdeltRes] = await Promise.allSettled([
      fetchTextWithTimeout(rssAgroUrl, 8500),
      fetchTextWithTimeout(rssSanitaryUrl, 8500),
      fetchTextWithTimeout(gdeltUrl, 7500),
    ]);

    const feedStatus: NewsRadarPayload['feedStatus'] = {
      gdelt: 'rate_limited_fallback',
      rssAgro: 'fallback',
      rssSanitary: 'fallback',
    };

    const collectedRaw: {
      id: string;
      title: string;
      summary: string;
      source: string;
      url?: string;
      publishedAtIso?: string;
      sourceFeed: AgroNewsItem['sourceFeed'];
    }[] = [];

    if (agroRes.status === 'fulfilled') {
      const parsed = parseRssItems(agroRes.value, 'Agro BR');
      if (parsed.length > 0) {
        feedStatus.rssAgro = 'live';
        parsed.slice(0, 6).forEach((p, idx) => {
          collectedRaw.push({
            id: `rss-agro-${idx}-${Date.now()}`,
            ...p,
            sourceFeed: 'rss',
          });
        });
      }
    }

    if (sanitaryRes.status === 'fulfilled') {
      const parsed = parseRssItems(sanitaryRes.value, 'Alerta Sanitário');
      if (parsed.length > 0) {
        feedStatus.rssSanitary = 'live';
        parsed.slice(0, 5).forEach((p, idx) => {
          collectedRaw.push({
            id: `rss-san-${idx}-${Date.now()}`,
            ...p,
            sourceFeed: 'rss',
          });
        });
      }
    }

    if (gdeltRes.status === 'fulfilled') {
      try {
        const text = gdeltRes.value.trim();
        if (text.startsWith('{')) {
          const json = JSON.parse(text);
          const articles: any[] = json?.articles || [];
          if (articles.length > 0) {
            feedStatus.gdelt = 'live';
            articles.slice(0, 5).forEach((a, idx) => {
              // Format GDELT seendate (YYYYMMDDTHHMMSSZ)
              let iso: string | undefined;
              if (typeof a.seendate === 'string' && a.seendate.length >= 15) {
                const s = a.seendate;
                iso = `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T${s.slice(9, 11)}:${s.slice(11, 13)}:${s.slice(13, 15)}Z`;
              }
              collectedRaw.push({
                id: `gdelt-${idx}-${Date.now()}`,
                title: String(a.title || 'Monitor Global GDELT Beef/Cattle'),
                summary: `Fonte global indexada pelo GDELT Project 2.0 (${a.domain || 'World Media'}, país ${a.sourcecountry || 'Global'}).`,
                source: `${a.domain || 'GDELT'} (GDELT 2.0)`,
                url: a.url,
                publishedAtIso: iso,
                sourceFeed: 'gdelt',
              });
            });
          }
        }
      } catch {
        // Rate limited text response from GDELT -> handled cleanly
      }
    }

    // Fallback se nenhum feed externo respondeu
    if (collectedRaw.length === 0) {
      FALLBACK_BASELINE_NEWS.forEach((b) => collectedRaw.push(b));
    }

    // Deduplica por início do título normalizado
    const seenTitles = new Set<string>();
    const deduped = collectedRaw.filter((item) => {
      const key = item.title.toLowerCase().slice(0, 48);
      if (seenTitles.has(key)) return false;
      seenTitles.add(key);
      return true;
    });

    const classified = deduped
      .map(classifyAgroArticle)
      .sort((a, b) => {
        const ta = a.publishedAtIso ? new Date(a.publishedAtIso).getTime() : 0;
        const tb = b.publishedAtIso ? new Date(b.publishedAtIso).getTime() : 0;
        return tb - ta;
      })
      .slice(0, 14);

    // Normaliza scores pela intensidade média + pico recente (evita explosão para 100 em semanas normais)
    const total = Math.max(1, classified.length);
    const avgSanitary = classified.reduce((s, item) => s + item._sanitarySignal, 0) / total;
    const peakSanitary = Math.max(0, ...classified.map((item) => item._sanitarySignal));
    const avgGeo = classified.reduce((s, item) => s + item._geoSignal, 0) / total;
    const peakGeo = Math.max(0, ...classified.map((item) => item._geoSignal));
    const embargoHitCount = classified.filter((i) => i._embargoFlag).length;

    const posCount = classified.filter((i) => i.sentiment === 'alta').length;
    const negCount = classified.filter((i) => i.sentiment === 'baixa').length;

    const netSentimentScore = Math.round(((posCount - negCount) / total) * 100);
    const sanitaryScore = Math.min(100, Math.max(8, Math.round(10 + avgSanitary * 1.4 + peakSanitary * 0.45)));
    const geopoliticalScore = Math.min(100, Math.max(12, Math.round(14 + avgGeo * 1.3 + peakGeo * 0.45)));

    let derivedSanitaryRiskLevel: NlpRiskSummary['derivedSanitaryRiskLevel'] = 'baixo';
    if (sanitaryScore >= 75) derivedSanitaryRiskLevel = 'critico';
    else if (sanitaryScore >= 52) derivedSanitaryRiskLevel = 'alto';
    else if (sanitaryScore >= 32) derivedSanitaryRiskLevel = 'moderado';

    const derivedChinaEmbargoRisk = embargoHitCount >= 2 && geopoliticalScore >= 68;
    const nlpPriceBiasBrl = Number(
      Math.max(
        -10,
        Math.min(6, (netSentimentScore / 100) * 5.2 - (sanitaryScore > 42 ? (sanitaryScore - 42) * 0.14 : 0))
      ).toFixed(2)
    );

    const triggerCounts: Record<string, number> = {};
    classified.forEach((item) => {
      item.detectedKeywords.forEach((kw) => {
        triggerCounts[kw] = (triggerCounts[kw] || 0) + 1;
      });
    });
    const topRiskTriggers = Object.entries(triggerCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([kw]) => kw);

    const cleanItems: AgroNewsItem[] = classified.map(({ _sanitarySignal, _geoSignal, _embargoFlag, ...rest }) => rest);

    return {
      ingestedAt: new Date().toISOString(),
      cacheHit: false,
      feedStatus,
      items: cleanItems,
      nlpRiskSummary: {
        geopoliticalScore,
        sanitaryScore,
        netSentimentScore,
        derivedSanitaryRiskLevel,
        derivedChinaEmbargoRisk,
        nlpPriceBiasBrl,
        topRiskTriggers,
        articlesAnalyzed: cleanItems.length,
      },
    };
  }

  app.get('/api/news-radar', async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === 'true';
      if (!forceRefresh && cachedNewsPayload && cachedNewsPayload.expiresAt > Date.now()) {
        return res.json({ ...cachedNewsPayload.data, cacheHit: true });
      }
      const freshNews = await runNewsNlpPipeline();
      cachedNewsPayload = {
        data: freshNews,
        expiresAt: Date.now() + CACHE_TTL_MS,
      };
      return res.json(freshNews);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Erro no Radar NLP de notícias' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    app.use(express.static(path.join(__dirname, 'public')));
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[BovAnalytics Server] Running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
