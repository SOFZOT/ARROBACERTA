import React from 'react';
import { ShapContribution } from '../types/cattle';
import { DidacticTooltip } from './DidacticTooltip';
import { DIDACTIC_DICTIONARY } from '../data/didacticExplanations';
import { 
  BrainCircuit, 
  HelpCircle, 
  TrendingUp, 
  TrendingDown, 
  Info,
  CheckCircle,
  ShieldCheck,
  Cpu
} from 'lucide-react';

interface ExplainableAIProps {
  contributions: ShapContribution[];
  basePrice: number;
  projectedPrice: number;
  regionName: string;
}

export const ExplainableAI: React.FC<ExplainableAIProps> = ({
  contributions,
  basePrice,
  projectedPrice,
  regionName,
}) => {
  const deltaPrice = projectedPrice - basePrice;

  // Encontra a maior contribuição absoluta para normalizar o comprimento das barras
  const maxAbsImpact = Math.max(...contributions.map(c => Math.abs(c.impactValue)), 1);

  return (
    <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 sm:p-6 shadow-sm">
      {/* Cabeçalho */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-400">
            <span>TRANSPARÊNCIA ALGORÍTMICA</span>
            <span>·</span>
            <span className="text-amber-400">SHAPLEY ADDITIVE EXPLANATIONS (SHAP)</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-1 flex items-center gap-2">
            <span>IA Explicável (XAI): Por que o Preço se Movimenta?</span>
            <DidacticTooltip content={DIDACTIC_DICTIONARY.shapExplainability} />
          </h2>
          <p className="text-xs text-stone-400 mt-1 max-w-2xl">
            O pecuarista não opera em caixa preta. Veja a decomposição exata de cada vetor de mercado que empurra a arroba para cima ou para baixo na previsão de 90 dias.
          </p>
        </div>

        {/* Resumo da Formação do Preço */}
        <div className="bg-stone-950 border border-stone-800 rounded-xl p-3.5 flex items-center gap-4 text-xs font-mono">
          <div>
            <span className="text-stone-400 text-[11px] block font-sans">Preço Base Atual:</span>
            <span className="text-stone-200 font-bold text-base">R$ {basePrice.toFixed(2)}</span>
          </div>
          <span className="text-stone-600 font-sans text-lg">+</span>
          <div>
            <span className="text-stone-400 text-[11px] block font-sans">Soma dos Vetores:</span>
            <span className={`font-bold text-base ${deltaPrice >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {deltaPrice >= 0 ? `+R$ ${deltaPrice.toFixed(2)}` : `-R$ ${Math.abs(deltaPrice).toFixed(2)}`}
            </span>
          </div>
          <span className="text-stone-600 font-sans text-lg">=</span>
          <div>
            <span className="text-amber-400 text-[11px] block font-sans font-bold">Preço Previsto:</span>
            <span className="text-amber-300 font-bold text-base">R$ {projectedPrice.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Gráfico Waterfall Visual de Barras SHAP */}
      <div className="py-6 border-b border-stone-800">
        <div className="flex items-center justify-between text-xs text-stone-400 mb-4">
          <span className="font-semibold text-stone-300">
            Decomposição de Forças de Mercado (Impacto em R$/@ na Previsão)
          </span>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/80" /> Vetor de Alta
            </span>
            <span className="flex items-center gap-1.5 text-rose-400">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500/80" /> Vetor de Queda
            </span>
          </div>
        </div>

        <div className="space-y-3.5">
          {contributions.map((item) => {
            const isPositive = item.impactValue >= 0;
            const barWidthPercent = Math.min(100, Math.max(4, (Math.abs(item.impactValue) / maxAbsImpact) * 100));

            return (
              <div key={item.featureId} className="bg-stone-950/60 border border-stone-800/80 rounded-lg p-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-stone-200">{item.name}</span>
                    <span className="text-[11px] text-stone-400">({item.currentValueDisplay})</span>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto font-mono tabular-nums text-xs">
                    <span className="text-[11px] text-stone-400 font-sans">Peso no Modelo: <strong>{item.percentageWeight}%</strong></span>
                    <span className={`font-bold px-2 py-0.5 rounded text-xs ${
                      isPositive
                        ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                        : 'bg-rose-500/10 text-rose-300 border border-rose-500/20'
                    }`}>
                      {isPositive ? `+R$ ${item.impactValue.toFixed(2)}/@` : `-R$ ${Math.abs(item.impactValue).toFixed(2)}/@`}
                    </span>
                  </div>
                </div>

                {/* Barra bidirecional de impacto visual */}
                <div className="mt-2.5 flex items-center gap-2">
                  <div className="w-1/2 flex justify-end">
                    {!isPositive && (
                      <div
                        className="h-2.5 bg-gradient-to-l from-rose-500 to-rose-700 rounded-sm"
                        style={{ width: `${barWidthPercent}%` }}
                      />
                    )}
                  </div>
                  {/* Ponto de equilíbrio zero */}
                  <div className="w-1 h-4 bg-stone-700 shrink-0" />
                  <div className="w-1/2 flex justify-start">
                    {isPositive && (
                      <div
                        className="h-2.5 bg-gradient-to-r from-emerald-500 to-emerald-700 rounded-sm"
                        style={{ width: `${barWidthPercent}%` }}
                      />
                    )}
                  </div>
                </div>

                <p className="mt-2 text-[11px] text-stone-400 leading-normal">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Racional Didático para o Produtor Rural */}
      <div className="pt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-stone-950/70 border border-stone-800 rounded-lg p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 mb-2">
            <TrendingUp className="w-4 h-4" />
            <span>Principais Fatores que Sustentam a Alta</span>
          </div>
          <ul className="text-xs text-stone-300 space-y-2 list-disc list-inside">
            <li>
              <strong>Exportação Firme para Ásia:</strong> A habilitação contínua de plantas frigoríficas e o ritmo de embarques da Secex mantêm a demanda internacional enxugando a carne no mercado físico.
            </li>
            <li>
              <strong>Dólar Elevado (PTAX):</strong> Favorece a margem das indústrias exportadoras, permitindo que os frigoríficos disputem os lotes de confinamento pagando prêmio para o "Boi China".
            </li>
            <li>
              <strong>Custo do Cocho:</strong> Com milho e insumos em patamares elevados, menos pecuaristas fecham o 2º giro de confinamento, reduzindo a oferta de animais prontos no início de 2027.
            </li>
          </ul>
        </div>

        <div className="bg-stone-950/70 border border-stone-800 rounded-lg p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-rose-400 mb-2">
            <TrendingDown className="w-4 h-4" />
            <span>Fatores de Risco e Pressão de Baixa</span>
          </div>
          <ul className="text-xs text-stone-300 space-y-2 list-disc list-inside">
            <li>
              <strong>Descarte de Fêmeas e Abate de Matrizes:</strong> A proporção de vacas e novilhas no abate total ainda reflete a fase de baixa do ciclo, gerando volume de carne imediato.
            </li>
            <li>
              <strong>Escala Confortável dos Frigoríficos:</strong> Quando as indústrias conseguem comprar animais com mais de 9 a 11 dias úteis de antecedência, elas reduzem o apetite comprador diário.
            </li>
            <li>
              <strong>Poder de Compra Doméstico:</strong> Endividamento das famílias brasileiras e concorrência direta com frango e ovos limitam o repasse de preços no varejo urbano.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
