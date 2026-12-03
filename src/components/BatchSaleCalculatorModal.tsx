import React, { useState, useMemo, useEffect } from 'react';
import { RegionKey, UserProfileMode } from '../types/cattle';
import { copyTextSafely } from '../utils/clipboard';
import { 
  Calculator, 
  DollarSign, 
  Calendar, 
  TrendingUp, 
  TrendingDown, 
  Scale, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Copy, 
  Check, 
  Sparkles, 
  X, 
  RotateCcw,
  HelpCircle
} from 'lucide-react';

interface BatchSaleCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedRegion: RegionKey;
  regionName: string;
  currentFatPrice: number;
  projectedFat30d: number;
  projectedFat60d: number;
  profileMode?: UserProfileMode;
}

interface FeedingSystemPreset {
  id: string;
  name: string;
  icon: string;
  dailyCost: number; // R$/cab/dia
  gmd: number; // kg/dia
  description: string;
}

const FEEDING_PRESETS: FeedingSystemPreset[] = [
  {
    id: 'pasto_aguas',
    name: 'Pasto das Águas (Sal Mineral)',
    icon: '🌿',
    dailyCost: 3.50,
    gmd: 0.65,
    description: 'Baixo custo de desembolso diário, ganho moderado de peso a pasto verde.'
  },
  {
    id: 'pasto_proteinado',
    name: 'Pasto com Proteinado / Aditivado',
    icon: '🌾',
    dailyCost: 6.20,
    gmd: 0.85,
    description: 'Suplementação no pasto para manter carcaça e bom ritmo de ganho.'
  },
  {
    id: 'semiconfinamento',
    name: 'Semiconfinamento (Ração no Pasto)',
    icon: '🚜',
    dailyCost: 11.50,
    gmd: 1.15,
    description: 'Concentrado fornecido em cocho no pasto, acelerando a engorda.'
  },
  {
    id: 'confinamento',
    name: 'Confinamento Fechado (Silagem + Grão)',
    icon: '🏭',
    dailyCost: 16.80,
    gmd: 1.45,
    description: 'Alto ganho de carcaça e acabamento rápido, mas custo diário elevado.'
  },
  {
    id: 'pampa_rs',
    name: 'Bioma Pampa RS (Pastagem de Inverno)',
    icon: '🧉',
    dailyCost: 5.50,
    gmd: 0.90,
    description: 'Azevém e aveia preta com novilhos britânicos/cruzas no RS.'
  }
];

export const BatchSaleCalculatorModal: React.FC<BatchSaleCalculatorModalProps> = ({
  isOpen,
  onClose,
  selectedRegion,
  regionName,
  currentFatPrice,
  projectedFat30d,
  projectedFat60d,
  profileMode = 'rancher'
}) => {
  // Parâmetros do Lote
  const [headCount, setHeadCount] = useState<number>(100);
  const [currentWeightKg, setCurrentWeightKg] = useState<number>(495); // Peso vivo em kg
  const [carcassYieldPercent, setCarcassYieldPercent] = useState<number>(53); // Rendimento %
  const [selectedPresetId, setSelectedPresetId] = useState<string>('confinamento');
  
  // Customização da diária e GMD
  const [dailyCostPerHead, setDailyCostPerHead] = useState<number>(16.80);
  const [dailyWeightGainKg, setDailyWeightGainKg] = useState<number>(1.45);
  
  // Horizonte de espera
  const [holdDays, setHoldDays] = useState<number>(30);
  
  // Preço futuro simulado da arroba (sincronizado ao abrir modal ou trocar praça)
  const defaultFuturePrice = holdDays <= 30 ? projectedFat30d : projectedFat60d;
  const [simulatedFuturePrice, setSimulatedFuturePrice] = useState<number>(defaultFuturePrice);

  useEffect(() => {
    if (isOpen) {
      setSimulatedFuturePrice(holdDays <= 30 ? projectedFat30d : projectedFat60d);
    }
  }, [isOpen, selectedRegion, projectedFat30d, projectedFat60d]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Descontos operacionais (Frete estimado + Funrural ~ 2%)
  const [discountsPercent, setDiscountsPercent] = useState<number>(2.0);

  // Feedback de cópia do WhatsApp
  const [copied, setCopied] = useState<boolean>(false);

  // Atualiza preço futuro sugerido quando o horizonte muda
  const handleHoldDaysChange = (days: number) => {
    setHoldDays(days);
    const suggested = days <= 30 ? projectedFat30d : projectedFat60d;
    setSimulatedFuturePrice(suggested);
  };

  // Aplica preset de alimentação
  const handleApplyPreset = (preset: FeedingSystemPreset) => {
    setSelectedPresetId(preset.id);
    setDailyCostPerHead(preset.dailyCost);
    setDailyWeightGainKg(preset.gmd);
  };

  // CÁLCULOS MATEMÁTICOS DE RESULTADO
  const safeHeadCount = Math.max(1, headCount);
  const calculations = useMemo(() => {
    // 1. Cenário: Vender Hoje
    const arrobasPerHeadToday = (currentWeightKg * (carcassYieldPercent / 100)) / 15;
    const totalArrobasToday = arrobasPerHeadToday * safeHeadCount;
    const grossRevenueToday = totalArrobasToday * currentFatPrice;
    const discountsToday = grossRevenueToday * (discountsPercent / 100);
    const netRevenueToday = grossRevenueToday - discountsToday;

    // 2. Cenário: Segurar X Dias
    const totalWeightGainKg = dailyWeightGainKg * holdDays;
    const finalWeightKg = currentWeightKg + totalWeightGainKg;
    const arrobasPerHeadFuture = (finalWeightKg * (carcassYieldPercent / 100)) / 15;
    const totalArrobasFuture = arrobasPerHeadFuture * safeHeadCount;
    const grossRevenueFuture = totalArrobasFuture * simulatedFuturePrice;
    const discountsFuture = grossRevenueFuture * (discountsPercent / 100);
    
    // Custo total de alimentação/manutenção no período
    const totalFeedCost = safeHeadCount * dailyCostPerHead * holdDays;
    const feedCostPerHead = dailyCostPerHead * holdDays;

    const netRevenueFuture = grossRevenueFuture - discountsFuture - totalFeedCost;

    // 3. Comparativo
    const netProfitDifference = netRevenueFuture - netRevenueToday;
    const netProfitPerHead = netProfitDifference / safeHeadCount;
    const gainedArrobasPerHead = arrobasPerHeadFuture - arrobasPerHeadToday;
    const totalGainedArrobas = totalArrobasFuture - totalArrobasToday;

    // 4. Ponto de Equilíbrio (Break-Even): Preço da arroba necessário para empatar
    const discountFactor = Math.max(0.1, 1 - discountsPercent / 100);
    const breakEvenDenom = Math.max(0.01, totalArrobasFuture * discountFactor);
    const breakEvenFatPrice = (netRevenueToday + totalFeedCost) / breakEvenDenom;

    // 5. Veredito e Classificação
    let verdict: 'HOLD' | 'SELL_NOW' | 'TIE';
    if (netProfitDifference > 2000) {
      verdict = 'HOLD';
    } else if (netProfitDifference < -1000) {
      verdict = 'SELL_NOW';
    } else {
      verdict = 'TIE';
    }

    return {
      arrobasPerHeadToday,
      totalArrobasToday,
      grossRevenueToday,
      discountsToday,
      netRevenueToday,
      finalWeightKg,
      arrobasPerHeadFuture,
      totalArrobasFuture,
      grossRevenueFuture,
      discountsFuture,
      totalFeedCost,
      feedCostPerHead,
      netRevenueFuture,
      netProfitDifference,
      netProfitPerHead,
      gainedArrobasPerHead,
      totalGainedArrobas,
      breakEvenFatPrice,
      verdict
    };
  }, [
    safeHeadCount,
    currentWeightKg,
    carcassYieldPercent,
    currentFatPrice,
    discountsPercent,
    dailyWeightGainKg,
    holdDays,
    simulatedFuturePrice,
    dailyCostPerHead
  ]);

  if (!isOpen) return null;

  // Formatação de Moeda
  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  // Texto pronto para compartilhar no WhatsApp
  const generateWhatsAppSummary = () => {
    const verdictText = calculations.verdict === 'HOLD'
      ? '🟢 RECOMENDAÇÃO: VALE A PENA SEGURAR O LOTE'
      : calculations.verdict === 'SELL_NOW'
      ? '🔴 RECOMENDAÇÃO: MELHOR VENDER HOJE (COMIDA COME O LUCRO)'
      : '🟡 RECOMENDAÇÃO: EMPATE TÉCNICO (RISCO ELEVADO)';

    const diffSignal = calculations.netProfitDifference >= 0 ? '+' : '';

    return `*🐮 BOI GORDO PREDITIVO - SIMULAÇÃO DE LOTE*
📍 *Praça:* ${regionName} (${selectedRegion})
📊 *Lote:* ${safeHeadCount} cabeças | Peso Atual: ${currentWeightKg} kg (~${calculations.arrobasPerHeadToday.toFixed(1)} @)
⏱ *Prazo Avaliado:* ${holdDays} dias de espera

---
*CENÁRIO 1: VENDER HOJE*
• Cotação Hoje: R$ ${currentFatPrice.toFixed(2)}/@
• Faturamento Líquido Hoje: *${formatMoney(calculations.netRevenueToday)}*

*CENÁRIO 2: SEGURAR ${holdDays} DIAS*
• Ganho Estimado: +${(dailyWeightGainKg * holdDays).toFixed(1)} kg/cab (+${calculations.gainedArrobasPerHead.toFixed(2)} @)
• Custo de Comida/Diária: ${formatMoney(calculations.totalFeedCost)} (${formatMoney(calculations.feedCostPerHead)}/cab)
• Projeção IA Futura: R$ ${simulatedFuturePrice.toFixed(2)}/@
• Faturamento Líquido Futuro: *${formatMoney(calculations.netRevenueFuture)}*

---
*🎯 RESULTADO NO BOLSO:*
${verdictText}
💰 *Diferença Líquida:* ${diffSignal}${formatMoney(calculations.netProfitDifference)} (${diffSignal}${formatMoney(calculations.netProfitPerHead)}/cabeça)
⚖️ *Preço de Empate (Break-even):* R$ ${calculations.breakEvenFatPrice.toFixed(2)}/@

_Gerado pelo App BovAnalytics_`;
  };

  const handleCopyWhatsApp = async () => {
    const text = generateWhatsAppSummary();
    const ok = await copyTextSafely(text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-stone-900 border border-stone-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
      >
        
        {/* Top Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-stone-950 via-stone-900 to-amber-950/40 border-b border-stone-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center text-xl shadow-inner">
              <Calculator className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white">
                  Calculadora de Lote de Bolso
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {selectedRegion} - R$ {currentFatPrice.toFixed(2)}/@
                </span>
              </div>
              <p className="text-xs text-stone-400">
                "Vendo hoje pelo preço atual ou seguro {holdDays} dias na ração/pasto?"
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyWhatsApp}
              className="px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Copiar relatório formatado para colar no WhatsApp"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copied ? 'Copiado!' : 'Compartilhar WhatsApp'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Corpo Rolável */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6">

          {/* PLACAR COMPARATIVO PRINCIPAL: VENDER HOJE vs SEGURAR */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* CARD 1: Vender Hoje */}
            <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-4 sm:p-5 relative flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
                      Cenário A
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-stone-800 text-stone-300">
                      Vender Hoje
                    </span>
                  </div>
                  <span className="text-xs font-mono font-bold text-amber-400">
                    R$ {currentFatPrice.toFixed(2)}/@
                  </span>
                </div>

                <div className="space-y-1.5 py-1 text-xs text-stone-300">
                  <div className="flex justify-between">
                    <span className="text-stone-400">Peso médio:</span>
                    <span className="font-semibold">{currentWeightKg} kg ({calculations.arrobasPerHeadToday.toFixed(2)} @/cab)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">Volume total:</span>
                    <span className="font-semibold font-mono">{calculations.totalArrobasToday.toFixed(1)} @ ({safeHeadCount} bois)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">Faturamento Bruto:</span>
                    <span className="font-semibold font-mono text-stone-200">{formatMoney(calculations.grossRevenueToday)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">Frete + Funrural ({discountsPercent}%):</span>
                    <span className="text-rose-400/90 font-mono">- {formatMoney(calculations.discountsToday)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">Custo com diária extra:</span>
                    <span className="text-emerald-400 font-semibold font-mono">R$ 0,00 (0 dias)</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-3 border-t border-stone-800/80">
                <span className="text-[11px] text-stone-400 block font-medium">Líquido Hoje no Bolso</span>
                <div className="text-xl sm:text-2xl font-extrabold text-white font-mono">
                  {formatMoney(calculations.netRevenueToday)}
                </div>
                <span className="text-[11px] text-stone-500 font-mono">
                  {formatMoney(calculations.netRevenueToday / safeHeadCount)} por cabeça
                </span>
              </div>
            </div>

            {/* CARD 2: Segurar X Dias */}
            <div className={`border rounded-xl p-4 sm:p-5 relative flex flex-col justify-between transition-all ${
              calculations.verdict === 'HOLD'
                ? 'bg-gradient-to-b from-emerald-950/20 to-stone-950/90 border-emerald-500/40 shadow-lg shadow-emerald-950/20'
                : calculations.verdict === 'SELL_NOW'
                ? 'bg-gradient-to-b from-rose-950/20 to-stone-950/90 border-rose-500/40'
                : 'bg-gradient-to-b from-amber-950/20 to-stone-950/90 border-amber-500/40'
            }`}>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
                      Cenário B
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      calculations.verdict === 'HOLD'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : calculations.verdict === 'SELL_NOW'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}>
                      Segurar {holdDays} Dias
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono font-bold text-amber-300">
                      R$ {simulatedFuturePrice.toFixed(2)}/@
                    </span>
                    <span className="text-[10px] text-stone-400 block">
                      ({simulatedFuturePrice >= currentFatPrice ? '+' : ''}{(simulatedFuturePrice - currentFatPrice).toFixed(2)}/@ vs hoje)
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 py-1 text-xs text-stone-300">
                  <div className="flex justify-between">
                    <span className="text-stone-400">Peso final previsto:</span>
                    <span className="font-semibold text-emerald-300">
                      {calculations.finalWeightKg.toFixed(0)} kg (+{(dailyWeightGainKg * holdDays).toFixed(1)} kg)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">Volume futuro:</span>
                    <span className="font-semibold font-mono text-emerald-300">
                      {calculations.totalArrobasFuture.toFixed(1)} @ (+{calculations.totalGainedArrobas.toFixed(1)} @)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">Faturamento Bruto:</span>
                    <span className="font-semibold font-mono text-stone-200">{formatMoney(calculations.grossRevenueFuture)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">Custo Total de Comida/Diária:</span>
                    <span className="text-rose-400 font-mono font-semibold">- {formatMoney(calculations.totalFeedCost)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-400">Frete + Funrural ({discountsPercent}%):</span>
                    <span className="text-rose-400/90 font-mono">- {formatMoney(calculations.discountsFuture)}</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-3 border-t border-stone-800/80">
                <span className="text-[11px] text-stone-400 block font-medium">Líquido Futuro no Bolso (Pós-custos)</span>
                <div className={`text-xl sm:text-2xl font-extrabold font-mono ${
                  calculations.verdict === 'HOLD' ? 'text-emerald-300' : calculations.verdict === 'SELL_NOW' ? 'text-rose-300' : 'text-amber-300'
                }`}>
                  {formatMoney(calculations.netRevenueFuture)}
                </div>
                <span className="text-[11px] text-stone-500 font-mono">
                  {formatMoney(calculations.netRevenueFuture / safeHeadCount)} por cabeça
                </span>
              </div>
            </div>

          </div>

          {/* VEREDITO DA PORTEIRA: GANHO OU PERDA EM R$ REAIS */}
          <div className={`rounded-xl p-4 sm:p-5 border flex flex-col sm:flex-row items-center justify-between gap-4 ${
            calculations.verdict === 'HOLD'
              ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
              : calculations.verdict === 'SELL_NOW'
              ? 'bg-rose-950/30 border-rose-500/40 text-rose-200'
              : 'bg-amber-950/30 border-amber-500/40 text-amber-200'
          }`}>
            <div className="flex items-center gap-3.5">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 text-2xl border ${
                calculations.verdict === 'HOLD'
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                  : calculations.verdict === 'SELL_NOW'
                  ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                  : 'bg-amber-500/20 text-amber-400 border-amber-500/40'
              }`}>
                {calculations.verdict === 'HOLD' ? '🟢' : calculations.verdict === 'SELL_NOW' ? '🔴' : '🟡'}
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider block opacity-80">
                  Decisão Recomendada para a Porteira
                </span>
                <h3 className="text-base sm:text-lg font-bold text-white leading-snug">
                  {calculations.verdict === 'HOLD'
                    ? 'VALE A PENA SEGURAR O LOTE'
                    : calculations.verdict === 'SELL_NOW'
                    ? 'MELHOR VENDER HOJE (COMIDA COME O LUCRO)'
                    : 'EMPATE TÉCNICO (MARGEM ESTREITA / RISCO ELEVADO)'}
                </h3>
                <p className="text-xs text-stone-300 mt-0.5">
                  {calculations.verdict === 'HOLD'
                    ? `O ganho de peso (+${calculations.gainedArrobasPerHead.toFixed(2)} @) somado à alta da arroba superam com folga o custo do trato de ${formatMoney(calculations.totalFeedCost)}.`
                    : calculations.verdict === 'SELL_NOW'
                    ? `O custo da comida (${formatMoney(calculations.totalFeedCost)}) consome todo o ganho de carcaça. Desembarque agora e proteja seu caixa.`
                    : `Qualquer variação de R$ 2,00 na arroba ou atraso no abate pode transformar o lucro em prejuízo.`}
                </p>
              </div>
            </div>

            <div className="text-right shrink-0 bg-stone-950/80 px-4 py-3 rounded-xl border border-stone-800/80 w-full sm:w-auto">
              <span className="text-[11px] text-stone-400 block font-medium uppercase">
                Diferença Líquida Total
              </span>
              <div className={`text-xl sm:text-2xl font-black font-mono tabular-nums ${
                calculations.netProfitDifference >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}>
                {calculations.netProfitDifference >= 0 ? '+' : ''}{formatMoney(calculations.netProfitDifference)}
              </div>
              <div className="text-xs font-semibold text-stone-300 font-mono mt-0.5">
                {calculations.netProfitDifference >= 0 ? '+' : ''}{formatMoney(calculations.netProfitPerHead)} por boi
              </div>
              <div className="text-[10px] text-amber-400 font-medium mt-1">
                ⚖️ Empate a partir de: R$ {calculations.breakEvenFatPrice.toFixed(2)}/@
              </div>
            </div>
          </div>

          {/* PRESETS RÁPIDOS DE ALIMENTAÇÃO */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-stone-300 uppercase tracking-wider flex items-center gap-1.5">
              <span>🌾 1. Escolha o Sistema de Terminação do Seu Lote:</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {FEEDING_PRESETS.map((p) => {
                const isSelected = selectedPresetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleApplyPreset(p)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-500 text-white shadow-sm'
                        : 'bg-stone-950/60 border-stone-800 hover:border-stone-700 text-stone-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold mb-1">
                        <span className="text-base">{p.icon}</span>
                        <span className="line-clamp-1">{p.name}</span>
                      </div>
                      <p className="text-[10px] text-stone-400 leading-tight line-clamp-2">
                        {p.description}
                      </p>
                    </div>
                    <div className="mt-2.5 pt-2 border-t border-stone-800/80 flex items-center justify-between text-[11px] font-mono">
                      <span className="text-amber-400 font-semibold">{formatMoney(p.dailyCost)}/d</span>
                      <span className="text-emerald-400 font-semibold">+{p.gmd.toFixed(2)} kg/d</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* AJUSTES E PARÂMETROS DO LOTE (SLIDERS E CONTROLES) */}
          <div className="bg-stone-950/60 border border-stone-800 rounded-xl p-4 sm:p-5 space-y-4">
            <h4 className="text-xs font-bold text-stone-300 uppercase tracking-wider flex items-center gap-2">
              <Scale className="w-4 h-4 text-amber-400" />
              <span>2. Ajuste Fino das Características do Lote</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              
              {/* Quantidade de Cabeças */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-stone-400">Cabeças no Lote:</span>
                  <span className="font-bold text-white font-mono">{headCount} bois</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="500"
                  step="10"
                  value={headCount}
                  onChange={(e) => setHeadCount(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-stone-500">
                  <span>10 cab</span>
                  <span>250 cab</span>
                  <span>500 cab</span>
                </div>
              </div>

              {/* Peso Vivo Atual */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-stone-400">Peso Médio Vivo Hoje:</span>
                  <span className="font-bold text-white font-mono">{currentWeightKg} kg</span>
                </div>
                <input
                  type="range"
                  min="380"
                  max="620"
                  step="5"
                  value={currentWeightKg}
                  onChange={(e) => setCurrentWeightKg(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-stone-500">
                  <span>380 kg</span>
                  <span>~16.5 @ ({currentWeightKg} kg)</span>
                  <span>620 kg</span>
                </div>
              </div>

              {/* Custo da Diária R$/dia */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-stone-400">Custo da Diária:</span>
                  <span className="font-bold text-amber-300 font-mono">{formatMoney(dailyCostPerHead)}/dia</span>
                </div>
                <input
                  type="range"
                  min="2.00"
                  max="25.00"
                  step="0.50"
                  value={dailyCostPerHead}
                  onChange={(e) => setDailyCostPerHead(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-stone-500">
                  <span>R$ 2,00 (pasto)</span>
                  <span>R$ 14,00</span>
                  <span>R$ 25,00 (grão)</span>
                </div>
              </div>

              {/* Ganho Médio Diário (GMD) */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-stone-400">Ganho Médio Diário:</span>
                  <span className="font-bold text-emerald-400 font-mono">+{dailyWeightGainKg.toFixed(2)} kg/dia</span>
                </div>
                <input
                  type="range"
                  min="0.30"
                  max="2.00"
                  step="0.05"
                  value={dailyWeightGainKg}
                  onChange={(e) => setDailyWeightGainKg(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-stone-500">
                  <span>+0.3 kg (seca)</span>
                  <span>+1.1 kg</span>
                  <span>+2.0 kg (forte)</span>
                </div>
              </div>

            </div>

            {/* SELEÇÃO DO HORIZONTE E TESTE DE SENSIBILIDADE DO PREÇO FUTURO */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-stone-800">
              
              {/* Horizonte de Espera */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-stone-300 flex items-center justify-between">
                  <span>⏱ Quanto tempo você pensa em esperar?</span>
                  <span className="font-mono text-amber-400 font-bold">{holdDays} dias</span>
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[15, 30, 45, 60].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => handleHoldDaysChange(days)}
                      className={`py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        holdDays === days
                          ? 'bg-amber-500 text-stone-950 border-amber-400'
                          : 'bg-stone-900 hover:bg-stone-800 text-stone-300 border-stone-700'
                      }`}
                    >
                      {days} dias
                    </button>
                  ))}
                </div>
              </div>

              {/* Preço Futuro Simulado */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-stone-300 font-semibold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Preço Futuro Previsto da @:</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSimulatedFuturePrice(defaultFuturePrice)}
                      className="text-[10px] text-stone-400 hover:text-amber-400 flex items-center gap-1 cursor-pointer"
                      title="Restaurar projeção da IA"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>Resetar IA</span>
                    </button>
                    <span className="font-bold text-amber-300 font-mono">
                      R$ {simulatedFuturePrice.toFixed(2)}/@
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={Math.floor(currentFatPrice * 0.85)}
                    max={Math.ceil(currentFatPrice * 1.25)}
                    step="0.50"
                    value={simulatedFuturePrice}
                    onChange={(e) => setSimulatedFuturePrice(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>
                <div className="flex justify-between text-[10px] text-stone-500">
                  <span>Pessimista (R$ {(currentFatPrice * 0.90).toFixed(0)})</span>
                  <span className="text-amber-400 font-medium">Projeção IA: R$ {defaultFuturePrice.toFixed(2)}</span>
                  <span>Otimista (R$ {(currentFatPrice * 1.15).toFixed(0)})</span>
                </div>
              </div>

            </div>

          </div>

        </div>

        {/* Rodapé Fixo com Botão de WhatsApp e Fechar */}
        <div className="p-4 bg-stone-950 border-t border-stone-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-stone-400 flex items-center gap-2">
            <span className="text-stone-500 font-mono">
              Fórmula da Porteira: Ganho de @ + Cotação Futura - Custo Diária = Lucro Líquido
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyWhatsApp}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-2 transition-colors shadow-sm cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copiado para a área de transferência!' : 'Copiar Resumo p/ WhatsApp'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 font-bold rounded-xl text-xs transition-colors cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
