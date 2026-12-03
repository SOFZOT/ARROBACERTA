import React, { useState, useEffect } from 'react';
import {
  CrowdsourceDeal,
  RegionKey,
  WazeDealsPayload,
  UserProfileMode,
} from '../types/cattle';
import { REGIONS } from '../data/mockHistoricalData';
import { submitWazeDeal, deleteWazeDeal } from '../services/wazeService';
import {
  Users,
  ShieldCheck,
  ShieldAlert,
  PlusCircle,
  Clock,
  Trash2,
  Database,
  CheckCircle2,
  AlertTriangle,
  Sliders,
} from 'lucide-react';

interface CrowdsourceWazeProps {
  currentRegion: RegionKey;
  cepeaBasePrice: number;
  wazePayload: WazeDealsPayload | null;
  onWazePayloadUpdated: (payload: WazeDealsPayload) => void;
  profileMode?: UserProfileMode;
}

export const CrowdsourceWaze: React.FC<CrowdsourceWazeProps> = ({
  currentRegion,
  cepeaBasePrice,
  wazePayload,
  onWazePayloadUpdated,
  profileMode = 'rancher',
}) => {
  const [showModal, setShowModal] = useState<boolean>(false);
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [showFlaggedOutliers, setShowFlaggedOutliers] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'verified' | 'outlier' | 'error';
    message: string;
  } | null>(null);

  const REGION_DEFAULT_CITY: Record<RegionKey, string> = {
    SP: 'Barretos',
    MT: 'Rondonópolis',
    MS: 'Dourados',
    GO: 'Rio Verde',
    MG: 'Uberaba',
    PA: 'Redenção',
    RO: 'Ji-Paraná',
    RS: 'Santa Maria',
    TO: 'Araguaína',
    BA: 'Barreiras',
    AC: 'Rio Branco',
    RR: 'Boa Vista',
    AM: 'Boca do Acre',
    MA: 'Imperatriz',
  };

  // Form state sincronizado com a praça selecionada
  const activeRegionPrice = REGIONS[currentRegion]?.currentFatCattlePrice ?? 326.5;
  const [formCity, setFormCity] = useState(REGION_DEFAULT_CITY[currentRegion] || 'Barretos');
  const [formRegion, setFormRegion] = useState<RegionKey>(currentRegion);
  const [formType, setFormType] = useState<CrowdsourceDeal['animalType']>('Boi Gordo');
  const [formPrice, setFormPrice] = useState<number>(activeRegionPrice);
  const [formQty, setFormQty] = useState<number>(120);
  const [formTerm, setFormTerm] = useState<number>(30);
  const [formBuyer, setFormBuyer] =
    useState<CrowdsourceDeal['buyerType']>('Frigorífico Exportador');

  const getRefPrice = (reg: RegionKey, type: CrowdsourceDeal['animalType']) => {
    const r = REGIONS[reg] || REGIONS.SP;
    if (type === 'Bezerro / Boi Magro') return r.currentLeanCattlePrice;
    if (type === 'Vaca Gorda') return Number((r.currentFatCattlePrice * 0.905).toFixed(2));
    if (type === 'Novilha') return Number((r.currentFatCattlePrice * 0.96).toFixed(2));
    return r.currentFatCattlePrice;
  };

  useEffect(() => {
    setFormRegion(currentRegion);
    setFormCity(REGION_DEFAULT_CITY[currentRegion] || 'Barretos');
    setFormPrice(getRefPrice(currentRegion, formType));
  }, [currentRegion]);

  useEffect(() => {
    if (!showModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowModal(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showModal]);

  const deals = wazePayload?.deals || [];
  const regionalCal = wazePayload?.regionalCalibrations?.[currentRegion];

  const handleAddDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFeedbackBanner(null);

    try {
      const { deal, payload } = await submitWazeDeal({
        city: formCity,
        region: formRegion,
        animalType: formType,
        pricePerArrobaOrHead: formPrice,
        quantityHead: formQty,
        paymentTermDays: formTerm,
        buyerType: formBuyer,
      });

      onWazePayloadUpdated(payload);
      setShowModal(false);

      if (deal.moderationStatus === 'flagged_outlier') {
        setFeedbackBanner({
          type: 'outlier',
          message: `Filtro Anti-Fraude ativado: negócio de R$ ${deal.pricePerArrobaOrHead.toFixed(
            2
          )} em ${deal.city} (${deal.region}) foi isolado em quarentena estatística (${
            deal.moderationReason || 'desvio extremo'
          }) e não distorcerá as previsões.`,
        });
      } else {
        setFeedbackBanner({
          type: 'verified',
          message: `Negócio verificado e salvo em disco! Score de Confiança ${deal.trustScore}/100. O pulso do balcão em ${deal.region} já recalibrou as previsões de curto prazo (30d/60d).`,
        });
      }
    } catch (err: any) {
      setFeedbackBanner({
        type: 'error',
        message: err?.message || 'Não foi possível salvar o negócio no servidor.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteDeal = async (id: string) => {
    try {
      const updated = await deleteWazeDeal(id);
      onWazePayloadUpdated(updated);
    } catch (err: any) {
      setFeedbackBanner({
        type: 'error',
        message: err?.message || 'Erro ao excluir negócio.',
      });
    }
  };

  // Média verificada do balcão (exclui outliers sinalizados pelo filtro anti-fraude)
  const validFatDeals = deals.filter(
    (d) => d.animalType === 'Boi Gordo' && d.moderationStatus !== 'flagged_outlier'
  );
  const regionWeightedAvg =
    regionalCal && regionalCal.validDealsCount > 0
      ? regionalCal.weightedAvgFatPrice
      : validFatDeals.length > 0
      ? validFatDeals.reduce((acc, c) => acc + c.pricePerArrobaOrHead, 0) / validFatDeals.length
      : cepeaBasePrice;

  const spreadVsCepea =
    regionalCal && regionalCal.validDealsCount > 0
      ? regionalCal.spreadVsBaseBrl
      : regionWeightedAvg - cepeaBasePrice;

  const filteredDeals = deals.filter((d) => {
    if (!showFlaggedOutliers && d.moderationStatus === 'flagged_outlier') return false;
    if (selectedFilter === 'all') return true;
    return d.region === selectedFilter || d.animalType === selectedFilter;
  });

  return (
    <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 sm:p-6 shadow-sm space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-400">
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            <span>PERSISTÊNCIA REAL EM SERVIDOR · FILTRO ANTI-FRAUDE IQR/Z-SCORE</span>
            <span>·</span>
            <span className="text-amber-400">WAZE DA PECUÁRIA</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
            {profileMode === 'rancher'
              ? `Negócios de Balcão Verificados (${currentRegion}) & Proteção Contra Boatos`
              : 'Rede Colaborativa Persistente com Filtro Anti-Fraude & Calibração 30d'}
          </h2>
          <p className="text-xs text-stone-400 mt-1 max-w-2xl">
            Os negócios reportados são gravados em banco persistente no servidor, auditados por um filtro estatístico de Z-Score/IQR contra manipulação de preços e alimentam automaticamente a calibração de curto prazo do Ensemble.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold rounded-xl text-xs transition-colors shadow-sm self-start lg:self-auto cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Reportar Meu Negócio Fechado</span>
        </button>
      </div>

      {/* Feedback após submissão */}
      {feedbackBanner && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
            feedbackBanner.type === 'verified'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
              : feedbackBanner.type === 'outlier'
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
          }`}
        >
          {feedbackBanner.type === 'verified' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          )}
          <span>{feedbackBanner.message}</span>
        </div>
      )}

      {/* KPIs do Waze + Calibração de Curto Prazo + Anti-Fraude */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pb-5 border-b border-stone-800">
        <div className="bg-stone-950/70 border border-stone-800 p-4 rounded-xl">
          <span className="text-[11px] text-stone-400 font-medium">
            Média Ponderada Verificada ({currentRegion})
          </span>
          <div className="text-2xl font-bold font-mono text-white mt-0.5 tabular-nums">
            R$ {regionWeightedAvg.toFixed(2)}/@
          </div>
          <span className="text-[11px] text-stone-500">
            {regionalCal?.validDealsCount ?? validFatDeals.length} lotes válidos (
            {regionalCal?.totalVerifiedHeads ?? 0} cab.)
          </span>
        </div>

        <div className="bg-stone-950/70 border border-stone-800 p-4 rounded-xl">
          <span className="text-[11px] text-stone-400 font-medium">
            Spread Real vs Referência {currentRegion}
          </span>
          <div
            className={`text-2xl font-bold font-mono mt-0.5 tabular-nums ${
              spreadVsCepea >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {spreadVsCepea >= 0
              ? `+R$ ${spreadVsCepea.toFixed(2)}`
              : `-R$ ${Math.abs(spreadVsCepea).toFixed(2)}`}
            /@
          </div>
          <span className="text-[11px] text-stone-400">
            {spreadVsCepea >= 0
              ? 'Balcão pagando ágio sobre referência'
              : 'Deságio no balcão frente à referência'}
          </span>
        </div>

        <div className="border border-amber-500/30 bg-amber-500/5 p-4 rounded-xl">
          <span className="text-[11px] font-semibold text-amber-300 flex items-center gap-1">
            <Sliders className="w-3.5 h-3.5" />
            <span>Calibração Enviada ao Modelo 30d</span>
          </span>
          <div
            className={`text-2xl font-bold font-mono mt-0.5 tabular-nums ${
              (regionalCal?.shortTermCalibrationBrl ?? 0) >= 0
                ? 'text-emerald-400'
                : 'text-rose-400'
            }`}
          >
            {(regionalCal?.shortTermCalibrationBrl ?? 0) >= 0 ? '+' : '-'}R${' '}
            {Math.abs(regionalCal?.shortTermCalibrationBrl ?? 0).toFixed(2)}/@
          </div>
          <span className="text-[11px] text-stone-400">
            Confiança estatística: {regionalCal?.confidencePct ?? 82}%
          </span>
        </div>

        <div className="bg-stone-950/70 border border-stone-800 p-4 rounded-xl">
          <span className="text-[11px] text-stone-400 font-medium flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
            <span>Auditoria Filtro Anti-Fraude</span>
          </span>
          <div className="text-2xl font-bold font-mono text-stone-100 mt-0.5 tabular-nums">
            {wazePayload?.stats.validDeals ?? deals.length} OK
            <span className="text-xs text-amber-400 font-semibold ml-2">
              / {wazePayload?.stats.flaggedOutliers ?? 0} Outliers
            </span>
          </div>
          <span className="text-[11px] text-stone-500">
            Bloqueia desvios &gt; ±7,8% ou |Z| &gt; 2,4σ
          </span>
        </div>
      </div>

      {/* Filtros e Lista de Negócios */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <span className="text-xs font-bold text-stone-300 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-amber-400" />
            Feed Persistente de Negociações Auditadas:
          </span>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {['all', 'RS', 'SP', 'MG', 'GO', 'MS', 'BA', 'TO', 'MA', 'MT', 'PA', 'RO', 'AM', 'AC', 'RR', 'Bezerro / Boi Magro'].map((f) => (
              <button
                key={f}
                onClick={() => setSelectedFilter(f)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
                  selectedFilter === f
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'bg-stone-950 text-stone-400 border border-stone-800 hover:text-stone-200'
                }`}
              >
                {f === 'all' ? 'Todos' : f}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setShowFlaggedOutliers(!showFlaggedOutliers)}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-all cursor-pointer ${
                showFlaggedOutliers
                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                  : 'bg-stone-950 text-stone-500 border-stone-800'
              }`}
            >
              {showFlaggedOutliers ? 'Mostrando Outliers' : 'Ocultando Outliers'}
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          {filteredDeals.map((deal) => {
            const isOutlier = deal.moderationStatus === 'flagged_outlier';
            return (
              <div
                key={deal.id}
                className={`border rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition-colors ${
                  isOutlier
                    ? 'bg-rose-950/20 border-rose-500/40'
                    : 'bg-stone-950/60 border-stone-800/80 hover:border-amber-500/30'
                }`}
              >
                <div className="flex items-start sm:items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center font-bold text-xs shrink-0 ${
                      isOutlier
                        ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                        : 'bg-stone-900 border-stone-800 text-amber-400'
                    }`}
                  >
                    {deal.region}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-white text-sm">
                        {deal.city} ({deal.region})
                      </span>
                      <span className="text-[11px] text-stone-400 font-sans">· {deal.animalType}</span>
                      {isOutlier ? (
                        <span className="flex items-center gap-1 text-[10px] text-rose-300 bg-rose-500/15 px-1.5 py-0.5 rounded border border-rose-500/30 font-bold">
                          <ShieldAlert className="w-3 h-3" /> Outlier Bloqueado (Fora da Média)
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                          <ShieldCheck className="w-3 h-3" /> Verificado · Trust {deal.trustScore ?? 92}/100
                        </span>
                      )}
                      {deal.isUserSubmitted && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 font-semibold">
                          Salvo no Banco
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-stone-400 mt-0.5">
                      Lote: <strong>{deal.quantityHead} cab.</strong> · Prazo:{' '}
                      <strong>
                        {deal.paymentTermDays === 0 ? 'À vista' : `${deal.paymentTermDays} dias`}
                      </strong>{' '}
                      · Comprador: {deal.buyerType}
                    </div>
                    {deal.moderationReason && (
                      <div
                        className={`text-[10px] mt-1 ${
                          isOutlier ? 'text-rose-300 font-semibold' : 'text-stone-500'
                        }`}
                      >
                        {deal.moderationReason}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 border-stone-800/80 pt-2 sm:pt-0 shrink-0">
                  <div className="text-left sm:text-right">
                    <span
                      className={`font-mono text-base font-bold block tabular-nums ${
                        isOutlier ? 'text-rose-300 line-through' : 'text-amber-300'
                      }`}
                    >
                      {deal.animalType === 'Bezerro / Boi Magro'
                        ? `R$ ${deal.pricePerArrobaOrHead.toFixed(0)}/cab`
                        : `R$ ${deal.pricePerArrobaOrHead.toFixed(2)}/@`}
                    </span>
                    <span className="text-[10px] text-stone-500 flex items-center gap-1 sm:justify-end">
                      <Clock className="w-3 h-3" /> {deal.timestamp}
                    </span>
                  </div>

                  {deal.isUserSubmitted && (
                    <button
                      type="button"
                      onClick={() => handleDeleteDeal(deal.id)}
                      title="Remover negócio"
                      className="p-1.5 rounded-lg bg-stone-900 hover:bg-rose-500/20 text-stone-400 hover:text-rose-300 border border-stone-800 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal para Reportar Negócio */}
      {showModal && (
        <div
          onClick={() => setShowModal(false)}
          className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-stone-900 border border-stone-800 rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Reportar Negócio Anônimo</h3>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-stone-400 hover:text-white text-xs font-semibold cursor-pointer"
              >
                ✕ Fechar
              </button>
            </div>

            <form onSubmit={handleAddDeal} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-400 block mb-1 font-medium">Município:</label>
                  <input
                    type="text"
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    required
                    className="w-full bg-stone-950 border border-stone-800 rounded-lg p-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-stone-400 block mb-1 font-medium">Estado / Praça:</label>
                  <select
                    value={formRegion}
                    onChange={(e) => {
                      const nextReg = e.target.value as RegionKey;
                      setFormRegion(nextReg);
                      setFormCity(REGION_DEFAULT_CITY[nextReg] || 'Barretos');
                      setFormPrice(getRefPrice(nextReg, formType));
                    }}
                    className="w-full bg-stone-950 border border-stone-800 rounded-lg p-2 text-white"
                  >
                    {Object.values(REGIONS).map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.id} - {r.state}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-400 block mb-1 font-medium">Categoria do Gado:</label>
                  <select
                    value={formType}
                    onChange={(e) => {
                      const nextType = e.target.value as CrowdsourceDeal['animalType'];
                      setFormType(nextType);
                      setFormPrice(getRefPrice(formRegion, nextType));
                    }}
                    className="w-full bg-stone-950 border border-stone-800 rounded-lg p-2 text-white"
                  >
                    <option value="Boi Gordo">Boi Gordo</option>
                    <option value="Vaca Gorda">Vaca Gorda</option>
                    <option value="Novilha">Novilha</option>
                    <option value="Bezerro / Boi Magro">Bezerro / Boi Magro</option>
                  </select>
                </div>
                <div>
                  <label className="text-stone-400 block mb-1 font-medium">
                    Preço {formType === 'Bezerro / Boi Magro' ? '(R$/cab)' : '(R$/@)'}:
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="0.5"
                    value={formPrice}
                    onChange={(e) => setFormPrice(Math.max(1, parseFloat(e.target.value) || 0))}
                    required
                    className="w-full bg-stone-950 border border-stone-800 rounded-lg p-2 text-white font-mono font-bold text-amber-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-400 block mb-1 font-medium">Quantidade (Cabeças):</label>
                  <input
                    type="number"
                    min={1}
                    value={formQty}
                    onChange={(e) => setFormQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    required
                    className="w-full bg-stone-950 border border-stone-800 rounded-lg p-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-stone-400 block mb-1 font-medium">Prazo de Pagamento:</label>
                  <select
                    value={formTerm}
                    onChange={(e) => setFormTerm(parseInt(e.target.value, 10))}
                    className="w-full bg-stone-950 border border-stone-800 rounded-lg p-2 text-white"
                  >
                    <option value={0}>À vista (Dinheiro na conta)</option>
                    <option value={15}>15 dias</option>
                    <option value={30}>30 dias (Padrão Frigorífico)</option>
                    <option value={45}>45 dias</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-stone-400 block mb-1 font-medium">Tipo de Comprador:</label>
                <select
                  value={formBuyer}
                  onChange={(e) => setFormBuyer(e.target.value as CrowdsourceDeal['buyerType'])}
                  className="w-full bg-stone-950 border border-stone-800 rounded-lg p-2 text-white"
                >
                  <option value="Frigorífico Exportador">Frigorífico Exportador (China/EUA)</option>
                  <option value="Frigorífico Regional">Frigorífico Regional / Mercado Interno</option>
                  <option value="Invernista / Confinador">Invernista / Confinador (Reposição)</option>
                  <option value="Leilão Rural">Leilão Rural / Terceiros</option>
                </select>
              </div>

              <div className="p-3 bg-stone-950 rounded-lg border border-stone-800 text-[11px] text-stone-400">
                Auditoria automática: preços com desvio extremo (&gt; ±7,8% ou |Z| &gt; 2,4σ frente à praça) são isolados em quarentena anti-fraude para proteger a calibração do modelo.
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-lg font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-stone-950 rounded-lg font-bold cursor-pointer"
                >
                  {isSubmitting ? 'Auditando e Salvando...' : 'Confirmar e Calibrar Modelo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
