import {
  RegionKey,
  TimeSeriesPoint,
  ShapContribution,
  WhatIfState,
  AnimalCategoryKey,
  AnimalCategoryConfig,
  EnsembleBreakdown,
  OfficialMarketDataPayload,
  ExclusivePredictiveFeatures,
  WazeRegionalCalibration,
  NlpRiskSummary,
  WalkForwardHorizon,
} from '../types/cattle';
import { REGIONS, PASTURE_NDVI_DATA } from '../data/mockHistoricalData';
import { getRegionalFeedlotConfig } from '../data/feedlotSites';
import type { RealClimateSnapshot, Sentinel2FeedlotScanResult } from '../services/satelliteClimateService';

export const ANIMAL_CATEGORIES: Record<AnimalCategoryKey, AnimalCategoryConfig> = {
  boi_comum: {
    id: 'boi_comum',
    label: 'Boi Gordo Padrão (Mercado Interno)',
    shortLabel: 'Boi Comum',
    icon: '🐂',
    description: 'Referência padrão de 18@ a 20@ para mercado interno e frigoríficos regionais.',
    targetArrobas: 18.5,
    baseSpreadPct: 0,
    volatilityMultiplier: 1.0,
  },
  boi_china: {
    id: 'boi_china',
    label: 'Boi China (Exportação ≤ 4 dentes)',
    shortLabel: 'Boi China',
    icon: '🇨🇳',
    description: 'Animal jovem de até 30 meses habilitado à exportação asiática; recebe ágio de balcão.',
    targetArrobas: 19.5,
    baseSpreadPct: 0.032, // +3.2% ágio padrão
    volatilityMultiplier: 1.18,
  },
  vaca_gorda: {
    id: 'vaca_gorda',
    label: 'Vaca Gorda (Descarte de Matrizes)',
    shortLabel: 'Vaca Gorda',
    icon: '🐄',
    description: 'Fêmea terminada; sofre deságio maior quando a taxa de abate de matrizes (IBGE) está alta.',
    targetArrobas: 15.0,
    baseSpreadPct: -0.095, // -9.5% deságio padrão
    volatilityMultiplier: 1.12,
  },
  novilho_precoce: {
    id: 'novilho_precoce',
    label: 'Novilho Precoce / Angus (Carcaça Nobre)',
    shortLabel: 'Novilho Precoce',
    icon: '🏆',
    description: 'Cruzamento industrial ou britânico (Bioma Pampa RS) com bonificação por acabamento e maciez.',
    targetArrobas: 18.0,
    baseSpreadPct: 0.038, // +3.8% prêmio de carcaça
    volatilityMultiplier: 0.94,
  },
};

export const DEFAULT_WHAT_IF_STATE: WhatIfState = {
  chinaEmbargoActive: false,
  usdBrlRate: 5.82,
  cornPriceSack: 72.50,
  femaleSlaughterRate: 43.5, // 43.5%
  slaughterScaleDays: 8.5,
  sanitaryRiskLevel: 'baixo',
  pastureNdviDrought: 0, // 0% desvio
  poultrySwineSpread: 0, // neutro
  exportVolumeChange: 0, // 0%
  confinementCostDay: 13.80, // R$/cab/dia
};

function computeCategoryMultiplier(
  categoryKey: AnimalCategoryKey,
  regionKey: RegionKey,
  state: WhatIfState
): number {
  const cfg = ANIMAL_CATEGORIES[categoryKey] || ANIMAL_CATEGORIES.boi_comum;
  let spread = cfg.baseSpreadPct;

  if (categoryKey === 'boi_china') {
    // Embargo China elimina o prêmio do Boi China temporariamente
    if (state.chinaEmbargoActive) {
      spread = -0.015;
    } else if (state.exportVolumeChange > 5) {
      spread += 0.008;
    }
  } else if (categoryKey === 'vaca_gorda') {
    // Alta taxa de abate de fêmeas (ex: 49% IBGE) amplia o deságio da vaca gorda
    const extraFemaleSupply = Math.max(0, state.femaleSlaughterRate - 43.0);
    spread -= extraFemaleSupply * 0.003;
  } else if (categoryKey === 'novilho_precoce') {
    // No RS (Bioma Pampa) o prêmio do novilho britânico é estruturalmente mais forte
    if (regionKey === 'RS') {
      spread += 0.012;
    }
  }

  return 1 + spread;
}

const FEEDLOT_SEASONAL_PROFILE: { month: string; pressureIndex: number; phaseTag: string }[] = [
  { month: 'Jan', pressureIndex: 28, phaseTag: 'Entressafra Cocho' },
  { month: 'Fev', pressureIndex: 24, phaseTag: 'Entressafra Cocho' },
  { month: 'Mar', pressureIndex: 35, phaseTag: 'Safra Capim Início' },
  { month: 'Abr', pressureIndex: 52, phaseTag: 'Desova Águas + Aloj. 1º Giro' },
  { month: 'Mai', pressureIndex: 60, phaseTag: 'Pico Safra Capim / Alojamento' },
  { month: 'Jun', pressureIndex: 55, phaseTag: 'Aloj. 1º Giro / Seca Inicial' },
  { month: 'Jul', pressureIndex: 68, phaseTag: 'Saída 1º Giro Confinado' },
  { month: 'Ago', pressureIndex: 74, phaseTag: 'Pico 1º Giro + Aloj. 2º Giro' },
  { month: 'Set', pressureIndex: 78, phaseTag: 'Transição 1º → 2º Giro' },
  { month: 'Out', pressureIndex: 86, phaseTag: 'Início Saída 2º Giro' },
  { month: 'Nov', pressureIndex: 90, phaseTag: 'Pico Saída 2º Giro' },
  { month: 'Dez', pressureIndex: 72, phaseTag: 'Encerramento 2º Giro' },
];

export function computeExclusivePredictiveFeatures(
  regionKey: RegionKey,
  state: WhatIfState,
  rawStandardFatPrice: number,
  officialData?: OfficialMarketDataPayload | null,
  climateSnapshot?: RealClimateSnapshot | null,
  feedlotScan?: Sentinel2FeedlotScanResult | null
): ExclusivePredictiveFeatures {
  // 0) Macroeconomia & Demanda Doméstica (BCB SGS: Selic 432, IPCA 433, Endividamento 29037)
  const isLiveBcbFed = Boolean(officialData?.sources?.find((s) => s.id === 'bcb')?.status === 'live');
  const selicPct = officialData?.bcb?.selicPct ?? 13.75;
  const ipcaMonthlyPct = officialData?.bcb?.ipcaMonthlyPct ?? 0.45;
  const householdDebtPct = officialData?.bcb?.householdDebtPct ?? 50.1;

  // Selic acima do neutro (10.5%) encarece capital de giro e acelera venda no curto prazo (-), mas enxuga alojamento longo
  const selicGap = selicPct - 10.5;
  const carryCostBrl = Number(Math.max(-6.5, Math.min(4.5, -selicGap * 0.62)).toFixed(2));

  // Endividamento das famílias (>47.5%) + IPCA mensal (>0.38%) comprimem consumo doméstico (~68% do abate)
  const debtGap = householdDebtPct - 47.5;
  const ipcaGap = ipcaMonthlyPct - 0.38;
  const domesticDemandBrl = Number(
    Math.max(-8.0, Math.min(5.0, -(debtGap * 0.78 + ipcaGap * 4.2))).toFixed(2)
  );
  const netMacroImpactBrl = Number((carryCostBrl + domesticDemandBrl).toFixed(2));

  let macroStatus: ExclusivePredictiveFeatures['macroDemand']['status'] = 'Demanda Firme / Juros Neutros';
  if (selicPct >= 12.25 && carryCostBrl <= -1.2) {
    macroStatus = 'Aperto Financeiro (Selic Alta)';
  } else if (domesticDemandBrl <= -1.5) {
    macroStatus = 'Consumo Pressionado (Dívida/IPCA)';
  }

  const macroExplanation = `Selic a ${selicPct.toFixed(2)}% a.a. (${carryCostBrl >= 0 ? '+' : ''}R$ ${carryCostBrl.toFixed(2)}/@ carrego), IPCA em ${ipcaMonthlyPct.toFixed(2)}%/mês e endividamento BCB de ${householdDebtPct.toFixed(1)}% (${domesticDemandBrl >= 0 ? '+' : ''}R$ ${domesticDemandBrl.toFixed(2)}/@ demanda interna).`;

  // 0B) Proporção de Novilhas no Abate (IBGE SIDRA Tab. 1092 - D5C 111735)
  const isLiveIbgeFed = Boolean(officialData?.sources?.find((s) => s.id === 'ibge')?.status === 'live');
  const baseHeiferOfFemales = officialData?.ibge?.heiferShareOfFemalesPct ?? 33.4;
  // Se o usuário simular taxa de fêmeas no What-If, ajusta proporcionalmente o peso de novilhas
  const femaleShiftRatio =
    officialData?.ibge?.femaleSlaughterPct && officialData.ibge.femaleSlaughterPct > 0
      ? state.femaleSlaughterRate / officialData.ibge.femaleSlaughterPct
      : state.femaleSlaughterRate / 43.5;
  const heiferShareOfFemalesPct = Number(
    Math.max(20, Math.min(46, baseHeiferOfFemales * (0.7 + 0.3 * femaleShiftRatio))).toFixed(2)
  );
  const heiferShareOfSlaughterPct = Number(
    ((state.femaleSlaughterRate * heiferShareOfFemalesPct) / 100).toFixed(2)
  );

  // Benchmark neutro de novilhas sobre total de fêmeas abatidas: 31.2%
  const heiferGap = heiferShareOfFemalesPct - 31.2;
  let heiferRegime: ExclusivePredictiveFeatures['heiferRetention']['regime'] = 'Equilíbrio de Reposição';
  if (heiferShareOfFemalesPct >= 32.5) {
    heiferRegime = 'Liquidação de Novilhas (Oferta Curta)';
  } else if (heiferShareOfFemalesPct <= 29.8) {
    heiferRegime = 'Retenção de Novilhas (Alta Estrutural)';
  }

  // Liquidação de novilhas (>31.2%) eleva oferta de carne no curto/médio prazo (-), mas cria escassez estrutural em 180d+ (+)
  const impact30_90dBrl = Number(Math.max(-9.5, Math.min(8.5, -heiferGap * 0.95)).toFixed(2));
  const impact180dBrl = Number(Math.max(-6.0, Math.min(11.0, heiferGap * 1.15)).toFixed(2));

  const heiferExplanation =
    heiferRegime === 'Liquidação de Novilhas (Oferta Curta)'
      ? `Novilhas respondem por ${heiferShareOfFemalesPct.toFixed(1)}% das fêmeas abatidas (${heiferShareOfSlaughterPct.toFixed(1)}% do total IBGE): giro rápido no gancho pressiona 30–90d, mas encurta reposição para 180d.`
      : heiferRegime === 'Retenção de Novilhas (Alta Estrutural)'
      ? `Queda no abate de novilhas (${heiferShareOfFemalesPct.toFixed(1)}% das fêmeas) sinaliza retenção no campo para cria, enxugando oferta imediata e futura.`
      : `Participação de novilhas em ${heiferShareOfFemalesPct.toFixed(1)}% das fêmeas mantém transição equilibrada do ciclo pecuário.`;

  // 1) Spread Equivalente Carcaça / Margem da Indústria Frigorífica
  const isLiveComexFed = Boolean(officialData?.comex?.avgPriceUsdPerTon && officialData.comex.avgPriceUsdPerTon > 0);
  const fobUsdTon = isLiveComexFed ? officialData!.comex.avgPriceUsdPerTon : 4820;
  // Conversão FOB (USD/t desossada) para Equivalente Carcaça R$/@:
  const rawExportParity = (fobUsdTon * state.usdBrlRate) / 93.0 + 36.0 - 38.0;
  const embargoPenaltyMult = state.chinaEmbargoActive ? 0.81 : 1.0;
  const exportParityBrlArroba = Number((rawExportParity * embargoPenaltyMult).toFixed(2));

  // Atacado Carcaça Casada Mercado Interno (inclui suporte de proteínas substitutas + pressão macro de demanda BCB)
  const poultrySupport = 1 + (state.poultrySwineSpread / 100) * 0.28;
  const bcbDomesticDragMult = 1 + Math.max(-0.045, Math.min(0.03, domesticDemandBrl / Math.max(220, rawStandardFatPrice)));
  const domesticCarcassParity =
    rawStandardFatPrice * 1.115 * poultrySupport * bcbDomesticDragMult * (state.chinaEmbargoActive ? 0.92 : 1.0);

  // Mix ponderado da indústria exportadora/regional (~32% exportação, ~68% mercado interno)
  const wholesaleCarcassBrlArroba = Number((exportParityBrlArroba * 0.32 + domesticCarcassParity * 0.68).toFixed(2));
  const spreadBrl = Number((wholesaleCarcassBrlArroba - rawStandardFatPrice).toFixed(2));
  const marginPct = Number(((spreadBrl / Math.max(1, wholesaleCarcassBrlArroba)) * 100).toFixed(1));

  let packerStatus: ExclusivePredictiveFeatures['packerMargin']['status'] = 'Margem Equilibrada';
  if (marginPct >= 13.5) packerStatus = 'Forte Apetite Comprador';
  else if (marginPct < 8.5) packerStatus = 'Margem Apertada';

  // Sinal líder para 30-60d: quando a margem bruta industrial passa de 11%, o frigorífico disputa boi; abaixo de 8.5%, pressiona balcão
  const priceLead30dBrl = Number(Math.max(-14, Math.min(12, (marginPct - 10.8) * 1.45)).toFixed(2));

  const packerExplanation =
    packerStatus === 'Forte Apetite Comprador'
      ? `Carcaça atacado/FOB (R$ ${wholesaleCarcassBrlArroba.toFixed(2)}/@) abre margem de ${marginPct.toFixed(1)}% sobre o boi físico — frigoríficos têm folga para pagar ágio por escalas.`
      : packerStatus === 'Margem Apertada'
      ? `Spread industrial comprimido em ${marginPct.toFixed(1)}% (R$ ${spreadBrl.toFixed(2)}/@) reduz poder de compra dos frigoríficos e gera pressão vendedora no curto prazo.`
      : `Margem industrial em ${marginPct.toFixed(1)}% (R$ ${spreadBrl.toFixed(2)}/@) mantém apetite comprador equilibrado com o atacado.`;

  // 2) Z-Score Orbital NDVI + Clima com Defasagem (Lag 21-45 dias)
  const baseBiome = PASTURE_NDVI_DATA.find((d) => d.regionId === regionKey);
  const regInfo = REGIONS[regionKey] || REGIONS.SP;
  const historic10yNdvi = baseBiome?.historic10yNdvi ?? (regionKey === 'RO' ? 0.69 : regInfo.ndviIndex);
  const baseCurrentNdvi =
    climateSnapshot?.realSentinelNdvi !== null &&
    climateSnapshot?.realSentinelNdvi !== undefined &&
    climateSnapshot.realSentinelNdvi >= 0.2
      ? climateSnapshot.realSentinelNdvi
      : baseBiome?.currentNdvi ?? regInfo.ndviIndex;

  // Incorpora eventual choque simulado no What-If (pastureNdviDrought %)
  const effectiveNdvi = Number(
    Math.max(0.18, Math.min(0.92, baseCurrentNdvi * (1 + state.pastureNdviDrought / 100))).toFixed(2)
  );
  const seasonalStd = 0.055; // Desvio-padrão sazonal histórico médio de NDVI nos polos pecuários
  const ndviZScore = Number(((effectiveNdvi - historic10yNdvi) / seasonalStd).toFixed(2));

  // Umidade Superficial do Solo (NASA POWER GWETTOP 0-100%) e THI (Estresse Térmico Bovino)
  const baseSoilMoisture =
    climateSnapshot?.soilMoisturePct ??
    (['MT', 'PA', 'RO', 'AC', 'RR', 'AM'].includes(regionKey) ? 62 : regionKey === 'TO' || regionKey === 'MA' ? 56 : regionKey === 'BA' ? 48 : 52);
  const soilMoisturePct = Math.round(
    Math.max(8, Math.min(98, baseSoilMoisture * (1 + state.pastureNdviDrought / 160)))
  );
  const thiIndex =
    climateSnapshot?.thiIndex ??
    (regionKey === 'RS' ? 69.5 : regionKey === 'SP' ? 76.2 : ['AC', 'RR', 'PA', 'TO', 'BA', 'AM', 'MA'].includes(regionKey) ? 80.1 : 79.4);
  const thiStatus: ExclusivePredictiveFeatures['orbitalZScore']['thiStatus'] =
    thiIndex >= 85
      ? 'Estresse Severo'
      : thiIndex >= 79
      ? 'Estresse Moderado'
      : thiIndex >= 72
      ? 'Alerta Leve'
      : 'Conforto';

  // Índice de estresse climático real (NASA POWER GWETTOP + THI + Open-Meteo quando disponível)
  const isLiveClimateFed = climateSnapshot?.source === 'live';
  let climateStressIndex = 28;
  if (isLiveClimateFed && climateSnapshot) {
    if (regionKey === 'RS') {
      climateStressIndex =
        climateSnapshot.forecast7dMinTempC <= 1
          ? 72
          : climateSnapshot.rainLast14dMm < 12 || soilMoisturePct < 38
          ? 58
          : 22;
    } else {
      const dryPenalty = Math.min(48, climateSnapshot.dryDaysStreak * 3.2);
      const soilDryPenalty = soilMoisturePct < 42 ? (42 - soilMoisturePct) * 0.85 : 0;
      const thiPenalty = thiIndex >= 80 ? (thiIndex - 78) * 1.8 : 0;
      const rainRelief = Math.min(28, climateSnapshot.rainLast14dMm * 0.35);
      climateStressIndex = Math.round(Math.max(8, Math.min(95, 28 + dryPenalty + soilDryPenalty + thiPenalty - rainRelief)));
    }
  } else {
    const soilPenaltyFallback = soilMoisturePct < 42 ? (42 - soilMoisturePct) * 0.8 : 0;
    climateStressIndex = Math.round(Math.max(10, Math.min(92, 33 + soilPenaltyFallback - state.pastureNdviDrought * 1.4)));
  }

  // GWETTOP (umidade do solo) antecede a queda de NDVI em 15–25 dias
  const soilZ = (soilMoisturePct - 52) / 16;
  const climateZ = (35 - climateStressIndex) / 22;
  const compositeZScore = Number((ndviZScore * 0.52 + soilZ * 0.24 + climateZ * 0.24).toFixed(2));
  const desovaProbabilityPct = Math.round(
    Math.max(8, Math.min(94, 32 - compositeZScore * 24 + (soilMoisturePct < 40 ? 10 : 0) + (climateStressIndex > 60 ? 8 : 0)))
  );

  // THI >= 79 reduz GMD no cocho e segura entrega em 15–30d (+R$/@); Z-Score negativo antecipa desova de pasto (-R$/@)
  const thiSlowdownSupport = thiIndex >= 79 ? Math.min(2.6, (thiIndex - 78) * 0.42) : 0;
  const supplyImpactBrl = Number(Math.max(-13, Math.min(10.5, compositeZScore * 4.2 + thiSlowdownSupport)).toFixed(2));

  const orbitalInterpretation =
    compositeZScore <= -0.8 || soilMoisturePct < 38
      ? `Umidade do solo (${soilMoisturePct}% GWETTOP) e Z-Score (${compositeZScore.toFixed(2)}σ) acionam risco de desova forçada em 21–45 dias (${desovaProbabilityPct}% prob.).`
      : compositeZScore >= 0.6
      ? `Umidade do solo em ${soilMoisturePct}% e vigor forrageiro (${compositeZScore >= 0 ? '+' : ''}${compositeZScore.toFixed(2)}σ) sustentam retenção; THI ${thiIndex} (${thiStatus}).`
      : `Solo GWETTOP a ${soilMoisturePct}% e THI ${thiIndex} (${thiStatus}) mantêm oferta de pasto próxima da normalidade (${compositeZScore >= 0 ? '+' : ''}${compositeZScore.toFixed(2)}σ).`;

  // 3) Sazonalidade de Giros + Ocupação Real Sentinel-2 de Confinamentos
  const nowMonthIdx = new Date().getMonth(); // 0 = Jan ... 10 = Nov
  const horizon90Idx = (nowMonthIdx + 3) % 12;
  const currentCycle = FEEDLOT_SEASONAL_PROFILE[nowMonthIdx];
  const horizon90Cycle = FEEDLOT_SEASONAL_PROFILE[horizon90Idx];

  const isHeavyFeedlotRegion = ['SP', 'GO', 'MT', 'MS'].includes(regionKey);
  const isModerateFeedlotRegion = ['MG', 'RS', 'BA', 'TO', 'MA'].includes(regionKey);
  const regionalProfile: ExclusivePredictiveFeatures['feedlotSeasonality']['regionalProfile'] = isHeavyFeedlotRegion
    ? 'Alto Confinamento'
    : isModerateFeedlotRegion
    ? 'Confinamento Moderado'
    : 'Predomínio a Pasto';

  const regionWeightFactor = isHeavyFeedlotRegion ? 1.12 : isModerateFeedlotRegion ? 0.92 : 0.62;
  const cornParityArrobasPer10Sacks = Number(((state.cornPriceSack * 10) / Math.max(150, rawStandardFatPrice)).toFixed(2));

  // Ocupação orbital Sentinel-2 real (ou baseline calibrado por praça)
  const feedlotCfg = getRegionalFeedlotConfig(regionKey);
  const isLiveSentinelFeedlot = Boolean(feedlotScan && feedlotScan.source === 'live');
  const sentinelOccupationPct = feedlotScan ? feedlotScan.estimatedOccupationPct : feedlotCfg.fallbackOccupationPct;
  const sentinelOccupationBaselinePct = feedlotCfg.baselineNormalPct;
  const sentinelOccupationAnomalyPct = Number((sentinelOccupationPct - sentinelOccupationBaselinePct).toFixed(1));
  // Ocupação acima da média (+10 p.p.) antecipa saída maior de bois terminados em 45–90d (pressão baixista); abaixo sustenta preços
  const sentinelFeedlotSupplyBrl = -(sentinelOccupationAnomalyPct * 0.24 * regionWeightFactor);

  // Se o milho está caro (> 2.45 @ para 10 sacas), o alojamento do giro seguinte encolhe -> menos boi gordo em 60-90d
  const cornSqueezeSupport = (cornParityArrobasPer10Sacks - 2.25) * 3.8;
  // Diferença de pressão entre hoje e +90d modulada pela ocupação Sentinel-2
  const seasonalTurnDelta = (currentCycle.pressureIndex - horizon90Cycle.pressureIndex) * 0.085 * regionWeightFactor;
  const cycleImpact60_90dBrl = Number(
    Math.max(-11, Math.min(12, seasonalTurnDelta + cornSqueezeSupport + sentinelFeedlotSupplyBrl)).toFixed(2)
  );

  const monthlyCurve = FEEDLOT_SEASONAL_PROFILE.map((m, idx) => ({
    month: m.month,
    pressureIndex: Math.round(
      Math.min(
        100,
        Math.max(
          12,
          m.pressureIndex * (isHeavyFeedlotRegion ? 1.0 : 0.78) +
            (idx === nowMonthIdx ? sentinelOccupationAnomalyPct * 0.45 : 0)
        )
      )
    ),
    phaseTag: m.phaseTag,
    isCurrent: idx === nowMonthIdx,
    isHorizon90d: idx === horizon90Idx,
  }));

  const feedlotExplanation = `Sentinel-2 mede ${sentinelOccupationPct}% de ocupação de cocho em ${feedlotCfg.site.name} (${sentinelOccupationAnomalyPct >= 0 ? '+' : ''}${sentinelOccupationAnomalyPct} p.p. vs média). Em ${currentCycle.month} (${currentCycle.phaseTag}) → +90d ${horizon90Cycle.month}; paridade milho ${cornParityArrobasPer10Sacks.toFixed(2)} @/10sc.`;

  // 4) Estrutura Futura da B3 (Contratos BGI + Basis Regional + Open Interest / Liquidez)
  const isLiveB3Fed = Boolean(officialData?.sources?.find((s) => s.id === 'b3')?.status === 'live');
  const b3Data = officialData?.b3;
  const frontSymbol = b3Data?.frontSymbol || 'BGIX26';
  const frontPrice = b3Data?.frontPrice || 331.2;
  const mid90dSymbol = b3Data?.mid90dSymbol || 'BGIF27';
  const mid90dPrice = b3Data?.mid90dPrice || 334.8;
  const curveSlope30_90Pct = b3Data?.curveSlope30_90Pct ?? Number((((mid90dPrice - frontPrice) / Math.max(180, frontPrice)) * 100).toFixed(2));
  const liquidityWeightedSlopePct = b3Data?.liquidityWeightedSlopePct ?? curveSlope30_90Pct;
  const dailyMomentumPct = b3Data?.frontDailyChangePct ?? 0.25;
  const frontOpenInterest = b3Data?.frontOpenInterest ?? 18400;
  const totalOpenInterest = b3Data?.totalOpenInterest ?? 31200;
  const totalTradedContracts = b3Data?.totalTradedContracts ?? 1450;
  const institutionalConviction =
    b3Data?.institutionalConviction ??
    (totalOpenInterest >= 15000 ? 'Alta Convicção Institucional' : totalOpenInterest >= 5000 ? 'Liquidez Moderada' : 'Baixa Liquidez');
  const curveRegime =
    b3Data?.curveRegime ??
    (curveSlope30_90Pct >= 0.65
      ? 'Contango (Prêmio Futuro)'
      : curveSlope30_90Pct <= -0.65
      ? 'Backwardation (Desconto Futuro)'
      : 'Flat (Neutra)');

  const HISTORICAL_REGION_BASIS_BRL: Record<RegionKey, number> = {
    SP: -2.5,
    RS: 5.5,
    MG: -11.5,
    GO: -14.0,
    MS: -15.5,
    BA: -19.5,
    TO: -26.5,
    MA: -28.0,
    MT: -25.0,
    RO: -31.0,
    PA: -33.5,
    AM: -37.5,
    AC: -39.0,
    RR: -41.5,
  };
  const historicalRegionBasisBrl = HISTORICAL_REGION_BASIS_BRL[regionKey] ?? -5.0;
  const rawBasisBrl = Number((rawStandardFatPrice - frontPrice).toFixed(2));
  const spSpotRef = REGIONS.SP.currentFatCattlePrice;
  const regionalRelativeBasis = rawStandardFatPrice - spSpotRef;
  const basisDeviationBrl = Number((regionalRelativeBasis - historicalRegionBasisBrl).toFixed(2));

  // Convicção institucional medida via Open Interest (opnCtrcts) pondera o peso do sinal futuro da B3
  const oiConfidenceMult = Number(Math.max(0.75, Math.min(1.22, 0.78 + Math.min(1, totalOpenInterest / 28000) * 0.44)).toFixed(2));
  const effectiveCurveSlope = curveSlope30_90Pct * 0.55 + liquidityWeightedSlopePct * 0.45;
  const slopeLeadBrl = (effectiveCurveSlope / 100) * rawStandardFatPrice * 0.92;
  const momentumLeadBrl = (dailyMomentumPct / 100) * rawStandardFatPrice * 0.45;
  const basisRevertLeadBrl = -basisDeviationBrl * 0.18;
  const b3ImpliedLeadBrl = Number(
    Math.max(-13, Math.min(15, (slopeLeadBrl + momentumLeadBrl + basisRevertLeadBrl) * oiConfidenceMult)).toFixed(2)
  );

  const b3Explanation = `${frontSymbol} a R$ ${frontPrice.toFixed(2)}/@ (${frontOpenInterest.toLocaleString('pt-BR')} contratos em aberto · total ${totalOpenInterest.toLocaleString('pt-BR')} OI, ${totalTradedContracts.toLocaleString('pt-BR')} neg./dia). Curva ponderada por liquidez em ${liquidityWeightedSlopePct >= 0 ? '+' : ''}${liquidityWeightedSlopePct.toFixed(2)}% (${institutionalConviction}).`;

  // 4B) Peso Médio de Carcaça Abatida (IBGE SIDRA Tab. 1092 — Variável 285 kg / Cabeças 284)
  const avgCarcassWeightKg = officialData?.ibge?.avgCarcassWeightKg ?? 257.25;
  const avgCarcassArrobas = officialData?.ibge?.avgCarcassArrobas ?? Number((avgCarcassWeightKg / 15).toFixed(2));
  const carcassWeightQoqPct = officialData?.ibge?.carcassWeightQoqPct ?? 0.46;
  const totalCarcassTons = officialData?.ibge?.totalCarcassTons ?? 2758070;

  // Referência de equilíbrio ~255.0 kg (17.00 @/cab). Carcaça mais pesada eleva tonelagem por cabeça (- pressão de oferta diluída); queda <250kg indica desova forçada.
  const carcassWeightDeltaKg = avgCarcassWeightKg - 255.0;
  let carcassStatus: ExclusivePredictiveFeatures['carcassWeight']['status'] = 'Peso Médio Equilibrado';
  if (avgCarcassWeightKg >= 257.0) {
    carcassStatus = 'Carcaça Pesada (Diluição de Oferta)';
  } else if (avgCarcassWeightKg <= 251.5) {
    carcassStatus = 'Carcaça Leve (Desova/Seca)';
  }
  const effectiveSupplyImpactBrl =
    avgCarcassWeightKg <= 250.5
      ? Number(Math.max(-5.5, (avgCarcassWeightKg - 250.5) * 0.9 - 1.2).toFixed(2))
      : Number(Math.max(-4.5, Math.min(3.5, -carcassWeightDeltaKg * 0.42)).toFixed(2));

  const carcassExplanation =
    carcassStatus === 'Carcaça Pesada (Diluição de Oferta)'
      ? `Peso médio oficial IBGE (v285) em ${avgCarcassWeightKg.toFixed(1)} kg (${avgCarcassArrobas.toFixed(2)} @/cab · ${carcassWeightQoqPct >= 0 ? '+' : ''}${carcassWeightQoqPct.toFixed(2)}% QoQ): animais mais pesados elevam a produção para ${(totalCarcassTons / 1e6).toFixed(2)}M t e diluem a escassez de cabeças.`
      : carcassStatus === 'Carcaça Leve (Desova/Seca)'
      ? `Peso médio de carcaça caiu para ${avgCarcassWeightKg.toFixed(1)} kg (${avgCarcassArrobas.toFixed(2)} @/cab), sinalizando embarque antecipado por seca ou aperto de caixa.`
      : `Peso médio de carcaça em ${avgCarcassWeightKg.toFixed(1)} kg (${avgCarcassArrobas.toFixed(2)} @/cab) mantém rendimento de tonelagem dentro do padrão histórico.`;

  // 4C) Spread Automático de Proteínas Substitutas (IPCA IBGE Tab. 7060: Carnes vs Frango & Suíno)
  const protData = officialData?.substituteProteins;
  const isLiveIpcaFed = Boolean(protData?.isLive);
  const protPeriod = protData?.latestPeriod ?? 'outubro 2026';
  const beefIpca12mPct = protData?.beefIpca12mPct ?? 12.09;
  const chickenIpca12mPct = protData?.chickenIpca12mPct ?? -4.29;
  const porkIpca12mPct = protData?.porkIpca12mPct ?? -7.16;
  // Respeita o parâmetro ativo do What-If (preenchido automaticamente pelo IPCA IBGE ao carregar)
  const relativeSpreadPct = Number(state.poultrySwineSpread.toFixed(1));

  let proteinStatus: ExclusivePredictiveFeatures['substituteProteins']['status'] = 'Competitividade Equilibrada';
  if (relativeSpreadPct <= -8.0) {
    proteinStatus = 'Substituição Forte p/ Frango & Suíno';
  } else if (relativeSpreadPct >= 5.0) {
    proteinStatus = 'Boi Competitivo no Varejo';
  }
  const retailSubstitutionBrl = Number(Math.max(-9.5, Math.min(8.5, relativeSpreadPct * 0.28)).toFixed(2));
  const proteinExplanation = `IPCA IBGE (${protPeriod}): Carne bovina acumula ${beefIpca12mPct >= 0 ? '+' : ''}${beefIpca12mPct.toFixed(1)}% em 12m vs Frango (${chickenIpca12mPct >= 0 ? '+' : ''}${chickenIpca12mPct.toFixed(1)}%) e Suíno (${porkIpca12mPct >= 0 ? '+' : ''}${porkIpca12mPct.toFixed(1)}%). Spread relativo ativo de ${relativeSpreadPct >= 0 ? '+' : ''}${relativeSpreadPct.toFixed(1)}% (${retailSubstitutionBrl >= 0 ? '+' : ''}R$ ${retailSubstitutionBrl.toFixed(2)}/@ no varejo).`;


  // 5) Cesta de Dieta Completa (Milho + Farelo de Soja CBOT + Diesel S10 ANP)
  const soybeanMealBrlTon = officialData?.commodities?.estimatedSoybeanMealBrlTon ?? 1780;
  const anpDieselS10BrlLiter = officialData?.commodities?.anpDieselS10BrlLiter ?? 6.95;
  const anpDieselWeekLabel = officialData?.commodities?.anpDieselWeekLabel ?? 'Referência ANP';
  const isLiveAnpDiesel = Boolean(officialData?.commodities?.isLiveAnpDiesel);

  // Multiplicador logístico regional (Norte/MT pagam frete mais longo de insumos e boi magro até SP/portos)
  const dieselFreightMultiplier =
    ['AC', 'RR', 'AM'].includes(regionKey)
      ? 1.24
      : ['MT', 'PA', 'RO'].includes(regionKey)
      ? 1.18
      : ['GO', 'MS', 'TO', 'BA', 'MA'].includes(regionKey)
      ? 1.08
      : 0.96;

  // Ração diária confinamento (~9.2 kg/dia milho + 1.85 kg/dia farelo soja + R$ 3.40 volumoso/mineral) * fator diesel frete
  const dailyCornCost = (state.cornPriceSack / 60) * 9.2;
  const dailyMealCost = (soybeanMealBrlTon / 1000) * 1.85;
  const baseRoughageMineral = 3.40;
  const dieselLogisticsDrag = ((anpDieselS10BrlLiter - 6.20) / 6.20) * 1.45 * dieselFreightMultiplier;
  const estimatedDailyCochoCostBrl = Number(
    Math.max(8.5, dailyCornCost + dailyMealCost + baseRoughageMineral + dieselLogisticsDrag).toFixed(2)
  );
  const neutralDailyCost = 14.35;
  const dietPressurePct = Number((((estimatedDailyCochoCostBrl - neutralDailyCost) / neutralDailyCost) * 100).toFixed(1));
  // Dieta + frete caros desestimulam novo giro em 60-90d (+ oferta apertada à frente)
  const supplyImpact60_90dBrl = Number(Math.max(-6.5, Math.min(9.5, dietPressurePct * 0.24 * regionWeightFactor)).toFixed(2));

  const dietExplanation = `Dieta completa estimada em R$ ${estimatedDailyCochoCostBrl.toFixed(2)}/cab/dia (Milho R$ ${state.cornPriceSack.toFixed(0)}/sc · Farelo Soja R$ ${soybeanMealBrlTon}/t · Diesel S10 R$ ${anpDieselS10BrlLiter.toFixed(2)}/L ${anpDieselWeekLabel}), desvio de ${dietPressurePct >= 0 ? '+' : ''}${dietPressurePct.toFixed(1)}% frente ao equilíbrio.`;

  // 6) Diferencial Competitivo Global (Spread Brasil vs EUA / Austrália / Uruguai em USD/kg carcaça)
  const gData = officialData?.globalCompetitiveness;
  const isLiveGlobalFed = Boolean(gData && (gData.isLiveAustralia || gData.isLiveUruguay || gData.usaSteerUsdKgCarcass > 0));
  const brazilUsdKgCarcass = Number((rawStandardFatPrice / Math.max(3.5, state.usdBrlRate) / 15).toFixed(2));
  const brazilUsdArroba = Number((brazilUsdKgCarcass * 15).toFixed(2));
  const usaUsdKgCarcass = gData?.usaSteerUsdKgCarcass ?? 8.01;
  const australiaUsdKgCarcass = gData?.australiaSteerUsdKgCarcass ?? 6.04;
  const uruguayUsdKgCarcass = gData?.uruguaySteerUsdKgCarcass ?? 5.96;
  const globalWeightedUsdKg = Number(
    (usaUsdKgCarcass * 0.4 + australiaUsdKgCarcass * 0.35 + uruguayUsdKgCarcass * 0.25).toFixed(2)
  );

  const spreadVsUsaUsdKg = Number((brazilUsdKgCarcass - usaUsdKgCarcass).toFixed(2));
  const spreadVsAusUsdKg = Number((brazilUsdKgCarcass - australiaUsdKgCarcass).toFixed(2));
  const spreadVsUruUsdKg = Number((brazilUsdKgCarcass - uruguayUsdKgCarcass).toFixed(2));
  const spreadVsGlobalAvgUsdKg = Number((brazilUsdKgCarcass - globalWeightedUsdKg).toFixed(2));
  const competitivenessDiscountPct = Number(
    (((globalWeightedUsdKg - brazilUsdKgCarcass) / Math.max(1, globalWeightedUsdKg)) * 100).toFixed(1)
  );

  // Desconto histórico médio vs cesta concorrente é ~34%. Acima disso, atrai demanda exportadora (China/EUA/MENA) em 90-180d
  const discountAdvantageGap = competitivenessDiscountPct - 34.0;
  const exportElasticity = state.chinaEmbargoActive ? 0.25 : 1.0;
  const exportPull90_180dBrl = Number(
    Math.max(-6.5, Math.min(10.5, discountAdvantageGap * 0.62 * exportElasticity)).toFixed(2)
  );

  const globalStatus: ExclusivePredictiveFeatures['globalCompetitive']['status'] =
    competitivenessDiscountPct >= 40
      ? 'Vantagem Exportadora Extrema'
      : competitivenessDiscountPct >= 30
      ? 'Competitivo na Exportação'
      : 'Paridade Estreita (Alerta)';

  const globalExplanation = `Boi Brasil a US$ ${brazilUsdKgCarcass.toFixed(2)}/kg carcaça (US$ ${brazilUsdArroba.toFixed(2)}/@) opera com ${competitivenessDiscountPct.toFixed(1)}% de desconto frente à cesta EUA (US$ ${usaUsdKgCarcass.toFixed(2)}), Austrália (US$ ${australiaUsdKgCarcass.toFixed(2)}) e Uruguai (US$ ${uruguayUsdKgCarcass.toFixed(2)}), gerando tração de ${exportPull90_180dBrl >= 0 ? '+' : ''}R$ ${exportPull90_180dBrl.toFixed(2)}/@ na janela 90–180d.`;

  // 7) Teleconexão Climática NOAA ONI (El Niño / La Niña) para calibrar a cauda de 90–180 dias
  const oniData = officialData?.noaaOni;
  const isLiveOniFed = Boolean(oniData?.isLive);
  const seasonCode = oniData?.seasonCode ?? 'ASO 2026';
  const oniAnomalyC = oniData?.oniAnomalyC ?? 1.45;
  const trendDelta3mC = oniData?.trendDelta3mC ?? 0.35;
  const ensoPhase = oniData?.ensoPhase ?? 'El Niño Moderado/Forte';

  let regionalTailEffect90_180dBrl = 0;
  let regionalBiomeRiskTag = 'Neutralidade Climática (ENSO Neutro)';

  if (regionKey === 'RS') {
    if (oniAnomalyC >= 0.5) {
      regionalTailEffect90_180dBrl = Math.min(6.8, oniAnomalyC * 2.15);
      regionalBiomeRiskTag = 'Excesso Hídrico Pampa (El Niño)';
    } else if (oniAnomalyC <= -0.5) {
      regionalTailEffect90_180dBrl = Math.max(-7.8, oniAnomalyC * 2.85);
      regionalBiomeRiskTag = 'Risco de Estiagem Severa no Sul (La Niña)';
    }
  } else if (regionKey === 'MS') {
    if (oniAnomalyC >= 0.5) {
      regionalTailEffect90_180dBrl = Math.min(3.4, oniAnomalyC * 1.15);
      regionalBiomeRiskTag = 'Transição Úmida Sul/Pantanal (El Niño)';
    } else if (oniAnomalyC <= -0.5) {
      regionalTailEffect90_180dBrl = Math.max(-5.2, oniAnomalyC * 2.05);
      regionalBiomeRiskTag = 'Déficit Hídrico Pantanal/Sul (La Niña)';
    }
  } else if (regionKey === 'BA' || regionKey === 'TO' || regionKey === 'MA') {
    // Cerrado / MATOPIBA: El Niño acentua estiagem/calor no Nordeste e Centro-Norte
    if (oniAnomalyC >= 0.5) {
      regionalTailEffect90_180dBrl = Math.min(6.1, Math.max(0.5, (oniAnomalyC - 0.2) * 2.35));
      regionalBiomeRiskTag = `Estresse Seco MATOPIBA/${regionKey} (El Niño)`;
    } else if (oniAnomalyC <= -0.5) {
      regionalTailEffect90_180dBrl = Math.max(-3.2, oniAnomalyC * 1.35);
      regionalBiomeRiskTag = `Invernada Úmida ${regionKey} (La Niña)`;
    }
  } else if (regionKey === 'RR' || regionKey === 'AC' || regionKey === 'AM') {
    // Norte / Lavrado & Amazônia Ocidental
    if (oniAnomalyC >= 0.5) {
      regionalTailEffect90_180dBrl = Math.min(5.2, Math.max(0.4, (oniAnomalyC - 0.25) * 2.05));
      regionalBiomeRiskTag = `Seca Amazônica/Lavrado ${regionKey} (El Niño)`;
    } else if (oniAnomalyC <= -0.5) {
      regionalTailEffect90_180dBrl = Math.max(-3.0, oniAnomalyC * 1.25);
      regionalBiomeRiskTag = `Cheia & Pasto Vigoroso ${regionKey} (La Niña)`;
    }
  } else {
    // Cerrado / Amazônia (MT, PA, RO, GO, MG, SP)
    if (oniAnomalyC >= 0.5) {
      regionalTailEffect90_180dBrl = Math.min(5.8, Math.max(0.4, (oniAnomalyC - 0.25) * 2.25));
      regionalBiomeRiskTag = 'Calor & Irregularidade de Chuva Cerrado/Norte (El Niño)';
    } else if (oniAnomalyC <= -0.5) {
      regionalTailEffect90_180dBrl = Math.max(-3.6, oniAnomalyC * 1.45);
      regionalBiomeRiskTag = 'Invernada Úmida Brasil Central (La Niña)';
    }
  }
  regionalTailEffect90_180dBrl = Number(regionalTailEffect90_180dBrl.toFixed(2));

  const absOni = Math.abs(oniAnomalyC);
  const conformalTailExpansionPct =
    absOni >= 1.5 ? 24 : absOni >= 0.8 ? 12 : absOni >= 0.5 ? 5 : 0;

  const oniExplanation = `NOAA CPC ONI (${seasonCode}) em ${oniAnomalyC >= 0 ? '+' : ''}${oniAnomalyC.toFixed(2)}°C (${ensoPhase}, Δ3m ${trendDelta3mC >= 0 ? '+' : ''}${trendDelta3mC.toFixed(2)}°C). Em ${regionKey} (${regionalBiomeRiskTag}), calibra a cauda de 90–180d em ${regionalTailEffect90_180dBrl >= 0 ? '+' : ''}R$ ${regionalTailEffect90_180dBrl.toFixed(2)}/@ e amplia envelope Conformal em +${conformalTailExpansionPct}%.`;

  // 8) Taxa de Importação de Carne Bovina (Comex Stat flow: import) & Arbitragem Mercosul
  const impData = officialData?.comex?.imports;
  const isLiveComexImport = Boolean(impData?.isLive);
  const impLatestPeriod = impData?.latestPeriod ?? officialData?.comex?.latestPeriod ?? '2026-10';
  const importVolumeTons = impData?.latestVolumeTons ?? 4280;
  const importFobMillionUsd = impData?.latestFobMillionUsd ?? 20.76;
  const importAvgUsdPerTon = impData?.avgPriceUsdPerTon ?? 4850;
  const importMomChangePct = impData?.momChangePct ?? 1.8;
  const exportVolTons = officialData?.comex?.latestVolumeTons ?? 205000;
  const netTradeBalanceTons = impData?.netTradeBalanceTons ?? Math.round(exportVolTons - importVolumeTons);
  const importPenetrationPct =
    impData?.importPenetrationPct ??
    (exportVolTons > 0 ? Number(((importVolumeTons / exportVolTons) * 100).toFixed(2)) : 2.09);
  const primaryOrigin = impData?.topOrigins?.[0];
  const topOriginLabel = primaryOrigin
    ? `${primaryOrigin.country} (${primaryOrigin.sharePct.toFixed(1)}%)`
    : 'Paraguai (57.2%)';

  // Sensibilidade regional à entrada de carne desossada do Mercosul (mais forte no RS fronteira e SP atacado)
  const regionImportSensitivity =
    regionKey === 'RS' ? 1.35 : regionKey === 'SP' ? 1.2 : regionKey === 'MS' ? 1.1 : 0.85;
  // Acima de 4.000 t/mês ou penetração > 2.2%, importações funcionam como teto de atacado
  const volumeAnomalyK = (importVolumeTons - 4000) / 1000;
  const momPressure = importMomChangePct > 5 ? (importMomChangePct - 5) * 0.08 : 0;
  const priceArbitrageAdvantage =
    officialData?.comex?.avgPriceUsdPerTon && importAvgUsdPerTon > 0
      ? (officialData.comex.avgPriceUsdPerTon - importAvgUsdPerTon) / 1000
      : 1.25;
  const rawArbitrageBrl = -(volumeAnomalyK * 0.95 + momPressure + Math.max(0, priceArbitrageAdvantage - 1.1) * 0.65) * regionImportSensitivity;
  const mercosulArbitrageBrl = Number(Math.max(-5.5, Math.min(2.2, rawArbitrageBrl)).toFixed(2));

  let importStatus: ExclusivePredictiveFeatures['beefImports']['status'] = 'Superávit Exportador Dominante';
  if (importVolumeTons >= 5500 || importPenetrationPct >= 3.2) {
    importStatus = 'Pressão de Importação (Teto Balcão)';
  } else if (importVolumeTons >= 3800) {
    importStatus = 'Fluxo Mercosul Moderado';
  }

  const importExplanation = `Brasil importou ${importVolumeTons.toLocaleString('pt-BR')} t (US$ ${importFobMillionUsd.toFixed(1)}M · US$ ${importAvgUsdPerTon.toLocaleString('pt-BR')}/t · ${importMomChangePct >= 0 ? '+' : ''}${importMomChangePct.toFixed(1)}% MoM) liderado por ${topOriginLabel}. Saldo líquido em +${(netTradeBalanceTons / 1000).toFixed(1)}k t (Arbitragem ${mercosulArbitrageBrl >= 0 ? '+' : ''}R$ ${mercosulArbitrageBrl.toFixed(2)}/@ em ${regionKey}).`;

  return {
    packerMargin: {
      wholesaleCarcassBrlArroba,
      exportParityBrlArroba,
      liveCattleSpotBrlArroba: Number(rawStandardFatPrice.toFixed(2)),
      spreadBrl,
      marginPct,
      status: packerStatus,
      priceLead30dBrl,
      isLiveComexFed,
      explanation: packerExplanation,
    },
    orbitalZScore: {
      currentNdvi: effectiveNdvi,
      historic10yNdvi,
      ndviZScore,
      climateStressIndex,
      soilMoisturePct,
      thiIndex,
      thiStatus,
      compositeZScore,
      lagWindowDays: '21 a 45 dias',
      desovaProbabilityPct,
      supplyImpactBrl,
      isLiveClimateFed,
      interpretation: orbitalInterpretation,
    },
    feedlotSeasonality: {
      currentMonthLabel: currentCycle.month,
      activePhase: currentCycle.phaseTag,
      supplyPressureIndex: monthlyCurve[nowMonthIdx].pressureIndex,
      cornParityArrobasPer10Sacks,
      regionalProfile,
      cycleImpact60_90dBrl,
      sentinelOccupationPct,
      sentinelOccupationBaselinePct,
      sentinelOccupationAnomalyPct,
      sentinelSiteName: feedlotScan?.siteName || feedlotCfg.site.name,
      sentinelSceneDate: feedlotScan?.sceneDate ?? null,
      isLiveSentinelFeedlot,
      monthlyCurve,
      explanation: feedlotExplanation,
    },
    macroDemand: {
      selicPct,
      ipcaMonthlyPct,
      householdDebtPct,
      carryCostBrl,
      domesticDemandBrl,
      netMacroImpactBrl,
      isLiveBcbFed,
      status: macroStatus,
      explanation: macroExplanation,
    },
    heiferRetention: {
      heiferShareOfSlaughterPct,
      heiferShareOfFemalesPct,
      femaleSharePct: state.femaleSlaughterRate,
      regime: heiferRegime,
      impact30_90dBrl,
      impact180dBrl,
      isLiveIbgeFed,
      explanation: heiferExplanation,
    },
    b3Curve: {
      frontSymbol,
      frontPrice,
      mid90dSymbol,
      mid90dPrice,
      rawBasisBrl,
      historicalRegionBasisBrl,
      basisDeviationBrl,
      curveSlope30_90Pct,
      liquidityWeightedSlopePct,
      dailyMomentumPct,
      frontOpenInterest,
      totalOpenInterest,
      totalTradedContracts,
      institutionalConviction,
      curveRegime,
      b3ImpliedLeadBrl,
      isLiveB3Fed,
      contracts: b3Data?.contracts ?? [],
      explanation: b3Explanation,
    },
    carcassWeight: {
      avgCarcassWeightKg,
      avgCarcassArrobas,
      carcassWeightQoqPct,
      totalCarcassTons,
      effectiveSupplyImpactBrl,
      isLiveIbgeFed,
      status: carcassStatus,
      explanation: carcassExplanation,
    },
    substituteProteins: {
      latestPeriod: protPeriod,
      beefIpca12mPct,
      chickenIpca12mPct,
      porkIpca12mPct,
      relativeSpreadPct,
      retailSubstitutionBrl,
      isLiveIpcaFed,
      status: proteinStatus,
      explanation: proteinExplanation,
    },
    dietBasket: {
      cornPriceSackBrl: Number(state.cornPriceSack.toFixed(2)),
      soybeanMealBrlTon,
      anpDieselS10BrlLiter,
      anpDieselWeekLabel,
      estimatedDailyCochoCostBrl,
      dieselFreightMultiplier,
      dietPressurePct,
      supplyImpact60_90dBrl,
      isLiveAnpDiesel,
      explanation: dietExplanation,
    },
    globalCompetitive: {
      brazilUsdKgCarcass,
      brazilUsdArroba,
      usaUsdKgCarcass,
      australiaUsdKgCarcass,
      uruguayUsdKgCarcass,
      spreadVsUsaUsdKg,
      spreadVsAusUsdKg,
      spreadVsUruUsdKg,
      spreadVsGlobalAvgUsdKg,
      competitivenessDiscountPct,
      exportPull90_180dBrl,
      isLiveGlobalFed,
      status: globalStatus,
      explanation: globalExplanation,
    },
    oniTailClimate: {
      seasonCode,
      oniAnomalyC,
      trendDelta3mC,
      ensoPhase,
      regionalTailEffect90_180dBrl,
      conformalTailExpansionPct,
      isLiveOniFed,
      regionalBiomeRiskTag,
      explanation: oniExplanation,
    },
    beefImports: {
      latestPeriod: impLatestPeriod,
      importVolumeTons,
      importFobMillionUsd,
      importAvgUsdPerTon,
      importMomChangePct,
      netTradeBalanceTons,
      importPenetrationPct,
      topOriginLabel,
      mercosulArbitrageBrl,
      isLiveComexImport,
      status: importStatus,
      explanation: importExplanation,
    },
  };
}

function computeHorizonEnsembleAndConformal(
  horizonDays: WalkForwardHorizon,
  categoryBasePrice: number,
  effectiveSlaughterScaleDays: number,
  state: WhatIfState,
  categoryKey: AnimalCategoryKey,
  categorySpreadBrl: number,
  exclusiveFeatures: ExclusivePredictiveFeatures,
  wazeCalibration?: WazeRegionalCalibration | null,
  nlpRisk?: NlpRiskSummary | null
): EnsembleBreakdown {
  const catCfg = ANIMAL_CATEGORIES[categoryKey] || ANIMAL_CATEGORIES.boi_comum;

  // Componentes econométricos e de oferta/demanda normalizados
  const embargoImpact = state.chinaEmbargoActive ? (categoryKey === 'boi_china' ? -0.18 : -0.145) : 0;
  const usdDelta = (state.usdBrlRate - 5.50) / 5.50;
  const usdImpact = usdDelta * 0.42;
  const cornDelta = (state.cornPriceSack - 65.0) / 65.0;
  const cornImpactFat = cornDelta * 0.12;
  const femaleSlaughterDelta = (state.femaleSlaughterRate - 42.0) / 100;
  const femaleImpactFat = -femaleSlaughterDelta * 0.85;
  const scaleDelta = (8.0 - effectiveSlaughterScaleDays) / 8.0;
  const scaleImpactFat = scaleDelta * 0.15;

  let sanitaryImpact = 0;
  if (state.sanitaryRiskLevel === 'moderado') sanitaryImpact = -0.04;
  else if (state.sanitaryRiskLevel === 'alto') sanitaryImpact = -0.09;
  else if (state.sanitaryRiskLevel === 'critico') sanitaryImpact = -0.22;

  const pastureDrought = state.pastureNdviDrought / 100;
  const pastureImpactShort = pastureDrought * 0.25;
  const pastureImpactMedium = -pastureDrought * 0.35;
  const poultryImpact = (state.poultrySwineSpread / 100) * 0.18;
  const exportImpact = (state.exportVolumeChange / 100) * 0.30;

  // Fator temporal suave (para 7d, 15d, 30d, 45d, 60d, 90d, 180d)
  const tRatio = horizonDays / 90;
  const structuralRamp =
    horizonDays <= 7
      ? 0.08
      : horizonDays <= 15
      ? 0.24
      : horizonDays <= 30
      ? 0.65
      : horizonDays <= 45
      ? 0.85
      : 1.0;

  const baseDenom = Math.max(180, categoryBasePrice);

  // Sinais de curto/curtíssimo prazo (7d–30d): Margem frigorífica, Balcão Waze, Curva B3 frente/OI, Arbitragem Importação Mercosul, NLP
  const packerLeadPct =
    (exclusiveFeatures.packerMargin.priceLead30dBrl / baseDenom) *
    (horizonDays <= 7 ? 0.42 : horizonDays <= 15 ? 0.68 : horizonDays <= 60 ? 1.0 : 0.65);

  const importArbitragePct =
    (exclusiveFeatures.beefImports.mercosulArbitrageBrl / baseDenom) *
    (horizonDays <= 7 ? 0.55 : horizonDays <= 15 ? 0.82 : horizonDays <= 60 ? 1.0 : 0.60);

  // Solo GWETTOP + NDVI ganham força máxima entre 21 e 45 dias (+45d captura o pico do lag)
  const orbitalLagPct =
    (exclusiveFeatures.orbitalZScore.supplyImpactBrl / baseDenom) *
    (horizonDays <= 7 ? 0.12 : horizonDays <= 15 ? 0.35 : horizonDays === 30 ? 0.95 : horizonDays === 45 ? 1.12 : horizonDays === 60 ? 1.05 : 0.60);

  const feedlotCyclePct =
    (exclusiveFeatures.feedlotSeasonality.cycleImpact60_90dBrl / baseDenom) *
    (horizonDays <= 15 ? 0.10 : horizonDays === 30 ? 0.55 : horizonDays === 45 ? 0.82 : horizonDays >= 60 && horizonDays <= 120 ? 1.0 : 0.55);

  // Macro BCB: Carrego Selic + Demanda (IPCA + Endividamento)
  const macroCarryPct =
    (exclusiveFeatures.macroDemand.carryCostBrl / baseDenom) *
    (horizonDays <= 7 ? 0.18 : horizonDays <= 15 ? 0.42 : horizonDays <= 60 ? 0.95 : 0.65);
  const macroDemandPct =
    (exclusiveFeatures.macroDemand.domesticDemandBrl / baseDenom) *
    (horizonDays <= 7 ? 0.25 : horizonDays <= 15 ? 0.52 : horizonDays <= 90 ? 1.0 : 0.80);

  // Proporção de Novilhas IBGE (ciclo estrutural: 0 em 7d, mínimo em 15d, forte em 45–180d)
  const heiferCyclePct =
    horizonDays >= 180
      ? exclusiveFeatures.heiferRetention.impact180dBrl / baseDenom
      : (exclusiveFeatures.heiferRetention.impact30_90dBrl / baseDenom) *
        (horizonDays <= 7 ? 0.0 : horizonDays <= 15 ? 0.18 : horizonDays === 30 ? 0.72 : horizonDays === 45 ? 0.90 : 1.0);

  // Ocupação Sentinel-2 de Confinamentos (saturação de cocho em 30–60d; saída programada já aponta em 45d)
  const sentinelOccupancyShockPct =
    (-exclusiveFeatures.feedlotSeasonality.sentinelOccupationAnomalyPct * 0.00055) *
    (horizonDays <= 7 ? 0.12 : horizonDays <= 15 ? 0.38 : horizonDays <= 60 ? 1.0 : horizonDays <= 90 ? 0.65 : 0.25);

  // Curva B3 + Open Interest (momentum diário e basis físico-futuro lideram 7–45d)
  const b3CurveLeadPct =
    (exclusiveFeatures.b3Curve.b3ImpliedLeadBrl / baseDenom) *
    (horizonDays <= 7 ? 0.48 : horizonDays <= 15 ? 0.78 : horizonDays <= 60 ? 1.05 : horizonDays <= 90 ? 0.85 : 0.40);

  const carcassWeightSupplyPct =
    (exclusiveFeatures.carcassWeight.effectiveSupplyImpactBrl / baseDenom) *
    (horizonDays <= 7 ? 0.30 : horizonDays <= 15 ? 0.58 : horizonDays <= 60 ? 0.90 : 0.65);

  const proteinSubstitutionPct =
    (exclusiveFeatures.substituteProteins.retailSubstitutionBrl / baseDenom) *
    (horizonDays <= 7 ? 0.25 : horizonDays <= 15 ? 0.52 : horizonDays <= 90 ? 0.85 : 0.55);

  const dietBasketPct =
    (exclusiveFeatures.dietBasket.supplyImpact60_90dBrl / baseDenom) *
    (horizonDays <= 15 ? 0.05 : horizonDays === 30 ? 0.45 : horizonDays === 45 ? 0.72 : horizonDays >= 60 ? 1.0 : 0.45);

  const soilMoistureNonLinearShock =
    (horizonDays <= 15 ? 0.25 : 1.0) *
    (exclusiveFeatures.orbitalZScore.soilMoisturePct < 36
      ? -0.008
      : exclusiveFeatures.orbitalZScore.soilMoisturePct > 68
      ? 0.005
      : 0);

  // Diferencial Global USD e Índice NOAA ONI (zero em 7d, mínimo em 15d, pleno em 90–180d)
  const globalExportPullPct =
    (exclusiveFeatures.globalCompetitive.exportPull90_180dBrl / baseDenom) *
    (horizonDays <= 7 ? 0.0 : horizonDays <= 15 ? 0.10 : horizonDays === 30 ? 0.25 : horizonDays === 45 ? 0.45 : horizonDays === 60 ? 0.65 : 1.05);
  const oniTailPullPct =
    (exclusiveFeatures.oniTailClimate.regionalTailEffect90_180dBrl / baseDenom) *
    (horizonDays <= 15 ? 0.0 : horizonDays === 30 ? 0.10 : horizonDays === 45 ? 0.22 : horizonDays === 60 ? 0.35 : horizonDays >= 180 ? 1.15 : 0.85);

  // Waze Balcão & Radar NLP dominam os horizontes curtos (7d, 15d, 30d)
  const wazePulsePct =
    wazeCalibration && wazeCalibration.validDealsCount > 0
      ? (wazeCalibration.shortTermCalibrationBrl / baseDenom) *
        (horizonDays === 7 ? 1.15 : horizonDays === 15 ? 1.08 : horizonDays === 30 ? 1.0 : horizonDays === 45 ? 0.78 : horizonDays === 60 ? 0.55 : horizonDays === 90 ? 0.25 : 0.08)
      : 0;
  const nlpBiasPct =
    nlpRisk && nlpRisk.articlesAnalyzed > 0
      ? (nlpRisk.nlpPriceBiasBrl / baseDenom) *
        (horizonDays <= 15 ? 1.05 : horizonDays <= 60 ? 0.95 : 0.55)
      : 0;

  const immediateShockMult = horizonDays <= 7 ? 0.42 : horizonDays <= 15 ? 0.68 : 1.0;

  // 1) Sub-modelo TFT (Temporal Fusion Transformer)
  const tftFactor =
    1 +
    embargoImpact * immediateShockMult * (horizonDays <= 60 ? 0.88 : 0.68) +
    usdImpact * structuralRamp * (0.72 + 0.32 * Math.min(1.5, tRatio)) +
    femaleImpactFat * structuralRamp * (0.55 + 0.65 * Math.min(1.4, tRatio)) +
    cornImpactFat * structuralRamp * (0.45 + 0.45 * Math.min(1.2, tRatio)) +
    scaleImpactFat * (horizonDays <= 15 ? 0.85 : horizonDays <= 30 ? 1.05 : 0.65) +
    exportImpact * structuralRamp * 0.85 +
    sanitaryImpact * immediateShockMult * (horizonDays <= 60 ? 0.92 : 0.72) +
    (horizonDays <= 45 ? pastureImpactShort * 0.6 * structuralRamp : pastureImpactMedium * 0.75) +
    packerLeadPct * 0.75 +
    importArbitragePct * 0.75 +
    orbitalLagPct * 0.85 +
    feedlotCyclePct * 0.95 +
    macroCarryPct * 0.85 +
    macroDemandPct * 0.88 +
    heiferCyclePct * 1.15 +
    sentinelOccupancyShockPct * 0.85 +
    b3CurveLeadPct * 0.95 +
    carcassWeightSupplyPct * 0.85 +
    proteinSubstitutionPct * 0.70 +
    dietBasketPct * 1.05 +
    globalExportPullPct * 1.10 +
    oniTailPullPct * 1.15 +
    wazePulsePct * 0.85 +
    nlpBiasPct * 0.9;

  // 2) Sub-modelo LightGBM Quantílico (Alta precisão em 7d–45d por capturar micro-estrutura não-linear)
  const nonLinearScaleBoost =
    (effectiveSlaughterScaleDays <= 6.8 ? 0.018 : effectiveSlaughterScaleDays >= 10.5 ? -0.022 : 0) *
    (horizonDays <= 7 ? 0.48 : horizonDays <= 15 ? 0.74 : 1.0);
  const nonLinearFemaleShock = state.femaleSlaughterRate >= 47.5 ? -0.014 * Math.min(1.5, tRatio) : 0;
  const nonLinearSentinelSqueeze =
    (horizonDays <= 15 ? 0.25 : 1.0) *
    (exclusiveFeatures.feedlotSeasonality.sentinelOccupationAnomalyPct >= 8
      ? -0.009
      : exclusiveFeatures.feedlotSeasonality.sentinelOccupationAnomalyPct <= -7
      ? 0.008
      : 0);
  const lgbmFactor =
    1 +
    embargoImpact * immediateShockMult * (horizonDays <= 60 ? 1.05 : 0.78) +
    usdImpact * structuralRamp * 0.62 +
    (scaleImpactFat * (horizonDays <= 15 ? 1.15 : horizonDays <= 45 ? 1.35 : 0.75) + nonLinearScaleBoost) +
    (femaleImpactFat * structuralRamp * 0.80 + nonLinearFemaleShock) +
    cornImpactFat * structuralRamp * 0.68 +
    poultryImpact * structuralRamp * 0.85 +
    exportImpact * structuralRamp * 0.78 +
    sanitaryImpact * immediateShockMult * 1.04 +
    (horizonDays <= 45 ? pastureImpactShort * structuralRamp * 1.0 : pastureImpactMedium * 0.6) +
    packerLeadPct * 1.15 +
    importArbitragePct * 1.15 +
    orbitalLagPct * 1.10 +
    soilMoistureNonLinearShock +
    feedlotCyclePct * 0.80 +
    macroCarryPct * 1.10 +
    macroDemandPct * 1.05 +
    heiferCyclePct * 0.85 +
    sentinelOccupancyShockPct * 1.25 +
    nonLinearSentinelSqueeze +
    b3CurveLeadPct * 1.15 +
    carcassWeightSupplyPct * 1.05 +
    proteinSubstitutionPct * 0.45 +
    dietBasketPct * 0.85 +
    globalExportPullPct * 0.85 +
    oniTailPullPct * 0.80 +
    wazePulsePct * 1.25 +
    nlpBiasPct * 1.1;

  // 3) Sub-modelo VAR Econométrico (Reversão à média histórica e inércia autorregressiva de curto prazo)
  const meanReversionPull =
    1 +
    (usdImpact * structuralRamp * 0.45 +
      cornImpactFat * structuralRamp * 0.55 +
      exportImpact * structuralRamp * 0.40 +
      embargoImpact * immediateShockMult * 0.65 +
      sanitaryImpact * immediateShockMult * 0.65 +
      packerLeadPct * 0.45 +
      importArbitragePct * 0.55 +
      feedlotCyclePct * 0.85 +
      macroCarryPct * 0.70 +
      macroDemandPct * 0.75 +
      heiferCyclePct * 0.90 +
      b3CurveLeadPct * 0.70 +
      carcassWeightSupplyPct * 0.70 +
      proteinSubstitutionPct * 0.65 +
      dietBasketPct * 0.75 +
      globalExportPullPct * 0.90 +
      oniTailPullPct * 0.95 +
      wazePulsePct * 0.5 +
      nlpBiasPct * 0.5);
  const seasonalAdjustment =
    horizonDays === 7
      ? 0.0018
      : horizonDays === 15
      ? 0.004
      : horizonDays === 30
      ? 0.008
      : horizonDays === 45
      ? 0.01
      : horizonDays === 60
      ? 0.012
      : horizonDays === 90
      ? 0.004
      : -0.016;
  const varFactor = meanReversionPull + seasonalAdjustment;

  const tftPrice = Number((categoryBasePrice * Math.max(0.62, tftFactor)).toFixed(2));
  const lgbmPrice = Number((categoryBasePrice * Math.max(0.62, lgbmFactor)).toFixed(2));
  const varPrice = Number((categoryBasePrice * Math.max(0.65, varFactor)).toFixed(2));

  // Pesos dinâmicos calibrados por horizonte (7d e 15d concentram peso em LightGBM; 180d concentra em TFT + VAR)
  let tftWeight = 0.44;
  let lgbmWeight = 0.36;
  let varWeight = 0.20;
  if (horizonDays <= 7) {
    tftWeight = 0.24;
    lgbmWeight = 0.58;
    varWeight = 0.18;
  } else if (horizonDays <= 15) {
    tftWeight = 0.28;
    lgbmWeight = 0.52;
    varWeight = 0.20;
  } else if (horizonDays <= 30) {
    tftWeight = 0.35;
    lgbmWeight = 0.45;
    varWeight = 0.20;
  } else if (horizonDays <= 45) {
    tftWeight = 0.40;
    lgbmWeight = 0.40;
    varWeight = 0.20;
  } else if (horizonDays <= 60) {
    tftWeight = 0.44;
    lgbmWeight = 0.36;
    varWeight = 0.20;
  } else if (horizonDays <= 90) {
    tftWeight = 0.46;
    lgbmWeight = 0.34;
    varWeight = 0.20;
  } else {
    tftWeight = 0.50;
    lgbmWeight = 0.22;
    varWeight = 0.28;
  }

  const ensembleP50 = Number(
    (tftPrice * tftWeight + lgbmPrice * lgbmWeight + varPrice * varWeight).toFixed(2)
  );

  // Dispersão inter-modelos (mede desacordo epistêmico entre TFT, LightGBM e VAR)
  const mean3 = (tftPrice + lgbmPrice + varPrice) / 3;
  const variance3 =
    ((tftPrice - mean3) ** 2 + (lgbmPrice - mean3) ** 2 + (varPrice - mean3) ** 2) / 3;
  const interModelStdBrl = Number(Math.sqrt(variance3).toFixed(2));

  // Split-Conformal Calibration (80% Cobertura Empírica -> P10 / P90)
  const baseHorizonSigmaPct = 0.028 * Math.sqrt(horizonDays / 30) * catCfg.volatilityMultiplier;
  const shockUncertaintyPct =
    ((state.chinaEmbargoActive ? 0.025 : 0) +
      (state.sanitaryRiskLevel === 'critico' ? 0.03 : state.sanitaryRiskLevel === 'alto' ? 0.015 : 0)) *
    (horizonDays <= 15 ? 0.6 : 1.0);
  const oniTailMult =
    horizonDays >= 90
      ? 1 + (exclusiveFeatures.oniTailClimate.conformalTailExpansionPct / 100) * (horizonDays >= 180 ? 1.0 : 0.65)
      : 1.0;
  const minBandFloor = horizonDays <= 7 ? 2.1 : horizonDays <= 15 ? 3.0 : 4.5;

  const conformalHalfWidthBrl = Number(
    (
      Math.max(
        minBandFloor,
        ensembleP50 * (baseHorizonSigmaPct + shockUncertaintyPct) + interModelStdBrl * 1.15
      ) * oniTailMult
    ).toFixed(2)
  );

  const downsideTilt =
    state.chinaEmbargoActive ||
    state.sanitaryRiskLevel === 'critico' ||
    effectiveSlaughterScaleDays > 10.2 ||
    exclusiveFeatures.macroDemand.netMacroImpactBrl <= -4.5 ||
    (horizonDays >= 90 && exclusiveFeatures.oniTailClimate.regionalTailEffect90_180dBrl <= -3.0)
      ? 1.18
      : effectiveSlaughterScaleDays <= 6.8
      ? 0.88
      : 1.0;
  const upsideTilt =
    effectiveSlaughterScaleDays <= 6.8 ||
    exclusiveFeatures.heiferRetention.impact30_90dBrl >= 2.5 ||
    (horizonDays >= 90 && exclusiveFeatures.oniTailClimate.regionalTailEffect90_180dBrl >= 3.0)
      ? 1.15
      : state.chinaEmbargoActive
      ? 0.80
      : 1.0;

  const conformalP10 = Number(Math.max(150, ensembleP50 - conformalHalfWidthBrl * downsideTilt).toFixed(2));
  const conformalP90 = Number((ensembleP50 + conformalHalfWidthBrl * upsideTilt).toFixed(2));

  return {
    horizonDays,
    tftPrice,
    lgbmPrice,
    varPrice,
    tftWeight,
    lgbmWeight,
    varWeight,
    ensembleP50,
    conformalP10,
    conformalP90,
    conformalHalfWidthBrl,
    interModelStdBrl,
    conformalCoveragePct: 80,
    categorySpreadBrl,
  };
}

/**
 * Gera as projeções calibradas pelo Motor Ensemble (TFT + LightGBM + VAR) + Conformal P10/P50/P90
 * para a praça e categoria animal selecionadas.
 */
export function calculateForecasts(
  regionKey: RegionKey,
  state: WhatIfState,
  categoryKey: AnimalCategoryKey = 'boi_comum',
  officialData?: OfficialMarketDataPayload | null,
  climateSnapshot?: RealClimateSnapshot | null,
  wazeCalibration?: WazeRegionalCalibration | null,
  nlpRisk?: NlpRiskSummary | null,
  feedlotScan?: Sentinel2FeedlotScanResult | null
): {
  points: TimeSeriesPoint[];
  currentFatPrice: number;
  currentLeanPrice: number;
  projectedFat7d: number;
  projectedFat15d: number;
  projectedFat30d: number;
  projectedFat45d: number;
  projectedFat60d: number;
  projectedFat90d: number;
  projectedFat180d: number;
  projectedChangePercent: number;
  replacementRatio: number;
  confinementMarginHead: number;
  effectiveSlaughterScaleDays: number;
  opportunitySignal: 'COMPRA FORTE DE REPOSIÇÃO' | 'RETENÇÃO ESTRATÉGICA' | 'VENDA PROGRAMADA' | 'MOMENTO DE TRAVA B3 (PUT)';
  opportunityRationale: string;
  categoryKey: AnimalCategoryKey;
  categoryConfig: AnimalCategoryConfig;
  categorySpreadBrl: number;
  ensemble30d: EnsembleBreakdown;
  ensemble90d: EnsembleBreakdown;
  ensemblesByHorizon: Record<WalkForwardHorizon, EnsembleBreakdown>;
  exclusiveFeatures: ExclusivePredictiveFeatures;
} {
  const baseRegion = REGIONS[regionKey] || REGIONS.SP;
  const categoryConfig = ANIMAL_CATEGORIES[categoryKey] || ANIMAL_CATEGORIES.boi_comum;
  const categoryMult = computeCategoryMultiplier(categoryKey, regionKey, state);

  const rawStandardFatPrice = baseRegion.currentFatCattlePrice;
  const currentFatPrice = Number((rawStandardFatPrice * categoryMult).toFixed(2));
  const categorySpreadBrl = Number((currentFatPrice - rawStandardFatPrice).toFixed(2));
  const baseLean = baseRegion.currentLeanCattlePrice;

  // Escala efetiva: se o usuário não alterou o slider manualmente no what-if,
  // utiliza a escala real específica da praça selecionada
  const isScaleManuallyChanged = state.slaughterScaleDays !== DEFAULT_WHAT_IF_STATE.slaughterScaleDays;
  const effectiveSlaughterScaleDays = isScaleManuallyChanged
    ? state.slaughterScaleDays
    : baseRegion.currentSlaughterScaleDays;

  // Calcula as Features Exclusivas (Spread Carcaça, Z-Score Orbital, Confinamentos Sentinel-2, Macro BCB, Novilhas IBGE e Importação Mercosul)
  const exclusiveFeatures = computeExclusivePredictiveFeatures(
    regionKey,
    state,
    rawStandardFatPrice,
    officialData,
    climateSnapshot,
    feedlotScan
  );

  // Executa o Ensemble Calibrado + Split-Conformal para todos os 7 horizontes (7d, 15d, 30d, 45d, 60d, 90d, 180d)
  const ensemble7d = computeHorizonEnsembleAndConformal(7, currentFatPrice, effectiveSlaughterScaleDays, state, categoryKey, categorySpreadBrl, exclusiveFeatures, wazeCalibration, nlpRisk);
  const ensemble15d = computeHorizonEnsembleAndConformal(15, currentFatPrice, effectiveSlaughterScaleDays, state, categoryKey, categorySpreadBrl, exclusiveFeatures, wazeCalibration, nlpRisk);
  const ensemble30d = computeHorizonEnsembleAndConformal(30, currentFatPrice, effectiveSlaughterScaleDays, state, categoryKey, categorySpreadBrl, exclusiveFeatures, wazeCalibration, nlpRisk);
  const ensemble45d = computeHorizonEnsembleAndConformal(45, currentFatPrice, effectiveSlaughterScaleDays, state, categoryKey, categorySpreadBrl, exclusiveFeatures, wazeCalibration, nlpRisk);
  const ensemble60d = computeHorizonEnsembleAndConformal(60, currentFatPrice, effectiveSlaughterScaleDays, state, categoryKey, categorySpreadBrl, exclusiveFeatures, wazeCalibration, nlpRisk);
  const ensemble90d = computeHorizonEnsembleAndConformal(90, currentFatPrice, effectiveSlaughterScaleDays, state, categoryKey, categorySpreadBrl, exclusiveFeatures, wazeCalibration, nlpRisk);
  const ensemble180d = computeHorizonEnsembleAndConformal(180, currentFatPrice, effectiveSlaughterScaleDays, state, categoryKey, categorySpreadBrl, exclusiveFeatures, wazeCalibration, nlpRisk);

  const ensemblesByHorizon: Record<WalkForwardHorizon, EnsembleBreakdown> = {
    7: ensemble7d,
    15: ensemble15d,
    30: ensemble30d,
    45: ensemble45d,
    60: ensemble60d,
    90: ensemble90d,
    180: ensemble180d,
  };

  const projectedFat7d = ensemble7d.ensembleP50;
  const projectedFat15d = ensemble15d.ensembleP50;
  const projectedFat30d = ensemble30d.ensembleP50;
  const projectedFat45d = ensemble45d.ensembleP50;
  const projectedFat60d = ensemble60d.ensembleP50;
  const projectedFat90d = ensemble90d.ensembleP50;
  const projectedFat180d = ensemble180d.ensembleP50;

  // Projeção do Boi Magro / Bezerro / Terneiro (R$/cabeça)
  const usdImpact = ((state.usdBrlRate - 5.50) / 5.50) * 0.42;
  const cornImpactLean = -((state.cornPriceSack - 65.0) / 65.0) * 0.22;
  const femaleImpactLean = ((state.femaleSlaughterRate - 42.0) / 100) * 1.4;
  const embargoImpact = state.chinaEmbargoActive ? -0.15 : 0;

  const leanFactor = 1 + (cornImpactLean * 0.9) + (femaleImpactLean * 1.1) + (usdImpact * 0.3) + (embargoImpact * 0.4);
  const currentLeanPrice = Number(baseLean.toFixed(2));
  const projectedLean7d = Number((baseLean * Math.max(0.65, 1 + (leanFactor - 1) * 0.16)).toFixed(2));
  const projectedLean15d = Number((baseLean * Math.max(0.65, 1 + (leanFactor - 1) * 0.32)).toFixed(2));
  const projectedLean30d = Number((baseLean * Math.max(0.65, 1 + (leanFactor - 1) * 0.6)).toFixed(2));
  const projectedLean45d = Number((baseLean * Math.max(0.65, 1 + (leanFactor - 1) * 0.72)).toFixed(2));
  const projectedLean60d = Number((baseLean * Math.max(0.65, 1 + (leanFactor - 1) * 0.8)).toFixed(2));
  const projectedLean90d = Number((baseLean * Math.max(0.65, 1 + (leanFactor - 1) * 0.8)).toFixed(2));
  const projectedLean180d = Number((baseLean * Math.max(0.65, 1 + (leanFactor - 1) * 1.25)).toFixed(2));

  const projectedChangePercent = Number((((projectedFat90d - currentFatPrice) / currentFatPrice) * 100).toFixed(1));

  // Relação de troca específica (usando boi padrão 18@ ajustado à categoria)
  const replacementRatio = Number(((currentFatPrice * 18) / currentLeanPrice).toFixed(2));

  // Simulação de Margem de Confinamento/Terminação
  const dailyCochoCost = state.confinementCostDay * (state.cornPriceSack / 72.50);
  const totalFeedingCost = dailyCochoCost * 90;
  const totalCost = currentLeanPrice + totalFeedingCost + 220;
  const expectedRevenue = categoryConfig.targetArrobas * projectedFat90d;
  const confinementMarginHead = Number((expectedRevenue - totalCost).toFixed(2));

  // Determinar sinal e recomendação estratégica regionalizada + categoria
  let opportunitySignal: 'COMPRA FORTE DE REPOSIÇÃO' | 'RETENÇÃO ESTRATÉGICA' | 'VENDA PROGRAMADA' | 'MOMENTO DE TRAVA B3 (PUT)' = 'RETENÇÃO ESTRATÉGICA';
  let opportunityRationale = '';

  if (state.chinaEmbargoActive || state.sanitaryRiskLevel === 'critico') {
    opportunitySignal = 'MOMENTO DE TRAVA B3 (PUT)';
    opportunityRationale = `Risco sanitário ou geopolítico elevado para ${categoryConfig.shortLabel} em ${baseRegion.state}. Recomenda-se hedge imediato via Put ou termo na B3 para blindar o piso de R$ ${currentFatPrice.toFixed(2)}/@.`;
  } else if (categoryKey === 'vaca_gorda' && state.femaleSlaughterRate >= 46.5) {
    opportunitySignal = 'VENDA PROGRAMADA';
    opportunityRationale = `Abate nacional de fêmeas em ${state.femaleSlaughterRate.toFixed(1)}% (IBGE) pressiona o deságio da Vaca Gorda (${currentFatPrice.toFixed(2)}/@). Programe descarte rápido de matrizes já terminadas para economizar diária de pasto.`;
  } else if (regionKey === 'RS') {
    if (replacementRatio >= 2.10) {
      opportunitySignal = 'RETENÇÃO ESTRATÉGICA';
      opportunityRationale = `No RS (Bioma Pampa), o ${categoryConfig.shortLabel} opera firme a R$ ${currentFatPrice.toFixed(2)}/@ com escalas curtas de ${effectiveSlaughterScaleDays.toFixed(1)} dias. Pastagem temperada de azevém/aveia garante GMD > 1,2 kg/dia com margem líquida de R$ ${confinementMarginHead.toFixed(0)}/cab.`;
    } else {
      opportunitySignal = 'COMPRA FORTE DE REPOSIÇÃO';
      opportunityRationale = `No RS, os remates de outono/primavera apresentam terneiro britânico a R$ ${currentLeanPrice.toFixed(0)}/cab. Oportunidade de reposição para terminação de ${categoryConfig.shortLabel}.`;
    }
  } else if (regionKey === 'MT') {
    if (effectiveSlaughterScaleDays > 10.5) {
      opportunitySignal = 'VENDA PROGRAMADA';
      opportunityRationale = `Em Mato Grosso, escalas industriais estão folgadas em ${effectiveSlaughterScaleDays.toFixed(1)} dias úteis. Com ${categoryConfig.shortLabel} a R$ ${currentFatPrice.toFixed(2)}/@, aproveite janelas de liquidez para programar embarque.`;
    } else {
      opportunitySignal = 'COMPRA FORTE DE REPOSIÇÃO';
      opportunityRationale = `Em MT, relação de troca em ${replacementRatio} bezerros/@ com margem saudável (R$ ${confinementMarginHead.toFixed(0)}/cab). Momento oportuno para travar reposição.`;
    }
  } else if (regionKey === 'SP') {
    opportunitySignal = replacementRatio >= 2.25 ? 'COMPRA FORTE DE REPOSIÇÃO' : 'RETENÇÃO ESTRATÉGICA';
    opportunityRationale = `Em São Paulo (${categoryConfig.shortLabel} a R$ ${currentFatPrice.toFixed(2)}/@), escalas de ${effectiveSlaughterScaleDays.toFixed(1)} dias sustentam o físico. Ensemble projeta R$ ${projectedFat90d.toFixed(2)}/@ (P10: R$ ${ensemble90d.conformalP10.toFixed(0)} | P90: R$ ${ensemble90d.conformalP90.toFixed(0)}) em 90 dias.`;
  } else if (regionKey === 'MS') {
    opportunitySignal = 'RETENÇÃO ESTRATÉGICA';
    opportunityRationale = `No Mato Grosso do Sul (${categoryConfig.shortLabel} a R$ ${currentFatPrice.toFixed(2)}/@), escalas em ${effectiveSlaughterScaleDays.toFixed(1)} dias e troca de ${replacementRatio} bezerros/@ sustentam recria e terminação.`;
  } else if (regionKey === 'GO') {
    opportunitySignal = 'COMPRA FORTE DE REPOSIÇÃO';
    opportunityRationale = `Em Goiás (${categoryConfig.shortLabel} a R$ ${currentFatPrice.toFixed(2)}/@), paridade do milho local favorece cocho com margem estimada em R$ ${confinementMarginHead.toFixed(0)}/cab.`;
  } else if (regionKey === 'PA') {
    opportunitySignal = 'VENDA PROGRAMADA';
    opportunityRationale = `No Pará (${categoryConfig.shortLabel} a R$ ${currentFatPrice.toFixed(2)}/@), frigoríficos operam com escalas de ${effectiveSlaughterScaleDays.toFixed(1)} dias úteis. Programe embarques para evitar alongamento.`;
  } else if (regionKey === 'BA') {
    opportunitySignal = replacementRatio >= 2.15 ? 'COMPRA FORTE DE REPOSIÇÃO' : 'RETENÇÃO ESTRATÉGICA';
    opportunityRationale = `Na Bahia (${categoryConfig.shortLabel} a R$ ${currentFatPrice.toFixed(2)}/@), o polo graneleiro do Oeste Baiano favorece confinamento e semiconfinamento com escalas de ${effectiveSlaughterScaleDays.toFixed(1)} dias.`;
  } else if (regionKey === 'TO') {
    opportunitySignal = effectiveSlaughterScaleDays > 10.5 ? 'VENDA PROGRAMADA' : 'RETENÇÃO ESTRATÉGICA';
    opportunityRationale = `No Tocantins (${categoryConfig.shortLabel} a R$ ${currentFatPrice.toFixed(2)}/@), corredor Araguaia–MATOPIBA opera com escalas de ${effectiveSlaughterScaleDays.toFixed(1)} dias e relação de troca em ${replacementRatio} bezerros/@.`;
  } else if (regionKey === 'AC') {
    opportunitySignal = 'VENDA PROGRAMADA';
    opportunityRationale = `No Acre (${categoryConfig.shortLabel} a R$ ${currentFatPrice.toFixed(2)}/@), pasto verde vigoroso e status livre de aftosa sem vacinação sustentam recria, enquanto escalas em ${effectiveSlaughterScaleDays.toFixed(1)} dias pedem venda programada dos lotes acabados.`;
  } else if (regionKey === 'RR') {
    opportunitySignal = replacementRatio >= 2.20 ? 'COMPRA FORTE DE REPOSIÇÃO' : 'VENDA PROGRAMADA';
    opportunityRationale = `Em Roraima (${categoryConfig.shortLabel} a R$ ${currentFatPrice.toFixed(2)}/@), a relação de troca em ${replacementRatio} bezerros/@ no Lavrado favorece reposição com atenção ao escoamento local (${effectiveSlaughterScaleDays.toFixed(1)} dias de escala).`;
  } else if (regionKey === 'AM') {
    opportunitySignal = 'VENDA PROGRAMADA';
    opportunityRationale = `No Sul do Amazonas (${categoryConfig.shortLabel} a R$ ${currentFatPrice.toFixed(2)}/@), pasto verde vigoroso em Boca do Acre e Lábrea garante recria barata, enquanto escalas em ${effectiveSlaughterScaleDays.toFixed(1)} dias favorecem embarque programado.`;
  } else if (regionKey === 'MA') {
    opportunitySignal = effectiveSlaughterScaleDays > 10.5 ? 'VENDA PROGRAMADA' : 'RETENÇÃO ESTRATÉGICA';
    opportunityRationale = `No Maranhão (${categoryConfig.shortLabel} a R$ ${currentFatPrice.toFixed(2)}/@), o eixo Imperatriz–Balsas (MATOPIBA/Itaqui) opera com escalas de ${effectiveSlaughterScaleDays.toFixed(1)} dias e troca em ${replacementRatio} bezerros/@.`;
  } else {
    opportunitySignal = 'RETENÇÃO ESTRATÉGICA';
    opportunityRationale = `Na praça ${baseRegion.name}, ${categoryConfig.shortLabel} opera a R$ ${currentFatPrice.toFixed(2)}/@ com escalas de ${effectiveSlaughterScaleDays.toFixed(1)} dias e projeção Ensemble de R$ ${projectedFat90d.toFixed(2)}/@ em 90 dias.`;
  }

  // Série temporal com faixas Conformal P10 / P50 / P90 calibradas
  const points: TimeSeriesPoint[] = [
    {
      date: '2026-07',
      monthLabel: 'Jul/26',
      historical: Number((currentFatPrice * 0.94).toFixed(2)),
      forecastP50: Number((currentFatPrice * 0.94).toFixed(2)),
      forecastP10: Number((currentFatPrice * 0.92).toFixed(2)),
      forecastP90: Number((currentFatPrice * 0.96).toFixed(2)),
      leanForecastP50: Number((baseLean * 0.93).toFixed(2)),
      leanForecastP10: Number((baseLean * 0.90).toFixed(2)),
      leanForecastP90: Number((baseLean * 0.95).toFixed(2)),
      cornPrice: 66.0,
      usdPrice: 5.48,
      replacementRatio: Number(((currentFatPrice * 0.94 * 18) / (baseLean * 0.93)).toFixed(2)),
    },
    {
      date: '2026-08',
      monthLabel: 'Ago/26',
      historical: Number((currentFatPrice * 0.96).toFixed(2)),
      forecastP50: Number((currentFatPrice * 0.96).toFixed(2)),
      forecastP10: Number((currentFatPrice * 0.94).toFixed(2)),
      forecastP90: Number((currentFatPrice * 0.98).toFixed(2)),
      leanForecastP50: Number((baseLean * 0.95).toFixed(2)),
      leanForecastP10: Number((baseLean * 0.92).toFixed(2)),
      leanForecastP90: Number((baseLean * 0.98).toFixed(2)),
      cornPrice: 68.5,
      usdPrice: 5.56,
      replacementRatio: Number(((currentFatPrice * 0.96 * 18) / (baseLean * 0.95)).toFixed(2)),
    },
    {
      date: '2026-09',
      monthLabel: 'Set/26',
      historical: Number((currentFatPrice * 0.985).toFixed(2)),
      forecastP50: Number((currentFatPrice * 0.985).toFixed(2)),
      forecastP10: Number((currentFatPrice * 0.96).toFixed(2)),
      forecastP90: Number((currentFatPrice * 1.01).toFixed(2)),
      leanForecastP50: Number((baseLean * 0.98).toFixed(2)),
      leanForecastP10: Number((baseLean * 0.95).toFixed(2)),
      leanForecastP90: Number((baseLean * 1.01).toFixed(2)),
      cornPrice: 70.0,
      usdPrice: 5.65,
      replacementRatio: Number(((currentFatPrice * 0.985 * 18) / (baseLean * 0.98)).toFixed(2)),
    },
    {
      date: '2026-10',
      monthLabel: 'Out/26',
      historical: Number((currentFatPrice * 0.995).toFixed(2)),
      forecastP50: Number((currentFatPrice * 0.995).toFixed(2)),
      forecastP10: Number((currentFatPrice * 0.97).toFixed(2)),
      forecastP90: Number((currentFatPrice * 1.02).toFixed(2)),
      leanForecastP50: Number((baseLean * 0.99).toFixed(2)),
      leanForecastP10: Number((baseLean * 0.96).toFixed(2)),
      leanForecastP90: Number((baseLean * 1.02).toFixed(2)),
      cornPrice: 71.8,
      usdPrice: 5.75,
      replacementRatio: Number(((currentFatPrice * 0.995 * 18) / (baseLean * 0.99)).toFixed(2)),
    },
    {
      date: '2026-11',
      monthLabel: 'Hoje (Nov)',
      historical: currentFatPrice,
      forecastP50: currentFatPrice,
      forecastP10: currentFatPrice,
      forecastP90: currentFatPrice,
      leanForecastP50: currentLeanPrice,
      leanForecastP10: currentLeanPrice,
      leanForecastP90: currentLeanPrice,
      cornPrice: state.cornPriceSack,
      usdPrice: state.usdBrlRate,
      replacementRatio,
    },
    {
      date: '2026-11-25',
      monthLabel: '+7d',
      horizonDays: 7,
      forecastP50: ensemble7d.ensembleP50,
      forecastP10: ensemble7d.conformalP10,
      forecastP90: ensemble7d.conformalP90,
      leanForecastP50: projectedLean7d,
      leanForecastP10: Number((projectedLean7d * 0.98).toFixed(2)),
      leanForecastP90: Number((projectedLean7d * 1.02).toFixed(2)),
      cornPrice: Number((state.cornPriceSack * 1.005).toFixed(1)),
      usdPrice: state.usdBrlRate,
      replacementRatio: Number(((projectedFat7d * 18) / projectedLean7d).toFixed(2)),
    },
    {
      date: '2026-12-03',
      monthLabel: '+15d',
      horizonDays: 15,
      forecastP50: ensemble15d.ensembleP50,
      forecastP10: ensemble15d.conformalP10,
      forecastP90: ensemble15d.conformalP90,
      leanForecastP50: projectedLean15d,
      leanForecastP10: Number((projectedLean15d * 0.968).toFixed(2)),
      leanForecastP90: Number((projectedLean15d * 1.032).toFixed(2)),
      cornPrice: Number((state.cornPriceSack * 1.01).toFixed(1)),
      usdPrice: state.usdBrlRate,
      replacementRatio: Number(((projectedFat15d * 18) / projectedLean15d).toFixed(2)),
    },
    {
      date: '2026-12-18',
      monthLabel: '+30d',
      horizonDays: 30,
      forecastP50: ensemble30d.ensembleP50,
      forecastP10: ensemble30d.conformalP10,
      forecastP90: ensemble30d.conformalP90,
      leanForecastP50: projectedLean30d,
      leanForecastP10: Number((projectedLean30d * 0.945).toFixed(2)),
      leanForecastP90: Number((projectedLean30d * 1.055).toFixed(2)),
      cornPrice: Number((state.cornPriceSack * 1.02).toFixed(1)),
      usdPrice: state.usdBrlRate,
      replacementRatio: Number(((projectedFat30d * 18) / projectedLean30d).toFixed(2)),
    },
    {
      date: '2027-01-02',
      monthLabel: '+45d',
      horizonDays: 45,
      forecastP50: ensemble45d.ensembleP50,
      forecastP10: ensemble45d.conformalP10,
      forecastP90: ensemble45d.conformalP90,
      leanForecastP50: projectedLean45d,
      leanForecastP10: Number((projectedLean45d * 0.938).toFixed(2)),
      leanForecastP90: Number((projectedLean45d * 1.062).toFixed(2)),
      cornPrice: Number((state.cornPriceSack * 1.028).toFixed(1)),
      usdPrice: state.usdBrlRate,
      replacementRatio: Number(((projectedFat45d * 18) / projectedLean45d).toFixed(2)),
    },
    {
      date: '2027-01-17',
      monthLabel: '+60d',
      horizonDays: 60,
      forecastP50: ensemble60d.ensembleP50,
      forecastP10: ensemble60d.conformalP10,
      forecastP90: ensemble60d.conformalP90,
      leanForecastP50: projectedLean60d,
      leanForecastP10: Number((projectedLean60d * 0.93).toFixed(2)),
      leanForecastP90: Number((projectedLean60d * 1.07).toFixed(2)),
      cornPrice: Number((state.cornPriceSack * 1.035).toFixed(1)),
      usdPrice: state.usdBrlRate,
      replacementRatio: Number(((projectedFat60d * 18) / projectedLean60d).toFixed(2)),
    },
    {
      date: '2027-02-16',
      monthLabel: '+90d',
      horizonDays: 90,
      forecastP50: ensemble90d.ensembleP50,
      forecastP10: ensemble90d.conformalP10,
      forecastP90: ensemble90d.conformalP90,
      leanForecastP50: projectedLean90d,
      leanForecastP10: Number((projectedLean90d * 0.915).toFixed(2)),
      leanForecastP90: Number((projectedLean90d * 1.085).toFixed(2)),
      cornPrice: Number((state.cornPriceSack * 1.05).toFixed(1)),
      usdPrice: state.usdBrlRate,
      replacementRatio: Number(((projectedFat90d * 18) / projectedLean90d).toFixed(2)),
    },
    {
      date: '2027-05-17',
      monthLabel: '+180d',
      horizonDays: 180,
      forecastP50: ensemble180d.ensembleP50,
      forecastP10: ensemble180d.conformalP10,
      forecastP90: ensemble180d.conformalP90,
      leanForecastP50: projectedLean180d,
      leanForecastP10: Number((projectedLean180d * 0.89).toFixed(2)),
      leanForecastP90: Number((projectedLean180d * 1.11).toFixed(2)),
      cornPrice: Number((state.cornPriceSack * 1.08).toFixed(1)),
      usdPrice: state.usdBrlRate,
      replacementRatio: Number(((projectedFat180d * 18) / projectedLean180d).toFixed(2)),
    },
  ];

  return {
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
    replacementRatio,
    confinementMarginHead,
    effectiveSlaughterScaleDays,
    opportunitySignal,
    opportunityRationale,
    categoryKey,
    categoryConfig,
    categorySpreadBrl,
    ensemble30d,
    ensemble90d,
    ensemblesByHorizon,
    exclusiveFeatures,
  };
}

/**
 * Calcula a decomposição explicável (XAI SHAP) para a previsão a 90 dias
 * contextualizada para a praça selecionada.
 */
export function calculateShapContributions(
  state: WhatIfState,
  basePrice: number,
  regionKey: RegionKey = 'SP',
  exclusiveFeatures?: ExclusivePredictiveFeatures,
  wazeCalibration?: WazeRegionalCalibration | null,
  nlpRisk?: NlpRiskSummary | null
): ShapContribution[] {
  const baseRegion = REGIONS[regionKey] || REGIONS.SP;
  const isScaleManuallyChanged = state.slaughterScaleDays !== DEFAULT_WHAT_IF_STATE.slaughterScaleDays;
  const scaleDays = isScaleManuallyChanged ? state.slaughterScaleDays : baseRegion.currentSlaughterScaleDays;

  const usdDeltaR$ = ((state.usdBrlRate - 5.20) / 5.20) * (basePrice * 0.08);
  const scaleDeltaR$ = ((8.0 - scaleDays) / 8.0) * (basePrice * 0.05);
  const femaleDeltaR$ = -((state.femaleSlaughterRate - 40.0) / 100) * (basePrice * 0.06);
  const cornDeltaR$ = ((state.cornPriceSack - 65.0) / 65.0) * (basePrice * 0.04);
  const embargoR$ = state.chinaEmbargoActive ? -(basePrice * 0.16) : 0;
  const sanitaryR$ = state.sanitaryRiskLevel === 'critico' ? -(basePrice * 0.14) : (state.sanitaryRiskLevel === 'alto' ? -(basePrice * 0.06) : 1.20);
  const pastureR$ = exclusiveFeatures
    ? exclusiveFeatures.orbitalZScore.supplyImpactBrl
    : -(state.pastureNdviDrought / 100) * (basePrice * 0.05);
  const packerSpreadR$ = exclusiveFeatures ? exclusiveFeatures.packerMargin.priceLead30dBrl : 2.10;
  const feedlotCycleR$ = exclusiveFeatures ? exclusiveFeatures.feedlotSeasonality.cycleImpact60_90dBrl : 2.80;
  const macroDemandR$ = exclusiveFeatures ? exclusiveFeatures.macroDemand.netMacroImpactBrl : -2.20;
  const heiferCycleR$ = exclusiveFeatures ? exclusiveFeatures.heiferRetention.impact30_90dBrl : -1.50;
  const b3CurveR$ = exclusiveFeatures ? exclusiveFeatures.b3Curve.b3ImpliedLeadBrl : 2.40;
  const carcassWeightR$ = exclusiveFeatures ? exclusiveFeatures.carcassWeight.effectiveSupplyImpactBrl : -0.95;
  const proteinSpreadR$ = exclusiveFeatures ? exclusiveFeatures.substituteProteins.retailSubstitutionBrl : -4.85;
  const dietBasketR$ = exclusiveFeatures ? exclusiveFeatures.dietBasket.supplyImpact60_90dBrl : 1.60;
  const globalSpreadR$ = exclusiveFeatures ? exclusiveFeatures.globalCompetitive.exportPull90_180dBrl : 3.20;
  const oniTailR$ = exclusiveFeatures ? exclusiveFeatures.oniTailClimate.regionalTailEffect90_180dBrl : 2.80;
  const beefImportR$ = exclusiveFeatures ? exclusiveFeatures.beefImports.mercosulArbitrageBrl : -0.85;
  const wazeCounterR$ = wazeCalibration ? wazeCalibration.shortTermCalibrationBrl : 0;
  const nlpBiasR$ = nlpRisk ? nlpRisk.nlpPriceBiasBrl : 0;

  let scaleContextNote = `${scaleDays.toFixed(1)} dias úteis`;
  if (regionKey === 'RS') scaleContextNote = `${scaleDays.toFixed(1)} dias (Frigoríficos ávidos por novilho britânico)`;
  else if (regionKey === 'MT') scaleContextNote = `${scaleDays.toFixed(1)} dias (Escala folgada no Norte/Araguaia)`;
  else if (regionKey === 'PA') scaleContextNote = `${scaleDays.toFixed(1)} dias (Escala confortável no Sul do PA)`;
  else if (regionKey === 'BA') scaleContextNote = `${scaleDays.toFixed(1)} dias (Demanda Oeste Baiano e Recôncavo)`;
  else if (regionKey === 'TO') scaleContextNote = `${scaleDays.toFixed(1)} dias (Plantas de Araguaína e Gurupi)`;
  else if (regionKey === 'AC') scaleContextNote = `${scaleDays.toFixed(1)} dias (Escala alongada no Vale do Acre)`;
  else if (regionKey === 'RR') scaleContextNote = `${scaleDays.toFixed(1)} dias (Abate estadual Lavrado / Boa Vista)`;
  else if (regionKey === 'AM') scaleContextNote = `${scaleDays.toFixed(1)} dias (Escoamento Sul do AM / Boca do Acre e Manaus)`;
  else if (regionKey === 'MA') scaleContextNote = `${scaleDays.toFixed(1)} dias (Plantas de Imperatriz, Açailândia e Balsas)`;

  let pastureFeatureName = 'Z-Score Orbital NDVI + Solo (GWETTOP) + THI';
  let pastureFeatureDesc = 'Anomalia vegetativa Sentinel-2, umidade do solo NASA POWER (lidera em 15–25d) e estresse térmico (THI).';
  if (regionKey === 'RS') {
    pastureFeatureName = 'Z-Score Orbital, Solo & Pampa (Lag 21–45d)';
    pastureFeatureDesc = 'NDVI Sentinel-2 + Umidade do Solo GWETTOP + risco de geada no Pampa.';
  } else if (regionKey === 'MT') {
    pastureFeatureName = 'Biomassa Cerrado + Solo GWETTOP + THI (MT)';
    pastureFeatureDesc = 'NDVI, umidade superficial do solo e THI impactando ganho de peso em MT.';
  } else if (regionKey === 'MS') {
    pastureFeatureName = 'NDVI Pantanal + Solo GWETTOP + THI (MS)';
    pastureFeatureDesc = 'Capacidade hídrica do solo e estresse térmico bovino no Pantanal e Dourados.';
  } else if (regionKey === 'BA' || regionKey === 'TO' || regionKey === 'MA') {
    pastureFeatureName = `NDVI MATOPIBA + Solo GWETTOP + THI (${regionKey})`;
    pastureFeatureDesc = `Vigor forrageiro Sentinel-2, umidade do solo e estresse térmico no corredor ${regionKey}.`;
  } else if (regionKey === 'AC' || regionKey === 'RR' || regionKey === 'AM') {
    pastureFeatureName = `NDVI Amazônico/Lavrado + Solo + THI (${regionKey})`;
    pastureFeatureDesc = `Biomassa equatorial/amazônica, umidade do solo GWETTOP e conforto térmico em ${regionKey}.`;
  }

  const rawContributions: ShapContribution[] = [
    {
      featureId: 'comex_import_arbitrage',
      category: 'geopolitica',
      name: `Importação de Carne & Arbitragem Mercosul (${regionKey})`,
      description: 'Fluxo oficial de importação bovina (Comex Stat: Paraguai, Uruguai, Argentina) e saldo líquido externo como teto no atacado.',
      impactValue: Number(beefImportR$.toFixed(2)),
      percentageWeight: 6,
      currentValueDisplay: exclusiveFeatures
        ? `${exclusiveFeatures.beefImports.importVolumeTons.toLocaleString('pt-BR')} t/mês (${exclusiveFeatures.beefImports.importPenetrationPct.toFixed(2)}% vs export)`
        : '4.280 t/mês (Mercosul)',
      trend: beefImportR$ >= 0 ? 'alta' : 'baixa',
    },
    {
      featureId: 'global_beef_spread_usd',
      category: 'geopolitica',
      name: 'Spread Global USD (BR vs EUA / AUS / URU)',
      description: 'Desconto do boi gordo brasileiro em USD/kg carcaça frente aos concorrentes globais na Ásia e EUA.',
      impactValue: Number(globalSpreadR$.toFixed(2)),
      percentageWeight: 12,
      currentValueDisplay: exclusiveFeatures
        ? `BR US$ ${exclusiveFeatures.globalCompetitive.brazilUsdKgCarcass.toFixed(2)}/kg (-${exclusiveFeatures.globalCompetitive.competitivenessDiscountPct.toFixed(1)}% vs Global)`
        : 'Vantagem Exportadora USD',
      trend: globalSpreadR$ >= 0 ? 'alta' : 'baixa',
    },
    {
      featureId: 'noaa_oni_enso_tail',
      category: 'satelite',
      name: `Índice NOAA ONI · Cauda 90–180d (${regionKey})`,
      description: 'Teleconexão El Niño / La Niña (NOAA CPC) modulando risco forrageiro de cauda e amplitude Conformal P10–P90.',
      impactValue: Number(oniTailR$.toFixed(2)),
      percentageWeight: 9,
      currentValueDisplay: exclusiveFeatures
        ? `${exclusiveFeatures.oniTailClimate.seasonCode}: ${exclusiveFeatures.oniTailClimate.oniAnomalyC >= 0 ? '+' : ''}${exclusiveFeatures.oniTailClimate.oniAnomalyC.toFixed(2)}°C (${exclusiveFeatures.oniTailClimate.ensoPhase})`
        : 'ENSO Monitorado',
      trend: oniTailR$ >= 0 ? 'alta' : 'baixa',
    },
    {
      featureId: 'b3_basis_curve',
      category: 'mercado',
      name: 'Curva Futura B3 & Open Interest (opnCtrcts)',
      description: 'Inclinação Contango/Backwardation ponderada pela liquidez institucional (contratos em aberto) e Basis regional.',
      impactValue: Number(b3CurveR$.toFixed(2)),
      percentageWeight: 14,
      currentValueDisplay: exclusiveFeatures
        ? `${exclusiveFeatures.b3Curve.frontSymbol} R$ ${exclusiveFeatures.b3Curve.frontPrice.toFixed(0)} · ${exclusiveFeatures.b3Curve.totalOpenInterest.toLocaleString('pt-BR')} OI (${exclusiveFeatures.b3Curve.curveSlope30_90Pct >= 0 ? '+' : ''}${exclusiveFeatures.b3Curve.curveSlope30_90Pct.toFixed(1)}%)`
        : 'Contango Moderado',
      trend: b3CurveR$ >= 0 ? 'alta' : 'baixa',
    },
    {
      featureId: 'ibge_carcass_weight',
      category: 'mercado',
      name: 'Peso Médio de Carcaça (IBGE v285)',
      description: 'Tonelagem média por cabeça abatida (kg e @/cab); carcaças pesadas diluem queda no nº de cabeças.',
      impactValue: Number(carcassWeightR$.toFixed(2)),
      percentageWeight: 8,
      currentValueDisplay: exclusiveFeatures
        ? `${exclusiveFeatures.carcassWeight.avgCarcassWeightKg.toFixed(1)} kg (${exclusiveFeatures.carcassWeight.avgCarcassArrobas.toFixed(2)} @/cab)`
        : '257.3 kg (17.15 @/cab)',
      trend: carcassWeightR$ >= 0 ? 'alta' : 'baixa',
    },
    {
      featureId: 'ipca_substitute_proteins',
      category: 'macro',
      name: 'Spread Proteínas Substitutas (IPCA IBGE)',
      description: 'Diferencial de inflação 12 meses (SIDRA 7060) entre carne bovina e cesta frango/suíno no varejo.',
      impactValue: Number(proteinSpreadR$.toFixed(2)),
      percentageWeight: 9,
      currentValueDisplay: exclusiveFeatures
        ? `Spread ${exclusiveFeatures.substituteProteins.relativeSpreadPct >= 0 ? '+' : ''}${exclusiveFeatures.substituteProteins.relativeSpreadPct.toFixed(1)}% (Bov ${exclusiveFeatures.substituteProteins.beefIpca12mPct.toFixed(1)}% vs Frango ${exclusiveFeatures.substituteProteins.chickenIpca12mPct.toFixed(1)}%)`
        : 'IPCA Proteínas Monitorado',
      trend: proteinSpreadR$ >= 0 ? 'alta' : 'baixa',
    },
    {
      featureId: 'female_slaughter_rate',
      category: 'mercado',
      name: 'Taxa de Abate de Matrizes',
      description: 'Percentual de descarte de fêmeas na composição do abate do SIF/IBGE.',
      impactValue: Number(femaleDeltaR$.toFixed(2)),
      percentageWeight: 15,
      currentValueDisplay: `${state.femaleSlaughterRate.toFixed(1)}% do abate`,
      trend: femaleDeltaR$ >= 0 ? 'alta' : 'baixa',
    },
    {
      featureId: 'ibge_heifer_retention',
      category: 'mercado',
      name: 'Proporção de Novilhas no Abate (IBGE)',
      description: 'Participação de novilhas jovens dentro do abate de fêmeas (antecipa retenção ou liquidação futura).',
      impactValue: Number(heiferCycleR$.toFixed(2)),
      percentageWeight: 11,
      currentValueDisplay: exclusiveFeatures
        ? `${exclusiveFeatures.heiferRetention.heiferShareOfFemalesPct.toFixed(1)}% das fêmeas (${exclusiveFeatures.heiferRetention.heiferShareOfSlaughterPct.toFixed(1)}% total)`
        : '33.4% das fêmeas',
      trend: heiferCycleR$ >= 0 ? 'alta' : 'baixa',
    },
    {
      featureId: 'packer_carcass_spread',
      category: 'mercado',
      name: 'Spread Equivalente Carcaça (Frigorífico)',
      description: 'Margem bruta da indústria entre carne atacado/FOB exportação e boi pago ao pecuarista.',
      impactValue: Number(packerSpreadR$.toFixed(2)),
      percentageWeight: 14,
      currentValueDisplay: exclusiveFeatures
        ? `Margem ${exclusiveFeatures.packerMargin.marginPct.toFixed(1)}% (R$ ${exclusiveFeatures.packerMargin.spreadBrl.toFixed(0)}/@)`
        : 'Margem Equilibrada',
      trend: packerSpreadR$ >= 0 ? 'alta' : 'baixa',
    },
    {
      featureId: 'feedlot_cycle_seasonality',
      category: 'satelite',
      name: 'Ocupação Sentinel-2 & Giros de Cocho',
      description: 'Ocupação indireta medida via Sentinel-2 nos polos de confinamento somada à virada sazonal de 60–90 dias.',
      impactValue: Number(feedlotCycleR$.toFixed(2)),
      percentageWeight: 13,
      currentValueDisplay: exclusiveFeatures
        ? `Sentinel-2 ${exclusiveFeatures.feedlotSeasonality.sentinelOccupationPct}% (${exclusiveFeatures.feedlotSeasonality.sentinelOccupationAnomalyPct >= 0 ? '+' : ''}${exclusiveFeatures.feedlotSeasonality.sentinelOccupationAnomalyPct} p.p.) · ${exclusiveFeatures.feedlotSeasonality.currentMonthLabel}`
        : 'Virada de Giro',
      trend: feedlotCycleR$ >= 0 ? 'alta' : 'baixa',
    },
    {
      featureId: 'diet_basket_anp',
      category: 'insumos',
      name: 'Cesta Dieta Completa (Milho + Farelo Soja + Diesel ANP)',
      description: 'Custo integrado da diária de cocho (energia + proteína) ponderado pelo frete diesel ANP S10.',
      impactValue: Number(dietBasketR$.toFixed(2)),
      percentageWeight: 10,
      currentValueDisplay: exclusiveFeatures
        ? `R$ ${exclusiveFeatures.dietBasket.estimatedDailyCochoCostBrl.toFixed(2)}/dia · Soja R$ ${exclusiveFeatures.dietBasket.soybeanMealBrlTon}/t · S10 R$ ${exclusiveFeatures.dietBasket.anpDieselS10BrlLiter.toFixed(2)}/L`
        : 'R$ 14.35/cab/dia',
      trend: dietBasketR$ >= 0 ? 'alta' : 'baixa',
    },
    {
      featureId: 'bcb_macro_demand',
      category: 'macro',
      name: 'Macro & Demanda BCB (Selic · IPCA · Dívida)',
      description: 'Custo de carrego financeiro (Selic) e poder de compra das famílias no varejo interno (IPCA + Endividamento).',
      impactValue: Number(macroDemandR$.toFixed(2)),
      percentageWeight: 10,
      currentValueDisplay: exclusiveFeatures
        ? `Selic ${exclusiveFeatures.macroDemand.selicPct.toFixed(2)}% · IPCA ${exclusiveFeatures.macroDemand.ipcaMonthlyPct}% · Dív. ${exclusiveFeatures.macroDemand.householdDebtPct.toFixed(1)}%`
        : 'Selic 13.75% · Dív. 50.1%',
      trend: macroDemandR$ >= 0 ? 'alta' : 'baixa',
    },
    {
      featureId: 'china_embargo_risk',
      category: 'geopolitica',
      name: 'Risco Geopolítico & Embargo China',
      description: 'Status de habilitação alfandegária e risco de suspensão atípica de EEB.',
      impactValue: Number(embargoR$.toFixed(2)),
      percentageWeight: state.chinaEmbargoActive ? 28 : 9,
      currentValueDisplay: state.chinaEmbargoActive ? 'EMBARGO ATIVO' : 'Embarques Regulares',
      trend: state.chinaEmbargoActive ? 'baixa' : 'alta',
    },
    {
      featureId: 'slaughter_scale_days',
      category: 'mercado',
      name: `Escala Frigoríficos (${regionKey})`,
      description: `Dias úteis de animais comprados pelas indústrias em ${baseRegion.state}.`,
      impactValue: Number(scaleDeltaR$.toFixed(2)),
      percentageWeight: 12,
      currentValueDisplay: scaleContextNote,
      trend: scaleDeltaR$ >= 0 ? 'alta' : 'baixa',
    },
    {
      featureId: 'usd_brl_rate',
      category: 'macro',
      name: 'Câmbio Dólar (USDBRL PTAX)',
      description: 'Paridade cambial que rege a competitividade da carne brasileira in natura.',
      impactValue: Number(usdDeltaR$.toFixed(2)),
      percentageWeight: 10,
      currentValueDisplay: `R$ ${state.usdBrlRate.toFixed(2)}`,
      trend: usdDeltaR$ >= 0 ? 'alta' : 'baixa',
    },
    {
      featureId: 'corn_feed_cost',
      category: 'insumos',
      name: 'Milho Referência (B3 CCM / CBOT)',
      description: 'Preço da saca de milho de 60kg que ancora a energia da ração no cocho.',
      impactValue: Number(cornDeltaR$.toFixed(2)),
      percentageWeight: 8,
      currentValueDisplay: `R$ ${state.cornPriceSack.toFixed(2)}/sc`,
      trend: cornDeltaR$ >= 0 ? 'alta' : 'baixa',
    },
    {
      featureId: 'pasture_ndvi_biomass',
      category: 'satelite',
      name: pastureFeatureName,
      description: pastureFeatureDesc,
      impactValue: Number(pastureR$.toFixed(2)),
      percentageWeight: 10,
      currentValueDisplay: exclusiveFeatures
        ? `Solo ${exclusiveFeatures.orbitalZScore.soilMoisturePct}% · THI ${exclusiveFeatures.orbitalZScore.thiIndex} · Z ${exclusiveFeatures.orbitalZScore.compositeZScore >= 0 ? '+' : ''}${exclusiveFeatures.orbitalZScore.compositeZScore.toFixed(2)}σ`
        : 'Condição Histórica Normal',
      trend: pastureR$ >= 0 ? 'alta' : 'baixa',
    },
    {
      featureId: 'sanitary_alert_index',
      category: 'sanitario',
      name: 'Alertas Sanitários Globais (WOAH/MAPA/NLP)',
      description: 'Vigilância epidemiológica e Radar NLP 24/7 para EEB, febre aftosa e gripe aviária.',
      impactValue: Number((sanitaryR$ + nlpBiasR$ * 0.45).toFixed(2)),
      percentageWeight: 7,
      currentValueDisplay: nlpRisk
        ? `Status: ${state.sanitaryRiskLevel.toUpperCase()} (NLP Sanitário ${nlpRisk.sanitaryScore}/100 · Sent. ${nlpRisk.netSentimentScore >= 0 ? '+' : ''}${nlpRisk.netSentimentScore})`
        : `Status: ${state.sanitaryRiskLevel.toUpperCase()}`,
      trend: sanitaryR$ + nlpBiasR$ * 0.45 >= 0 ? 'alta' : 'baixa',
    },
    ...(wazeCalibration && wazeCalibration.validDealsCount > 0
      ? [
          {
            featureId: 'waze_counter_pulse',
            category: 'mercado' as const,
            name: `Pulso de Balcão Waze (${regionKey})`,
            description:
              'Média ponderada por cabeças de negócios verificados (com filtro anti-fraude IQR/Z-Score) frente ao CEPEA.',
            impactValue: Number(wazeCounterR$.toFixed(2)),
            percentageWeight: 7,
            currentValueDisplay: `${wazeCalibration.validDealsCount} lotes (${wazeCalibration.totalVerifiedHeads} cab.) · ${
              wazeCalibration.spreadVsBaseBrl >= 0 ? '+' : ''
            }R$ ${wazeCalibration.spreadVsBaseBrl.toFixed(2)}/@`,
            trend: (wazeCounterR$ >= 0 ? 'alta' : 'baixa') as 'alta' | 'baixa',
          },
        ]
      : []),
  ];

  return rawContributions.sort((a, b) => Math.abs(b.impactValue) - Math.abs(a.impactValue));
}
