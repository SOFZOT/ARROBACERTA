import React, { useState } from 'react';
import {
  TimeSeriesPoint,
  UserProfileMode,
  AnimalCategoryKey,
  EnsembleBreakdown,
  WalkForwardHorizon,
  HorizonAccuracyMetric,
} from '../types/cattle';
import { ANIMAL_CATEGORIES } from '../utils/predictionEngine';
import { TrendingUp, TrendingDown, Sparkles, Calendar, Cpu, Layers, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { DidacticTooltip } from './DidacticTooltip';
import { DIDACTIC_DICTIONARY } from '../data/didacticExplanations';

interface PriceForecastCardProps {
  points: TimeSeriesPoint[];
  currentFatPrice: number;
  currentLeanPrice: number;
  projectedFat7d?: number;
  projectedFat15d?: number;
  projectedFat30d: number;
  projectedFat45d?: number;
  projectedFat60d: number;
  projectedFat90d: number;
  projectedFat180d: number;
  projectedChangePercent: number;
  regionName: string;
  profileMode?: UserProfileMode;
  selectedCategory?: AnimalCategoryKey;
  onSelectCategory?: (category: AnimalCategoryKey) => void;
  categorySpreadBrl?: number;
  ensemble30d?: EnsembleBreakdown;
  ensemble90d?: EnsembleBreakdown;
  ensemblesByHorizon?: Record<WalkForwardHorizon, EnsembleBreakdown>;
  horizonAccuracies?: Record<WalkForwardHorizon, HorizonAccuracyMetric>;
}

const HORIZON_TOOLTIP_KEY: Record<WalkForwardHorizon, keyof typeof DIDACTIC_DICTIONARY> = {
  7: 'horizonte7d',
  15: 'horizonte15d',
  30: 'horizonte30d',
  45: 'horizonte45d',
  60: 'horizonte60d',
  90: 'horizonte90d',
  180: 'horizonte180d',
};

const FORECAST_HORIZON_META: {
  horizon: WalkForwardHorizon;
  title: string;
  rancherSub: string;
  analystSub: string;
  isFeatured?: boolean;
}[] = [
  { horizon: 7, title: '+7 Dias', rancherSub: 'Balcão semanal / escala', analystSub: 'Micro-fluxo + Waze + B3' },
  { horizon: 15, title: '+15 Dias', rancherSub: 'Giro quinzenal frigorífico', analystSub: 'Escala + Arbitragem Comex' },
  { horizon: 30, title: '+30 Dias', rancherSub: 'Fechamento de mês', analystSub: 'Margem + Curva B3 + OI' },
  { horizon: 45, title: '+45 Dias', rancherSub: 'Resposta de pasto e cocho', analystSub: 'Lag GWETTOP/NDVI + Sentinel' },
  { horizon: 60, title: '+60 Dias', rancherSub: 'Troca de giro confinado', analystSub: 'Dieta + Ciclo Confinamento' },
  { horizon: 90, title: '+90 Dias', rancherSub: 'Tempo ideal p/ fechar engorda', analystSub: 'Entressafra / 1º Giro Cocho', isFeatured: true },
  { horizon: 180, title: '+180 Dias', rancherSub: 'Safra de pasto futura', analystSub: 'Ciclo Novilhas + Global + ONI' },
];

export const PriceForecastCard: React.FC<PriceForecastCardProps> = ({
  points,
  currentFatPrice,
  currentLeanPrice,
  projectedFat7d,
  projectedFat15d,
  projectedFat30d,
  projectedFat45d,
  projectedFat60d,
  projectedFat90d,
  projectedFat180d,
  projectedChangePercent,
  regionName,
  profileMode = 'rancher',
  selectedCategory = 'boi_comum',
  onSelectCategory,
  categorySpreadBrl = 0,
  ensemble30d,
  ensemble90d,
  ensemblesByHorizon,
  horizonAccuracies,
}) => {
  const [selectedMetric, setSelectedMetric] = useState<'fat' | 'lean' | 'troca'>('fat');
  const [hoveredPoint, setHoveredPoint] = useState<TimeSeriesPoint | null>(null);
  const [ensembleHorizon, setEnsembleHorizon] = useState<WalkForwardHorizon>(90);
  const [isEnsembleExpanded, setIsEnsembleExpanded] = useState<boolean>(false);
  const activeCatConfig = ANIMAL_CATEGORIES[selectedCategory] || ANIMAL_CATEGORIES.boi_comum;

  const activeEnsemble =
    ensemblesByHorizon?.[ensembleHorizon] ?? (ensembleHorizon === 30 ? ensemble30d : ensemble90d);

  const findPointByHorizon = (h: WalkForwardHorizon): TimeSeriesPoint | undefined =>
    points.find((p) => p.horizonDays === h);

  const getFatPriceForHorizon = (h: WalkForwardHorizon): number => {
    const pt = findPointByHorizon(h);
    if (pt) return pt.forecastP50;
    if (h === 7) return projectedFat7d ?? currentFatPrice;
    if (h === 15) return projectedFat15d ?? currentFatPrice;
    if (h === 30) return projectedFat30d;
    if (h === 45) return projectedFat45d ?? projectedFat30d;
    if (h === 60) return projectedFat60d;
    if (h === 90) return projectedFat90d;
    return projectedFat180d;
  };

  // Índice do ponto "Hoje"
  const todayIdxRaw = points.findIndex((p) => p.monthLabel.startsWith('Hoje'));
  const todayIdx = todayIdxRaw >= 0 ? todayIdxRaw : Math.min(4, points.length - 1);

  // Calcula valores min e max para escala dinâmica do gráfico SVG
  const values = points
    .map((p) => {
      if (selectedMetric === 'fat') return [p.forecastP10, p.forecastP90, p.forecastP50];
      if (selectedMetric === 'lean') return [p.leanForecastP10, p.leanForecastP90, p.leanForecastP50];
      return [p.replacementRatio];
    })
    .flat();

  const minVal = Math.min(...values) * 0.96;
  const maxVal = Math.max(...values) * 1.04;
  const range = maxVal - minVal || 1;

  const svgWidth = 820;
  const svgHeight = 265;
  const paddingX = 48;
  const paddingY = 30;
  const chartW = svgWidth - paddingX * 2;
  const chartH = svgHeight - paddingY * 2;

  const getX = (idx: number) => paddingX + (idx / Math.max(1, points.length - 1)) * chartW;
  const getY = (val: number) => paddingY + chartH - ((val - minVal) / range) * chartH;

  // Monta polígono da faixa de incerteza P10 a P90
  const areaPoints = points.map((p, i) => {
    const val =
      selectedMetric === 'fat'
        ? p.forecastP90
        : selectedMetric === 'lean'
        ? p.leanForecastP90
        : p.replacementRatio * 1.03;
    return `${getX(i)},${getY(val)}`;
  });
  const lowerPoints = [...points].reverse().map((p, i) => {
    const originalIdx = points.length - 1 - i;
    const val =
      selectedMetric === 'fat'
        ? p.forecastP10
        : selectedMetric === 'lean'
        ? p.leanForecastP10
        : p.replacementRatio * 0.97;
    return `${getX(originalIdx)},${getY(val)}`;
  });
  const confidencePolygon = [...areaPoints, ...lowerPoints].join(' ');

  // Linha P50 (Cenário Base)
  const lineP50 = points
    .map((p, i) => {
      const val =
        selectedMetric === 'fat'
          ? p.forecastP50
          : selectedMetric === 'lean'
          ? p.leanForecastP50
          : p.replacementRatio;
      return `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(val)}`;
    })
    .join(' ');

  const hoveredAccuracy = hoveredPoint?.horizonDays ? horizonAccuracies?.[hoveredPoint.horizonDays] : undefined;

  return (
    <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 sm:p-6 shadow-sm">
      {/* Cabeçalho do Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-400">
            <span>{profileMode === 'rancher' ? 'ESTIMATIVA DE PREÇO DA ARROBA' : 'SÉRIES TEMPORAIS MULTIVARIADAS'}</span>
            <span>·</span>
            <span className="text-amber-400">{regionName}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-1 flex items-center gap-2 flex-wrap">
            <span>
              {profileMode === 'rancher'
                ? 'Previsão de Preço Futuro (+7d a +180d) com Taxa de Acerto Auditada'
                : 'Curva Preditiva (+7d a +180d) & Acurácia Walk-Forward Out-of-Sample'}
            </span>
            <DidacticTooltip content={DIDACTIC_DICTIONARY.p10p50p90} />
          </h2>
        </div>

        {/* Seletor de Métrica */}
        <div className="flex items-center gap-1 bg-stone-950 p-1 rounded-lg border border-stone-800 self-start sm:self-auto">
          <button
            onClick={() => setSelectedMetric('fat')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              selectedMetric === 'fat'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            Boi Gordo (R$/@)
          </button>
          <button
            onClick={() => setSelectedMetric('lean')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              selectedMetric === 'lean'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            Boi Magro / Bezerro (R$/cab)
          </button>
          <button
            onClick={() => setSelectedMetric('troca')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              selectedMetric === 'troca'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            Relação de Troca
          </button>
        </div>
      </div>

      {/* Seletor de Categoria Animal */}
      {onSelectCategory && (
        <div className="py-3.5 border-b border-stone-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <Layers className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-bold text-stone-200 flex items-center gap-1">
              <span>{profileMode === 'rancher' ? 'Categoria do Seu Lote:' : 'Categoria Animal / Nicho:'}</span>
              <DidacticTooltip content={DIDACTIC_DICTIONARY.categoriaAnimalLote} />
            </span>
            <span className="text-[11px] text-stone-400 hidden sm:inline">
              {activeCatConfig.description}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 shrink-0">
            {(Object.keys(ANIMAL_CATEGORIES) as AnimalCategoryKey[]).map((catKey) => {
              const cat = ANIMAL_CATEGORIES[catKey];
              const isSelected = selectedCategory === catKey;
              return (
                <button
                  key={catKey}
                  type="button"
                  onClick={() => onSelectCategory(catKey)}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500/20 border-amber-500 text-amber-200 shadow-sm'
                      : 'bg-stone-950/70 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-700'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Grid Balanceado 2×4 (8 Cards: Hoje + 7 Horizontes de 7d a 180d com Acurácia Out-of-Sample) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 py-5 border-b border-stone-800">
        {/* Card 0: Hoje à Vista */}
        <div className="bg-stone-950/60 border border-stone-800/80 rounded-lg p-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-stone-400">Preço Atual à Vista</span>
              <DidacticTooltip
                content={
                  selectedMetric === 'fat'
                    ? DIDACTIC_DICTIONARY.boiGordo
                    : selectedMetric === 'lean'
                    ? DIDACTIC_DICTIONARY.bezerro
                    : DIDACTIC_DICTIONARY.relacaoTroca
                }
              />
            </div>
            <div className="text-xl font-bold text-white mt-0.5 tabular-nums font-mono">
              {selectedMetric === 'fat' && `R$ ${currentFatPrice.toFixed(2)}`}
              {selectedMetric === 'lean' && `R$ ${currentLeanPrice.toFixed(0)}`}
              {selectedMetric === 'troca' && `${((currentFatPrice * 18) / currentLeanPrice).toFixed(2)} bez.`}
            </div>
          </div>
          <div className="mt-2 pt-2 border-t border-stone-800/70 flex items-center justify-between gap-1">
            <span className="text-[10px] text-stone-400 truncate">
              {selectedMetric === 'fat'
                ? `${activeCatConfig.shortLabel}${categorySpreadBrl !== 0 ? ` (${categorySpreadBrl >= 0 ? '+' : ''}R$ ${categorySpreadBrl.toFixed(1)})` : ''}`
                : selectedMetric === 'lean'
                ? 'Bezerro desmamado'
                : 'Boi gordo 18@'}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-stone-900 border border-stone-700 text-[9px] font-mono text-stone-300 shrink-0">
              BASE SPOT
            </span>
          </div>
        </div>

        {/* Cards 1..7: +7d, +15d, +30d, +45d, +60d, +90d, +180d */}
        {FORECAST_HORIZON_META.map((meta) => {
          const pt = findPointByHorizon(meta.horizon);
          const fatVal = getFatPriceForHorizon(meta.horizon);
          const deltaPct =
            currentFatPrice > 0 ? Number((((fatVal - currentFatPrice) / currentFatPrice) * 100).toFixed(1)) : 0;
          const acc = horizonAccuracies?.[meta.horizon];
          const accColor =
            acc && acc.accuracyPct >= 98
              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
              : acc && acc.accuracyPct >= 96.5
              ? 'bg-sky-500/15 border-sky-500/35 text-sky-300'
              : 'bg-amber-500/15 border-amber-500/35 text-amber-300';

          return (
            <div
              key={meta.horizon}
              className={`rounded-lg p-3 flex flex-col justify-between transition-colors ${
                meta.isFeatured
                  ? 'bg-amber-500/5 border border-amber-500/35'
                  : 'bg-stone-950/60 border border-stone-800/80'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-[11px] font-semibold flex items-center gap-1 ${
                      meta.isFeatured ? 'text-amber-300' : 'text-stone-300'
                    }`}
                  >
                    <span>{meta.title}</span>
                    <DidacticTooltip content={DIDACTIC_DICTIONARY[HORIZON_TOOLTIP_KEY[meta.horizon]]} />
                  </span>

                  {acc ? (
                    <DidacticTooltip content={DIDACTIC_DICTIONARY.taxaAcuraciaHorizonte}>
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold tabular-nums shrink-0 flex items-center gap-0.5 ${accColor}`}
                      >
                        <ShieldCheck className="w-2.5 h-2.5" />
                        <span>{acc.accuracyPct.toFixed(1)}%</span>
                      </span>
                    </DidacticTooltip>
                  ) : (
                    <span className="text-[10px] text-amber-400 font-semibold font-mono">
                      {profileMode === 'rancher' ? 'Provável' : 'P50'}
                    </span>
                  )}
                </div>

                <div
                  className={`text-xl font-bold mt-0.5 tabular-nums font-mono flex items-center gap-1.5 ${
                    meta.isFeatured ? 'text-amber-200' : 'text-stone-100'
                  }`}
                >
                  <span>
                    {selectedMetric === 'fat' && `R$ ${fatVal.toFixed(2)}`}
                    {selectedMetric === 'lean' && `R$ ${pt ? pt.leanForecastP50.toFixed(0) : currentLeanPrice.toFixed(0)}`}
                    {selectedMetric === 'troca' && `${pt ? pt.replacementRatio.toFixed(2) : '—'}`}
                  </span>
                  {selectedMetric === 'fat' && (
                    <span
                      className={`text-[10px] font-sans font-bold flex items-center ${
                        deltaPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {deltaPct >= 0 ? (
                        <TrendingUp className="w-2.5 h-2.5 mr-0.5" />
                      ) : (
                        <TrendingDown className="w-2.5 h-2.5 mr-0.5" />
                      )}
                      {deltaPct >= 0 ? '+' : ''}
                      {meta.horizon === 90 ? projectedChangePercent : deltaPct}%
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-2 pt-2 border-t border-stone-800/70 space-y-0.5">
                {pt && (
                  <div className="text-[10px] text-stone-400 font-mono truncate">
                    {selectedMetric === 'fat'
                      ? `P10–P90: R$ ${pt.forecastP10.toFixed(0)}–${pt.forecastP90.toFixed(0)}`
                      : selectedMetric === 'lean'
                      ? `P10–P90: R$ ${pt.leanForecastP10.toFixed(0)}–${pt.leanForecastP90.toFixed(0)}`
                      : meta.analystSub}
                  </div>
                )}
                {acc ? (
                  <div className="flex items-center justify-between text-[9px] text-stone-500 font-mono">
                    <span>±R$ {acc.maeBrl.toFixed(2)}/@</span>
                    <span className="text-emerald-400/90">Dir. {acc.directionalAccuracyPct.toFixed(0)}%</span>
                  </div>
                ) : (
                  <span className="text-[10px] text-stone-500 block truncate">
                    {profileMode === 'rancher' ? meta.rancherSub : meta.analystSub}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Gráfico SVG de Séries Temporais com Incerteza Quantílica */}
      <div className="pt-6">
        <div className="flex items-center justify-between text-xs text-stone-400 mb-2">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-amber-400 rounded-full" />
              <span className="text-stone-300 font-medium">
                {profileMode === 'rancher' ? 'Preço Mais Provável' : 'Cenário Mais Provável (P50)'}
              </span>
            </div>
            {selectedMetric !== 'troca' && (
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-2 bg-amber-500/20 border border-amber-500/40 rounded-sm" />
                <span className="text-stone-400">
                  {profileMode === 'rancher' ? 'Faixa Esperada de Preço' : 'Envelope de Incerteza (P10 - P90 80% CI)'}
                </span>
                <DidacticTooltip content={DIDACTIC_DICTIONARY.p10p50p90} />
              </div>
            )}
          </div>
          <span className="text-[11px] text-stone-500 hidden sm:inline">
            Passe o cursor sobre qualquer horizonte (+7d a +180d) para auditar preço e acurácia
          </span>
        </div>

        <div className="relative w-full overflow-x-auto bg-stone-950/50 rounded-lg p-2 border border-stone-800/70">
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto min-w-[680px] overflow-visible">
            {/* Linhas de Grade Horizontais */}
            {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
              const val = minVal + pct * range;
              const y = getY(val);
              return (
                <g key={i}>
                  <line
                    x1={paddingX}
                    y1={y}
                    x2={svgWidth - paddingX}
                    y2={y}
                    stroke="rgba(120, 113, 108, 0.15)"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={paddingX - 8}
                    y={y + 3}
                    textAnchor="end"
                    className="text-[10px] fill-stone-500 font-mono"
                  >
                    {selectedMetric === 'troca' ? val.toFixed(2) : `R$ ${val.toFixed(0)}`}
                  </text>
                </g>
              );
            })}

            {/* Linha vertical divisória entre histórico e projeção */}
            <line
              x1={getX(todayIdx)}
              y1={paddingY}
              x2={getX(todayIdx)}
              y2={svgHeight - paddingY}
              stroke="rgba(245, 158, 11, 0.4)"
              strokeDasharray="2 2"
            />
            <text
              x={getX(todayIdx)}
              y={paddingY - 10}
              textAnchor="middle"
              className="text-[10px] fill-amber-400 font-semibold"
            >
              HOJE (Spot)
            </text>

            {/* Faixa Sombreada de Incerteza (P10 a P90) */}
            {selectedMetric !== 'troca' && (
              <polygon
                points={confidencePolygon}
                fill="rgba(245, 158, 11, 0.12)"
                stroke="rgba(245, 158, 11, 0.3)"
                strokeWidth="1"
              />
            )}

            {/* Linha Principal P50 */}
            <path
              d={lineP50}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Pontos Marcadores e Tooltips */}
            {points.map((p, i) => {
              const val =
                selectedMetric === 'fat'
                  ? p.forecastP50
                  : selectedMetric === 'lean'
                  ? p.leanForecastP50
                  : p.replacementRatio;
              const cx = getX(i);
              const cy = getY(val);
              const isToday = i === todayIdx;
              const isForecast = i > todayIdx;
              const isKeyHorizon = p.horizonDays === 7 || p.horizonDays === 30 || p.horizonDays === 90;

              return (
                <g
                  key={p.date}
                  className="cursor-pointer group"
                  onMouseEnter={() => setHoveredPoint(p)}
                  onMouseLeave={() => setHoveredPoint(null)}
                >
                  <rect x={cx - 22} y={paddingY} width={44} height={chartH} fill="transparent" />

                  <line
                    x1={cx}
                    y1={paddingY}
                    x2={cx}
                    y2={svgHeight - paddingY}
                    stroke="rgba(245, 158, 11, 0.2)"
                    strokeWidth="1"
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                  />

                  <circle
                    cx={cx}
                    cy={cy}
                    r={isToday ? 6 : isKeyHorizon ? 5 : 4}
                    className={`${
                      isToday
                        ? 'fill-amber-400 stroke-stone-950 stroke-2'
                        : isForecast
                        ? 'fill-amber-300 stroke-stone-900 stroke-2'
                        : 'fill-stone-400 stroke-stone-900 stroke-2'
                    } transition-all`}
                  />

                  {/* Rótulo no eixo X */}
                  <text
                    x={cx}
                    y={svgHeight - paddingY + 18}
                    textAnchor="middle"
                    className={`text-[10px] font-mono ${
                      isToday
                        ? 'fill-amber-300 font-bold'
                        : isForecast
                        ? 'fill-stone-200 font-semibold'
                        : 'fill-stone-500'
                    }`}
                  >
                    {isToday ? 'Hoje' : p.monthLabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Detalhe do Ponto em Hover */}
        {hoveredPoint ? (
          <div className="mt-3 p-3 bg-stone-950 border border-amber-500/30 rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-400" />
              <span className="font-semibold text-stone-200">
                {hoveredPoint.monthLabel} ({hoveredPoint.date})
              </span>
              {hoveredAccuracy && (
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-mono text-[10px] font-bold">
                  Acurácia {hoveredAccuracy.accuracyPct.toFixed(2)}% (MAPE {hoveredAccuracy.mapePct.toFixed(2)}% · Dir. {hoveredAccuracy.directionalAccuracyPct.toFixed(0)}%)
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-5 font-mono tabular-nums">
              <div>
                <span className="text-stone-400 mr-1.5 font-sans">
                  {profileMode === 'rancher' ? 'Boi Gordo:' : 'Boi Gordo (P50):'}
                </span>
                <span className="text-amber-300 font-bold">R$ {hoveredPoint.forecastP50.toFixed(2)}/@</span>
                <span className="text-stone-500 ml-1 text-[11px]">
                  (P10: R$ {hoveredPoint.forecastP10.toFixed(0)} | P90: R$ {hoveredPoint.forecastP90.toFixed(0)})
                </span>
              </div>
              <div>
                <span className="text-stone-400 mr-1.5 font-sans">Bezerro:</span>
                <span className="text-stone-200 font-semibold">R$ {hoveredPoint.leanForecastP50.toFixed(0)}/cab</span>
              </div>
              <div>
                <span className="text-stone-400 mr-1.5 font-sans">Troca:</span>
                <span className="text-amber-400 font-bold">{hoveredPoint.replacementRatio.toFixed(2)} bez.</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-3 p-2.5 bg-stone-950/80 rounded-lg border border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-400">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>
                <strong className="text-stone-300">Dica Prática de Decisão:</strong>{' '}
                {profileMode === 'rancher'
                  ? 'Use o Piso (P10) de cada prazo para proteger o seu custo de produção e a Taxa de Acurácia (% verde) para medir a precisão histórica daquele horizonte.'
                  : 'Cada horizonte (+7d a +180d) recebe pesos próprios de Ensemble (LightGBM domina 7–15d; TFT+VAR dominam 90–180d) com acurácia Walk-Forward (100 − MAPE) auditada.'}
              </span>
            </div>
            <div className="text-[11px] text-stone-500 font-mono shrink-0">
              {profileMode === 'rancher'
                ? 'Consenso de 3 Modelos de IA · Faixas Conformal 80%'
                : 'Ensemble (TFT + LightGBM + VAR) + Split-Conformal (80% CI)'}
            </div>
          </div>
        )}

        {/* Transparência do Motor Ensemble Calibrado + Split-Conformal P10/P90 (recolhível) */}
        {activeEnsemble && (
          <div className="mt-4 p-3.5 sm:p-4 bg-stone-950/70 border border-stone-800 rounded-xl space-y-3">
            <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-2 ${isEnsembleExpanded ? 'pb-2.5 border-b border-stone-800/80' : ''}`}>
              <div className="flex items-center gap-2 text-xs flex-wrap">
                <Cpu className="w-4 h-4 text-sky-400 shrink-0" />
                <span className="font-bold text-stone-200 flex items-center gap-1.5">
                  <span>
                    {profileMode === 'rancher'
                      ? `Consenso dos 3 Motores de Previsão (${activeCatConfig.shortLabel} · ${ensembleHorizon} dias)`
                      : `Decomposição do Ensemble Calibrado & Split-Conformal (${ensembleHorizon}d)`}
                  </span>
                  <DidacticTooltip content={DIDACTIC_DICTIONARY.ensembleConsenso} />
                </span>
                {horizonAccuracies?.[ensembleHorizon] && (
                  <DidacticTooltip content={DIDACTIC_DICTIONARY.taxaAcuraciaHorizonte}>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[10px] font-bold">
                      Acurácia {horizonAccuracies[ensembleHorizon].accuracyPct.toFixed(2)}% · ±R$ {horizonAccuracies[ensembleHorizon].maeBrl.toFixed(2)}/@
                    </span>
                  </DidacticTooltip>
                )}
                {!isEnsembleExpanded && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-200 font-mono text-[10px] font-semibold">
                    Faixa 80%: R$ {activeEnsemble.conformalP10.toFixed(0)}–{activeEnsemble.conformalP90.toFixed(0)}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
                {isEnsembleExpanded && (
                  <div className="flex flex-wrap items-center gap-1 bg-stone-900 p-0.5 rounded-lg border border-stone-800 text-[11px]">
                    {([7, 15, 30, 45, 60, 90, 180] as WalkForwardHorizon[]).map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setEnsembleHorizon(h)}
                        className={`px-2 py-1 rounded font-semibold cursor-pointer font-mono ${
                          ensembleHorizon === h
                            ? 'bg-sky-500/20 text-sky-300'
                            : 'text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        {h}d
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setIsEnsembleExpanded((prev) => !prev)}
                  aria-expanded={isEnsembleExpanded}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 hover:text-amber-300 text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
                >
                  {isEnsembleExpanded ? (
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
              </div>
            </div>

            {isEnsembleExpanded && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg bg-stone-900/70 border border-stone-800">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-stone-400">
                      {profileMode === 'rancher'
                        ? `1. Tendência de Ciclo (${Math.round(activeEnsemble.tftWeight * 100)}%)`
                        : `TFT Deep Learning (${Math.round(activeEnsemble.tftWeight * 100)}%)`}
                    </span>
                    <DidacticTooltip content={DIDACTIC_DICTIONARY.modeloTftCiclo} />
                  </div>
                  <span className="text-sm font-bold font-mono text-white">R$ {activeEnsemble.tftPrice.toFixed(2)}/@</span>
                </div>

                <div className="p-2.5 rounded-lg bg-stone-900/70 border border-stone-800">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-stone-400">
                      {profileMode === 'rancher'
                        ? `2. Curto Prazo / Escala (${Math.round(activeEnsemble.lgbmWeight * 100)}%)`
                        : `LightGBM Quantílico (${Math.round(activeEnsemble.lgbmWeight * 100)}%)`}
                    </span>
                    <DidacticTooltip content={DIDACTIC_DICTIONARY.modeloLgbmCurto} />
                  </div>
                  <span className="text-sm font-bold font-mono text-white">R$ {activeEnsemble.lgbmPrice.toFixed(2)}/@</span>
                </div>

                <div className="p-2.5 rounded-lg bg-stone-900/70 border border-stone-800">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-stone-400">
                      {profileMode === 'rancher'
                        ? `3. Sazonalidade Histórica (${Math.round(activeEnsemble.varWeight * 100)}%)`
                        : `VAR Econométrico (${Math.round(activeEnsemble.varWeight * 100)}%)`}
                    </span>
                    <DidacticTooltip content={DIDACTIC_DICTIONARY.modeloVarSazonal} />
                  </div>
                  <span className="text-sm font-bold font-mono text-white">R$ {activeEnsemble.varPrice.toFixed(2)}/@</span>
                </div>

                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-amber-300 font-semibold">
                      {profileMode === 'rancher'
                        ? 'Faixa Segura (80% chance)'
                        : `Conformal P10–P90 (${activeEnsemble.conformalCoveragePct}% CI)`}
                    </span>
                    <DidacticTooltip content={DIDACTIC_DICTIONARY.faixaConformalSegura} />
                  </div>
                  <span className="text-sm font-bold font-mono text-amber-200 block">
                    R$ {activeEnsemble.conformalP10.toFixed(0)} – R$ {activeEnsemble.conformalP90.toFixed(0)}
                  </span>
                  <span className="text-[9px] text-stone-400 font-mono">
                    ±R$ {activeEnsemble.conformalHalfWidthBrl.toFixed(1)}/@ · σ={activeEnsemble.interModelStdBrl.toFixed(1)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
