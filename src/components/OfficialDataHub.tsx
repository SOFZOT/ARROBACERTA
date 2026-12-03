import React, { useState } from 'react';
import { OfficialMarketDataPayload, UserProfileMode } from '../types/cattle';
import { DidacticTooltip } from './DidacticTooltip';
import { DIDACTIC_DICTIONARY } from '../data/didacticExplanations';
import {
  Database,
  RefreshCw,
  Radio,
  Landmark,
  BarChart3,
  Ship,
  Globe2,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  Fuel,
  Waves,
  Eye,
  EyeOff
} from 'lucide-react';

interface OfficialDataHubProps {
  data: OfficialMarketDataPayload | null;
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
  onApplyToModel?: () => void;
  isWhatIfModified?: boolean;
  profileMode?: UserProfileMode;
}

export const OfficialDataHub: React.FC<OfficialDataHubProps> = ({
  data,
  isLoading,
  error,
  onRefresh,
  onApplyToModel,
  isWhatIfModified = false,
  profileMode = 'rancher',
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const isRancher = profileMode === 'rancher';

  const liveCount = data?.sources.filter((s) => s.status === 'live').length ?? 0;
  const totalSources = data?.sources.length ?? 6;

  return (
    <div className="bg-stone-900 border border-stone-800 rounded-xl shadow-sm overflow-hidden">
      {/* Faixa Resumida Permanente (1 linha compacta) */}
      <div className="p-3.5 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-gradient-to-r from-stone-950 via-stone-900 to-emerald-950/20">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
              isLoading
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : liveCount > 0
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : 'bg-stone-800 text-stone-300 border-stone-700'
            }`}>
              {isLoading ? (
                <RefreshCw className="w-3 h-3 animate-spin" />
              ) : (
                <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
              )}
              <span>
                {isLoading
                  ? 'Ingerindo Fontes Oficiais...'
                  : `${liveCount}/${totalSources} Fontes Oficiais Ao Vivo`}
              </span>
            </span>

            <span className="text-xs font-bold text-stone-200 hidden sm:inline-flex items-center gap-1.5">
              <span>{isRancher ? 'Dados Oficiais Conectados ao Modelo:' : 'Pipeline Oficial (B3 · BCB · IBGE · ANP · Global USD · NOAA):'}</span>
              <DidacticTooltip content={DIDACTIC_DICTIONARY.dadosOficiaisPipeline} />
            </span>
          </div>

          {/* Pílulas Numéricas Diretas */}
          {data && (
            <div className="flex items-center gap-2 flex-wrap text-[11px] font-mono">
              {data.b3 && (
                <span className="px-2 py-0.5 rounded bg-stone-950 border border-amber-500/30 text-stone-200">
                  B3 {data.b3.frontSymbol}: <strong className="text-amber-300">R$ {data.b3.frontPrice.toFixed(2)}</strong>
                  <span className={`ml-1 ${data.b3.curveSlope30_90Pct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    ({data.b3.curveSlope30_90Pct >= 0 ? '+' : ''}{data.b3.curveSlope30_90Pct.toFixed(1)}% · {(data.b3.totalOpenInterest / 1000).toFixed(1)}k OI)
                  </span>
                </span>
              )}
              <span className="px-2 py-0.5 rounded bg-stone-950 border border-stone-800 text-stone-200">
                PTAX: <strong className="text-amber-300">R$ {data.bcb.usdBrlPtax.toFixed(2)}</strong>
              </span>
              {data.ibge.avgCarcassWeightKg && (
                <span className="px-2 py-0.5 rounded bg-stone-950 border border-stone-800 text-stone-200">
                  Carcaça IBGE: <strong className="text-sky-300">{data.ibge.avgCarcassWeightKg.toFixed(1)}kg ({data.ibge.avgCarcassArrobas.toFixed(2)}@)</strong>
                </span>
              )}
              {data.substituteProteins && (
                <span className="px-2 py-0.5 rounded bg-stone-950 border border-stone-800 text-stone-200">
                  IPCA Prot.: <strong className={data.substituteProteins.relativeSpreadPct <= -5 ? 'text-rose-300' : 'text-emerald-300'}>
                    {data.substituteProteins.relativeSpreadPct >= 0 ? '+' : ''}{data.substituteProteins.relativeSpreadPct.toFixed(1)}%
                  </strong>
                </span>
              )}
              {data.globalCompetitiveness && (
                <span className="px-2 py-0.5 rounded bg-stone-950 border border-stone-800 text-stone-200">
                  Global (EUA/AUS/URU): <strong className="text-emerald-300">US$ {data.globalCompetitiveness.globalWeightedBenchmarkUsdKg.toFixed(2)}/kg</strong>
                </span>
              )}
              {data.noaaOni && (
                <span className="px-2 py-0.5 rounded bg-stone-950 border border-stone-800 text-stone-200">
                  NOAA ONI: <strong className={data.noaaOni.oniAnomalyC >= 0.8 ? 'text-orange-300' : data.noaaOni.oniAnomalyC <= -0.8 ? 'text-sky-300' : 'text-stone-200'}>
                    {data.noaaOni.oniAnomalyC >= 0 ? '+' : ''}{data.noaaOni.oniAnomalyC.toFixed(2)}°C
                  </strong>
                </span>
              )}
              <span className="px-2 py-0.5 rounded bg-stone-950 border border-stone-800 text-stone-200">
                Milho: <strong className="text-sky-300">R$ {data.commodities.estimatedCornBrlSack.toFixed(0)}/sc</strong>
              </span>
              {data.commodities.anpDieselS10BrlLiter && (
                <span className="px-2 py-0.5 rounded bg-stone-950 border border-stone-800 text-stone-200">
                  Diesel S10 ANP: <strong className="text-emerald-300">R$ {data.commodities.anpDieselS10BrlLiter.toFixed(2)}/L</strong>
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {isWhatIfModified && onApplyToModel && data && (
            <button
              type="button"
              onClick={onApplyToModel}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold cursor-pointer transition-colors"
            >
              Aplicar Dados Oficiais no Modelo
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="px-2.5 py-1.5 rounded-lg bg-stone-950 hover:bg-stone-800 border border-stone-700 text-stone-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
            title="Forçar nova ingestão no Banco Central, IBGE SIDRA, Comex Stat e CBOT"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-amber-400' : 'text-sky-400'}`} />
            <span className="hidden sm:inline">Sincronizar</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            aria-expanded={isExpanded}
            className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            {isExpanded ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{isExpanded ? 'Ocultar' : 'Ver'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="px-5 py-2.5 bg-rose-950/30 border-t border-rose-500/30 text-xs text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Painel Detalhado Expansível com todas as séries ingeridas */}
      {isExpanded && data && (
        <div className="p-4 sm:p-5 border-t border-stone-800 space-y-5 bg-stone-950/40">
          {/* Status por Fonte */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.sources.map((src) => (
              <div
                key={src.id}
                className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex items-start justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    {src.status === 'live' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    )}
                    <span className="text-xs font-bold text-white">{src.name}</span>
                  </div>
                  <span className="text-[10px] text-stone-400 block mt-0.5">{src.sourceLabel}</span>
                  <span className="text-[10px] font-mono text-sky-400 block mt-1">
                    Ref.: {src.referenceDate} · {src.latencyMs}ms
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Grid dos 4 Blocos Oficiais */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* 1. BCB + Commodities Globais */}
            <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Landmark className="w-4 h-4 text-amber-400" />
                  <span>1. Macroeconomia (BCB SGS) & Futuros Globais</span>
                  <DidacticTooltip content={DIDACTIC_DICTIONARY.ptaxCambio} />
                </span>
                <span className="text-[10px] font-mono text-stone-400">PTAX {data.bcb.usdDate}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg bg-stone-900/70 border border-stone-800/80">
                  <span className="text-[10px] text-stone-400 block">Dólar PTAX (BCB 1)</span>
                  <span className="text-base font-bold font-mono text-white">R$ {data.bcb.usdBrlPtax.toFixed(4)}</span>
                  <span className={`text-[10px] font-mono flex items-center gap-0.5 ${data.bcb.usdChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {data.bcb.usdChangePct >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                    {data.bcb.usdChangePct >= 0 ? '+' : ''}{data.bcb.usdChangePct}% dia
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-stone-900/70 border border-stone-800/80">
                  <span className="text-[10px] text-stone-400 block">Euro PTAX (BCB 21619)</span>
                  <span className="text-base font-bold font-mono text-white">R$ {data.bcb.eurBrlPtax.toFixed(4)}</span>
                  <span className="text-[10px] text-stone-500 block">{data.bcb.eurDate}</span>
                </div>

                <div className="p-2.5 rounded-lg bg-stone-900/70 border border-stone-800/80">
                  <span className="text-[10px] text-stone-400 block">Selic Meta (BCB 432)</span>
                  <span className="text-base font-bold font-mono text-amber-300">{data.bcb.selicPct.toFixed(2)}% a.a.</span>
                  <span className="text-[10px] text-stone-500 block">IPCA mês: {data.bcb.ipcaMonthlyPct}%</span>
                </div>

                <div className="p-2.5 rounded-lg bg-stone-900/70 border border-stone-800/80">
                  <span className="text-[10px] text-stone-400 block">Endividamento Famílias</span>
                  <span className="text-base font-bold font-mono text-rose-300">{data.bcb.householdDebtPct.toFixed(1)}%</span>
                  <span className="text-[10px] text-stone-500 block">Poder de compra ({data.bcb.householdDebtDate})</span>
                </div>

                <div className="p-2.5 rounded-lg bg-stone-900/70 border border-stone-800/80">
                  <span className="text-[10px] text-stone-400 block">Milho & Farelo Soja</span>
                  <span className="text-sm font-bold font-mono text-emerald-300 block">
                    R$ {data.commodities.estimatedCornBrlSack.toFixed(2)}/sc
                  </span>
                  <span className="text-[10px] text-stone-400 font-mono">
                    Farelo: R$ {(data.commodities.estimatedSoybeanMealBrlTon ?? 2180).toFixed(0)}/t ({data.commodities.soybeanMealCbotUsdTon ?? 315}$/st)
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-stone-900/70 border border-stone-800/80">
                  <span className="text-[10px] text-stone-400 block flex items-center gap-1">
                    <Fuel className="w-3 h-3 text-amber-400" />
                    <span>Diesel S10 (ANP) · CME</span>
                  </span>
                  <span className="text-sm font-bold font-mono text-sky-300 block">
                    R$ {(data.commodities.anpDieselS10BrlLiter ?? 6.24).toFixed(2)}/L
                  </span>
                  <span className="text-[10px] text-stone-400 font-mono truncate block">
                    {data.commodities.anpDieselWeekLabel ?? 'ANP Semanal'} · CME {data.commodities.liveCattleCmeCentsLb}¢
                  </span>
                </div>
              </div>
            </div>

            {/* 2. IBGE SIDRA Tabela 1092 */}
            <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                <span className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-sky-400" />
                  <span>2. IBGE SIDRA — Abate Trimestral de Bovinos (Tab. 1092)</span>
                  <DidacticTooltip content={DIDACTIC_DICTIONARY.ibgeAbateCarcaca} />
                </span>
                <span className="text-[10px] font-mono text-stone-400">{data.ibge.latestQuarter}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-stone-900/70 border border-stone-800/80">
                  <span className="text-[10px] text-stone-400 block">Abate Total Brasil</span>
                  <span className="text-base font-bold font-mono text-white">
                    {(data.ibge.totalSlaughterHeads / 1e6).toFixed(2)}M cab
                  </span>
                  <span className={`text-[10px] font-mono ${data.ibge.qoqChangePct >= 0 ? 'text-amber-300' : 'text-emerald-400'}`}>
                    {data.ibge.qoqChangePct >= 0 ? '+' : ''}{data.ibge.qoqChangePct}% vs trim. ant.
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-stone-900/70 border border-stone-800/80">
                  <span className="text-[10px] text-stone-400 block">% Abate Fêmeas</span>
                  <span className={`text-base font-bold font-mono ${data.ibge.femaleSlaughterPct >= 46 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {data.ibge.femaleSlaughterPct.toFixed(2)}%
                  </span>
                  <span className="text-[10px] text-stone-400 block">
                    {data.ibge.femaleSlaughterPct >= 46 ? 'Liquidação matrizes' : 'Retenção fêmeas'}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-stone-900/70 border border-stone-800/80">
                  <span className="text-[10px] text-stone-400 block">Novilhas (IBGE)</span>
                  <span className="text-base font-bold font-mono text-amber-300">
                    {(data.ibge.heiferShareOfFemalesPct ?? 33.4).toFixed(1)}%
                  </span>
                  <span className="text-[10px] text-stone-400 block">
                    {(data.ibge.heiferSlaughterPct ?? 16.38).toFixed(1)}% do abate total
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-stone-900/70 border border-stone-800/80">
                  <span className="text-[10px] text-stone-400 block">Peso Carcaça (v285)</span>
                  <span className="text-base font-bold font-mono text-sky-300">
                    {(data.ibge.avgCarcassWeightKg ?? 257.25).toFixed(1)} kg
                  </span>
                  <span className="text-[10px] text-stone-400 font-mono block">
                    {(data.ibge.avgCarcassArrobas ?? 17.15).toFixed(2)} @/cab ({data.ibge.carcassWeightQoqPct >= 0 ? '+' : ''}{(data.ibge.carcassWeightQoqPct ?? 0).toFixed(2)}%)
                  </span>
                </div>
              </div>

              {data.substituteProteins && (
                <div className="p-2.5 rounded-lg bg-stone-900/75 border border-stone-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="font-sans font-semibold text-stone-300">
                    IPCA Proteínas ({data.substituteProteins.latestPeriod}):
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-stone-300">
                      Bovino 12m: <strong className="text-amber-300">{data.substituteProteins.beefIpca12mPct >= 0 ? '+' : ''}{data.substituteProteins.beefIpca12mPct}%</strong>
                    </span>
                    <span className="text-stone-300">
                      Frango: <strong className="text-sky-300">{data.substituteProteins.chickenIpca12mPct >= 0 ? '+' : ''}{data.substituteProteins.chickenIpca12mPct}%</strong>
                    </span>
                    <span className="text-stone-300">
                      Suíno: <strong className="text-sky-300">{data.substituteProteins.porkIpca12mPct >= 0 ? '+' : ''}{data.substituteProteins.porkIpca12mPct}%</strong>
                    </span>
                    <span className={`px-1.5 py-0.5 rounded font-bold ${data.substituteProteins.relativeSpreadPct <= -5 ? 'bg-rose-500/15 text-rose-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                      Spread: {data.substituteProteins.relativeSpreadPct >= 0 ? '+' : ''}{data.substituteProteins.relativeSpreadPct}%
                    </span>
                  </div>
                </div>
              )}

              {data.ibge.quarters.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] text-stone-400 font-semibold block">
                    Evolução Trimestral Oficial (% Fêmeas & Peso Médio Carcaça):
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {data.ibge.quarters.slice(-4).map((q) => (
                      <div key={q.quarterCode} className="p-2 rounded bg-stone-900 border border-stone-800 text-[10px] font-mono">
                        <span className="text-stone-400 block truncate">{q.quarterLabel}</span>
                        <span className="text-white font-bold block">{(q.totalHeads / 1e6).toFixed(2)}M cab</span>
                        <span className="text-rose-300 font-semibold block">{q.femaleSharePct}% fêmeas</span>
                        {q.avgCarcassWeightKg && (
                          <span className="text-sky-300">{q.avgCarcassWeightKg.toFixed(1)}kg ({q.avgCarcassArrobas?.toFixed(2)}@)</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 3. Comex Stat MDIC */}
            <div className="lg:col-span-2 bg-stone-950/70 border border-stone-800 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-2">
                <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <Ship className="w-4 h-4 text-emerald-400" />
                  <span>3. Comex Stat (MDIC) — Exportação & Importação de Carne Bovina</span>
                  <DidacticTooltip content={DIDACTIC_DICTIONARY.comexBalancaCarne} />
                </span>
                <span className="text-[10px] font-mono text-stone-400">
                  Último mês: {data.comex.latestPeriod} · Preço Médio FOB: US$ {data.comex.avgPriceUsdPerTon.toLocaleString()}/t
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Série Mensal */}
                <div className="md:col-span-7 space-y-2">
                  <span className="text-[11px] font-semibold text-stone-300 block">
                    Embarques Mensais (Toneladas & Receita FOB):
                  </span>
                  {data.comex.monthlySeries.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {data.comex.monthlySeries.slice(-6).map((m) => (
                        <div key={m.period} className="p-2.5 rounded-lg bg-stone-900 border border-stone-800 text-xs font-mono">
                          <span className="text-[10px] text-stone-400 block">{m.period}</span>
                          <span className="text-sm font-bold text-white block">{m.volumeTons.toLocaleString()} t</span>
                          <span className="text-[10px] text-emerald-400">
                            US$ {(m.fobUsd / 1e6).toFixed(0)}M (${m.avgPriceUsdPerTon}/t)
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg bg-stone-900/70 border border-stone-800 text-xs text-stone-400">
                      Referência consolidada: {(data.comex.latestVolumeTons / 1000).toFixed(0)}k t no período {data.comex.latestPeriod} (US$ {data.comex.latestFobMillionUsd}M FOB).
                    </div>
                  )}
                </div>

                {/* Top 5 Países Destino */}
                <div className="md:col-span-5 space-y-2">
                  <span className="text-[11px] font-semibold text-stone-300 flex items-center gap-1.5">
                    <Globe2 className="w-3.5 h-3.5 text-amber-400" />
                    <span>Principais Destinos (Último Trimestre):</span>
                  </span>
                  {data.comex.topDestinations.length > 0 ? (
                    <div className="space-y-1.5">
                      {data.comex.topDestinations.map((dest) => (
                        <div key={dest.country} className="flex items-center justify-between text-xs p-1.5 rounded bg-stone-900/70 border border-stone-800/80">
                          <span className="font-semibold text-stone-200">{dest.country}</span>
                          <div className="flex items-center gap-2 font-mono text-[11px]">
                            <span className="text-stone-400">{dest.volumeTons.toLocaleString()} t</span>
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-bold">
                              {dest.sharePct}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg bg-stone-900/70 border border-stone-800 text-xs text-stone-400">
                      Participação histórica China: ~{data.comex.chinaSharePct}% dos embarques totais.
                    </div>
                  )}
                </div>
              </div>

              {data.comex.imports && (
                <div className="pt-3 border-t border-stone-800/80 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  <div className="md:col-span-7 flex flex-wrap items-center gap-3 text-xs">
                    <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-sky-300 text-[10px] font-bold">
                      {data.comex.imports.isLive ? 'Importações Comex (Ao Vivo)' : 'Importações Mercosul (Ref.)'}
                    </span>
                    <span className="font-mono text-stone-200">
                      Importado ({data.comex.imports.latestPeriod}):{' '}
                      <strong className="text-amber-300">{data.comex.imports.latestVolumeTons.toLocaleString('pt-BR')} t</strong>{' '}
                      (US$ {data.comex.imports.latestFobMillionUsd.toFixed(1)}M · ${data.comex.imports.avgPriceUsdPerTon}/t)
                    </span>
                    <span className="font-mono text-emerald-400">
                      Balança Líquida: +{(data.comex.imports.netTradeBalanceTons / 1000).toFixed(1)}k t ({data.comex.imports.importPenetrationPct.toFixed(2)}% imp/exp)
                    </span>
                  </div>
                  <div className="md:col-span-5 flex flex-wrap gap-1.5 justify-start md:justify-end">
                    {data.comex.imports.topOrigins.slice(0, 3).map((orig) => (
                      <span
                        key={orig.country}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-stone-900 border border-stone-800 text-stone-300"
                      >
                        {orig.country}: {orig.sharePct.toFixed(0)}%
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {/* 4. Curva Futura B3 (BGI Boi Gordo + Open Interest + CCM Milho) */}
            {data.b3 && (
              <div className="lg:col-span-2 bg-stone-950/70 border border-stone-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-2">
                  <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-amber-400" />
                    <span>4. B3 Derivativos — Curva BGI, Contratos em Aberto (Open Interest) & Milho CCM</span>
                    <DidacticTooltip content={DIDACTIC_DICTIONARY.b3CurvaOpenInterest} />
                  </span>
                  <span className="text-[10px] font-mono text-stone-400">
                    OI Total: <strong className="text-amber-300">{data.b3.totalOpenInterest.toLocaleString('pt-BR')}</strong> ({data.b3.totalTradedContracts.toLocaleString('pt-BR')} neg. hoje · {data.b3.institutionalConviction}) · Slope Liq.:{' '}
                    <strong className={data.b3.liquidityWeightedSlopePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                      {data.b3.liquidityWeightedSlopePct >= 0 ? '+' : ''}{data.b3.liquidityWeightedSlopePct.toFixed(2)}%
                    </strong>
                    {data.commodities.b3CornFrontPriceBrl ? ` · Milho CCM: R$ ${data.commodities.b3CornFrontPriceBrl.toFixed(2)}/sc` : ''}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {data.b3.contracts.slice(0, 6).map((c, idx) => (
                    <div
                      key={c.symbol}
                      className={`p-2.5 rounded-lg border text-xs font-mono ${
                        idx === 0
                          ? 'bg-amber-500/10 border-amber-500/35'
                          : 'bg-stone-900/75 border-stone-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white">{c.symbol}</span>
                        <span className={`text-[10px] ${c.dailyChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {c.dailyChangePct >= 0 ? '+' : ''}{c.dailyChangePct.toFixed(2)}%
                        </span>
                      </div>
                      <span className="text-base font-bold text-amber-300 block mt-0.5">
                        R$ {c.price.toFixed(2)}
                      </span>
                      <span className="text-[10px] text-sky-300 block mt-0.5">
                        OI: {c.openInterest.toLocaleString('pt-BR')} · Neg: {c.tradedContracts}
                      </span>
                      <span className="text-[10px] text-stone-500 block">Venc. {c.maturityDate}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 5. Competitividade Global em USD (EUA · Austrália · Uruguai) & Índice NOAA ONI */}
            {(data.globalCompetitiveness || data.noaaOni) && (
              <div className="lg:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-4">
                {data.globalCompetitiveness && (
                  <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-2">
                      <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                        <Globe2 className="w-4 h-4 text-emerald-400" />
                        <span>5A. Boi Global em USD/kg Carcaça (EUA · Austrália · Uruguai)</span>
                        <DidacticTooltip content={DIDACTIC_DICTIONARY.competitividadeGlobalUsd} />
                      </span>
                      <span className="text-[10px] font-mono text-stone-400">
                        AUD/USD {data.globalCompetitiveness.audUsdRate} · USD/UYU {data.globalCompetitiveness.usdUyuRate}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5 text-xs font-mono">
                      <div className="p-2.5 rounded-lg bg-stone-900/75 border border-stone-800">
                        <span className="text-[10px] font-sans text-stone-400 block">EUA (CME LE=F)</span>
                        <span className="text-sm font-bold text-white block">
                          US$ {data.globalCompetitiveness.usaSteerUsdKgCarcass.toFixed(2)}/kg
                        </span>
                        <span className="text-[10px] text-stone-400">
                          US$ {data.globalCompetitiveness.usaSteerUsdArroba.toFixed(1)}/@ eq.
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-stone-900/75 border border-stone-800">
                        <span className="text-[10px] font-sans text-stone-400 block">Austrália (MLA)</span>
                        <span className="text-sm font-bold text-amber-300 block">
                          US$ {data.globalCompetitiveness.australiaSteerUsdKgCarcass.toFixed(2)}/kg
                        </span>
                        <span className="text-[10px] text-stone-400 truncate block">
                          {data.globalCompetitiveness.australiaDate}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-stone-900/75 border border-stone-800">
                        <span className="text-[10px] font-sans text-stone-400 block">Uruguai (ACG)</span>
                        <span className="text-sm font-bold text-sky-300 block">
                          US$ {data.globalCompetitiveness.uruguaySteerUsdKgCarcass.toFixed(2)}/kg
                        </span>
                        <span className="text-[10px] text-stone-400 truncate block">
                          {data.globalCompetitiveness.uruguayWeekLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {data.noaaOni && (
                  <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-2">
                      <span className="text-xs font-bold text-orange-300 flex items-center gap-1.5">
                        <Waves className="w-4 h-4 text-orange-400" />
                        <span>5B. Índice NOAA CPC ONI (El Niño / La Niña · Cauda 90–180d)</span>
                        <DidacticTooltip content={DIDACTIC_DICTIONARY.indiceOniEnso} />
                      </span>
                      <span className="text-[10px] font-mono text-amber-300 font-bold">
                        {data.noaaOni.ensoPhase} ({data.noaaOni.seasonCode})
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-2 text-xs font-mono">
                      {data.noaaOni.recentSeasons.map((s, i) => {
                        const isLast = i === data.noaaOni.recentSeasons.length - 1;
                        return (
                          <div
                            key={s.season}
                            className={`p-2 rounded-lg border ${
                              isLast ? 'bg-orange-500/10 border-orange-500/35' : 'bg-stone-900/75 border-stone-800'
                            }`}
                          >
                            <span className="text-[10px] text-stone-400 block">{s.season}</span>
                            <span className={`text-sm font-bold ${s.anomalyC >= 0.5 ? 'text-orange-300' : s.anomalyC <= -0.5 ? 'text-sky-300' : 'text-stone-200'}`}>
                              {s.anomalyC >= 0 ? '+' : ''}{s.anomalyC.toFixed(2)}°C
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
