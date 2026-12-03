import React, { useState } from 'react';
import {
  ExclusivePredictiveFeatures,
  RegionKey,
  UserProfileMode,
} from '../types/cattle';
import { DidacticTooltip } from './DidacticTooltip';
import { DIDACTIC_DICTIONARY } from '../data/didacticExplanations';
import {
  Factory,
  Satellite,
  CalendarClock,
  TrendingUp,
  TrendingDown,
  Radio,
  ArrowRight,
  Zap,
  Landmark,
  Activity,
  CandlestickChart,
  Wheat,
  Globe2,
  Waves,
  Scale,
  ShoppingBasket,
  Ship,
  Eye,
  EyeOff,
} from 'lucide-react';

interface ExclusiveFeaturesPanelProps {
  features: ExclusivePredictiveFeatures;
  selectedRegion: RegionKey;
  regionName: string;
  profileMode?: UserProfileMode;
  onNavigateTab?: (tab: string) => void;
}

export const ExclusiveFeaturesPanel: React.FC<ExclusiveFeaturesPanelProps> = ({
  features,
  selectedRegion,
  regionName,
  profileMode = 'rancher',
  onNavigateTab,
}) => {
  const {
    packerMargin,
    orbitalZScore,
    feedlotSeasonality,
    macroDemand,
    heiferRetention,
    b3Curve,
    carcassWeight,
    substituteProteins,
    dietBasket,
    globalCompetitive,
    oniTailClimate,
    beefImports,
  } = features;

  const formatSignedBrl = (val: number) =>
    `${val >= 0 ? '+' : '-'}R$ ${Math.abs(val).toFixed(2)}/@`;

  const packerBadgeClass =
    packerMargin.status === 'Forte Apetite Comprador'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : packerMargin.status === 'Margem Apertada'
      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
      : 'bg-amber-500/15 text-amber-300 border-amber-500/30';

  const zScoreBadgeClass =
    orbitalZScore.compositeZScore <= -0.8
      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
      : orbitalZScore.compositeZScore >= 0.6
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : 'bg-sky-500/15 text-sky-300 border-sky-500/30';

  const netFeatureAlpha = Number(
    (
      packerMargin.priceLead30dBrl +
      orbitalZScore.supplyImpactBrl +
      feedlotSeasonality.cycleImpact60_90dBrl +
      macroDemand.netMacroImpactBrl +
      heiferRetention.impact30_90dBrl +
      b3Curve.b3ImpliedLeadBrl +
      carcassWeight.effectiveSupplyImpactBrl +
      substituteProteins.retailSubstitutionBrl +
      dietBasket.supplyImpact60_90dBrl +
      globalCompetitive.exportPull90_180dBrl +
      oniTailClimate.regionalTailEffect90_180dBrl +
      beefImports.mercosulArbitrageBrl
    ).toFixed(2)
  );

  // Posição da barra de margem da indústria (de 0% a 22%)
  const packerGaugePct = Math.min(100, Math.max(4, (packerMargin.marginPct / 22) * 100));

  const [isPanelExpanded, setIsPanelExpanded] = useState<boolean>(false);
  const [expandedSubcards, setExpandedSubcards] = useState<Record<string, boolean>>({
    packer: true,
    orbital: true,
    feedlot: true,
    macro: false,
    heifer: false,
    b3: false,
    carcass: false,
    proteins: false,
    diet: false,
    global: false,
    oni: false,
    imports: false,
  });

  const toggleSubcard = (id: string) => {
    setExpandedSubcards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderToggleBtn = (isOpen: boolean, onToggle: () => void) => (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-expanded={isOpen}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-950 hover:bg-stone-800 border border-stone-700 text-stone-300 hover:text-amber-300 text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
    >
      {isOpen ? (
        <>
          <EyeOff className="w-3.5 h-3.5 text-stone-400" />
          <span>Ocultar</span>
        </>
      ) : (
        <>
          <Eye className="w-3.5 h-3.5 text-amber-400" />
          <span>Ver</span>
        </>
      )}
    </button>
  );

  return (
    <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 sm:p-6 shadow-sm space-y-5">
      {/* Cabeçalho do Módulo */}
      <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${isPanelExpanded ? 'pb-4 border-b border-stone-800' : ''}`}>
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-400">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {profileMode === 'rancher'
                ? 'SINAIS ANTECIPADOS DE MERCADO'
                : 'FEATURE STORE · ENGENHARIA PREDITIVA DE ALTO ALFA'}
            </span>
            <span>·</span>
            <span className="text-amber-400">{regionName}</span>
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-white mt-1">
            {profileMode === 'rancher'
              ? 'Termômetros Exclusivos & 12 Sinais que Antecipam a Virada do Boi'
              : 'Spread Equivalente Carcaça, Z-Score Orbital (Lag 21–45d) & Giros de Confinamento'}
          </h3>
          {!isPanelExpanded && (
            <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-stone-300">
              <span className="px-2 py-0.5 rounded bg-stone-950 border border-stone-800">
                Frigorífico: <strong className="text-amber-300 font-mono">{packerMargin.marginPct.toFixed(1)}%</strong>
              </span>
              <span className="px-2 py-0.5 rounded bg-stone-950 border border-stone-800">
                Pasto Orbital: <strong className="text-sky-300 font-mono">{orbitalZScore.compositeZScore >= 0 ? '+' : ''}{orbitalZScore.compositeZScore.toFixed(2)}σ</strong>
              </span>
              <span className="px-2 py-0.5 rounded bg-stone-950 border border-stone-800">
                Cocho Sentinel-2: <strong className="text-emerald-300 font-mono">{feedlotSeasonality.sentinelOccupationPct}%</strong>
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          {/* Saldo Líquido Transmitido ao Motor Ensemble */}
          <div className="flex items-center gap-3 bg-stone-950/80 border border-stone-800 rounded-lg px-3.5 py-2">
            <div>
              <span className="text-[10px] text-stone-400 flex items-center gap-1 uppercase tracking-wider">
                <span>{profileMode === 'rancher' ? 'Pressão Combinada na Arroba' : 'Vetor Líquido no Ensemble'}</span>
                <DidacticTooltip content={DIDACTIC_DICTIONARY.vetorLiquidoEnsemble} />
              </span>
              <span
                className={`text-sm font-mono font-bold tabular-nums ${
                  netFeatureAlpha >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatSignedBrl(netFeatureAlpha)}
              </span>
            </div>
            {netFeatureAlpha >= 0 ? (
              <TrendingUp className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <TrendingDown className="w-5 h-5 text-rose-400 shrink-0" />
            )}
          </div>
          {renderToggleBtn(isPanelExpanded, () => setIsPanelExpanded((v) => !v))}
        </div>
      </div>

      {isPanelExpanded && (
      <>
      {/* Grid das 3 Features Exclusivas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 1. Spread Equivalente Carcaça / Margem da Indústria */}
        <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Factory className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-white flex items-center gap-1">
                    <span>
                      {profileMode === 'rancher'
                        ? 'Margem do Frigorífico (Carcaça)'
                        : 'Spread Equivalente Carcaça'}
                    </span>
                    <DidacticTooltip content={DIDACTIC_DICTIONARY.margemFrigorificoCarcaca} />
                  </span>
                  <span className="text-[10px] text-stone-400 flex items-center gap-1">
                    {packerMargin.isLiveComexFed ? (
                      <>
                        <Radio className="w-2.5 h-2.5 text-emerald-400" />
                        <span className="text-emerald-400 font-medium">FOB Comex Stat + PTAX ao vivo</span>
                      </>
                    ) : (
                      <span>Paridade atacado + FOB</span>
                    )}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${packerBadgeClass}`}>
                  {packerMargin.marginPct.toFixed(1)}%
                </span>
                {renderToggleBtn(!!expandedSubcards.packer, () => toggleSubcard('packer'))}
              </div>
            </div>

            {expandedSubcards.packer && (
            <>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2.5">
                <span className="text-[10px] text-stone-400 block">Equiv. Carcaça</span>
                <span className="font-mono font-bold text-stone-100 tabular-nums">
                  R$ {packerMargin.wholesaleCarcassBrlArroba.toFixed(2)}/@
                </span>
              </div>
              <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2.5">
                <span className="text-[10px] text-stone-400 block">Spread Bruto</span>
                <span
                  className={`font-mono font-bold tabular-nums ${
                    packerMargin.spreadBrl >= 30 ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  R$ {packerMargin.spreadBrl.toFixed(2)}/@
                </span>
              </div>
            </div>

            {/* Régua de Margem da Indústria */}
            <div>
              <div className="flex justify-between text-[10px] text-stone-400 mb-1">
                <span>{packerMargin.status}</span>
                <span className="font-mono">Export. FOB: R$ {packerMargin.exportParityBrlArroba.toFixed(0)}/@</span>
              </div>
              <div className="w-full h-2 bg-stone-900 rounded-full overflow-hidden border border-stone-800">
                <div
                  className={`h-full transition-all ${
                    packerMargin.marginPct >= 13.5
                      ? 'bg-emerald-500'
                      : packerMargin.marginPct < 8.5
                      ? 'bg-rose-500'
                      : 'bg-amber-500'
                  }`}
                  style={{ width: `${packerGaugePct}%` }}
                />
              </div>
              <div className="flex justify-between text-[9px] text-stone-500 font-mono mt-1">
                <span>&lt;8.5% Aperta</span>
                <span>11% Equilíbrio</span>
                <span>15%+ Disputa Boi</span>
              </div>
            </div>

            <p className="text-[11px] text-stone-300 leading-relaxed">{packerMargin.explanation}</p>
            </>
            )}
          </div>

          <div className="pt-2.5 border-t border-stone-800/80 flex items-center justify-between text-[11px]">
            <span className="text-stone-400">Peso no Ensemble (30–60d):</span>
            <span
              className={`font-mono font-bold ${
                packerMargin.priceLead30dBrl >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatSignedBrl(packerMargin.priceLead30dBrl)}
            </span>
          </div>
        </div>

        {/* 2. Z-Score Orbital NDVI + Clima com Lag (21-45 dias) */}
        <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
                  <Satellite className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-white flex items-center gap-1">
                    <span>
                      {profileMode === 'rancher'
                        ? `Pasto Orbital & Risco de Desova (${selectedRegion})`
                        : `Z-Score Orbital NDVI + Clima (${selectedRegion})`}
                    </span>
                    <DidacticTooltip content={DIDACTIC_DICTIONARY.zScoreOrbitalClima} />
                  </span>
                  <span className="text-[10px] text-stone-400 flex items-center gap-1">
                    {orbitalZScore.isLiveClimateFed ? (
                      <>
                        <Radio className="w-2.5 h-2.5 text-emerald-400" />
                        <span className="text-emerald-400 font-medium">NASA POWER + Sentinel-2 ativo</span>
                      </>
                    ) : (
                      <span>Baseline 10 anos + Estresse Hídrico</span>
                    )}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border shrink-0 ${zScoreBadgeClass}`}>
                  {orbitalZScore.compositeZScore >= 0 ? '+' : ''}
                  {orbitalZScore.compositeZScore.toFixed(2)}σ
                </span>
                {renderToggleBtn(!!expandedSubcards.orbital, () => toggleSubcard('orbital'))}
              </div>
            </div>

            {expandedSubcards.orbital && (
            <>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
                <span className="text-[10px] text-stone-400 block">NDVI Atual</span>
                <span className="font-mono font-bold text-stone-100 tabular-nums">
                  {orbitalZScore.currentNdvi.toFixed(2)}
                </span>
                <span className="text-[9px] text-stone-500 block font-mono">
                  Média {orbitalZScore.historic10yNdvi.toFixed(2)}
                </span>
              </div>
              <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
                <span className="text-[10px] text-stone-400 block">Prob. Desova</span>
                <span
                  className={`font-mono font-bold tabular-nums ${
                    orbitalZScore.desovaProbabilityPct >= 55
                      ? 'text-rose-400'
                      : orbitalZScore.desovaProbabilityPct >= 35
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                  }`}
                >
                  {orbitalZScore.desovaProbabilityPct}%
                </span>
                <span className="text-[9px] text-stone-500 block">Lag {orbitalZScore.lagWindowDays}</span>
              </div>
              <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
                <span className="text-[10px] text-stone-400 block">Estresse Clima</span>
                <span className="font-mono font-bold text-stone-100 tabular-nums">
                  {orbitalZScore.climateStressIndex}/100
                </span>
                <span className="text-[9px] text-stone-500 block">Água / Geada</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-stone-900/60 border border-stone-800/80 rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                <span className="text-stone-400">Solo GWETTOP:</span>
                <span className={`font-mono font-bold ${orbitalZScore.soilMoisturePct < 45 ? 'text-amber-300' : 'text-sky-300'}`}>
                  {orbitalZScore.soilMoisturePct}%
                </span>
              </div>
              <div className="bg-stone-900/60 border border-stone-800/80 rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                <span className="text-stone-400">THI Bovinos:</span>
                <span className={`font-mono font-bold ${orbitalZScore.thiIndex >= 79 ? 'text-rose-400' : orbitalZScore.thiIndex >= 72 ? 'text-amber-300' : 'text-emerald-400'}`}>
                  {orbitalZScore.thiIndex} ({orbitalZScore.thiStatus.split(' ')[0]})
                </span>
              </div>
            </div>

            <p className="text-[11px] text-stone-300 leading-relaxed">{orbitalZScore.interpretation}</p>
            </>
            )}
          </div>

          <div className="pt-2.5 border-t border-stone-800/80 flex items-center justify-between text-[11px]">
            <span className="text-stone-400">Impacto Lag {orbitalZScore.lagWindowDays}:</span>
            <div className="flex items-center gap-2">
              <span
                className={`font-mono font-bold ${
                  orbitalZScore.supplyImpactBrl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatSignedBrl(orbitalZScore.supplyImpactBrl)}
              </span>
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('pasture')}
                  className="text-sky-400 hover:text-sky-300 text-[10px] font-semibold flex items-center gap-0.5 cursor-pointer"
                >
                  <span>Mapa</span>
                  <ArrowRight className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 3. Sazonalidade de Giros de Confinamento */}
        <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <CalendarClock className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-white flex items-center gap-1">
                    <span>
                      {profileMode === 'rancher'
                        ? 'Calendário dos Giros de Confinamento'
                        : 'Sazonalidade de Giros & Paridade Cocho'}
                    </span>
                    <DidacticTooltip content={DIDACTIC_DICTIONARY.girosConfinamentoSentinel} />
                  </span>
                  <span className="text-[10px] text-stone-400 flex items-center gap-1">
                    {feedlotSeasonality.isLiveSentinelFeedlot ? (
                      <>
                        <Radio className="w-2.5 h-2.5 text-emerald-400" />
                        <span className="text-emerald-400 font-medium">
                          Sentinel-2 {feedlotSeasonality.sentinelOccupationPct}% ({feedlotSeasonality.sentinelSceneDate})
                        </span>
                      </>
                    ) : (
                      <span>
                        {feedlotSeasonality.regionalProfile} · Cocho {feedlotSeasonality.sentinelOccupationPct}%
                      </span>
                    )}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold border bg-stone-900 text-amber-300 border-amber-500/30 shrink-0">
                  {feedlotSeasonality.cornParityArrobasPer10Sacks.toFixed(2)} @/10sc
                </span>
                {renderToggleBtn(!!expandedSubcards.feedlot, () => toggleSubcard('feedlot'))}
              </div>
            </div>

            {expandedSubcards.feedlot && (
            <>
            {/* Indicador de Ocupação Sentinel-2 vs Baseline */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
                <span className="text-[10px] text-stone-400 block">Cocho Sentinel-2</span>
                <span className="font-mono font-bold text-white tabular-nums">
                  {feedlotSeasonality.sentinelOccupationPct}%
                </span>
                <span className={`text-[9px] font-mono ml-1 ${feedlotSeasonality.sentinelOccupationAnomalyPct > 0 ? 'text-rose-300' : 'text-emerald-400'}`}>
                  ({feedlotSeasonality.sentinelOccupationAnomalyPct >= 0 ? '+' : ''}{feedlotSeasonality.sentinelOccupationAnomalyPct} p.p.)
                </span>
              </div>
              <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
                <span className="text-[10px] text-stone-400 block">Fase Atual</span>
                <span className="font-semibold text-[11px] text-amber-300 block truncate">
                  {feedlotSeasonality.activePhase}
                </span>
              </div>
            </div>

            {/* Mini Gráfico de Barras Sazonal (12 meses) */}
            <div className="bg-stone-900/70 border border-stone-800/80 rounded-lg p-2.5">
              <div className="flex items-center justify-between text-[10px] text-stone-400 mb-2">
                <span>Pressão de Oferta de Boi Confinado (Jan–Dez)</span>
                <span className="font-mono text-amber-300">
                  Hoje: {feedlotSeasonality.currentMonthLabel} ({feedlotSeasonality.supplyPressureIndex}%)
                </span>
              </div>
              <div className="grid grid-cols-12 gap-1 items-end h-14">
                {feedlotSeasonality.monthlyCurve.map((m) => (
                  <div
                    key={m.month}
                    title={`${m.month}: ${m.pressureIndex}% — ${m.phaseTag}`}
                    className="flex flex-col items-center justify-end h-full gap-1"
                  >
                    <div
                      className={`w-full rounded-t transition-all ${
                        m.isCurrent
                          ? 'bg-amber-400'
                          : m.isHorizon90d
                          ? 'bg-emerald-400'
                          : 'bg-stone-700'
                      }`}
                      style={{ height: `${Math.max(12, m.pressureIndex)}%` }}
                    />
                    <span
                      className={`text-[8px] font-mono ${
                        m.isCurrent
                          ? 'text-amber-300 font-bold'
                          : m.isHorizon90d
                          ? 'text-emerald-300 font-bold'
                          : 'text-stone-500'
                      }`}
                    >
                      {m.month.slice(0, 1)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between text-[9px] text-stone-400 mt-1.5">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-amber-400 inline-block" /> Mês Atual
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-emerald-400 inline-block" /> Janela +90 dias
                </span>
              </div>
            </div>

            <p className="text-[11px] text-stone-300 leading-relaxed">{feedlotSeasonality.explanation}</p>
            </>
            )}
          </div>

          <div className="pt-2.5 border-t border-stone-800/80 flex items-center justify-between text-[11px]">
            <span className="text-stone-400">Impacto Cocho/Giro (60–90d):</span>
            <span
              className={`font-mono font-bold ${
                feedlotSeasonality.cycleImpact60_90dBrl >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatSignedBrl(feedlotSeasonality.cycleImpact60_90dBrl)}
            </span>
          </div>
        </div>
      </div>

      {/* Linha 2: 9 Blocos Preditivos Oficiais & Satélite Plugados ao Ensemble (3x3) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* 4. Macro & Demanda Doméstica BCB (Selic + IPCA + Endividamento) */}
        <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-400 shrink-0">
                <Landmark className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-white flex items-center gap-1">
                  <span>
                    {profileMode === 'rancher'
                      ? 'Juros (Selic), Inflação & Bolso do Consumidor (BCB)'
                      : 'Macroeconomia & Demanda Interna (Selic · IPCA · Endividamento BCB)'}
                  </span>
                  <DidacticTooltip content={DIDACTIC_DICTIONARY.macroDemandaBcb} />
                </span>
                <span className="text-[10px] text-stone-400 flex items-center gap-1">
                  {macroDemand.isLiveBcbFed ? (
                    <>
                      <Radio className="w-2.5 h-2.5 text-emerald-400" />
                      <span className="text-emerald-400 font-medium">API SGS BCB (Séries 432, 433, 29037) ao vivo</span>
                    </>
                  ) : (
                    <span>Paramétrico BCB</span>
                  )}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border shrink-0 ${
                macroDemand.netMacroImpactBrl >= 0
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
              }`}>
                {formatSignedBrl(macroDemand.netMacroImpactBrl)}
              </span>
              {renderToggleBtn(!!expandedSubcards.macro, () => toggleSubcard('macro'))}
            </div>
          </div>

          {expandedSubcards.macro && (
          <>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Selic Meta</span>
              <span className="font-mono font-bold text-amber-300">{macroDemand.selicPct.toFixed(2)}%</span>
              <span className="text-[9px] text-stone-500 block font-mono">
                {macroDemand.carryCostBrl >= 0 ? '+' : ''}R$ {macroDemand.carryCostBrl.toFixed(2)}/@
              </span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">IPCA Mês</span>
              <span className="font-mono font-bold text-stone-100">{macroDemand.ipcaMonthlyPct.toFixed(2)}%</span>
              <span className="text-[9px] text-stone-500 block">Varejo</span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Endividamento</span>
              <span className="font-mono font-bold text-rose-300">{macroDemand.householdDebtPct.toFixed(1)}%</span>
              <span className="text-[9px] text-stone-500 block font-mono">
                {macroDemand.domesticDemandBrl >= 0 ? '+' : ''}R$ {macroDemand.domesticDemandBrl.toFixed(2)}/@
              </span>
            </div>
          </div>

          <p className="text-[11px] text-stone-300 leading-relaxed">{macroDemand.explanation}</p>
          </>
          )}
        </div>

        {/* 5. Proporção de Novilhas no Abate (IBGE SIDRA) */}
        <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-white flex items-center gap-1">
                  <span>
                    {profileMode === 'rancher'
                      ? 'Ritmo de Abate de Novilhas Jovens (IBGE)'
                      : 'Proporção de Novilhas vs. Matrizes (IBGE Tab. 1092)'}
                  </span>
                  <DidacticTooltip content={DIDACTIC_DICTIONARY.retencaoNovilhasIbge} />
                </span>
                <span className="text-[10px] text-stone-400 flex items-center gap-1">
                  {heiferRetention.isLiveIbgeFed ? (
                    <>
                      <Radio className="w-2.5 h-2.5 text-emerald-400" />
                      <span className="text-emerald-400 font-medium">SIDRA IBGE (D5C 111735) ao vivo</span>
                    </>
                  ) : (
                    <span>Referência IBGE</span>
                  )}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border shrink-0 ${
                heiferRetention.impact30_90dBrl >= 0
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
              }`}>
                30–90d: {formatSignedBrl(heiferRetention.impact30_90dBrl)}
              </span>
              {renderToggleBtn(!!expandedSubcards.heifer, () => toggleSubcard('heifer'))}
            </div>
          </div>

          {expandedSubcards.heifer && (
          <>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Novilhas/Fêmeas</span>
              <span className="font-mono font-bold text-amber-300">{heiferRetention.heiferShareOfFemalesPct.toFixed(1)}%</span>
              <span className="text-[9px] text-stone-500 block">Neutro 31.2%</span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Novilhas/Total</span>
              <span className="font-mono font-bold text-stone-100">{heiferRetention.heiferShareOfSlaughterPct.toFixed(1)}%</span>
              <span className="text-[9px] text-stone-500 block">Fêmeas {heiferRetention.femaleSharePct.toFixed(1)}%</span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Efeito 180d+</span>
              <span className={`font-mono font-bold ${heiferRetention.impact180dBrl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {formatSignedBrl(heiferRetention.impact180dBrl)}
              </span>
              <span className="text-[9px] text-stone-500 block">Ciclo futuro</span>
            </div>
          </div>

          <p className="text-[11px] text-stone-300 leading-relaxed">{heiferRetention.explanation}</p>
          </>
          )}
        </div>

        {/* 6. Estrutura Futura da B3 & Basis Regional */}
        <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
                <CandlestickChart className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-white flex items-center gap-1">
                  <span>
                    {profileMode === 'rancher'
                      ? `Curva Futura da B3 & Ágio Regional (${selectedRegion})`
                      : `Estrutura a Termo B3 (BGI) & Basis (${selectedRegion})`}
                  </span>
                  <DidacticTooltip content={DIDACTIC_DICTIONARY.b3CurvaOpenInterest} />
                </span>
                <span className="text-[10px] text-stone-400 flex items-center gap-1">
                  {b3Curve.isLiveB3Fed ? (
                    <>
                      <Radio className="w-2.5 h-2.5 text-emerald-400" />
                      <span className="text-emerald-400 font-medium">
                        B3 Derivativos ({b3Curve.frontSymbol} → {b3Curve.mid90dSymbol}) ao vivo
                      </span>
                    </>
                  ) : (
                    <span>Curva B3 Referencial</span>
                  )}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border shrink-0 ${
                b3Curve.b3ImpliedLeadBrl >= 0
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
              }`}>
                Lead: {formatSignedBrl(b3Curve.b3ImpliedLeadBrl)}
              </span>
              {renderToggleBtn(!!expandedSubcards.b3, () => toggleSubcard('b3'))}
            </div>
          </div>

          {expandedSubcards.b3 && (
          <>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Frente ({b3Curve.frontSymbol})</span>
              <span className="font-mono font-bold text-amber-300">R$ {b3Curve.frontPrice.toFixed(2)}</span>
              <span className={`text-[9px] font-mono block ${b3Curve.dailyMomentumPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {b3Curve.dailyMomentumPct >= 0 ? '+' : ''}{b3Curve.dailyMomentumPct.toFixed(2)}% dia
              </span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Open Interest B3</span>
              <span className="font-mono font-bold text-sky-300">{(b3Curve.totalOpenInterest / 1000).toFixed(1)}k OI</span>
              <span className="text-[9px] text-stone-500 block font-mono">
                {b3Curve.totalTradedContracts.toLocaleString('pt-BR')} neg. hoje
              </span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Slope Liq. / Basis</span>
              <span className={`font-mono font-bold ${b3Curve.liquidityWeightedSlopePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {b3Curve.liquidityWeightedSlopePct >= 0 ? '+' : ''}{b3Curve.liquidityWeightedSlopePct.toFixed(2)}%
              </span>
              <span className="text-[9px] text-stone-500 block font-mono">
                Basis {b3Curve.basisDeviationBrl >= 0 ? '+' : ''}{b3Curve.basisDeviationBrl.toFixed(1)}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-stone-300 leading-relaxed">{b3Curve.explanation}</p>
          </>
          )}
        </div>

        {/* 6B. Peso Médio de Carcaça Abatida (IBGE Variável 285) */}
        <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
                <Scale className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-white flex items-center gap-1">
                  <span>
                    {profileMode === 'rancher'
                      ? 'Peso Médio da Carcaça & Carne Produzida (IBGE)'
                      : 'Peso Médio de Carcaça (IBGE v285 · Tonelagem Efetiva)'}
                  </span>
                  <DidacticTooltip content={DIDACTIC_DICTIONARY.pesoCarcacaIbge} />
                </span>
                <span className="text-[10px] text-stone-400 flex items-center gap-1">
                  {carcassWeight.isLiveIbgeFed ? (
                    <>
                      <Radio className="w-2.5 h-2.5 text-emerald-400" />
                      <span className="text-emerald-400 font-medium">SIDRA Tab. 1092 (v285 kg) ao vivo</span>
                    </>
                  ) : (
                    <span>Referência IBGE Carcaça</span>
                  )}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border shrink-0 ${
                carcassWeight.effectiveSupplyImpactBrl >= 0
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
              }`}>
                Oferta: {formatSignedBrl(carcassWeight.effectiveSupplyImpactBrl)}
              </span>
              {renderToggleBtn(!!expandedSubcards.carcass, () => toggleSubcard('carcass'))}
            </div>
          </div>

          {expandedSubcards.carcass && (
          <>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Peso Médio</span>
              <span className="font-mono font-bold text-sky-300">{carcassWeight.avgCarcassWeightKg.toFixed(1)} kg</span>
              <span className="text-[9px] text-stone-500 block font-mono">
                {carcassWeight.carcassWeightQoqPct >= 0 ? '+' : ''}{carcassWeight.carcassWeightQoqPct.toFixed(2)}% QoQ
              </span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Arrobas / Cab</span>
              <span className="font-mono font-bold text-amber-300">{carcassWeight.avgCarcassArrobas.toFixed(2)} @</span>
              <span className="text-[9px] text-stone-500 block">Equil. 17.00 @</span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Carne Trimestre</span>
              <span className="font-mono font-bold text-stone-100">{(carcassWeight.totalCarcassTons / 1e6).toFixed(2)}M t</span>
              <span className="text-[9px] text-stone-500 block truncate">{carcassWeight.status.split(' ')[1]}</span>
            </div>
          </div>

          <p className="text-[11px] text-stone-300 leading-relaxed">{carcassWeight.explanation}</p>
          </>
          )}
        </div>

        {/* 6C. Spread Automático de Proteínas Substitutas (IPCA IBGE Tab. 7060) */}
        <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <ShoppingBasket className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-white flex items-center gap-1">
                  <span>
                    {profileMode === 'rancher'
                      ? 'Disputa no Açougue (Boi vs Frango & Porco)'
                      : 'Spread Proteínas Substitutas (IPCA IBGE Tab. 7060)'}
                  </span>
                  <DidacticTooltip content={DIDACTIC_DICTIONARY.proteinasSubstitutasIpca} />
                </span>
                <span className="text-[10px] text-stone-400 flex items-center gap-1">
                  {substituteProteins.isLiveIpcaFed ? (
                    <>
                      <Radio className="w-2.5 h-2.5 text-emerald-400" />
                      <span className="text-emerald-400 font-medium">IPCA {substituteProteins.latestPeriod} ao vivo</span>
                    </>
                  ) : (
                    <span>Referência IPCA Proteínas</span>
                  )}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border shrink-0 ${
                substituteProteins.retailSubstitutionBrl >= 0
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
              }`}>
                Varejo: {formatSignedBrl(substituteProteins.retailSubstitutionBrl)}
              </span>
              {renderToggleBtn(!!expandedSubcards.proteins, () => toggleSubcard('proteins'))}
            </div>
          </div>

          {expandedSubcards.proteins && (
          <>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Bovino (12m)</span>
              <span className="font-mono font-bold text-amber-300">
                {substituteProteins.beefIpca12mPct >= 0 ? '+' : ''}{substituteProteins.beefIpca12mPct.toFixed(1)}%
              </span>
              <span className="text-[9px] text-stone-500 block">IPCA Carnes</span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Frango / Suíno</span>
              <span className="font-mono font-bold text-sky-300">
                {substituteProteins.chickenIpca12mPct.toFixed(1)}% / {substituteProteins.porkIpca12mPct.toFixed(1)}%
              </span>
              <span className="text-[9px] text-stone-500 block">Concorrentes 12m</span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Spread Ativo</span>
              <span className={`font-mono font-bold ${substituteProteins.relativeSpreadPct <= -5 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {substituteProteins.relativeSpreadPct >= 0 ? '+' : ''}{substituteProteins.relativeSpreadPct.toFixed(1)}%
              </span>
              <span className="text-[9px] text-stone-500 block">Auto / What-If</span>
            </div>
          </div>

          <p className="text-[11px] text-stone-300 leading-relaxed">{substituteProteins.explanation}</p>
          </>
          )}
        </div>

        {/* 7. Cesta de Dieta Completa (Milho + Farelo Soja + Diesel S10 ANP) */}
        <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <Wheat className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-white flex items-center gap-1">
                  <span>
                    {profileMode === 'rancher'
                      ? 'Custo Completo do Cocho (Milho, Farelo & Frete Diesel)'
                      : 'Cesta de Dieta Completa + Diesel S10 ANP'}
                  </span>
                  <DidacticTooltip content={DIDACTIC_DICTIONARY.cestaDietaCocho} />
                </span>
                <span className="text-[10px] text-stone-400 flex items-center gap-1">
                  {dietBasket.isLiveAnpDiesel ? (
                    <>
                      <Radio className="w-2.5 h-2.5 text-emerald-400" />
                      <span className="text-emerald-400 font-medium">
                        {dietBasket.anpDieselWeekLabel} + Farelo CBOT (ZM=F)
                      </span>
                    </>
                  ) : (
                    <span>Milho B3/CBOT + Farelo + Diesel S10</span>
                  )}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border shrink-0 ${
                dietBasket.supplyImpact60_90dBrl >= 0
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
              }`}>
                60–90d: {formatSignedBrl(dietBasket.supplyImpact60_90dBrl)}
              </span>
              {renderToggleBtn(!!expandedSubcards.diet, () => toggleSubcard('diet'))}
            </div>
          </div>

          {expandedSubcards.diet && (
          <>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Diária Cocho Est.</span>
              <span className="font-mono font-bold text-amber-300">R$ {dietBasket.estimatedDailyCochoCostBrl.toFixed(2)}/d</span>
              <span className="text-[9px] text-stone-500 block font-mono">
                {dietBasket.dietPressurePct >= 0 ? '+' : ''}{dietBasket.dietPressurePct.toFixed(1)}% vs base
              </span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Farelo Soja</span>
              <span className="font-mono font-bold text-stone-100">R$ {dietBasket.soybeanMealBrlTon.toFixed(0)}/t</span>
              <span className="text-[9px] text-stone-500 block font-mono">Milho R$ {dietBasket.cornPriceSackBrl.toFixed(0)}/sc</span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Diesel S10 ANP</span>
              <span className="font-mono font-bold text-emerald-300">R$ {dietBasket.anpDieselS10BrlLiter.toFixed(2)}/L</span>
              <span className="text-[9px] text-stone-500 block font-mono">
                Frete x{dietBasket.dieselFreightMultiplier.toFixed(2)}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-stone-300 leading-relaxed">{dietBasket.explanation}</p>
          </>
          )}
        </div>

        {/* 8. Spread Competitivo Global (Brasil vs EUA / Austrália / Uruguai em USD) */}
        <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <Globe2 className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-white flex items-center gap-1">
                  <span>
                    {profileMode === 'rancher'
                      ? `Competitividade da Carne Brasileira no Mundo (${selectedRegion})`
                      : 'Spread Global USD/kg Carcaça (BR vs EUA · AUS · URU)'}
                  </span>
                  <DidacticTooltip content={DIDACTIC_DICTIONARY.competitividadeGlobalUsd} />
                </span>
                <span className="text-[10px] text-stone-400 flex items-center gap-1">
                  {globalCompetitive.isLiveGlobalFed ? (
                    <>
                      <Radio className="w-2.5 h-2.5 text-emerald-400" />
                      <span className="text-emerald-400 font-medium">
                        CME EUA + MLA Austrália + ACG Uruguai ao vivo
                      </span>
                    </>
                  ) : (
                    <span>Benchmark Global de Exportação</span>
                  )}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border shrink-0 ${
                globalCompetitive.exportPull90_180dBrl >= 0
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
              }`}>
                90–180d: {formatSignedBrl(globalCompetitive.exportPull90_180dBrl)}
              </span>
              {renderToggleBtn(!!expandedSubcards.global, () => toggleSubcard('global'))}
            </div>
          </div>

          {expandedSubcards.global && (
          <>
          <div className="grid grid-cols-4 gap-2 text-xs">
            <div className="bg-stone-900/80 border border-amber-500/30 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Brasil ({selectedRegion})</span>
              <span className="font-mono font-bold text-amber-300">US$ {globalCompetitive.brazilUsdKgCarcass.toFixed(2)}</span>
              <span className="text-[9px] text-emerald-400 block font-mono">
                -{globalCompetitive.competitivenessDiscountPct.toFixed(1)}% desc.
              </span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">EUA (CME)</span>
              <span className="font-mono font-bold text-stone-100">US$ {globalCompetitive.usaUsdKgCarcass.toFixed(2)}</span>
              <span className="text-[9px] text-stone-500 block font-mono">
                {globalCompetitive.spreadVsUsaUsdKg.toFixed(2)}/kg
              </span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Austrália</span>
              <span className="font-mono font-bold text-stone-100">US$ {globalCompetitive.australiaUsdKgCarcass.toFixed(2)}</span>
              <span className="text-[9px] text-stone-500 block font-mono">
                {globalCompetitive.spreadVsAusUsdKg.toFixed(2)}/kg
              </span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Uruguai</span>
              <span className="font-mono font-bold text-stone-100">US$ {globalCompetitive.uruguayUsdKgCarcass.toFixed(2)}</span>
              <span className="text-[9px] text-stone-500 block font-mono">
                {globalCompetitive.spreadVsUruUsdKg.toFixed(2)}/kg
              </span>
            </div>
          </div>

          <p className="text-[11px] text-stone-300 leading-relaxed">{globalCompetitive.explanation}</p>
          </>
          )}
        </div>

        {/* 9. Índice NOAA ONI (El Niño / La Niña) para Cauda 90–180 dias */}
        <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400 shrink-0">
                <Waves className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-white flex items-center gap-1">
                  <span>
                    {profileMode === 'rancher'
                      ? `Clima Oceânico (El Niño / La Niña NOAA) p/ ${selectedRegion}`
                      : `Índice NOAA CPC ONI · Calibração da Cauda 90–180d (${selectedRegion})`}
                  </span>
                  <DidacticTooltip content={DIDACTIC_DICTIONARY.indiceOniEnso} />
                </span>
                <span className="text-[10px] text-stone-400 flex items-center gap-1">
                  {oniTailClimate.isLiveOniFed ? (
                    <>
                      <Radio className="w-2.5 h-2.5 text-emerald-400" />
                      <span className="text-emerald-400 font-medium">
                        NOAA CPC ({oniTailClimate.seasonCode}) ao vivo
                      </span>
                    </>
                  ) : (
                    <span>Teleconexão ENSO ({oniTailClimate.seasonCode})</span>
                  )}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border shrink-0 ${
                oniTailClimate.regionalTailEffect90_180dBrl >= 0
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
              }`}>
                Cauda: {formatSignedBrl(oniTailClimate.regionalTailEffect90_180dBrl)}
              </span>
              {renderToggleBtn(!!expandedSubcards.oni, () => toggleSubcard('oni'))}
            </div>
          </div>

          {expandedSubcards.oni && (
          <>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Anomalia ONI</span>
              <span className={`font-mono font-bold ${oniTailClimate.oniAnomalyC >= 0.5 ? 'text-orange-300' : oniTailClimate.oniAnomalyC <= -0.5 ? 'text-sky-300' : 'text-stone-100'}`}>
                {oniTailClimate.oniAnomalyC >= 0 ? '+' : ''}{oniTailClimate.oniAnomalyC.toFixed(2)}°C
              </span>
              <span className="text-[9px] text-stone-500 block font-mono">
                Δ3m {oniTailClimate.trendDelta3mC >= 0 ? '+' : ''}{oniTailClimate.trendDelta3mC.toFixed(2)}°C
              </span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Regime ENSO</span>
              <span className="font-semibold text-[11px] text-amber-300 block truncate">{oniTailClimate.ensoPhase}</span>
              <span className="text-[9px] text-stone-500 block truncate">{oniTailClimate.regionalBiomeRiskTag}</span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Cauda P10–P90</span>
              <span className="font-mono font-bold text-sky-300">+{oniTailClimate.conformalTailExpansionPct}%</span>
              <span className="text-[9px] text-stone-500 block">Largura 90–180d</span>
            </div>
          </div>

          <p className="text-[11px] text-stone-300 leading-relaxed">{oniTailClimate.explanation}</p>
          </>
          )}
        </div>

        {/* 10. Taxa de Importação de Carne Bovina (Comex Stat) & Arbitragem Mercosul */}
        <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
                <Ship className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-white flex items-center gap-1">
                  <span>
                    {profileMode === 'rancher'
                      ? `Importações do Mercosul & Saldo Externo (${selectedRegion})`
                      : `Importação Carne Bovina (Comex Stat) & Arbitragem`}
                  </span>
                  <DidacticTooltip content={DIDACTIC_DICTIONARY.comexImportacaoMercosul} />
                </span>
                <span className="text-[10px] text-stone-400 flex items-center gap-1">
                  {beefImports.isLiveComexImport ? (
                    <>
                      <Radio className="w-2.5 h-2.5 text-emerald-400" />
                      <span className="text-emerald-400 font-medium">
                        MDIC Comex Stat flow:import ({beefImports.latestPeriod}) ao vivo
                      </span>
                    </>
                  ) : (
                    <span>Referência Mercosul ({beefImports.latestPeriod})</span>
                  )}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border shrink-0 ${
                beefImports.mercosulArbitrageBrl >= 0
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
              }`}>
                Teto: {formatSignedBrl(beefImports.mercosulArbitrageBrl)}
              </span>
              {renderToggleBtn(!!expandedSubcards.imports, () => toggleSubcard('imports'))}
            </div>
          </div>

          {expandedSubcards.imports && (
          <>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Importado Mês</span>
              <span className="font-mono font-bold text-amber-300">{(beefImports.importVolumeTons / 1000).toFixed(2)}k t</span>
              <span className="text-[9px] text-stone-500 block font-mono">
                {beefImports.importMomChangePct >= 0 ? '+' : ''}{beefImports.importMomChangePct.toFixed(1)}% MoM
              </span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Saldo Líquido</span>
              <span className="font-mono font-bold text-emerald-300">+{(beefImports.netTradeBalanceTons / 1000).toFixed(0)}k t</span>
              <span className="text-[9px] text-stone-500 block font-mono">
                Penetr. {beefImports.importPenetrationPct.toFixed(2)}%
              </span>
            </div>
            <div className="bg-stone-900/80 border border-stone-800/80 rounded-lg p-2">
              <span className="text-[10px] text-stone-400 block">Origem Líder</span>
              <span className="font-mono font-bold text-sky-300 truncate block">{beefImports.topOriginLabel.split(' ')[0]}</span>
              <span className="text-[9px] text-stone-500 block font-mono">
                US$ {beefImports.importAvgUsdPerTon}/t
              </span>
            </div>
          </div>

          <p className="text-[11px] text-stone-300 leading-relaxed">{beefImports.explanation}</p>
          </>
          )}
        </div>
      </div>
      </>
      )}
    </div>
  );
};
