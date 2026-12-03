import React, { useMemo, useState } from 'react';
import {
  RegionKey,
  AnimalCategoryKey,
  UserProfileMode,
  WalkForwardHorizon,
  WalkForwardObservation,
  OfficialMarketDataPayload,
} from '../types/cattle';
import type { Sentinel2FeedlotScanResult, RealClimateSnapshot } from '../services/satelliteClimateService';
import {
  ALL_WALK_FORWARD_HORIZONS,
  runWalkForwardBacktest,
  computeHorizonAccuracySummary,
} from '../utils/backtestEngine';
import { ANIMAL_CATEGORIES } from '../utils/predictionEngine';
import {
  Award,
  CheckCircle2,
  XCircle,
  Download,
  BarChart3,
  ShieldCheck,
  Target,
  Activity,
  ChevronDown,
  ChevronUp,
  Info,
  Sparkles,
} from 'lucide-react';

interface WalkForwardAuditPanelProps {
  selectedRegion: RegionKey;
  regionName: string;
  selectedCategory: AnimalCategoryKey;
  profileMode?: UserProfileMode;
  officialData?: OfficialMarketDataPayload | null;
  feedlotScan?: Sentinel2FeedlotScanResult | null;
  climateSnapshot?: RealClimateSnapshot | null;
}

export const WalkForwardAuditPanel: React.FC<WalkForwardAuditPanelProps> = ({
  selectedRegion,
  regionName,
  selectedCategory,
  profileMode = 'rancher',
  officialData,
  feedlotScan,
  climateSnapshot,
}) => {
  const [horizonDays, setHorizonDays] = useState<WalkForwardHorizon>(30);
  const [hoveredObs, setHoveredObs] = useState<WalkForwardObservation | null>(null);
  const [showLedger, setShowLedger] = useState<boolean>(true);

  const audit = useMemo(
    () => runWalkForwardBacktest(selectedRegion, selectedCategory, horizonDays, officialData, feedlotScan, climateSnapshot),
    [selectedRegion, selectedCategory, horizonDays, officialData, feedlotScan, climateSnapshot]
  );

  const allHorizonAccuracies = useMemo(
    () => computeHorizonAccuracySummary(selectedRegion, selectedCategory, officialData, feedlotScan, climateSnapshot),
    [selectedRegion, selectedCategory, officialData, feedlotScan, climateSnapshot]
  );

  const catConfig = ANIMAL_CATEGORIES[selectedCategory] || ANIMAL_CATEGORIES.boi_comum;
  const obs = audit.observations;

  // Escala do gráfico SVG Previu vs. Realizado
  const allVals = obs.flatMap((o) => [o.actualPrice, o.predictedP10, o.predictedP90]);
  const minVal = Math.min(...allVals) * 0.975;
  const maxVal = Math.max(...allVals) * 1.025;
  const range = maxVal - minVal || 1;

  const svgWidth = 820;
  const svgHeight = 270;
  const paddingX = 52;
  const paddingY = 28;
  const chartW = svgWidth - paddingX * 2;
  const chartH = svgHeight - paddingY * 2;

  const getX = (idx: number) => paddingX + (idx / Math.max(1, obs.length - 1)) * chartW;
  const getY = (val: number) => paddingY + chartH - ((val - minVal) / range) * chartH;

  const bandTop = obs.map((o, i) => `${getX(i)},${getY(o.predictedP90)}`);
  const bandBottom = [...obs]
    .reverse()
    .map((o, i) => `${getX(obs.length - 1 - i)},${getY(o.predictedP10)}`);
  const conformalPolygon = [...bandTop, ...bandBottom].join(' ');

  const actualPath = obs
    .map((o, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(o.actualPrice)}`)
    .join(' ');
  const predPath = obs
    .map((o, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(o.predictedP50)}`)
    .join(' ');

  const handleDownloadCsv = () => {
    const header = [
      'Fold',
      'Praca',
      'Categoria',
      'Horizonte_Dias',
      'Data_Emissao',
      'Mes_Alvo',
      'Preco_Origem_BRL',
      'Previu_P50_BRL',
      'Faixa_P10_BRL',
      'Faixa_P90_BRL',
      'Realizado_BRL',
      'Erro_BRL',
      'Erro_Abs_Pct',
      'Acertou_Direcao',
      'Dentro_Faixa_Conformal',
    ].join(',');

    const rows = obs.map((o) =>
      [
        o.foldIndex,
        selectedRegion,
        catConfig.shortLabel,
        horizonDays,
        o.issueDateLabel,
        o.targetDateLabel,
        o.originPrice.toFixed(2),
        o.predictedP50.toFixed(2),
        o.predictedP10.toFixed(2),
        o.predictedP90.toFixed(2),
        o.actualPrice.toFixed(2),
        o.errorBrl.toFixed(2),
        o.absErrorPct.toFixed(2),
        o.directionHit ? 'SIM' : 'NAO',
        o.insideConformalBand ? 'SIM' : 'NAO',
      ].join(',')
    );

    const csvContent = [header, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `auditoria-walkforward-${selectedRegion}-${selectedCategory}-${horizonDays}d.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho Institucional da Auditoria */}
      <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-stone-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-400">
              <Award className="w-4 h-4 text-emerald-400" />
              <span>
                {profileMode === 'rancher'
                  ? 'PROVA REAL DE ACERTOS DO SISTEMA (ÚLTIMOS 12 MESES)'
                  : 'PAINEL PÚBLICO DE AUDITORIA & BACKTESTING WALK-FORWARD (OUT-OF-SAMPLE)'}
              </span>
              <span>·</span>
              <span className="text-amber-400">
                {regionName} · {catConfig.shortLabel}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
              {profileMode === 'rancher'
                ? 'Quanto o Aplicativo Acertou vs. Preço Real Pago no Balcão (7d a 180d)'
                : 'Auditoria Walk-Forward (12 Janelas Semanais) · Previu vs. Realizado (7d a 180d)'}
            </h2>
            <p className="text-xs text-stone-400 mt-1 max-w-3xl">
              {profileMode === 'rancher'
                ? 'Transparência total: comparamos o que o modelo previu há 7, 15, 30, 45, 60, 90 ou 180 dias contra o preço que realmente aconteceu no mercado físico.'
                : 'Validação cruzada temporal em resolução semanal (~80 semanas) sem data leakage: em cada janela t, o Ensemble gera P10/P50/P90 usando apenas dados até t−h e é confrontado contra o físico realizado em t.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
            <div className="flex flex-wrap items-center bg-stone-950 p-1 rounded-lg border border-stone-800 text-xs">
              {ALL_WALK_FORWARD_HORIZONS.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHorizonDays(h)}
                  className={`px-2.5 py-1.5 rounded-md font-bold font-mono transition-all cursor-pointer ${
                    horizonDays === h
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {h}d
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="px-3 py-2 bg-stone-950 hover:bg-stone-800 border border-stone-700 text-stone-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              <span>Exportar CSV</span>
            </button>
          </div>
        </div>

        {/* Curva Completa de Acurácia por Horizonte (7d a 180d) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {ALL_WALK_FORWARD_HORIZONS.map((h) => {
            const metric = allHorizonAccuracies[h];
            const isActive = horizonDays === h;
            return (
              <button
                key={h}
                type="button"
                onClick={() => setHorizonDays(h)}
                className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-amber-500/15 border-amber-500/50 shadow-sm'
                    : 'bg-stone-950/60 border-stone-800 hover:border-stone-700'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className={isActive ? 'text-amber-300 font-bold' : 'text-stone-400'}>+{h} dias</span>
                  <span className="text-stone-500">Dir {metric.directionalAccuracyPct.toFixed(0)}%</span>
                </div>
                <div className="text-base font-bold font-mono text-emerald-400 tabular-nums mt-0.5">
                  {metric.accuracyPct.toFixed(1)}%
                </div>
                <div className="text-[9px] text-stone-400 font-mono">
                  MAPE {metric.mapePct.toFixed(2)}% · ±R${metric.maeBrl.toFixed(1)}
                </div>
              </button>
            );
          })}
        </div>

        {/* 4 KPIs Executivos da Auditoria */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* KPI 1: Acurácia & MAPE */}
          <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4">
            <div className="flex items-center justify-between text-[11px] text-stone-400 mb-1">
              <span>{profileMode === 'rancher' ? `Taxa de Acurácia (${horizonDays}d)` : `Acurácia / MAPE (${horizonDays}d)`}</span>
              <Target className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-emerald-400 tabular-nums">
              {(100 - audit.mapePct).toFixed(2)}%
              <span className="text-xs font-normal text-stone-400 ml-1.5">
                (MAPE {audit.mapePct.toFixed(2)}%)
              </span>
            </div>
            <div className="text-[11px] text-stone-400 mt-1">
              vs Benchmark Ingênuo:{' '}
              <span className="font-mono text-stone-200">{(100 - audit.naiveMapePct).toFixed(2)}%</span>
            </div>
          </div>

          {/* KPI 2: RMSE & MAE */}
          <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4">
            <div className="flex items-center justify-between text-[11px] text-stone-400 mb-1">
              <span>{profileMode === 'rancher' ? 'Erro em Reais na @' : 'RMSE / MAE (R$/@)'}</span>
              <Activity className="w-4 h-4 text-sky-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-white tabular-nums">
              ±R$ {audit.maeBrl.toFixed(2)}
              <span className="text-xs font-normal text-stone-400 ml-1.5">
                (RMSE {audit.rmseBrl.toFixed(2)})
              </span>
            </div>
            <div className="text-[11px] text-emerald-400 mt-1 font-semibold">
              Skill Score: +{audit.skillScorePct.toFixed(1)}% sobre Random Walk
            </div>
          </div>

          {/* KPI 3: Acerto Direcional */}
          <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4">
            <div className="flex items-center justify-between text-[11px] text-stone-400 mb-1">
              <span>{profileMode === 'rancher' ? 'Acertou se Sobe ou Cai' : 'Acerto Direcional'}</span>
              <BarChart3 className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-amber-300 tabular-nums">
              {audit.directionalAccuracyPct.toFixed(1)}%
            </div>
            <div className="text-[11px] text-stone-400 mt-1">
              Acertou tendência em{' '}
              <span className="font-mono font-bold text-stone-200">
                {audit.directionalHitsCount}/{audit.foldsCount}
              </span>{' '}
              janelas
            </div>
          </div>

          {/* KPI 4: Cobertura Conformal P10-P90 */}
          <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4">
            <div className="flex items-center justify-between text-[11px] text-stone-400 mb-1">
              <span>{profileMode === 'rancher' ? 'Preço Ficou na Faixa' : 'Cobertura P10–P90'}</span>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-white tabular-nums">
              {audit.conformalCoveragePct.toFixed(1)}%
            </div>
            <div className="text-[11px] text-stone-400 mt-1">
              <span className="font-mono font-bold text-emerald-400">
                {audit.conformalHitsCount}/{audit.foldsCount}
              </span>{' '}
              dentro do envelope (alvo 80%)
            </div>
          </div>
        </div>

        {/* Gráfico Previu vs. Realizado */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-0.5 bg-emerald-400 inline-block" />
                <span className="text-stone-200 font-semibold">Preço Realizado (Físico)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-0.5 border-t-2 border-dashed border-amber-400 inline-block" />
                <span className="text-amber-300 font-semibold">
                  Previu {horizonDays}d Antes (Ensemble P50)
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-2.5 bg-amber-500/20 border border-amber-500/40 rounded-sm inline-block" />
                <span>Faixa Conformal P10–P90</span>
              </div>
            </div>
            <span className="text-[11px] text-stone-500">
              Passe o cursor sobre qualquer mês para auditar a previsão feita {horizonDays} dias antes
            </span>
          </div>

          <div className="relative w-full overflow-x-auto bg-stone-950/60 border border-stone-800 rounded-xl p-3">
            <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto min-w-[660px] overflow-visible">
              {/* Linhas horizontais */}
              {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
                const v = minVal + pct * range;
                const y = getY(v);
                return (
                  <g key={i}>
                    <line
                      x1={paddingX}
                      y1={y}
                      x2={svgWidth - paddingX}
                      y2={y}
                      stroke="rgba(120, 113, 108, 0.16)"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={paddingX - 8}
                      y={y + 3}
                      textAnchor="end"
                      className="text-[10px] fill-stone-500 font-mono"
                    >
                      R$ {v.toFixed(0)}
                    </text>
                  </g>
                );
              })}

              {/* Faixa P10-P90 */}
              <polygon
                points={conformalPolygon}
                fill="rgba(245, 158, 11, 0.10)"
                stroke="rgba(245, 158, 11, 0.25)"
                strokeWidth="1"
              />

              {/* Linha Previu P50 (tracejada âmbar) */}
              <path
                d={predPath}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2.2"
                strokeDasharray="6 4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Linha Realizado (sólida esmeralda) */}
              <path
                d={actualPath}
                fill="none"
                stroke="#34d399"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Pontos de cada janela Walk-Forward */}
              {obs.map((o, i) => {
                const cx = getX(i);
                const cyActual = getY(o.actualPrice);
                const cyPred = getY(o.predictedP50);
                const isHovered = hoveredObs?.foldIndex === o.foldIndex;

                return (
                  <g
                    key={o.foldIndex}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredObs(o)}
                    onMouseLeave={() => setHoveredObs(null)}
                  >
                    {/* Área invisível de hover confortável */}
                    <rect
                      x={cx - 20}
                      y={paddingY}
                      width={40}
                      height={chartH}
                      fill="transparent"
                    />

                    {/* Linha conectora do resíduo (erro vertical entre previu e realizado) */}
                    <line
                      x1={cx}
                      y1={cyActual}
                      x2={cx}
                      y2={cyPred}
                      stroke={o.directionHit ? 'rgba(52, 211, 153, 0.45)' : 'rgba(251, 113, 133, 0.65)'}
                      strokeWidth={isHovered ? '2.5' : '1.5'}
                    />

                    {/* Ponto Previu */}
                    <circle
                      cx={cx}
                      cy={cyPred}
                      r={isHovered ? 5 : 3.5}
                      className="fill-amber-400 stroke-stone-950 stroke-1"
                    />

                    {/* Ponto Realizado */}
                    <circle
                      cx={cx}
                      cy={cyActual}
                      r={isHovered ? 6 : 4.5}
                      className={`${
                        o.insideConformalBand ? 'fill-emerald-400' : 'fill-rose-400'
                      } stroke-stone-950 stroke-2`}
                    />

                    {/* Eixo X */}
                    <text
                      x={cx}
                      y={svgHeight - paddingY + 18}
                      textAnchor="middle"
                      className={`text-[10px] font-mono ${
                        isHovered ? 'fill-amber-300 font-bold' : 'fill-stone-400'
                      }`}
                    >
                      {o.targetDateLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Barra de inspeção em hover */}
          {hoveredObs ? (
            <div className="p-3 bg-stone-950 border border-amber-500/35 rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-stone-800 font-mono text-amber-300 font-bold">
                  Fold #{hoveredObs.foldIndex}
                </span>
                <span className="text-stone-300">
                  Previsão emitida em <strong>{hoveredObs.issueDateLabel}</strong> → Alvo{' '}
                  <strong>{hoveredObs.targetDateLabel}</strong>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
                <span>
                  Realizado: <strong className="text-emerald-400">R$ {hoveredObs.actualPrice.toFixed(2)}</strong>
                </span>
                <span>
                  Previu P50: <strong className="text-amber-300">R$ {hoveredObs.predictedP50.toFixed(2)}</strong>
                </span>
                <span>
                  Erro:{' '}
                  <strong className={Math.abs(hoveredObs.absErrorPct) <= 2.5 ? 'text-emerald-400' : 'text-amber-300'}>
                    {hoveredObs.errorBrl >= 0 ? '+' : ''}R$ {hoveredObs.errorBrl.toFixed(2)} ({hoveredObs.absErrorPct.toFixed(2)}%)
                  </strong>
                </span>
                <span className={hoveredObs.directionHit ? 'text-emerald-400 font-sans font-bold' : 'text-rose-400 font-sans font-bold'}>
                  {hoveredObs.directionHit ? '✓ Acertou Direção' : '✕ Inversão Direcional'}
                </span>
              </div>
            </div>
          ) : (
            <div className="p-2.5 bg-stone-950/70 border border-stone-800 rounded-lg text-xs text-stone-400 flex items-center gap-2">
              <Info className="w-4 h-4 text-sky-400 shrink-0" />
              <span>
                Pontos em verde indicam que o preço realizado fechou dentro da faixa Conformal P10–P90 projetada com{' '}
                <strong>{horizonDays} dias de antecedência</strong>.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Comparativo de Benchmark: Ensemble vs Sub-modelos vs Random Walk */}
      <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-800">
          <div>
            <h3 className="text-base font-bold text-white">
              {profileMode === 'rancher'
                ? 'Por que a Combinação dos 3 Modelos Vence Modelos Isolados'
                : `Benchmark Comparativo Walk-Forward (${horizonDays} dias · ${selectedRegion})`}
            </h3>
            <p className="text-xs text-stone-400 mt-0.5">
              Prova quantitativa de que o Ensemble Calibrado (Spread Global USD, NOAA ONI, B3 Curva + Open Interest, Peso Carcaça IBGE v285, Proteínas IPCA 7060, Solo GWETTOP+THI, Cesta Dieta+ANP, Macro BCB, Novilhas IBGE e Sentinel-2) reduz erro extremo (RMSE) e supera o mercado ingênuo.
            </p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-stone-300">
              Ganho de Ablação (+{audit.calibrationLift.exogenousSignals.length} Blocos Preditivos):{' '}
              <strong className="font-mono text-emerald-300">
                -{audit.calibrationLift.mapeImprovementPctPoints.toFixed(2)} p.p. MAPE
              </strong>{' '}
              <span className="text-stone-400 font-mono">
                ({audit.calibrationLift.baselineMapePctWithoutExogenous.toFixed(2)}% → {audit.mapePct.toFixed(2)}%)
              </span>
            </span>
          </div>
        </div>

        {/* Grade dos 10 Sinais Exógenos Plugados ao Backtest */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {audit.calibrationLift.exogenousSignals.map((sig) => (
            <div key={sig.id} className="p-3 rounded-lg bg-stone-950/75 border border-stone-800 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold text-stone-400 uppercase">{sig.label}</span>
                <span className="text-[9px] font-mono text-sky-400">{sig.sourceTag}</span>
              </div>
              <div className="text-sm font-mono font-bold text-amber-300">{sig.valueDisplay}</div>
              <p className="text-[10px] text-stone-400 leading-snug">{sig.effectSummary}</p>
            </div>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-stone-800 text-stone-400 bg-stone-950/60">
                <th className="py-2.5 px-3">Modelo / Estratégia</th>
                <th className="py-2.5 px-3 text-right">Peso no Ensemble</th>
                <th className="py-2.5 px-3 text-right">MAPE (%)</th>
                <th className="py-2.5 px-3 text-right">MAE (R$/@)</th>
                <th className="py-2.5 px-3 text-right">RMSE (R$/@)</th>
                <th className="py-2.5 px-3 text-right">Acerto Direcional</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800/60 font-mono">
              {audit.modelComparison.map((row) => {
                const isEnsemble = row.id === 'ensemble';
                const isNaive = row.id === 'naive';
                return (
                  <tr
                    key={row.id}
                    className={
                      isEnsemble
                        ? 'bg-emerald-500/10 text-emerald-200 font-bold'
                        : isNaive
                        ? 'bg-stone-950/50 text-stone-500'
                        : 'text-stone-300 hover:bg-stone-800/40'
                    }
                  >
                    <td className="py-3 px-3 font-sans font-semibold flex items-center gap-2">
                      {isEnsemble && <Award className="w-4 h-4 text-emerald-400 shrink-0" />}
                      <span>{row.name}</span>
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      {row.weightPct > 0 ? `${row.weightPct}%` : '—'}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">{row.mapePct.toFixed(2)}%</td>
                    <td className="py-3 px-3 text-right tabular-nums">R$ {row.maeBrl.toFixed(2)}</td>
                    <td className="py-3 px-3 text-right tabular-nums">R$ {row.rmseBrl.toFixed(2)}</td>
                    <td className="py-3 px-3 text-right tabular-nums">{row.directionalPct.toFixed(1)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Livro-Razão Auditável das 12 Janelas */}
      <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 sm:p-6 shadow-sm space-y-3">
        <button
          type="button"
          onClick={() => setShowLedger(!showLedger)}
          className="w-full flex items-center justify-between text-left cursor-pointer"
        >
          <div>
            <h3 className="text-base font-bold text-white">
              Registro Auditável Janela a Janela (12 Folds Out-of-Sample)
            </h3>
            <p className="text-xs text-stone-400">
              Confronto direto entre previsão congelada {horizonDays} dias antes e preço realizado no físico.
            </p>
          </div>
          <span className="p-2 rounded-lg bg-stone-950 border border-stone-800 text-stone-300">
            {showLedger ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {showLedger && (
          <div className="overflow-x-auto pt-2">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-stone-800 text-stone-400 bg-stone-950/60">
                  <th className="py-2 px-2.5">Emissão</th>
                  <th className="py-2 px-2.5">Alvo</th>
                  <th className="py-2 px-2.5 text-right">Origem</th>
                  <th className="py-2 px-2.5 text-right">Previu P50</th>
                  <th className="py-2 px-2.5 text-right">Faixa P10–P90</th>
                  <th className="py-2 px-2.5 text-right">Realizado</th>
                  <th className="py-2 px-2.5 text-right">Erro</th>
                  <th className="py-2 px-2.5 text-center">Direção</th>
                  <th className="py-2 px-2.5 text-center">Na Faixa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/60 font-mono">
                {obs.map((o) => (
                  <tr key={o.foldIndex} className="hover:bg-stone-800/40">
                    <td className="py-2.5 px-2.5 text-stone-400">{o.issueDateLabel}</td>
                    <td className="py-2.5 px-2.5 text-stone-200 font-bold">{o.targetDateLabel}</td>
                    <td className="py-2.5 px-2.5 text-right text-stone-400 tabular-nums">
                      R$ {o.originPrice.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right text-amber-300 font-semibold tabular-nums">
                      R$ {o.predictedP50.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right text-stone-400 tabular-nums">
                      {o.predictedP10.toFixed(0)}–{o.predictedP90.toFixed(0)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right text-emerald-300 font-bold tabular-nums">
                      R$ {o.actualPrice.toFixed(2)}
                    </td>
                    <td
                      className={`py-2.5 px-2.5 text-right tabular-nums ${
                        o.absErrorPct <= 2.5 ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {o.errorBrl >= 0 ? '+' : ''}
                      {o.errorBrl.toFixed(2)} ({o.absErrorPct.toFixed(1)}%)
                    </td>
                    <td className="py-2.5 px-2.5 text-center">
                      {o.directionHit ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 inline" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-400 inline" />
                      )}
                    </td>
                    <td className="py-2.5 px-2.5 text-center">
                      {o.insideConformalBand ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 inline" />
                      ) : (
                        <XCircle className="w-4 h-4 text-amber-400 inline" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
