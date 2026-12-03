import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { RegionKey, WhatIfState, UserProfileMode, OfficialMarketDataPayload, AnimalCategoryKey, WazeDealsPayload, NewsRadarPayload } from './types/cattle';
import { REGIONS } from './data/mockHistoricalData';
import { 
  DEFAULT_WHAT_IF_STATE, 
  calculateForecasts, 
  calculateShapContributions 
} from './utils/predictionEngine';
import { fetchOfficialMarketData } from './services/officialDataService';
import { fetchWazeDeals } from './services/wazeService';
import { fetchNewsRadar } from './services/newsRadarService';
import { getRegionalFeedlotConfig } from './data/feedlotSites';
import {
  analyzeFeedlotSentinel2Level1,
  type RealClimateSnapshot,
  type Sentinel2FeedlotScanResult,
} from './services/satelliteClimateService';
import { OfficialDataHub } from './components/OfficialDataHub';
import { ExclusiveFeaturesPanel } from './components/ExclusiveFeaturesPanel';
import { WalkForwardAuditPanel } from './components/WalkForwardAuditPanel';
import { runWalkForwardBacktest, computeHorizonAccuracySummary } from './utils/backtestEngine';
import { Header } from './components/Header';
import { SidebarNav } from './components/SidebarNav';
import { PriceForecastCard } from './components/PriceForecastCard';
import { RiskThermometer } from './components/RiskThermometer';
import { WhatIfSimulator } from './components/WhatIfSimulator';
import { ExplainableAI } from './components/ExplainableAI';
import { PastureSatelliteNDVI } from './components/PastureSatelliteNDVI';
import { NewsSentimentRadar } from './components/NewsSentimentRadar';
import { TechnicalArchitectureView } from './components/TechnicalArchitectureView';
import { MobileJourneyPreview } from './components/MobileJourneyPreview';
import { CrowdsourceWaze } from './components/CrowdsourceWaze';
import { FarmPortfolioHedge } from './components/FarmPortfolioHedge';
import { ComputerVisionConfinements } from './components/ComputerVisionConfinements';
import { VoiceAssistantAgro } from './components/VoiceAssistantAgro';
import { AirflowDagViewer } from './components/AirflowDagViewer';
import { WelcomeSplashScreen } from './components/WelcomeSplashScreen';
import { DidacticTooltip } from './components/DidacticTooltip';
import { DIDACTIC_DICTIONARY } from './data/didacticExplanations';
import { DidacticGuideModal } from './components/DidacticGuideModal';
import { RancherDecisionSemaforo } from './components/RancherDecisionSemaforo';
import { BatchSaleCalculatorModal } from './components/BatchSaleCalculatorModal';
import { SlaughterBargainingPower } from './components/SlaughterBargainingPower';
import { 
  TrendingUp, 
  DollarSign, 
  Scale, 
  Calendar, 
  AlertCircle,
  WifiOff,
  ShieldCheck,
  Users,
  BookOpen,
  Sparkles,
  Calculator,
  Award,
  Newspaper,
  Eye,
  EyeOff
} from 'lucide-react';

export default function App() {
  const [hasEntered, setHasEntered] = useState<boolean>(false);
  const [selectedRegion, setSelectedRegion] = useState<RegionKey>('SP');
  const [selectedCategory, setSelectedCategory] = useState<AnimalCategoryKey>('boi_comum');
  const profileMode: UserProfileMode = 'rancher';
  const [whatIfState, setWhatIfState] = useState<WhatIfState>(DEFAULT_WHAT_IF_STATE);
  const [activeTab, setActiveTab] = useState<string>('cockpit');
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(false);
  const [isDidacticModalOpen, setIsDidacticModalOpen] = useState<boolean>(false);
  const [isBatchCalculatorOpen, setIsBatchCalculatorOpen] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  // Controle de exibição progressiva (Ver/Ocultar) de cards secundários no Cockpit
  const [isShapCardExpanded, setIsShapCardExpanded] = useState<boolean>(false);
  const [isAuditCardExpanded, setIsAuditCardExpanded] = useState<boolean>(false);
  const [expandedQuickCards, setExpandedQuickCards] = useState<Record<'waze' | 'news' | 'portfolio', boolean>>({
    waze: false,
    news: false,
    portfolio: false,
  });

  // Estado da Ingestão Automática de Dados Oficiais (BCB, IBGE SIDRA, Comex Stat, CBOT/CME)
  const [officialData, setOfficialData] = useState<OfficialMarketDataPayload | null>(null);
  const [isLoadingOfficial, setIsLoadingOfficial] = useState<boolean>(false);
  const [officialError, setOfficialError] = useState<string | null>(null);
  const [officialBaselineState, setOfficialBaselineState] = useState<WhatIfState>(DEFAULT_WHAT_IF_STATE);
  const [hasAppliedOfficialBaseline, setHasAppliedOfficialBaseline] = useState<boolean>(false);
  const [climateSnapshot, setClimateSnapshot] = useState<RealClimateSnapshot | null>(null);
  const [feedlotScansByRegion, setFeedlotScansByRegion] = useState<Partial<Record<RegionKey, Sentinel2FeedlotScanResult>>>({});
  const [wazePayload, setWazePayload] = useState<WazeDealsPayload | null>(null);
  const [newsRadar, setNewsRadar] = useState<NewsRadarPayload | null>(null);
  const [isLoadingNews, setIsLoadingNews] = useState<boolean>(false);
  const [newsError, setNewsError] = useState<string | null>(null);

  useEffect(() => {
    setClimateSnapshot(null);
  }, [selectedRegion]);

  // Coleta silenciosa da ocupação Sentinel-2 (Nível 1) para a praça ativa caso ainda não tenha sido varrida
  useEffect(() => {
    if (feedlotScansByRegion[selectedRegion]) return;
    let cancelled = false;
    const cfg = getRegionalFeedlotConfig(selectedRegion);
    analyzeFeedlotSentinel2Level1(cfg.site.name, cfg.site.lat, cfg.site.lon)
      .then((scan) => {
        if (!cancelled) {
          setFeedlotScansByRegion((prev) => ({ ...prev, [selectedRegion]: scan }));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedRegion, feedlotScansByRegion]);

  const handleFeedlotScanReady = useCallback((regionKey: RegionKey, scan: Sentinel2FeedlotScanResult) => {
    setFeedlotScansByRegion((prev) => ({ ...prev, [regionKey]: scan }));
  }, []);

  const newsRadarRef = useRef<NewsRadarPayload | null>(null);
  const hasAppliedOfficialBaselineRef = useRef<boolean>(false);

  const buildOfficialBaseline = useCallback(
    (payload: OfficialMarketDataPayload, currentNlp?: NewsRadarPayload | null): WhatIfState => {
      const autoProteinSpread = payload.substituteProteins
        ? Math.max(-20, Math.min(30, Math.round(payload.substituteProteins.relativeSpreadPct)))
        : DEFAULT_WHAT_IF_STATE.poultrySwineSpread;
      return {
        ...DEFAULT_WHAT_IF_STATE,
        usdBrlRate: Number(Math.min(7.0, Math.max(4.8, payload.bcb.usdBrlPtax)).toFixed(2)),
        femaleSlaughterRate: Number(Math.min(55, Math.max(35, payload.ibge.femaleSlaughterPct)).toFixed(1)),
        cornPriceSack: Number(Math.min(110, Math.max(45, payload.commodities.estimatedCornBrlSack)).toFixed(2)),
        exportVolumeChange: Math.max(-40, Math.min(40, Math.round(payload.comex.momChangePct))),
        poultrySwineSpread: autoProteinSpread,
        sanitaryRiskLevel: currentNlp?.nlpRiskSummary?.derivedSanitaryRiskLevel ?? DEFAULT_WHAT_IF_STATE.sanitaryRiskLevel,
        chinaEmbargoActive: currentNlp?.nlpRiskSummary?.derivedChinaEmbargoRisk ?? DEFAULT_WHAT_IF_STATE.chinaEmbargoActive,
      };
    },
    []
  );

  const loadOfficialData = useCallback(
    async (forceRefresh = false) => {
      setIsLoadingOfficial(true);
      setOfficialError(null);
      try {
        const payload = await fetchOfficialMarketData(forceRefresh);
        setOfficialData(payload);
        const nextBaseline = buildOfficialBaseline(payload, newsRadarRef.current);
        setOfficialBaselineState(nextBaseline);
        if (!hasAppliedOfficialBaselineRef.current || forceRefresh) {
          setWhatIfState(nextBaseline);
          hasAppliedOfficialBaselineRef.current = true;
          setHasAppliedOfficialBaseline(true);
        }
      } catch (err: any) {
        setOfficialError(err?.message || 'Não foi possível conectar ao pipeline oficial agora.');
      } finally {
        setIsLoadingOfficial(false);
      }
    },
    [buildOfficialBaseline]
  );

  const loadNewsRadar = useCallback(async (forceRefresh = false) => {
    setIsLoadingNews(true);
    setNewsError(null);
    try {
      const payload = await fetchNewsRadar(forceRefresh);
      newsRadarRef.current = payload;
      setNewsRadar(payload);
      const derivedSanitary = payload.nlpRiskSummary.derivedSanitaryRiskLevel;
      const derivedEmbargo = payload.nlpRiskSummary.derivedChinaEmbargoRisk;

      setOfficialBaselineState((prevBaseline) => {
        const updatedBaseline: WhatIfState = {
          ...prevBaseline,
          sanitaryRiskLevel: derivedSanitary,
          chinaEmbargoActive: derivedEmbargo,
        };
        setWhatIfState((prevWhatIf) => {
          const sanitaryWasDefaultOrBaseline = prevWhatIf.sanitaryRiskLevel === prevBaseline.sanitaryRiskLevel;
          const embargoWasDefaultOrBaseline = prevWhatIf.chinaEmbargoActive === prevBaseline.chinaEmbargoActive;
          if (!sanitaryWasDefaultOrBaseline && !embargoWasDefaultOrBaseline) {
            return prevWhatIf;
          }
          return {
            ...prevWhatIf,
            sanitaryRiskLevel: sanitaryWasDefaultOrBaseline ? derivedSanitary : prevWhatIf.sanitaryRiskLevel,
            chinaEmbargoActive: embargoWasDefaultOrBaseline ? derivedEmbargo : prevWhatIf.chinaEmbargoActive,
          };
        });
        return updatedBaseline;
      });
    } catch (err: any) {
      setNewsError(err?.message || 'Não foi possível varrer os feeds de notícias agora.');
    } finally {
      setIsLoadingNews(false);
    }
  }, []);

  useEffect(() => {
    loadOfficialData(false);
    loadNewsRadar(false);
    fetchWazeDeals()
      .then((payload) => setWazePayload(payload))
      .catch(() => {});
  }, []);

  // Verifica se o usuário alterou algum parâmetro do What-If frente à linha de base oficial
  const isWhatIfModified = useMemo(() => {
    return (
      whatIfState.chinaEmbargoActive !== officialBaselineState.chinaEmbargoActive ||
      whatIfState.usdBrlRate !== officialBaselineState.usdBrlRate ||
      whatIfState.cornPriceSack !== officialBaselineState.cornPriceSack ||
      whatIfState.femaleSlaughterRate !== officialBaselineState.femaleSlaughterRate ||
      whatIfState.slaughterScaleDays !== officialBaselineState.slaughterScaleDays ||
      whatIfState.sanitaryRiskLevel !== officialBaselineState.sanitaryRiskLevel ||
      whatIfState.pastureNdviDrought !== officialBaselineState.pastureNdviDrought ||
      whatIfState.poultrySwineSpread !== officialBaselineState.poultrySwineSpread ||
      whatIfState.exportVolumeChange !== officialBaselineState.exportVolumeChange
    );
  }, [whatIfState, officialBaselineState]);

  const activeWazeCalibration = useMemo(() => {
    return wazePayload?.regionalCalibrations?.[selectedRegion] ?? null;
  }, [wazePayload, selectedRegion]);

  const activeNlpRisk = newsRadar?.nlpRiskSummary ?? null;
  const activeFeedlotScan = feedlotScansByRegion[selectedRegion] ?? null;

  // Recalcula as previsões com o motor preditivo ensemble + categoria animal + features exclusivas + macro BCB + novilhas IBGE + Sentinel-2 Cocho + Waze + NLP
  const forecastResults = useMemo(() => {
    return calculateForecasts(
      selectedRegion,
      whatIfState,
      selectedCategory,
      officialData,
      climateSnapshot,
      activeWazeCalibration,
      activeNlpRisk,
      activeFeedlotScan
    );
  }, [selectedRegion, whatIfState, selectedCategory, officialData, climateSnapshot, activeWazeCalibration, activeNlpRisk, activeFeedlotScan]);

  // Recalcula os valores de explicabilidade SHAP contextualizados para a praça selecionada
  const shapContributions = useMemo(() => {
    return calculateShapContributions(
      whatIfState,
      forecastResults.currentFatPrice,
      selectedRegion,
      forecastResults.exclusiveFeatures,
      activeWazeCalibration,
      activeNlpRisk
    );
  }, [whatIfState, forecastResults.currentFatPrice, selectedRegion, forecastResults.exclusiveFeatures, activeWazeCalibration, activeNlpRisk]);

  // Resumo rápido da auditoria Walk-Forward (30 dias) e mapa completo de acurácia por horizonte (7d..180d)
  const cockpitAudit30d = useMemo(
    () => runWalkForwardBacktest(selectedRegion, selectedCategory, 30, officialData, activeFeedlotScan, climateSnapshot),
    [selectedRegion, selectedCategory, officialData, activeFeedlotScan, climateSnapshot]
  );

  const horizonAccuracies = useMemo(
    () => computeHorizonAccuracySummary(selectedRegion, selectedCategory, officialData, activeFeedlotScan, climateSnapshot),
    [selectedRegion, selectedCategory, officialData, activeFeedlotScan, climateSnapshot]
  );

  const currentRegionInfo = REGIONS[selectedRegion] || REGIONS.SP;

  // Tela de Inicialização com vídeo de fundo e 20% de transparência (sem login/senha)
  if (!hasEntered) {
    return <WelcomeSplashScreen onEnter={() => setHasEntered(true)} />;
  }

  return (
    <div className="min-h-screen flex flex-col font-sans bg-stone-950 text-stone-100 transition-colors">
      {/* Header Unificado (Barra Superior) */}
      <Header
        selectedRegion={selectedRegion}
        setSelectedRegion={setSelectedRegion}
        onResetWhatIf={() => setWhatIfState({ ...officialBaselineState })}
        isModified={isWhatIfModified}
        isOfflineMode={isOfflineMode}
        setIsOfflineMode={setIsOfflineMode}
        onShowWelcome={() => setHasEntered(false)}
        onOpenDidacticGuide={() => setIsDidacticModalOpen(true)}
        onToggleMobileMenu={() => setIsMobileMenuOpen((prev) => !prev)}
      />

      {/* Layout Lateral Esquerdo + Conteúdo Principal */}
      <div className="flex-1 flex min-w-0">
        <SidebarNav
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isModified={isWhatIfModified}
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          {/* Conteúdo Principal */}
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Banner de Modo Offline na Mangueira (Requisito UX) */}
        {isOfflineMode && (
          <div className="bg-orange-500/20 border-2 border-orange-500 rounded-xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs shadow-md">
            <div className="flex items-center gap-2.5 text-orange-200 font-bold">
              <WifiOff className="w-5 h-5 text-orange-400 shrink-0" />
              <span>
                MODO OFFLINE ATIVO: Exibindo previsões geradas hoje às 04:00 AM via SQLite Local (Sem dependência de 4G na mangueira).
              </span>
            </div>
            <button
              onClick={() => setIsOfflineMode(false)}
              className="px-3 py-1 bg-orange-500 text-stone-950 font-bold rounded-lg hover:bg-orange-400 transition-colors"
            >
              Restabelecer Conexão
            </button>
          </div>
        )}

        {/* Banner de Simulação Ativa (quando o usuário mexe no What-If) */}
        {isWhatIfModified && !isOfflineMode && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-amber-300 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                <strong>Modo What-If Ativo:</strong> As curvas de previsão foram recalculadas com os parâmetros de estresse simulados.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab('what-if')}
                className="px-2.5 py-1 bg-stone-900 hover:bg-stone-800 text-stone-200 rounded font-medium border border-stone-700 transition-colors"
              >
                Ajustar Choques
              </button>
              <button
                onClick={() => setWhatIfState({ ...officialBaselineState })}
                className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-stone-950 rounded font-bold transition-colors"
              >
                Restaurar Mercado Real
              </button>
            </div>
          </div>
        )}

        {/* Fita de Indicadores Rápidos (KPI Strip) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-stone-900 border border-stone-800 rounded-lg p-3.5 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1">
                <span className="text-[11px] text-stone-400 block font-medium">
                  {forecastResults.categoryConfig.shortLabel} ({selectedRegion})
                </span>
                <DidacticTooltip content={DIDACTIC_DICTIONARY.boiGordo} />
              </div>
              <span className="text-lg font-bold text-white font-mono tabular-nums">
                R$ {forecastResults.currentFatPrice.toFixed(2)}/@
              </span>
            </div>
            <div className="w-8 h-8 rounded-lg bg-stone-800/80 flex items-center justify-center text-amber-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-stone-900 border border-stone-800 rounded-lg p-3.5 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1">
                <span className="text-[11px] text-stone-400 block font-medium">Bezerro / Boi Magro</span>
                <DidacticTooltip content={DIDACTIC_DICTIONARY.bezerro} />
              </div>
              <span className="text-lg font-bold text-white font-mono tabular-nums">
                R$ {forecastResults.currentLeanPrice.toFixed(0)}/cab
              </span>
            </div>
            <div className="w-8 h-8 rounded-lg bg-stone-800/80 flex items-center justify-center text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-stone-900 border border-stone-800 rounded-lg p-3.5 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1">
                <span className="text-[11px] text-stone-400 block font-medium">Relação de Troca</span>
                <DidacticTooltip content={DIDACTIC_DICTIONARY.relacaoTroca} />
              </div>
              <span className="text-lg font-bold text-amber-300 font-mono tabular-nums">
                {forecastResults.replacementRatio.toFixed(2)} bezerros
              </span>
            </div>
            <div className="w-8 h-8 rounded-lg bg-stone-800/80 flex items-center justify-center text-sky-400">
              <Scale className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-stone-900 border border-stone-800 rounded-lg p-3.5 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1">
                <span className="text-[11px] text-stone-400 block font-medium">
                  {profileMode === 'rancher' ? `Barganha Frigorífico (${selectedRegion})` : `Escala Frigoríficos (${selectedRegion})`}
                </span>
                <DidacticTooltip content={DIDACTIC_DICTIONARY.escalaAbate} />
              </div>
              <span className="text-lg font-bold text-white font-mono tabular-nums">
                {forecastResults.effectiveSlaughterScaleDays.toFixed(1)} dias
              </span>
              {profileMode === 'rancher' && (
                <span className={`text-[10px] block font-medium mt-0.5 ${
                  forecastResults.effectiveSlaughterScaleDays <= 7
                    ? 'text-emerald-400'
                    : forecastResults.effectiveSlaughterScaleDays <= 9.8
                    ? 'text-amber-400'
                    : 'text-rose-400'
                }`}>
                  {forecastResults.effectiveSlaughterScaleDays <= 7
                    ? '🟢 Curral curto (Você no comando)'
                    : forecastResults.effectiveSlaughterScaleDays <= 9.8
                    ? '🟡 Currais médios (Empate)'
                    : '🔴 Curral cheio (Frigorífico forte)'}
                </span>
              )}
            </div>
            <div className="w-8 h-8 rounded-lg bg-stone-800/80 flex items-center justify-center text-amber-400">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Visão 1: Cockpit Executivo do Pecuarista (Previsões & Decisão) */}
        {activeTab === 'cockpit' && (
          <div className="space-y-6">
            {/* Barra de Apoio Rápido à Decisão */}
            <div className="rounded-xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs shadow-sm border bg-gradient-to-r from-amber-500/15 via-stone-900 to-amber-500/5 border-amber-500/30">
              <div className="flex items-center gap-2.5 text-stone-300">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 text-base bg-amber-500/20 text-amber-400 border-amber-500/30">
                  🤠
                </div>
                <div>
                  <span className="font-bold block sm:inline mr-2 text-amber-300">
                    Painel de Decisão na Porteira:
                  </span>
                  <span className="text-stone-300 text-[11px]">
                    Linguagem prática e direta com valores em R$, margem da fazenda e orientações de campo.
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setIsBatchCalculatorOpen(true)}
                  className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-semibold rounded-lg transition-colors flex items-center gap-1.5 text-xs cursor-pointer shadow-sm"
                >
                  <Calculator className="w-3.5 h-3.5 text-amber-400" />
                  <span>Calculadora de Lote</span>
                </button>
                <button
                  onClick={() => setIsDidacticModalOpen(true)}
                  className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-stone-200 border border-stone-700 font-semibold rounded-lg transition-colors flex items-center gap-1.5 text-xs cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                  <span>Guia do Produtor</span>
                </button>
              </div>
            </div>

            {/* Sugestão 1: Central de Ingestão Automática de Dados Oficiais (BCB, IBGE, Comex Stat, CBOT) */}
            <OfficialDataHub
              data={officialData}
              isLoading={isLoadingOfficial}
              error={officialError}
              onRefresh={() => loadOfficialData(true)}
              onApplyToModel={() => setWhatIfState({ ...officialBaselineState })}
              isWhatIfModified={isWhatIfModified}
              profileMode={profileMode}
            />

            {/* Ação 2: Semáforo de Decisão da Porteira ("O Que Fazer Hoje?") com Áudio de 30s */}
            <RancherDecisionSemaforo
              opportunitySignal={forecastResults.opportunitySignal}
              opportunityRationale={forecastResults.opportunityRationale}
              currentFatPrice={forecastResults.currentFatPrice}
              currentLeanPrice={forecastResults.currentLeanPrice}
              projectedFat30d={forecastResults.projectedFat30d}
              projectedFat90d={forecastResults.projectedFat90d}
              replacementRatio={forecastResults.replacementRatio}
              slaughterScaleDays={forecastResults.effectiveSlaughterScaleDays}
              selectedRegion={selectedRegion}
              regionName={currentRegionInfo.name}
              profileMode={profileMode}
              onNavigateTab={setActiveTab}
              onOpenBatchCalculator={() => setIsBatchCalculatorOpen(true)}
            />

            <PriceForecastCard
              points={forecastResults.points}
              currentFatPrice={forecastResults.currentFatPrice}
              currentLeanPrice={forecastResults.currentLeanPrice}
              projectedFat7d={forecastResults.projectedFat7d}
              projectedFat15d={forecastResults.projectedFat15d}
              projectedFat30d={forecastResults.projectedFat30d}
              projectedFat45d={forecastResults.projectedFat45d}
              projectedFat60d={forecastResults.projectedFat60d}
              projectedFat90d={forecastResults.projectedFat90d}
              projectedFat180d={forecastResults.projectedFat180d}
              projectedChangePercent={forecastResults.projectedChangePercent}
              regionName={currentRegionInfo.name}
              profileMode={profileMode}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              categorySpreadBrl={forecastResults.categorySpreadBrl}
              ensemble30d={forecastResults.ensemble30d}
              ensemble90d={forecastResults.ensemble90d}
              ensemblesByHorizon={forecastResults.ensemblesByHorizon}
              horizonAccuracies={horizonAccuracies}
            />

            {/* Sugestão 3: Features Exclusivas de Alto Poder Preditivo */}
            <ExclusiveFeaturesPanel
              features={forecastResults.exclusiveFeatures}
              selectedRegion={selectedRegion}
              regionName={currentRegionInfo.name}
              profileMode={profileMode}
              onNavigateTab={setActiveTab}
            />

            {/* Ação 4: Indicador de Poder de Barganha com o Frigorífico */}
            <SlaughterBargainingPower
              selectedRegion={selectedRegion}
              regionName={currentRegionInfo.name}
              effectiveSlaughterScaleDays={forecastResults.effectiveSlaughterScaleDays}
              currentFatPrice={forecastResults.currentFatPrice}
              projectedFat30d={forecastResults.projectedFat30d}
              chinaEmbargoActive={whatIfState.chinaEmbargoActive}
              pastureNdviDrought={whatIfState.pastureNdviDrought}
              profileMode={profileMode}
              onSelectRegion={setSelectedRegion}
              onNavigateTab={setActiveTab}
              onOpenBatchCalculator={() => setIsBatchCalculatorOpen(true)}
            />

            <RiskThermometer
              replacementRatio={forecastResults.replacementRatio}
              confinementMarginHead={forecastResults.confinementMarginHead}
              opportunitySignal={forecastResults.opportunitySignal}
              opportunityRationale={forecastResults.opportunityRationale}
              currentFatPrice={forecastResults.currentFatPrice}
              currentLeanPrice={forecastResults.currentLeanPrice}
              cornPrice={whatIfState.cornPriceSack}
              dailyFeedCost={whatIfState.confinementCostDay * (whatIfState.cornPriceSack / 72.50)}
              selectedRegion={selectedRegion}
              regionName={currentRegionInfo.name}
              profileMode={profileMode}
              onClimateSnapshotChange={setClimateSnapshot}
            />

            {/* Top 3 Drivers de Mercado (XAI SHAP) na Praça Selecionada */}
            <div className="bg-stone-900 border border-stone-800 rounded-xl p-4 sm:p-5 shadow-sm">
              <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${isShapCardExpanded ? 'pb-3 border-b border-stone-800' : ''}`}>
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
                  <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5 flex-wrap">
                    <span>
                      {profileMode === 'rancher'
                        ? `O Que Mais Está Mexendo no Preço do Seu Boi Hoje em ${currentRegionInfo.name}`
                        : `IA Explicável (XAI) · Principais Forças de Mercado em ${currentRegionInfo.name}`}
                    </span>
                    <DidacticTooltip content={DIDACTIC_DICTIONARY.shapExplainability} />
                  </span>
                  {!isShapCardExpanded && shapContributions[0] && (
                    <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${
                      shapContributions[0].impactValue >= 0
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                    }`}>
                      #1 {shapContributions[0].name}: {shapContributions[0].impactValue >= 0 ? '+' : '-'}R$ {Math.abs(shapContributions[0].impactValue).toFixed(2)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('xai')}
                    className="text-xs text-stone-400 hover:text-amber-400 flex items-center gap-1 transition-colors font-medium cursor-pointer"
                  >
                    {profileMode === 'rancher' ? 'Ver Todos os Fatores →' : 'Ver Decomposição SHAP →'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsShapCardExpanded((v) => !v)}
                    aria-expanded={isShapCardExpanded}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-950 hover:bg-stone-800 border border-stone-700 text-stone-300 hover:text-amber-300 text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
                  >
                    {isShapCardExpanded ? (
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

              {isShapCardExpanded && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
                  {shapContributions.slice(0, 3).map((driver, idx) => {
                    const isPositive = driver.impactValue >= 0;
                    return (
                      <div 
                        key={driver.featureId}
                        className="bg-stone-950/70 border border-stone-800/80 rounded-lg p-3 flex flex-col justify-between"
                      >
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <span className="text-[11px] font-semibold text-stone-300 flex items-center gap-1 min-w-0">
                            <span className="truncate">{idx + 1}. {driver.name}</span>
                            <DidacticTooltip content={DIDACTIC_DICTIONARY.driverShapCard} />
                          </span>
                          <span className={`text-xs font-mono font-bold px-1.5 py-0.5 rounded text-[11px] shrink-0 ${
                            isPositive 
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' 
                              : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                          }`}>
                            {isPositive ? `+R$ ${driver.impactValue.toFixed(2)}` : `-R$ ${Math.abs(driver.impactValue).toFixed(2)}`}
                          </span>
                        </div>
                        <div className="text-[11px] text-stone-400">
                          Valor Atual: <span className="font-mono text-stone-200">{driver.currentValueDisplay}</span>
                        </div>
                        <div className="text-[10px] text-stone-500 mt-1 line-clamp-2">
                          {driver.description}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Sugestão 4: Selo Executivo de Auditoria & Backtesting Walk-Forward no Cockpit */}
            <div className="bg-stone-900 border border-emerald-500/30 rounded-xl p-4 sm:p-5 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                  <Award className="w-4 h-4 shrink-0" />
                  <span>
                    {profileMode === 'rancher'
                      ? `Prova Real em ${selectedRegion} · ${forecastResults.categoryConfig.shortLabel} (Últimos 12 Meses)`
                      : `Auditoria Walk-Forward Out-of-Sample · ${selectedRegion} (${forecastResults.categoryConfig.shortLabel}, 30d)`}
                  </span>
                  <DidacticTooltip content={DIDACTIC_DICTIONARY.auditoriaWalkForward} />
                  {!isAuditCardExpanded && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[11px] normal-case">
                      Direção {cockpitAudit30d.directionalAccuracyPct.toFixed(0)}% · MAPE {cockpitAudit30d.mapePct.toFixed(2)}%
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('audit')}
                    className="px-3 py-1 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {profileMode === 'rancher' ? 'Ver Gráfico Previu vs Real →' : 'Abrir Walk-Forward →'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAuditCardExpanded((v) => !v)}
                    aria-expanded={isAuditCardExpanded}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-950 hover:bg-stone-800 border border-stone-700 text-stone-300 hover:text-amber-300 text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
                  >
                    {isAuditCardExpanded ? (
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

              {isAuditCardExpanded && (
                <div className="pt-3 border-t border-stone-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <p className="text-xs text-stone-300">
                    {profileMode === 'rancher'
                      ? `Nos últimos 12 meses de teste cego, o motor acertou a direção do boi em ${cockpitAudit30d.directionalHitsCount} de 12 meses, com erro médio de R$ ${cockpitAudit30d.maeBrl.toFixed(2)}/@.`
                      : `MAPE ${cockpitAudit30d.mapePct.toFixed(2)}% (vs ${cockpitAudit30d.naiveMapePct.toFixed(2)}% Random Walk) · Skill Score +${cockpitAudit30d.skillScorePct.toFixed(1)}% · Cobertura Conformal P10–P90 em ${cockpitAudit30d.conformalCoveragePct.toFixed(1)}%.`}
                  </p>

                  <div className="grid grid-cols-3 gap-2 text-center font-mono shrink-0">
                    <div className="bg-stone-950/80 border border-stone-800 rounded-lg px-2.5 py-1.5">
                      <span className="text-[9px] text-stone-400 font-sans flex items-center justify-center gap-1">
                        <span>MAPE</span>
                        <DidacticTooltip content={DIDACTIC_DICTIONARY.metricaMape} />
                      </span>
                      <span className="text-xs font-bold text-emerald-400">{cockpitAudit30d.mapePct.toFixed(2)}%</span>
                    </div>
                    <div className="bg-stone-950/80 border border-stone-800 rounded-lg px-2.5 py-1.5">
                      <span className="text-[9px] text-stone-400 font-sans flex items-center justify-center gap-1">
                        <span>RMSE</span>
                        <DidacticTooltip content={DIDACTIC_DICTIONARY.metricaRmse} />
                      </span>
                      <span className="text-xs font-bold text-white">R$ {cockpitAudit30d.rmseBrl.toFixed(2)}</span>
                    </div>
                    <div className="bg-stone-950/80 border border-stone-800 rounded-lg px-2.5 py-1.5">
                      <span className="text-[9px] text-stone-400 font-sans flex items-center justify-center gap-1">
                        <span>Direção</span>
                        <DidacticTooltip content={DIDACTIC_DICTIONARY.metricaDirecao} />
                      </span>
                      <span className="text-xs font-bold text-amber-300">{cockpitAudit30d.directionalAccuracyPct.toFixed(0)}%</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Acesso rápido às inovações + Radar NLP ao vivo */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
              <div 
                onClick={() => setActiveTab('waze')}
                className="bg-stone-900 border border-stone-800 hover:border-amber-500/40 rounded-xl p-4 cursor-pointer transition-all space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-amber-400">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <Users className="w-4 h-4 shrink-0" />
                    <span className="truncate">Waze da Pecuária (Balcão)</span>
                    <DidacticTooltip content={DIDACTIC_DICTIONARY.wazePecuariaCard} />
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {activeWazeCalibration && activeWazeCalibration.validDealsCount > 0 && (
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300">
                        30d: {activeWazeCalibration.shortTermCalibrationBrl >= 0 ? '+' : ''}R$ {activeWazeCalibration.shortTermCalibrationBrl.toFixed(2)}/@
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedQuickCards((prev) => ({ ...prev, waze: !prev.waze }));
                      }}
                      aria-expanded={expandedQuickCards.waze}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-950 hover:bg-stone-800 border border-stone-700 text-stone-300 hover:text-amber-300 text-[10px] font-semibold transition-colors cursor-pointer"
                    >
                      {expandedQuickCards.waze ? (
                        <>
                          <EyeOff className="w-3 h-3 text-stone-400" />
                          <span>Ocultar</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3 h-3 text-amber-400" />
                          <span>Ver</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                {expandedQuickCards.waze && (
                  <div className="pt-2 border-t border-stone-800/80 space-y-2">
                    <p className="text-xs text-stone-300">
                      {activeWazeCalibration && activeWazeCalibration.validDealsCount > 0
                        ? `${activeWazeCalibration.validDealsCount} lotes verificados em ${selectedRegion} (${activeWazeCalibration.totalVerifiedHeads} cab.) calibrando o curto prazo. Filtro bloqueou ${wazePayload?.stats.flaggedOutliers ?? 0} outlier(s).`
                        : 'Consulte e reporte negócios fechados hoje por pecuaristas da sua região com persistência e filtro anti-fraude.'}
                    </p>
                    <span className="inline-block text-[11px] font-semibold text-amber-400">
                      Abrir Waze da Pecuária →
                    </span>
                  </div>
                )}
              </div>

              <div
                onClick={() => setActiveTab('news')}
                className="bg-stone-900 border border-stone-800 hover:border-amber-500/40 rounded-xl p-4 cursor-pointer transition-all space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-sky-400">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <Newspaper className="w-4 h-4 shrink-0" />
                    <span className="truncate">Radar NLP Geopolítico</span>
                    <DidacticTooltip content={DIDACTIC_DICTIONARY.radarNlpCard} />
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {activeNlpRisk && (
                      <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded border ${
                        activeNlpRisk.nlpPriceBiasBrl >= 0
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                          : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                      }`}>
                        {activeNlpRisk.nlpPriceBiasBrl >= 0 ? '+' : ''}R$ {activeNlpRisk.nlpPriceBiasBrl.toFixed(2)}/@
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedQuickCards((prev) => ({ ...prev, news: !prev.news }));
                      }}
                      aria-expanded={expandedQuickCards.news}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-950 hover:bg-stone-800 border border-stone-700 text-stone-300 hover:text-amber-300 text-[10px] font-semibold transition-colors cursor-pointer"
                    >
                      {expandedQuickCards.news ? (
                        <>
                          <EyeOff className="w-3 h-3 text-stone-400" />
                          <span>Ocultar</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3 h-3 text-amber-400" />
                          <span>Ver</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                {expandedQuickCards.news && (
                  <div className="pt-2 border-t border-stone-800/80 space-y-2">
                    <p className="text-xs text-stone-300">
                      {activeNlpRisk
                        ? `Sanitário ${activeNlpRisk.sanitaryScore}/100 · Geopolítico ${activeNlpRisk.geopoliticalScore}/100 (${activeNlpRisk.articlesAnalyzed} manchetes GDELT/RSS).`
                        : 'Varredura contínua GDELT/RSS agro detectando alertas sanitários e China antes do CEPEA.'}
                    </p>
                    {activeNlpRisk && activeNlpRisk.topRiskTriggers.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {activeNlpRisk.topRiskTriggers.slice(0, 3).map((t, idx) => (
                          <span key={idx} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-stone-950 border border-stone-800 text-amber-300">
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                    <span className="inline-block text-[11px] font-semibold text-sky-400">
                      Abrir Radar de Notícias →
                    </span>
                  </div>
                )}
              </div>

              <div 
                onClick={() => setActiveTab('portfolio')}
                className="bg-stone-900 border border-stone-800 hover:border-amber-500/40 rounded-xl p-4 cursor-pointer transition-all space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-emerald-400">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span className="truncate">Carteira & Hedge B3</span>
                    <DidacticTooltip content={DIDACTIC_DICTIONARY.hedgePutB3Card} />
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpandedQuickCards((prev) => ({ ...prev, portfolio: !prev.portfolio }));
                    }}
                    aria-expanded={expandedQuickCards.portfolio}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-950 hover:bg-stone-800 border border-stone-700 text-stone-300 hover:text-amber-300 text-[10px] font-semibold transition-colors cursor-pointer shrink-0"
                  >
                    {expandedQuickCards.portfolio ? (
                      <>
                        <EyeOff className="w-3 h-3 text-stone-400" />
                        <span>Ocultar</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3 h-3 text-amber-400" />
                        <span>Ver</span>
                      </>
                    )}
                  </button>
                </div>
                {expandedQuickCards.portfolio && (
                  <div className="pt-2 border-t border-stone-800/80 space-y-2">
                    <p className="text-xs text-stone-300">
                      Calcule o ponto de equilíbrio do seu rebanho e simule a trava do lucro via Opções de Venda (Put).
                    </p>
                    <span className="inline-block text-[11px] font-semibold text-emerald-400">
                      Abrir Simulador de Hedge →
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Visão 2: Simulador What-If */}
        {activeTab === 'what-if' && (
          <div className="space-y-6">
            <WhatIfSimulator
              state={whatIfState}
              baselineState={officialBaselineState}
              onChange={setWhatIfState}
              baseFatPrice={currentRegionInfo.currentFatCattlePrice}
              projectedFat90d={forecastResults.projectedFat90d}
            />

            <PriceForecastCard
              points={forecastResults.points}
              currentFatPrice={forecastResults.currentFatPrice}
              currentLeanPrice={forecastResults.currentLeanPrice}
              projectedFat7d={forecastResults.projectedFat7d}
              projectedFat15d={forecastResults.projectedFat15d}
              projectedFat30d={forecastResults.projectedFat30d}
              projectedFat45d={forecastResults.projectedFat45d}
              projectedFat60d={forecastResults.projectedFat60d}
              projectedFat90d={forecastResults.projectedFat90d}
              projectedFat180d={forecastResults.projectedFat180d}
              projectedChangePercent={forecastResults.projectedChangePercent}
              regionName={currentRegionInfo.name}
              profileMode={profileMode}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              categorySpreadBrl={forecastResults.categorySpreadBrl}
              ensemble30d={forecastResults.ensemble30d}
              ensemble90d={forecastResults.ensemble90d}
              ensemblesByHorizon={forecastResults.ensemblesByHorizon}
              horizonAccuracies={horizonAccuracies}
            />
          </div>
        )}

        {/* Visão 3: Waze da Pecuária (Crowdsourcing Persistente + Anti-Fraude) */}
        {activeTab === 'waze' && (
          <CrowdsourceWaze
            currentRegion={selectedRegion}
            cepeaBasePrice={currentRegionInfo.currentFatCattlePrice}
            wazePayload={wazePayload}
            onWazePayloadUpdated={setWazePayload}
            profileMode={profileMode}
          />
        )}

        {/* Visão 4: Carteira da Fazenda & Botão de Hedge */}
        {activeTab === 'portfolio' && (
          <FarmPortfolioHedge
            currentFatPrice={forecastResults.currentFatPrice}
            projectedFat90d={forecastResults.projectedFat90d}
            regionName={currentRegionInfo.name}
          />
        )}

        {/* Visão 5: Auditoria Pública & Backtesting Walk-Forward (Sugestão 4) */}
        {activeTab === 'audit' && (
          <WalkForwardAuditPanel
            selectedRegion={selectedRegion}
            regionName={currentRegionInfo.name}
            selectedCategory={selectedCategory}
            profileMode={profileMode}
            officialData={officialData}
            feedlotScan={activeFeedlotScan}
            climateSnapshot={climateSnapshot}
          />
        )}

        {/* Visão 6: IA Explicável (XAI) */}
        {activeTab === 'xai' && (
          <ExplainableAI
            contributions={shapContributions}
            basePrice={forecastResults.currentFatPrice}
            projectedPrice={forecastResults.projectedFat90d}
            regionName={currentRegionInfo.name}
          />
        )}

        {/* Visão 6: Satélite & Confinamentos (YOLOv8) */}
        {activeTab === 'pasture' && (
          <div className="space-y-6">
            <PastureSatelliteNDVI
              onSelectRegion={(reg) => {
                setSelectedRegion(reg);
                setActiveTab('cockpit');
              }}
            />
            <ComputerVisionConfinements
              selectedRegion={selectedRegion}
              onFeedlotScanReady={handleFeedlotScanReady}
            />
          </div>
        )}

        {/* Visão 6B: Radar NLP Real 24/7 via GDELT + RSS Agro + Alertas Sanitários */}
        {activeTab === 'news' && (
          <NewsSentimentRadar
            payload={newsRadar}
            isLoading={isLoadingNews}
            error={newsError}
            onRefresh={() => loadNewsRadar(true)}
            profileMode={profileMode}
          />
        )}

        {/* Visão 7: Airflow DAG & Orquestração */}
        {activeTab === 'airflow' && (
          <AirflowDagViewer />
        )}

        {/* Visão 8: Voz WhatsApp Agro */}
        {activeTab === 'voice' && (
          <VoiceAssistantAgro
            currentFatPrice={forecastResults.currentFatPrice}
            projectedFat90d={forecastResults.projectedFat90d}
            replacementRatio={forecastResults.replacementRatio}
            regionName={currentRegionInfo.name}
          />
        )}

        {/* Visão 9: Arquitetura Técnica & DDL */}
        {activeTab === 'architecture' && (
          <TechnicalArchitectureView />
        )}

        {/* Visão 10: Jornada do Produtor (App Mobile) */}
        {activeTab === 'mobile' && (
          <MobileJourneyPreview />
        )}
      </main>

          {/* Footer Profissional */}
          <footer className="border-t border-stone-800 bg-stone-900/60 mt-12 py-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
              <div>
                <span className="font-semibold text-stone-400">BovAnalytics AI</span>
                <span className="mx-2">·</span>
                <span>Inteligência Preditiva Pecuária, Temporal Fusion Transformers & MLOps Agro</span>
              </div>
              <div className="flex items-center gap-4 text-stone-400">
                <span>Fontes: B3, CEPEA, IBGE, BACEN, ANP, CME, MLA Austrália, ACG Uruguai, NOAA ONI, NASA POWER, Sentinel-2</span>
                <span>·</span>
                <span className="font-mono text-stone-500">v3.0-ENTERPRISE</span>
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* Ação 3: Calculadora de Lote de Bolso (Vendo Hoje ou Daqui a 30 Dias?) */}
      <BatchSaleCalculatorModal
        isOpen={isBatchCalculatorOpen}
        onClose={() => setIsBatchCalculatorOpen(false)}
        selectedRegion={selectedRegion}
        regionName={currentRegionInfo.name}
        currentFatPrice={forecastResults.currentFatPrice}
        projectedFat30d={forecastResults.projectedFat30d}
        projectedFat60d={forecastResults.projectedFat60d}
        profileMode={profileMode}
      />

      {/* Modal Didático & Enciclopédia do Pecuarista */}
      <DidacticGuideModal
        isOpen={isDidacticModalOpen}
        onClose={() => setIsDidacticModalOpen(false)}
        selectedRegion={selectedRegion}
      />
    </div>
  );
}
