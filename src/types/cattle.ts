export type RegionKey = 'SP' | 'MT' | 'MS' | 'GO' | 'MG' | 'PA' | 'RO' | 'RS' | 'TO' | 'BA' | 'AC' | 'RR' | 'AM' | 'MA';

export interface RegionInfo {
  id: RegionKey;
  name: string;
  state: string;
  currentFatCattlePrice: number; // Preço do Boi Gordo em R$/@
  currentLeanCattlePrice: number; // Preço do Boi Magro / Bezerro em R$/cabeça
  currentSlaughterScaleDays: number; // Dias de escala de abate frigorífico
  ndviIndex: number; // Índice médio de pastagem (0 a 1)
  historicalTrocaRatio: number; // Relação de troca média histórica
}

export interface TimeSeriesPoint {
  date: string;
  monthLabel: string;
  historical?: number; // Preço histórico real
  forecastP50: number; // Cenário base previsto
  forecastP10: number; // Limite inferior (cenário pessimista)
  forecastP90: number; // Limite superior (cenário otimista)
  leanForecastP50: number; // Boi Magro / Bezerro em R$/cab
  leanForecastP10: number;
  leanForecastP90: number;
  cornPrice: number; // R$/saca 60kg
  usdPrice: number; // USDBRL
  replacementRatio: number; // Relação de troca (bezerros / boi gordo 18@)
  horizonDays?: WalkForwardHorizon;
}

export interface ShapContribution {
  featureId: string;
  category: 'mercado' | 'insumos' | 'macro' | 'geopolitica' | 'sanitario' | 'satelite';
  name: string;
  description: string;
  impactValue: number; // Impacto em R$/@
  percentageWeight: number;
  currentValueDisplay: string;
  trend: 'alta' | 'baixa' | 'estavel';
}

export interface WhatIfState {
  chinaEmbargoActive: boolean;
  usdBrlRate: number; // R$ 4.80 a R$ 7.00
  cornPriceSack: number; // R$ 45 a R$ 110
  femaleSlaughterRate: number; // 35% a 55%
  slaughterScaleDays: number; // 4 a 14 dias
  sanitaryRiskLevel: 'baixo' | 'moderado' | 'alto' | 'critico';
  pastureNdviDrought: number; // Variação % de biomassa (-30% a +20%)
  poultrySwineSpread: number; // Diferencial de preço frango/suíno (-20% a +30%)
  exportVolumeChange: number; // Variação % no volume exportado (-40% a +40%)
  confinementCostDay: number; // Custo diário de cocho R$/cab/dia
}

export interface NdviBiomeData {
  regionId: RegionKey;
  regionName: string;
  biome: string;
  currentNdvi: number;
  historic10yNdvi: number;
  deviationPercent: number;
  pastureCondition: 'Excelente' | 'Adequada' | 'Em Alerta de Seca' | 'Degradação Severa';
  herdVolumeHead: number; // Milhões de cabeças
  forcedSlaughterRisk: 'Baixo' | 'Moderado' | 'Alto' | 'Iminente';
  estimatedDaysToGrassExhaustion: number;
  satelliteSensor: string;
}

export interface AgroNewsItem {
  id: string;
  timestamp: string;
  publishedAtIso?: string;
  source: string;
  url?: string;
  sourceFeed?: 'gdelt' | 'rss' | 'baseline';
  title: string;
  summary: string;
  category: 'Geopolítica' | 'Sanitário' | 'Safra' | 'Frigoríficos' | 'Câmbio';
  sentiment: 'alta' | 'baixa' | 'neutro';
  relevanceScore: number;
  priceImpactEstimate: string;
  detectedKeywords: string[];
}

export interface NlpRiskSummary {
  geopoliticalScore: number; // 0 a 100
  sanitaryScore: number; // 0 a 100
  netSentimentScore: number; // -100 a +100
  derivedSanitaryRiskLevel: 'baixo' | 'moderado' | 'alto' | 'critico';
  derivedChinaEmbargoRisk: boolean;
  nlpPriceBiasBrl: number; // Peso líquido em R$/@ no Ensemble
  topRiskTriggers: string[];
  articlesAnalyzed: number;
}

export interface NewsRadarPayload {
  ingestedAt: string;
  cacheHit: boolean;
  feedStatus: {
    gdelt: 'live' | 'rate_limited_fallback';
    rssAgro: 'live' | 'fallback';
    rssSanitary: 'live' | 'fallback';
  };
  items: AgroNewsItem[];
  nlpRiskSummary: NlpRiskSummary;
}

export interface TechnicalArchitectureModule {
  layer: 'Ingestão' | 'Streaming & Lakehouse' | 'Feature Store' | 'Motor de ML & Inferência' | 'MLOps & Governança' | 'Aplicações Web & Mobile';
  name: string;
  techs: string[];
  role: string;
  dataFrequency: string;
  specDetails: string;
}

// Novos tipos solicitados pelo usuário:
export interface CrowdsourceDeal {
  id: string;
  timestamp: string;
  createdAtIso?: string;
  city: string;
  region: RegionKey;
  animalType: 'Boi Gordo' | 'Vaca Gorda' | 'Novilha' | 'Bezerro / Boi Magro';
  pricePerArrobaOrHead: number; // R$/@ ou R$/cab
  quantityHead: number;
  paymentTermDays: number; // ex: à vista, 30 dias
  buyerType: 'Frigorífico Exportador' | 'Frigorífico Regional' | 'Invernista / Confinador' | 'Leilão Rural';
  verifiedSefaz: boolean;
  trustScore?: number; // 0 a 100
  zScoreVsRegion?: number;
  moderationStatus?: 'verified' | 'flagged_outlier';
  moderationReason?: string;
  isUserSubmitted?: boolean;
}

export interface WazeRegionalCalibration {
  region: RegionKey;
  validDealsCount: number;
  flaggedOutliersCount: number;
  totalVerifiedHeads: number;
  weightedAvgFatPrice: number;
  baseReferencePrice: number;
  spreadVsBaseBrl: number;
  shortTermCalibrationBrl: number;
  confidencePct: number;
}

export interface WazeDealsPayload {
  deals: CrowdsourceDeal[];
  regionalCalibrations: Record<RegionKey, WazeRegionalCalibration>;
  stats: {
    totalDeals: number;
    validDeals: number;
    flaggedOutliers: number;
  };
}

export interface FarmPortfolio {
  headCount: number;
  animalCategory: 'Confinamento (19@)' | 'Recria a Pasto (16@)' | 'Bezerros Desmama (7@)';
  purchasePricePerHead: number; // Custo de compra da reposição
  initialWeightArrobas: number;
  targetWeightArrobas: number;
  daysOnFeedOrPasture: number;
  dailyCost: number; // R$/cab/dia
  freightAndSanityCost: number;
}

export interface HedgeOptionSimulation {
  targetTicker: string; // BGI (Boi Gordo B3)
  strikePrice: number; // R$/@
  putPremiumPerArroba: number; // R$/@ (prêmio do seguro)
  totalRebanhoArrobas: number;
  portfolioLossWithoutHedge: number;
  portfolioProtectionWithHedge: number;
  recommendedHedgePercent: number; // 50% a 100% do rebanho
}

export interface ConfinementVisionMetric {
  id: string;
  name: string;
  location: string;
  stateUf?: string;
  company: string;
  capacityHeads?: number;
  estimatedCurrentOccupation?: number;
  occupationPercent: number;
  changeVsLastWeek: number;
  satelliteSensor: string;
  lastFlyoverDate: string;
  slaughterQueueDaysEstimate: number;
}

export type UserProfileMode = 'rancher' | 'analyst';

export interface OfficialSeriesStatus {
  id: 'bcb' | 'ibge' | 'comex' | 'commodities' | 'b3' | 'global_oni';
  name: string;
  sourceLabel: string;
  status: 'live' | 'fallback';
  referenceDate: string;
  latencyMs: number;
}

export interface IbgeQuarterSlaughter {
  quarterLabel: string;
  quarterCode: string;
  totalHeads: number;
  malesHeads: number;
  femalesHeads: number;
  vacasHeads?: number;
  novilhasHeads?: number;
  femaleSharePct: number;
  heiferSharePct?: number; // Novilhas / Total Abate (%)
  heiferShareOfFemalesPct?: number; // Novilhas / (Vacas + Novilhas) (%)
  totalCarcassKg?: number; // IBGE Variável 285 (Peso total das carcaças em kg)
  avgCarcassWeightKg?: number; // Peso médio por carcaça (kg/cab)
  avgCarcassArrobas?: number; // Peso médio por carcaça (@/cab)
}

export interface ComexMonthlyExport {
  period: string;
  volumeTons: number;
  fobUsd: number;
  avgPriceUsdPerTon: number;
}

export interface ComexCountryShare {
  country: string;
  volumeTons: number;
  fobUsdMillion: number;
  sharePct: number;
}

export interface B3FuturesContract {
  symbol: string;
  maturityDate: string;
  price: number;
  prevSettlement: number;
  dailyChangePct: number;
  openInterest: number; // Contratos em aberto (opnCtrcts)
  tradedContracts: number; // Contratos negociados no dia (traddCtrctsQty)
}

export interface OfficialMarketDataPayload {
  ingestedAt: string;
  cacheHit: boolean;
  sources: OfficialSeriesStatus[];
  bcb: {
    usdBrlPtax: number;
    usdDate: string;
    usdChangePct: number;
    eurBrlPtax: number;
    eurDate: string;
    selicPct: number;
    selicDate: string;
    ipcaMonthlyPct: number;
    ipcaDate: string;
    householdDebtPct: number;
    householdDebtDate: string;
  };
  ibge: {
    latestQuarter: string;
    totalSlaughterHeads: number;
    femaleSlaughterPct: number;
    heiferSlaughterPct: number; // % de novilhas no abate total
    heiferShareOfFemalesPct: number; // % de novilhas dentro do abate de fêmeas
    avgCarcassWeightKg: number; // Peso médio de carcaça (kg/cab - var 285)
    avgCarcassArrobas: number; // Peso médio de carcaça (@/cab)
    carcassWeightQoqPct: number; // Variação trimestral do peso médio (%)
    totalCarcassTons: number; // Tonelagem total de carne produzida no trimestre
    qoqChangePct: number;
    yoyChangePct: number;
    quarters: IbgeQuarterSlaughter[];
  };
  comex: {
    latestPeriod: string;
    latestVolumeTons: number;
    latestFobMillionUsd: number;
    avgPriceUsdPerTon: number;
    momChangePct: number;
    chinaSharePct: number;
    monthlySeries: ComexMonthlyExport[];
    topDestinations: ComexCountryShare[];
    imports?: {
      latestPeriod: string;
      latestVolumeTons: number;
      latestFobMillionUsd: number;
      avgPriceUsdPerTon: number;
      momChangePct: number;
      netTradeBalanceTons: number;
      importPenetrationPct: number;
      isLive: boolean;
      topOrigins: ComexCountryShare[];
      monthlySeries: ComexMonthlyExport[];
    };
  };
  commodities: {
    cornCbotCentsBushel: number;
    estimatedCornBrlSack: number;
    b3CornFrontPriceBrl?: number;
    soyCbotCentsBushel: number;
    soybeanMealCbotUsdTon: number;
    estimatedSoybeanMealBrlTon: number;
    anpDieselS10BrlLiter: number;
    anpDieselWeekLabel: string;
    isLiveAnpDiesel: boolean;
    liveCattleCmeCentsLb: number;
    brentOrWtiOilUsd: number;
    goldUsdOz: number;
    updatedLabel: string;
  };
  b3: {
    frontSymbol: string;
    frontMaturity: string;
    frontPrice: number;
    frontPrevSettlement: number;
    frontDailyChangePct: number;
    frontOpenInterest: number;
    totalOpenInterest: number;
    totalTradedContracts: number;
    mid90dSymbol: string;
    mid90dPrice: number;
    far180dSymbol: string;
    far180dPrice: number;
    curveSlope30_90Pct: number;
    liquidityWeightedSlopePct: number;
    institutionalConviction: 'Alta Convicção Institucional' | 'Liquidez Moderada' | 'Baixa Liquidez';
    curveRegime: 'Contango (Prêmio Futuro)' | 'Flat (Neutra)' | 'Backwardation (Desconto Futuro)';
    contracts: B3FuturesContract[];
    updatedLabel: string;
  };
  substituteProteins?: {
    latestPeriod: string;
    beefIpca12mPct: number;
    chickenIpca12mPct: number;
    porkIpca12mPct: number;
    beefIpcaMonthlyPct: number;
    substituteBasket12mPct: number;
    relativeSpreadPct: number; // substituteBasket12mPct - beefIpca12mPct
    isLive: boolean;
    sourceLabel: string;
  };
  globalCompetitiveness: {
    usaSteerUsdKgCarcass: number;
    usaSteerUsdArroba: number;
    australiaSteerUsdKgCarcass: number;
    australiaSteerUsdArroba: number;
    australiaDate: string;
    isLiveAustralia: boolean;
    uruguaySteerUsdKgCarcass: number;
    uruguaySteerUsdArroba: number;
    uruguayWeekLabel: string;
    isLiveUruguay: boolean;
    audUsdRate: number;
    usdUyuRate: number;
    globalWeightedBenchmarkUsdKg: number;
  };
  noaaOni: {
    seasonCode: string;
    totalSstC: number;
    oniAnomalyC: number;
    trendDelta3mC: number;
    ensoPhase:
      | 'El Niño Muito Forte'
      | 'El Niño Moderado/Forte'
      | 'El Niño Fraco'
      | 'Neutro'
      | 'La Niña Fraca'
      | 'La Niña Moderada/Forte';
    isLive: boolean;
    recentSeasons: { season: string; anomalyC: number }[];
  };
}

export type AnimalCategoryKey = 'boi_comum' | 'boi_china' | 'vaca_gorda' | 'novilho_precoce';

export interface AnimalCategoryConfig {
  id: AnimalCategoryKey;
  label: string;
  shortLabel: string;
  icon: string;
  description: string;
  targetArrobas: number;
  baseSpreadPct: number; // Diferencial percentual sobre o boi gordo padrão
  volatilityMultiplier: number;
}

export interface EnsembleBreakdown {
  horizonDays: number;
  tftPrice: number;
  lgbmPrice: number;
  varPrice: number;
  tftWeight: number;
  lgbmWeight: number;
  varWeight: number;
  ensembleP50: number;
  conformalP10: number;
  conformalP90: number;
  conformalHalfWidthBrl: number;
  interModelStdBrl: number;
  conformalCoveragePct: number;
  categorySpreadBrl: number;
}

export interface ExclusivePredictiveFeatures {
  packerMargin: {
    wholesaleCarcassBrlArroba: number;
    exportParityBrlArroba: number;
    liveCattleSpotBrlArroba: number;
    spreadBrl: number;
    marginPct: number;
    status: 'Forte Apetite Comprador' | 'Margem Equilibrada' | 'Margem Apertada';
    priceLead30dBrl: number;
    isLiveComexFed: boolean;
    explanation: string;
  };
  orbitalZScore: {
    currentNdvi: number;
    historic10yNdvi: number;
    ndviZScore: number;
    climateStressIndex: number;
    soilMoisturePct: number; // NASA POWER GWETTOP (0-100%)
    thiIndex: number; // Temperature-Humidity Index (Bovinos)
    thiStatus: 'Conforto' | 'Alerta Leve' | 'Estresse Moderado' | 'Estresse Severo';
    compositeZScore: number;
    lagWindowDays: string;
    desovaProbabilityPct: number;
    supplyImpactBrl: number;
    isLiveClimateFed: boolean;
    interpretation: string;
  };
  feedlotSeasonality: {
    currentMonthLabel: string;
    activePhase: string;
    supplyPressureIndex: number;
    cornParityArrobasPer10Sacks: number;
    regionalProfile: 'Alto Confinamento' | 'Confinamento Moderado' | 'Predomínio a Pasto';
    cycleImpact60_90dBrl: number;
    sentinelOccupationPct: number;
    sentinelOccupationBaselinePct: number;
    sentinelOccupationAnomalyPct: number;
    sentinelSiteName: string;
    sentinelSceneDate: string | null;
    isLiveSentinelFeedlot: boolean;
    monthlyCurve: {
      month: string;
      pressureIndex: number;
      phaseTag: string;
      isCurrent: boolean;
      isHorizon90d: boolean;
    }[];
    explanation: string;
  };
  macroDemand: {
    selicPct: number;
    ipcaMonthlyPct: number;
    householdDebtPct: number;
    carryCostBrl: number; // Impacto do custo de oportunidade (Selic) em R$/@
    domesticDemandBrl: number; // Pressão no mercado interno (IPCA + Endividamento BCB) em R$/@
    netMacroImpactBrl: number;
    isLiveBcbFed: boolean;
    status: 'Demanda Firme / Juros Neutros' | 'Consumo Pressionado (Dívida/IPCA)' | 'Aperto Financeiro (Selic Alta)';
    explanation: string;
  };
  heiferRetention: {
    heiferShareOfSlaughterPct: number;
    heiferShareOfFemalesPct: number;
    femaleSharePct: number;
    regime: 'Retenção de Novilhas (Alta Estrutural)' | 'Equilíbrio de Reposição' | 'Liquidação de Novilhas (Oferta Curta)';
    impact30_90dBrl: number;
    impact180dBrl: number;
    isLiveIbgeFed: boolean;
    explanation: string;
  };
  b3Curve: {
    frontSymbol: string;
    frontPrice: number;
    mid90dSymbol: string;
    mid90dPrice: number;
    rawBasisBrl: number; // Spot Regional - Futuro B3 Frente
    historicalRegionBasisBrl: number;
    basisDeviationBrl: number;
    curveSlope30_90Pct: number;
    liquidityWeightedSlopePct: number;
    dailyMomentumPct: number;
    frontOpenInterest: number;
    totalOpenInterest: number;
    totalTradedContracts: number;
    institutionalConviction: 'Alta Convicção Institucional' | 'Liquidez Moderada' | 'Baixa Liquidez';
    curveRegime: 'Contango (Prêmio Futuro)' | 'Flat (Neutra)' | 'Backwardation (Desconto Futuro)';
    b3ImpliedLeadBrl: number;
    isLiveB3Fed: boolean;
    contracts: B3FuturesContract[];
    explanation: string;
  };
  carcassWeight: {
    avgCarcassWeightKg: number;
    avgCarcassArrobas: number;
    carcassWeightQoqPct: number;
    totalCarcassTons: number;
    effectiveSupplyImpactBrl: number;
    isLiveIbgeFed: boolean;
    status: 'Carcaça Pesada (Diluição de Oferta)' | 'Peso Médio Equilibrado' | 'Carcaça Leve (Desova/Seca)';
    explanation: string;
  };
  substituteProteins: {
    latestPeriod: string;
    beefIpca12mPct: number;
    chickenIpca12mPct: number;
    porkIpca12mPct: number;
    relativeSpreadPct: number;
    retailSubstitutionBrl: number;
    isLiveIpcaFed: boolean;
    status: 'Substituição Forte p/ Frango & Suíno' | 'Competitividade Equilibrada' | 'Boi Competitivo no Varejo';
    explanation: string;
  };
  dietBasket: {
    cornPriceSackBrl: number;
    soybeanMealBrlTon: number;
    anpDieselS10BrlLiter: number;
    anpDieselWeekLabel: string;
    estimatedDailyCochoCostBrl: number;
    dieselFreightMultiplier: number;
    dietPressurePct: number; // Desvio % vs dieta de equilíbrio
    supplyImpact60_90dBrl: number;
    isLiveAnpDiesel: boolean;
    explanation: string;
  };
  globalCompetitive: {
    brazilUsdKgCarcass: number;
    brazilUsdArroba: number;
    usaUsdKgCarcass: number;
    australiaUsdKgCarcass: number;
    uruguayUsdKgCarcass: number;
    spreadVsUsaUsdKg: number;
    spreadVsAusUsdKg: number;
    spreadVsUruUsdKg: number;
    spreadVsGlobalAvgUsdKg: number;
    competitivenessDiscountPct: number;
    exportPull90_180dBrl: number;
    isLiveGlobalFed: boolean;
    status: 'Vantagem Exportadora Extrema' | 'Competitivo na Exportação' | 'Paridade Estreita (Alerta)';
    explanation: string;
  };
  oniTailClimate: {
    seasonCode: string;
    oniAnomalyC: number;
    trendDelta3mC: number;
    ensoPhase: string;
    regionalTailEffect90_180dBrl: number;
    conformalTailExpansionPct: number;
    isLiveOniFed: boolean;
    regionalBiomeRiskTag: string;
    explanation: string;
  };
  beefImports: {
    latestPeriod: string;
    importVolumeTons: number;
    importFobMillionUsd: number;
    importAvgUsdPerTon: number;
    importMomChangePct: number;
    netTradeBalanceTons: number;
    importPenetrationPct: number;
    topOriginLabel: string;
    mercosulArbitrageBrl: number;
    isLiveComexImport: boolean;
    status: 'Pressão de Importação (Teto Balcão)' | 'Fluxo Mercosul Moderado' | 'Superávit Exportador Dominante';
    explanation: string;
  };
}

export type WalkForwardHorizon = 7 | 15 | 30 | 45 | 60 | 90 | 180;

export interface HorizonAccuracyMetric {
  horizonDays: WalkForwardHorizon;
  accuracyPct: number; // 100 - mapePct
  mapePct: number;
  maeBrl: number;
  rmseBrl: number;
  directionalAccuracyPct: number;
  conformalCoveragePct: number;
  skillScorePct: number;
  foldsCount: number;
}

export interface WalkForwardObservation {
  foldIndex: number;
  issueDateLabel: string;
  targetDateLabel: string;
  originPrice: number;
  actualPrice: number;
  predictedP50: number;
  predictedP10: number;
  predictedP90: number;
  tftPred: number;
  lgbmPred: number;
  varPred: number;
  errorBrl: number;
  absErrorPct: number;
  directionHit: boolean;
  insideConformalBand: boolean;
}

export interface WalkForwardModelBenchmark {
  id: 'ensemble' | 'tft' | 'lgbm' | 'var' | 'naive';
  name: string;
  weightPct: number;
  mapePct: number;
  maeBrl: number;
  rmseBrl: number;
  directionalPct: number;
}

export interface WalkForwardAuditResult {
  regionKey: RegionKey;
  categoryKey: AnimalCategoryKey;
  horizonDays: WalkForwardHorizon;
  foldsCount: number;
  mapePct: number;
  maeBrl: number;
  rmseBrl: number;
  directionalAccuracyPct: number;
  directionalHitsCount: number;
  conformalCoveragePct: number;
  conformalHitsCount: number;
  naiveMapePct: number;
  naiveRmseBrl: number;
  skillScorePct: number;
  modelComparison: WalkForwardModelBenchmark[];
  observations: WalkForwardObservation[];
  calibrationLift: {
    baselineMapePctWithoutExogenous: number;
    baselineRmseBrlWithoutExogenous: number;
    mapeImprovementPctPoints: number;
    skillGainPctPoints: number;
    exogenousSignals: {
      id: string;
      label: string;
      valueDisplay: string;
      sourceTag: string;
      effectSummary: string;
    }[];
  };
}




