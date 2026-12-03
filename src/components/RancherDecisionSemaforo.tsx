import React, { useState, useEffect } from 'react';
import { RegionKey, UserProfileMode } from '../types/cattle';
import { DidacticTooltip } from './DidacticTooltip';
import { DIDACTIC_DICTIONARY } from '../data/didacticExplanations';
import { 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert, 
  TrendingUp, 
  TrendingDown, 
  Scale, 
  Volume2, 
  VolumeX, 
  ArrowRight, 
  Sparkles,
  Calculator,
  Users,
  ShieldCheck,
  Calendar,
  DollarSign
} from 'lucide-react';

interface RancherDecisionSemaforoProps {
  opportunitySignal: 'COMPRA FORTE DE REPOSIÇÃO' | 'RETENÇÃO ESTRATÉGICA' | 'VENDA PROGRAMADA' | 'MOMENTO DE TRAVA B3 (PUT)';
  opportunityRationale: string;
  currentFatPrice: number;
  currentLeanPrice: number;
  projectedFat30d: number;
  projectedFat90d: number;
  replacementRatio: number;
  slaughterScaleDays: number;
  selectedRegion: RegionKey;
  regionName: string;
  profileMode?: UserProfileMode;
  onNavigateTab: (tab: string) => void;
  onOpenBatchCalculator?: () => void;
}

export const RancherDecisionSemaforo: React.FC<RancherDecisionSemaforoProps> = ({
  opportunitySignal,
  opportunityRationale,
  currentFatPrice,
  currentLeanPrice,
  projectedFat30d,
  projectedFat90d,
  replacementRatio,
  slaughterScaleDays,
  selectedRegion,
  regionName,
  profileMode = 'rancher',
  onNavigateTab,
  onOpenBatchCalculator,
}) => {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Determina o status do Semáforo (Verde, Amarelo ou Vermelho)
  const getSemaforoStatus = () => {
    switch (opportunitySignal) {
      case 'RETENÇÃO ESTRATÉGICA':
        return {
          color: 'emerald',
          icon: '🟢',
          badgeText: 'SEGURAR O BOI NO PASTO',
          actionText: 'Segure os lotes de animais para ganho de peso. Os frigoríficos estão com currais curtos e a arroba tende a subir.',
          financialImpact: `Potencial de ganho de +R$ ${(projectedFat30d - currentFatPrice).toFixed(2)}/@ nos próximos 30 dias`,
          cattleCondition: selectedRegion === 'RS' 
            ? 'Azevém e aveia garantem ganho de peso > 1,2 kg/dia sem custo de confinamento.' 
            : 'Mantenha gado ganhando carcaça barata a pasto antes de entregar.',
          buyerPressure: `Escala de ${slaughterScaleDays.toFixed(1)} dias: Frigoríficos precisando de gado (Você no comando da negociação).`,
          walletAdvice: 'Não antecipe vendas agora. Deixe o boi atingir o peso nobre de carcaça.',
        };
      case 'COMPRA FORTE DE REPOSIÇÃO':
        return {
          color: 'emerald',
          icon: '🟢',
          badgeText: 'HORA DE COMPRAR BEZERROS',
          actionText: 'Relação de troca muito favorável. Seu boi gordo compra mais cabeças de reposição do que a média histórica.',
          financialImpact: `Relação de ${replacementRatio.toFixed(2)} bezerros por boi gordo de 18@ (Média histórica: 2,15)`,
          cattleCondition: selectedRegion === 'RS'
            ? 'Remates de terneiros britânicos (Angus/Hereford) com preços atrativos de outono/primavera.'
            : 'Preço da desmama Nelore estável; momento ideal para lotar a recria.',
          buyerPressure: `Arroba firme em R$ ${currentFatPrice.toFixed(2)} dá poder de compra ao pecuarista de engorda.`,
          walletAdvice: 'Aproveite a janela de compra de reposição antes do encarecimento estival.',
        };
      case 'VENDA PROGRAMADA':
        return {
          color: 'amber',
          icon: '🟡',
          badgeText: 'PROGRAMAR SAÍDA DE LOTES',
          actionText: 'Programe o embarque dos animais prontos. Os frigoríficos estão com escalas alongando e o mercado pode recuar.',
          financialImpact: `Trave a venda em R$ ${currentFatPrice.toFixed(2)}/@ antes de novas pressões de compra`,
          cattleCondition: 'Animais que já atingiram 18@ a 20@ não compensam custo extra de diária.',
          buyerPressure: `Escalas em ${slaughterScaleDays.toFixed(1)} dias úteis: Indústria confortável nos currais (pressão baixista).`,
          walletAdvice: 'Consulte frigoríficos concorrentes e feche lotes antes de aumentarem as exigências.',
        };
      case 'MOMENTO DE TRAVA B3 (PUT)':
        return {
          color: 'rose',
          icon: '🔴',
          badgeText: 'ALERTA DE PROTEÇÃO DE PREÇO',
          actionText: 'Risco sanitário ou geopolítico elevado. Proteja o piso do preço do seu rebanho via seguro de preço (Put na B3).',
          financialImpact: `Evite perdas caso a arroba caia abaixo de R$ ${currentFatPrice.toFixed(2)}/@`,
          cattleCondition: 'Custos de produção já incorridos; proteger o capital é prioridade máxima.',
          buyerPressure: 'Mercado físico sob incerteza de demanda internacional e embargos.',
          walletAdvice: 'Trave o seguro de preço (Put B3) para garantir que seu custo seja 100% coberto.',
        };
    }
  };

  const semaforo = getSemaforoStatus();

  // Função para narrar o áudio do semáforo
  const handlePlayAudio = () => {
    setAudioNotice(null);
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setAudioNotice('Síntese de voz não suportada neste navegador.');
      return;
    }

    if (isPlayingAudio) {
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
      return;
    }

    const cleanRegion = regionName.split('(')[0].trim();
    const textToSpeak = `Bom dia, produtor. Resumo da decisão para a praça ${cleanRegion}. 
    A recomendação principal de hoje é: ${semaforo.badgeText}. 
    A arroba do boi gordo está cotada em ${currentFatPrice.toFixed(2)} reais. 
    As escalas dos frigoríficos estão em ${slaughterScaleDays.toFixed(1)} dias. 
    ${semaforo.actionText} 
    ${semaforo.walletAdvice} 
    Bom trabalho na fazenda!`;

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = 'pt-BR';
    utterance.rate = 1.05;
    utterance.pitch = 1.0;

    utterance.onstart = () => setIsPlayingAudio(true);
    utterance.onend = () => setIsPlayingAudio(false);
    utterance.onerror = () => setIsPlayingAudio(false);

    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className={`rounded-2xl border-2 transition-all shadow-xl overflow-hidden ${
      semaforo.color === 'emerald'
        ? 'bg-gradient-to-br from-stone-900 via-stone-900 to-emerald-950/40 border-emerald-500/50 shadow-emerald-950/20'
        : semaforo.color === 'amber'
        ? 'bg-gradient-to-br from-stone-900 via-stone-900 to-amber-950/40 border-amber-500/50 shadow-amber-950/20'
        : 'bg-gradient-to-br from-stone-900 via-stone-900 to-rose-950/40 border-rose-500/50 shadow-rose-950/20'
    }`}>
      {/* Faixa Superior: Título da Decisão do Dia */}
      <div className="p-4 sm:p-5 border-b border-stone-800/80 bg-stone-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-stone-900 border border-stone-700 text-stone-200 text-xs font-mono font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>AO VIVO</span>
          </div>
          <span className="text-xs sm:text-sm font-bold text-stone-300 uppercase tracking-wider flex items-center gap-1.5 flex-wrap">
            <span>{profileMode === 'rancher' ? 'Semáforo da Porteira' : 'Diretriz de Decisão Operacional'} · Praça {selectedRegion}</span>
            <DidacticTooltip content={DIDACTIC_DICTIONARY.semaforoPorteira} />
          </span>
        </div>

        {/* Botão de Áudio WhatsApp / Narrador */}
        <div className="flex flex-col items-start sm:items-end gap-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={handlePlayAudio}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
              isPlayingAudio
                ? 'bg-amber-500 text-stone-950 border-amber-400 animate-pulse'
                : 'bg-stone-900 hover:bg-stone-800 text-amber-300 border-amber-500/40 hover:border-amber-400'
            }`}
            title="Ouvir orientação falada do dia"
          >
            {isPlayingAudio ? (
              <>
                <VolumeX className="w-4 h-4 text-stone-950" />
                <span>Pausar Áudio</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-amber-400" />
                <span>Ouvir Resumo do Dia (30s)</span>
              </>
            )}
          </button>
          {audioNotice && (
            <span className="text-[10px] text-amber-300">{audioNotice}</span>
          )}
        </div>
      </div>

      {/* Corpo Central: A Grande Recomendação em Destaque */}
      <div className="p-5 sm:p-7 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-2xl sm:text-3xl">{semaforo.icon}</span>
              <span className={`text-base sm:text-xl font-extrabold px-3 py-1 rounded-lg border tracking-tight ${
                semaforo.color === 'emerald'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : semaforo.color === 'amber'
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
              }`}>
                {semaforo.badgeText}
              </span>
              <span className="text-xs text-stone-400 font-medium">
                (Baseado nas cotações e escalas de {selectedRegion})
              </span>
            </div>

            <h3 className="text-lg sm:text-2xl font-bold text-white leading-snug">
              {semaforo.actionText}
            </h3>

            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-3xl">
              {opportunityRationale}
            </p>
          </div>

          {/* Destaque Financeiro Rápido */}
          <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-4 min-w-[240px] shrink-0 space-y-2">
            <div className="flex items-center justify-between gap-1.5 text-xs text-amber-400 font-semibold uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <DollarSign className="w-4 h-4" />
                <span>Impacto Estimado</span>
              </span>
              <DidacticTooltip content={DIDACTIC_DICTIONARY.impactoEstimadoSemaforo} />
            </div>
            <div className="text-base sm:text-lg font-bold text-white font-mono leading-tight">
              {semaforo.financialImpact}
            </div>
            <span className="text-[11px] text-stone-400 block">
              Boi Gordo Hoje: <strong className="text-stone-200">R$ {currentFatPrice.toFixed(2)}/@</strong>
            </span>
          </div>
        </div>

        {/* 3 Pilares Práticos da Porteira: Gado, Frigorífico e Bolso */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-2">
          {/* Pilar 1: Seu Gado */}
          <div className="bg-stone-950/60 border border-stone-800/80 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-stone-200">
              <span className="flex items-center gap-2">
                <span className="text-base">🐂</span>
                <span>1. Situação do Seu Gado</span>
              </span>
              <DidacticTooltip content={DIDACTIC_DICTIONARY.pilarSituacaoGado} />
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">
              {semaforo.cattleCondition}
            </p>
          </div>

          {/* Pilar 2: Os Frigoríficos */}
          <div className="bg-stone-950/60 border border-stone-800/80 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-stone-200">
              <span className="flex items-center gap-2">
                <span className="text-base">🏭</span>
                <span>2. Pressão dos Frigoríficos</span>
              </span>
              <DidacticTooltip content={DIDACTIC_DICTIONARY.escalaAbate} />
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">
              {semaforo.buyerPressure}
            </p>
          </div>

          {/* Pilar 3: Seu Bolso */}
          <div className="bg-stone-950/60 border border-stone-800/80 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-stone-200">
              <span className="flex items-center gap-2">
                <span className="text-base">💰</span>
                <span>3. O Que Fazer no Bolso</span>
              </span>
              <DidacticTooltip content={DIDACTIC_DICTIONARY.pilarBolsoDecisao} />
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">
              {semaforo.walletAdvice}
            </p>
          </div>
        </div>

        {/* Barra de Ações Imediatas do Produtor */}
        <div className="pt-2 border-t border-stone-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-stone-400 font-medium">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span>O que você deseja fazer com essa recomendação?</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {onOpenBatchCalculator && (
              <button
                type="button"
                onClick={onOpenBatchCalculator}
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>Simular Meu Lote (Vendo Hoje ou Espero?)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigateTab('waze')}
              className="px-3 py-2 bg-stone-900 hover:bg-stone-800 text-stone-200 border border-stone-700 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-amber-400" />
              <span>Ver Negócios Fechados no {selectedRegion}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('portfolio')}
              className="px-3 py-2 bg-stone-900 hover:bg-stone-800 text-stone-200 border border-stone-700 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Simular Seguro de Preço (Hedge B3)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
