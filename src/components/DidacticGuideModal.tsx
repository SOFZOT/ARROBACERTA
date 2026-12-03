import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  X, 
  Lightbulb, 
  Target, 
  HelpCircle, 
  Sparkles, 
  TrendingUp, 
  Scale, 
  Calendar, 
  Flame, 
  Snowflake,
  BrainCircuit,
  Search
} from 'lucide-react';
import { DIDACTIC_DICTIONARY } from '../data/didacticExplanations';

interface DidacticGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedRegion: string;
}

const DIDACTIC_CATEGORY_MAP: Record<keyof typeof DIDACTIC_DICTIONARY, 'market' | 'management' | 'tech'> = {
  boiGordo: 'market',
  bezerro: 'market',
  relacaoTroca: 'market',
  escalaAbate: 'market',
  categoriaAnimalLote: 'market',
  dadosOficiaisPipeline: 'market',
  ptaxCambio: 'market',
  ibgeAbateCarcaca: 'market',
  comexBalancaCarne: 'market',
  b3CurvaOpenInterest: 'market',
  competitividadeGlobalUsd: 'market',
  macroDemandaBcb: 'market',
  retencaoNovilhasIbge: 'market',
  pesoCarcacaIbge: 'market',
  proteinasSubstitutasIpca: 'market',
  comexImportacaoMercosul: 'market',
  forcaBarganhaProdutor: 'market',
  barganhaAgio: 'management',
  barganhaPrazoFrete: 'management',
  barganhaEmbarque: 'management',
  comparativoPracasEscala: 'market',
  wazePecuariaCard: 'market',
  radarNlpCard: 'market',
  horizonte7d: 'management',
  horizonte15d: 'management',
  horizonte30d: 'management',
  horizonte45d: 'management',
  horizonte60d: 'management',
  horizonte90d: 'management',
  horizonte180d: 'management',
  recomendacaoEstrategica: 'management',
  semaforoPorteira: 'management',
  impactoEstimadoSemaforo: 'management',
  pilarSituacaoGado: 'management',
  pilarBolsoDecisao: 'management',
  cestaDietaCocho: 'management',
  hedgePutB3Card: 'management',
  diagnosticoZootecnico: 'management',
  margemConfinamento: 'management',
  breakEven: 'management',
  p10p50p90: 'tech',
  taxaAcuraciaHorizonte: 'tech',
  ensembleConsenso: 'tech',
  modeloTftCiclo: 'tech',
  modeloLgbmCurto: 'tech',
  modeloVarSazonal: 'tech',
  faixaConformalSegura: 'tech',
  indiceOniEnso: 'tech',
  vetorLiquidoEnsemble: 'tech',
  margemFrigorificoCarcaca: 'market',
  zScoreOrbitalClima: 'tech',
  girosConfinamentoSentinel: 'tech',
  parametroClimaticoLocal: 'tech',
  classificacaoRiscoClima: 'tech',
  ndviPastagemSatelite: 'tech',
  impactoClimaArroba: 'tech',
  simuladorClimatico: 'tech',
  driverShapCard: 'tech',
  auditoriaWalkForward: 'tech',
  metricaMape: 'tech',
  metricaRmse: 'tech',
  metricaDirecao: 'tech',
  climaPampaGeada: 'tech',
  climaCerradoSeca: 'tech',
  shapExplainability: 'tech',
};

export const DidacticGuideModal: React.FC<DidacticGuideModalProps> = ({
  isOpen,
  onClose,
  selectedRegion,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | 'market' | 'management' | 'tech'>('all');

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const entries = Object.entries(DIDACTIC_DICTIONARY).filter(([key, item]) => {
    const query = searchTerm.toLowerCase();
    const matchesSearch =
      item.title.toLowerCase().includes(query) ||
      item.concept.toLowerCase().includes(query) ||
      (item.ruleOfThumb && item.ruleOfThumb.toLowerCase().includes(query));

    if (!matchesSearch) return false;
    if (activeCategory === 'all') return true;
    return DIDACTIC_CATEGORY_MAP[key as keyof typeof DIDACTIC_DICTIONARY] === activeCategory;
  });

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div
        className="bg-stone-900 border border-stone-800 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="p-5 sm:p-6 border-b border-stone-800 bg-stone-950 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
                  EDUCAÇÃO & APOIO À DECISÃO
                </span>
                <span className="text-stone-500">·</span>
                <span className="text-xs text-stone-400">Praça Atual: <strong>{selectedRegion}</strong></span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">
                Guia Prático do Pecuarista: Indicadores & Tomada de Decisão
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-stone-400 hover:text-white p-2 rounded-lg hover:bg-stone-800 transition-colors"
            aria-label="Fechar guia"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra de Filtro e Busca */}
        <div className="p-4 border-b border-stone-800 bg-stone-900/60 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar conceito (ex: Break-even, Escala, Relação de Troca, P10, Geada)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-stone-950 border border-stone-800 rounded-lg text-xs text-stone-200 placeholder-stone-500 focus:outline-none focus:border-amber-500/60"
            />
          </div>

          <div className="flex items-center gap-1.5 self-start sm:self-auto overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setActiveCategory('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeCategory === 'all'
                  ? 'bg-amber-500 text-stone-950 font-bold'
                  : 'text-stone-400 hover:text-stone-200 bg-stone-950 border border-stone-800'
              }`}
            >
              Todos ({Object.keys(DIDACTIC_DICTIONARY).length})
            </button>
            <button
              onClick={() => setActiveCategory('market')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeCategory === 'market'
                  ? 'bg-amber-500 text-stone-950 font-bold'
                  : 'text-stone-400 hover:text-stone-200 bg-stone-950 border border-stone-800'
              }`}
            >
              Mercado Físico
            </button>
            <button
              onClick={() => setActiveCategory('management')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeCategory === 'management'
                  ? 'bg-amber-500 text-stone-950 font-bold'
                  : 'text-stone-400 hover:text-stone-200 bg-stone-950 border border-stone-800'
              }`}
            >
              Gestão & Confinamento
            </button>
            <button
              onClick={() => setActiveCategory('tech')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeCategory === 'tech'
                  ? 'bg-amber-500 text-stone-950 font-bold'
                  : 'text-stone-400 hover:text-stone-200 bg-stone-950 border border-stone-800'
              }`}
            >
              IA & Clima
            </button>
          </div>
        </div>

        {/* Lista de Conceitos Didáticos com Layout Educativo */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {entries.length === 0 ? (
            <div className="text-center py-12 text-stone-500 text-xs">
              Nenhum conceito encontrado para "{searchTerm}". Tente buscar por outros termos como "escala", "troca" ou "break-even".
            </div>
          ) : (
            entries.map(([key, item]) => (
              <div 
                key={key}
                className="bg-stone-950/80 border border-stone-800/90 rounded-xl p-4 sm:p-5 hover:border-amber-500/40 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-stone-800">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-base">
                      {item.title}
                    </span>
                    {item.badge && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-medium">
                        {item.badge}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-3 space-y-3 text-xs leading-relaxed">
                  {/* Conceito */}
                  <div>
                    <span className="text-[11px] font-bold text-stone-300 flex items-center gap-1.5">
                      <span>📘</span> O Que Significa:
                    </span>
                    <p className="text-stone-300 mt-1 pl-3.5 border-l-2 border-stone-700">
                      {item.concept}
                    </p>
                  </div>

                  {/* Regra de Bolso */}
                  {item.ruleOfThumb && (
                    <div className="bg-amber-500/10 p-3 rounded-lg border border-amber-500/25">
                      <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                        <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0" /> Regra de Bolso do Pecuarista:
                      </span>
                      <p className="text-amber-100/90 mt-1 whitespace-pre-line text-xs font-mono">
                        {item.ruleOfThumb}
                      </p>
                    </div>
                  )}

                  {/* Decisão Prática */}
                  {item.practicalDecision && (
                    <div className="bg-emerald-500/10 p-3 rounded-lg border border-emerald-500/25">
                      <span className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
                        <Target className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> Como Tomar Decisão:
                      </span>
                      <p className="text-emerald-100/90 mt-1 text-xs">
                        {item.practicalDecision}
                      </p>
                    </div>
                  )}

                  {/* Exemplo Didático */}
                  {item.example && (
                    <div className="text-[11px] text-stone-400 bg-stone-900/90 p-2.5 rounded border border-stone-800">
                      <strong className="text-stone-300">💡 Simulação Prática:</strong> {item.example}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Rodapé Informativo */}
        <div className="p-4 bg-stone-950 border-t border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-400">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Passe o mouse ou toque nos ícones <HelpCircle className="w-3.5 h-3.5 inline text-amber-400" /> nas telas de previsão para ver as dicas instantâneas.</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 font-semibold rounded-lg transition-colors text-xs"
          >
            Entendido, Voltar às Previsões
          </button>
        </div>
      </div>
    </div>
  );
};
