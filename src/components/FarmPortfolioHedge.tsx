import React, { useState } from 'react';
import { FarmPortfolio } from '../types/cattle';
import { 
  ShieldCheck, 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  Layers, 
  HelpCircle,
  Briefcase,
  CheckCircle2,
  Lock
} from 'lucide-react';

interface FarmPortfolioHedgeProps {
  currentFatPrice: number;
  projectedFat90d: number;
  regionName: string;
}

export const FarmPortfolioHedge: React.FC<FarmPortfolioHedgeProps> = ({
  currentFatPrice,
  projectedFat90d,
  regionName,
}) => {
  // Estado do lote do produtor
  const [headCount, setHeadCount] = useState<number>(350);
  const [purchasePriceHead, setPurchasePriceHead] = useState<number>(2300);
  const [dailyCost, setDailyCost] = useState<number>(14.20);
  const [daysOnFeed, setDaysOnFeed] = useState<number>(90);
  const [targetWeightArrobas, setTargetWeightArrobas] = useState<number>(19);
  const [isHedgeActive, setIsHedgeActive] = useState<boolean>(false);
  const [hedgePercent, setHedgePercent] = useState<number>(80); // 80% do rebanho travado

  // Cálculos da Carteira da Fazenda
  const safeHeadCount = Math.max(1, headCount || 1);
  const safeTargetArrobas = Math.max(1, targetWeightArrobas || 1);
  const totalPurchaseCost = safeHeadCount * purchasePriceHead;
  const totalFeedingCost = safeHeadCount * (dailyCost * daysOnFeed);
  const operationalSanitaryCost = safeHeadCount * 220; // R$ 220 frete e sanidade por cab.
  const totalInvestment = totalPurchaseCost + totalFeedingCost + operationalSanitaryCost;

  const totalProducedArrobas = safeHeadCount * safeTargetArrobas;
  const breakEvenPerArroba = totalInvestment / Math.max(1, totalProducedArrobas);

  // Receita bruta projetada sem hedge (no preço previsto para 90d)
  const projectedRevenueNoHedge = totalProducedArrobas * projectedFat90d;
  const projectedProfitNoHedge = projectedRevenueNoHedge - totalInvestment;

  // Simulação de Risco e Perda em Caso de Choque (-R$ 25/@ se ocorrer embargo ou seca)
  const stressedFatPrice = currentFatPrice * 0.88; // -12% de choque
  const stressedRevenue = totalProducedArrobas * stressedFatPrice;
  const stressedProfit = stressedRevenue - totalInvestment;
  const potentialLoss = projectedRevenueNoHedge - stressedRevenue;

  // Simulação do Contrato de Hedge (Opção de Venda Put na B3)
  const putStrikePrice = Number((currentFatPrice * 0.98).toFixed(2)); // Strike 2% abaixo do spot
  const putPremiumPerArroba = 3.90; // R$ 3,90/@ para comprar o seguro
  const totalHedgedArrobas = totalProducedArrobas * (hedgePercent / 100);
  const totalHedgeInsuranceCost = totalHedgedArrobas * putPremiumPerArroba;

  // Receita garantida no piso com a Put caso o mercado despenque
  const protectedRevenueUnderShock = 
    (totalHedgedArrobas * putStrikePrice) + 
    ((totalProducedArrobas - totalHedgedArrobas) * stressedFatPrice) - 
    totalHedgeInsuranceCost;
  const protectedProfitUnderShock = protectedRevenueUnderShock - totalInvestment;

  return (
    <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 sm:p-6 shadow-sm">
      {/* Cabeçalho */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-400">
            <span>GESTÃO FINANCEIRA DA FAZENDA</span>
            <span>·</span>
            <span className="text-amber-400">CALCULADORA DE BREAK-EVEN & BOTÃO DE HEDGE B3</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
            Carteira da Fazenda & Blindagem de Lucro
          </h2>
          <p className="text-xs text-stone-400 mt-1 max-w-2xl">
            Insira os dados do seu lote real. A IA cruza seus custos com a previsão probabilística de mercado e calcula se você deve travar seu piso de venda na bolsa contra choques sanitários.
          </p>
        </div>

        <div className="bg-stone-950 border border-stone-800 rounded-xl px-4 py-2.5 flex items-center gap-3">
          <Briefcase className="w-5 h-5 text-amber-400" />
          <div>
            <span className="text-[10px] text-stone-400 uppercase font-semibold">Lote Ativo</span>
            <span className="text-sm font-bold text-white block">{safeHeadCount} cabeças ({totalProducedArrobas.toLocaleString()} @)</span>
          </div>
        </div>
      </div>

      {/* Grid: Parâmetros da Fazenda + Indicadores de Break-even */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5">
        {/* Coluna de Entradas do Lote (5 colunas) */}
        <div className="lg:col-span-5 bg-stone-950/70 border border-stone-800 rounded-xl p-4.5 space-y-3.5 text-xs">
          <span className="font-bold text-stone-200 block border-b border-stone-800 pb-2">
            1. Custos de Produção do Seu Lote:
          </span>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-stone-400 block mb-1">Nº de Bois no Lote:</label>
              <input
                type="number"
                value={headCount}
                onChange={(e) => setHeadCount(Math.max(1, parseInt(e.target.value) || 0))}
                className="w-full bg-stone-900 border border-stone-800 rounded-lg p-2 text-white font-mono font-bold"
              />
            </div>
            <div>
              <label className="text-stone-400 block mb-1">Compra Magro (R$/cab):</label>
              <input
                type="number"
                value={purchasePriceHead}
                onChange={(e) => setPurchasePriceHead(Math.max(100, parseFloat(e.target.value) || 0))}
                className="w-full bg-stone-900 border border-stone-800 rounded-lg p-2 text-white font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-stone-400 block mb-1">Diária de Cocho (R$/dia):</label>
              <input
                type="number"
                step="0.2"
                value={dailyCost}
                onChange={(e) => setDailyCost(Math.max(1, parseFloat(e.target.value) || 0))}
                className="w-full bg-stone-900 border border-stone-800 rounded-lg p-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-stone-400 block mb-1">Dias de Trato (Engorda):</label>
              <input
                type="number"
                value={daysOnFeed}
                onChange={(e) => setDaysOnFeed(Math.max(10, parseInt(e.target.value) || 0))}
                className="w-full bg-stone-900 border border-stone-800 rounded-lg p-2 text-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="text-stone-400 block mb-1">Peso Alvo de Saída (Arrobas/cab):</label>
            <input
              type="number"
              step="0.5"
              value={targetWeightArrobas}
              onChange={(e) => setTargetWeightArrobas(Math.max(10, parseFloat(e.target.value) || 0))}
              className="w-full bg-stone-900 border border-stone-800 rounded-lg p-2 text-white font-mono"
            />
          </div>

          {/* Resumo de Custos */}
          <div className="pt-2 border-t border-stone-800 space-y-1.5 text-[11px] text-stone-400">
            <div className="flex justify-between">
              <span>Investimento Total no Lote:</span>
              <span className="font-mono text-stone-200 font-bold">R$ {totalInvestment.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between text-amber-300 font-semibold text-xs pt-1 border-t border-stone-800/60">
              <span>Ponto de Equilíbrio (Break-Even):</span>
              <span className="font-mono">R$ {breakEvenPerArroba.toFixed(2)}/@</span>
            </div>
          </div>
        </div>

        {/* Coluna de Análise de Risco & Botão de Hedge (7 colunas) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Card de Análise de Rentabilidade vs. Previsão da IA */}
          <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-4.5 space-y-3">
            <div className="flex items-center justify-between border-b border-stone-800 pb-2">
              <span className="text-xs font-bold text-stone-200">
                2. Diagnóstico de Margem no Cenário Base (Previsão 90 dias):
              </span>
              <span className="text-xs font-mono font-bold text-amber-400">
                Previsão: R$ {projectedFat90d.toFixed(2)}/@
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-stone-900 rounded-lg border border-stone-800">
                <span className="text-stone-400 block text-[11px]">Lucro Líquido Previsto:</span>
                <span className={`text-xl font-bold font-mono tabular-nums ${projectedProfitNoHedge >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {projectedProfitNoHedge >= 0 ? `+R$ ${projectedProfitNoHedge.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}` : `-R$ ${Math.abs(projectedProfitNoHedge).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`}
                </span>
                <span className="text-[10px] text-stone-500 block mt-0.5">
                  Margem de R$ {(projectedProfitNoHedge / safeHeadCount).toFixed(0)}/cab
                </span>
              </div>

              <div className="p-3 rounded-lg border border-rose-500/30 bg-rose-500/5">
                <span className="text-stone-400 block text-[11px]">Risco em Caso de Choque (-12%):</span>
                <span className="text-xl font-bold font-mono text-rose-400 tabular-nums">
                  -R$ {potentialLoss.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}
                </span>
                <span className="text-[10px] text-rose-300/80 block mt-0.5">
                  Valor em risco sem seguro de preços
                </span>
              </div>
            </div>
          </div>

          {/* O Botão de Hedge (Fintech B3) */}
          <div className="bg-gradient-to-br from-amber-500/10 via-stone-900 to-stone-950 border border-amber-500/40 rounded-xl p-5 space-y-3.5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-bold text-white">
                  O "Botão de Hedge" (Trava de Lucro B3)
                </h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Opção de Venda (PUT)
              </span>
            </div>

            <p className="text-xs text-stone-300 leading-relaxed">
              Não entregamos apenas o risco de mercado, entregamos a proteção. Você compra o direito de vender suas arrobas por no mínimo <strong>R$ {putStrikePrice.toFixed(2)}/@</strong>, pagando apenas o prêmio do seguro (R$ {putPremiumPerArroba.toFixed(2)}/@). Se o mercado subir, você aproveita a alta; se desabar, seu piso está garantido.
            </p>

            <div className="p-3 bg-stone-950 rounded-lg border border-stone-800 space-y-2.5 text-xs">
              <div className="space-y-1 pb-1 border-b border-stone-800/80">
                <div className="flex justify-between text-stone-300">
                  <span>Percentual do Rebanho Protegido:</span>
                  <span className="font-mono font-bold text-amber-400">{hedgePercent}% ({Math.round(totalHedgedArrobas).toLocaleString('pt-BR')} @)</span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={100}
                  step={5}
                  value={hedgePercent}
                  onChange={(e) => setHedgePercent(Number(e.target.value))}
                  aria-label="Percentual do rebanho protegido por Hedge B3"
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>
              <div className="flex justify-between text-stone-400">
                <span>Strike Garantido (Piso da Arroba):</span>
                <span className="font-mono font-bold text-white">R$ {putStrikePrice.toFixed(2)}/@</span>
              </div>
              <div className="flex justify-between text-stone-400">
                <span>Custo do Seguro ({hedgePercent}% do rebanho):</span>
                <span className="font-mono text-stone-300">R$ {totalHedgeInsuranceCost.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}</span>
              </div>
              <div className="flex justify-between text-emerald-400 font-semibold border-t border-stone-800/80 pt-1.5">
                <span>Lucro Protegido Mesmo em Embargo/Seca:</span>
                <span className="font-mono font-bold">R$ {protectedProfitUnderShock.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}</span>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => setIsHedgeActive(!isHedgeActive)}
                className={`flex-1 py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm ${
                  isHedgeActive
                    ? 'bg-emerald-500 text-stone-950 hover:bg-emerald-400'
                    : 'bg-amber-500 text-stone-950 hover:bg-amber-400'
                }`}
              >
                {isHedgeActive ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Hedge Simulado Ativo (Lote Blindado na B3)</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Simular Trava com Contrato de Opção (Put)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
