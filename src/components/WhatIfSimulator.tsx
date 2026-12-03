import React from 'react';
import { WhatIfState } from '../types/cattle';
import { DEFAULT_WHAT_IF_STATE } from '../utils/predictionEngine';
import { 
  SlidersHorizontal, 
  RotateCcw, 
  Zap, 
  DollarSign, 
  AlertTriangle, 
  Beef, 
  Trees, 
  Globe2, 
  Wheat,
  CalendarCheck
} from 'lucide-react';

interface WhatIfSimulatorProps {
  state: WhatIfState;
  baselineState?: WhatIfState;
  onChange: (newState: WhatIfState) => void;
  baseFatPrice: number;
  projectedFat90d: number;
}

export const WhatIfSimulator: React.FC<WhatIfSimulatorProps> = ({
  state,
  baselineState = DEFAULT_WHAT_IF_STATE,
  onChange,
  baseFatPrice,
  projectedFat90d,
}) => {
  const deltaPrice = projectedFat90d - baseFatPrice;
  const deltaPercent = baseFatPrice > 0 ? (deltaPrice / baseFatPrice) * 100 : 0;

  // Presets de Choques de Mercado
  const applyPreset = (presetName: string) => {
    const base = baselineState || DEFAULT_WHAT_IF_STATE;
    switch (presetName) {
      case 'embargo_china':
        onChange({
          ...base,
          chinaEmbargoActive: true,
          exportVolumeChange: -30,
          slaughterScaleDays: 12.0,
          sanitaryRiskLevel: 'alto',
        });
        break;
      case 'dolar_alto':
        onChange({
          ...base,
          usdBrlRate: 6.50,
          exportVolumeChange: +25,
          slaughterScaleDays: 6.0,
        });
        break;
      case 'quebra_milho':
        onChange({
          ...base,
          cornPriceSack: 95.0,
          confinementCostDay: 18.50,
          slaughterScaleDays: 7.0,
        });
        break;
      case 'seca_pastagem':
        onChange({
          ...base,
          pastureNdviDrought: -25,
          slaughterScaleDays: 11.5,
        });
        break;
      case 'retencao_femeas':
        onChange({
          ...base,
          femaleSlaughterRate: 37.0, // Retenção severa de matrizes
          slaughterScaleDays: 6.5,
        });
        break;
      case 'reset':
        onChange({ ...base });
        break;
    }
  };

  return (
    <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 sm:p-6 shadow-sm">
      {/* Header do Simulador */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-400">
            <span>MOTOR DE SIMULAÇÃO PROBABILÍSTICA</span>
            <span>·</span>
            <span className="text-amber-400">WHAT-IF STRESS TESTING</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
            Simulador de Cenários & Choques de Mercado
          </h2>
          <p className="text-xs text-stone-400 mt-1 max-w-2xl">
            Simule o impacto de eventos extremos e variáveis macroeconômicas na cotação do boi gordo e reposição com recálculo em tempo real das curvas preditivas.
          </p>
        </div>

        {/* Resumo do Impacto da Simulação */}
        <div className="bg-stone-950 border border-amber-500/30 rounded-xl p-4 flex items-center gap-4 shrink-0">
          <div>
            <span className="text-[11px] font-semibold text-stone-400 block">Impacto Líquido na @ (90 dias)</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className={`text-2xl font-bold font-mono tabular-nums ${deltaPrice >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {deltaPrice >= 0 ? `+R$ ${deltaPrice.toFixed(2)}` : `-R$ ${Math.abs(deltaPrice).toFixed(2)}`}
              </span>
              <span className={`text-xs font-semibold ${deltaPrice >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                ({deltaPercent >= 0 ? '+' : ''}{deltaPercent.toFixed(1)}%)
              </span>
            </div>
            <span className="text-[10px] text-stone-500">
              De R$ {baseFatPrice.toFixed(2)} para R$ {projectedFat90d.toFixed(2)}/@
            </span>
          </div>
        </div>
      </div>

      {/* Seção 1: Gatilhos Rápidos (1-Clique Presets) */}
      <div className="py-4 border-b border-stone-800">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-semibold text-stone-300 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            Cenários Rápidos Pré-configurados (1 Clique):
          </span>
          <button
            onClick={() => applyPreset('reset')}
            className="text-[11px] text-stone-400 hover:text-amber-300 flex items-center gap-1 transition-colors"
          >
            <RotateCcw className="w-3 h-3" /> Restaurar Padrões
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          <button
            onClick={() => applyPreset('embargo_china')}
            className={`p-2.5 rounded-lg text-left text-xs border transition-all ${
              state.chinaEmbargoActive
                ? 'bg-rose-500/20 border-rose-500/50 text-rose-200'
                : 'bg-stone-950 hover:bg-stone-800/80 border-stone-800 text-stone-300'
            }`}
          >
            <div className="font-semibold flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>Embargo China</span>
            </div>
            <span className="text-[10px] text-stone-400 block mt-1">
              Queda imediata de exportação (-30%)
            </span>
          </button>

          <button
            onClick={() => applyPreset('dolar_alto')}
            className={`p-2.5 rounded-lg text-left text-xs border transition-all ${
              state.usdBrlRate >= 6.4
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
                : 'bg-stone-950 hover:bg-stone-800/80 border-stone-800 text-stone-300'
            }`}
          >
            <div className="font-semibold flex items-center gap-1">
              <DollarSign className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Dólar a R$ 6,50</span>
            </div>
            <span className="text-[10px] text-stone-400 block mt-1">
              Competitividade exportadora máxima
            </span>
          </button>

          <button
            onClick={() => applyPreset('quebra_milho')}
            className={`p-2.5 rounded-lg text-left text-xs border transition-all ${
              state.cornPriceSack >= 90
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-200'
                : 'bg-stone-950 hover:bg-stone-800/80 border-stone-800 text-stone-300'
            }`}
          >
            <div className="font-semibold flex items-center gap-1">
              <Wheat className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Milho a R$ 95/sc</span>
            </div>
            <span className="text-[10px] text-stone-400 block mt-1">
              Quebra da safrinha e cocho caro
            </span>
          </button>

          <button
            onClick={() => applyPreset('seca_pastagem')}
            className={`p-2.5 rounded-lg text-left text-xs border transition-all ${
              state.pastureNdviDrought <= -20
                ? 'bg-orange-500/20 border-orange-500/50 text-orange-200'
                : 'bg-stone-950 hover:bg-stone-800/80 border-stone-800 text-stone-300'
            }`}
          >
            <div className="font-semibold flex items-center gap-1">
              <Trees className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              <span>Seca Severa (-25%)</span>
            </div>
            <span className="text-[10px] text-stone-400 block mt-1">
              Desova imediata de pasto
            </span>
          </button>

          <button
            onClick={() => applyPreset('retencao_femeas')}
            className={`p-2.5 rounded-lg text-left text-xs border transition-all ${
              state.femaleSlaughterRate <= 38
                ? 'bg-sky-500/20 border-sky-500/50 text-sky-200'
                : 'bg-stone-950 hover:bg-stone-800/80 border-stone-800 text-stone-300'
            }`}
          >
            <div className="font-semibold flex items-center gap-1">
              <Beef className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>Retenção de Fêmeas</span>
            </div>
            <span className="text-[10px] text-stone-400 block mt-1">
              Início do ciclo de alta da pecuária
            </span>
          </button>
        </div>
      </div>

      {/* Seção 2: Controles Deslizantes por Categoria */}
      <div className="pt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Card 1: Macro & Câmbio */}
        <div className="bg-stone-950/70 border border-stone-800/80 rounded-lg p-4 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-stone-200 border-b border-stone-800 pb-2">
            <DollarSign className="w-4 h-4 text-emerald-400" />
            <span>Macroeconomia & Câmbio</span>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-stone-400">Dólar PTAX (USDBRL):</span>
              <span className="font-mono font-bold text-amber-300">R$ {state.usdBrlRate.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="4.80"
              max="7.00"
              step="0.05"
              value={state.usdBrlRate}
              onChange={(e) => onChange({ ...state, usdBrlRate: parseFloat(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-stone-500 font-mono mt-0.5">
              <span>R$ 4.80</span>
              <span>R$ 5.90</span>
              <span>R$ 7.00</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-stone-400">Volume Exportações (SECEX):</span>
              <span className="font-mono font-bold text-amber-300">
                {state.exportVolumeChange >= 0 ? `+${state.exportVolumeChange}%` : `${state.exportVolumeChange}%`}
              </span>
            </div>
            <input
              type="range"
              min="-40"
              max="40"
              step="5"
              value={state.exportVolumeChange}
              onChange={(e) => onChange({ ...state, exportVolumeChange: parseInt(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-stone-500 font-mono mt-0.5">
              <span>-40%</span>
              <span>Neutro (0%)</span>
              <span>+40%</span>
            </div>
          </div>
        </div>

        {/* Card 2: Mercado & Ciclo Pecuário */}
        <div className="bg-stone-950/70 border border-stone-800/80 rounded-lg p-4 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-stone-200 border-b border-stone-800 pb-2">
            <Beef className="w-4 h-4 text-amber-400" />
            <span>Mercado & Ciclo Pecuário</span>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-stone-400">Abate de Matrizes (% Fêmeas):</span>
              <span className="font-mono font-bold text-amber-300">{state.femaleSlaughterRate.toFixed(1)}%</span>
            </div>
            <input
              type="range"
              min="35"
              max="55"
              step="0.5"
              value={state.femaleSlaughterRate}
              onChange={(e) => onChange({ ...state, femaleSlaughterRate: parseFloat(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-stone-500 font-mono mt-0.5">
              <span>35% (Retenção)</span>
              <span>43% (Neutro)</span>
              <span>55% (Liquidação)</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-stone-400">Escala Frigoríficos (dias úteis):</span>
              <span className="font-mono font-bold text-amber-300">{state.slaughterScaleDays.toFixed(1)} dias</span>
            </div>
            <input
              type="range"
              min="4"
              max="14"
              step="0.5"
              value={state.slaughterScaleDays}
              onChange={(e) => onChange({ ...state, slaughterScaleDays: parseFloat(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-stone-500 font-mono mt-0.5">
              <span>4 dias (Aperto)</span>
              <span>8 dias (Média)</span>
              <span>14 dias (Folga)</span>
            </div>
          </div>
        </div>

        {/* Card 3: Insumos & Safra de Grãos */}
        <div className="bg-stone-950/70 border border-stone-800/80 rounded-lg p-4 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-stone-200 border-b border-stone-800 pb-2">
            <Wheat className="w-4 h-4 text-amber-400" />
            <span>Insumos & Nutrição</span>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-stone-400">Milho Campinas (R$/sc 60kg):</span>
              <span className="font-mono font-bold text-amber-300">R$ {state.cornPriceSack.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min="45"
              max="110"
              step="1"
              value={state.cornPriceSack}
              onChange={(e) => onChange({ ...state, cornPriceSack: parseFloat(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-stone-500 font-mono mt-0.5">
              <span>R$ 45</span>
              <span>R$ 72.50</span>
              <span>R$ 110</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-stone-400">Desvio Biomassa Pasto (NDVI):</span>
              <span className="font-mono font-bold text-amber-300">
                {state.pastureNdviDrought >= 0 ? `+${state.pastureNdviDrought}%` : `${state.pastureNdviDrought}%`}
              </span>
            </div>
            <input
              type="range"
              min="-30"
              max="20"
              step="2"
              value={state.pastureNdviDrought}
              onChange={(e) => onChange({ ...state, pastureNdviDrought: parseInt(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-stone-500 font-mono mt-0.5">
              <span>-30% (Seca severa)</span>
              <span>0% (Normal)</span>
              <span>+20% (Fartura)</span>
            </div>
          </div>
        </div>

        {/* Card 4: Geopolítica & Embargos */}
        <div className="bg-stone-950/70 border border-stone-800/80 rounded-lg p-4 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-stone-200 border-b border-stone-800 pb-2">
            <Globe2 className="w-4 h-4 text-amber-400" />
            <span>Geopolítica & Risco Sanitário</span>
          </div>

          <div className="flex items-center justify-between p-3 bg-stone-900 rounded-lg border border-stone-800">
            <div>
              <span className="text-xs font-semibold text-stone-200 block">Status de Embargo da China</span>
              <span className="text-[10px] text-stone-400">Suspensão voluntária ou protocolo sanitário de EEB</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={state.chinaEmbargoActive}
                onChange={(e) => onChange({ ...state, chinaEmbargoActive: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-stone-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-600"></div>
            </label>
          </div>

          <div>
            <label className="text-xs text-stone-400 block mb-1">Nível de Alerta Sanitário Global:</label>
            <div className="grid grid-cols-4 gap-1">
              {(['baixo', 'moderado', 'alto', 'critico'] as const).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => onChange({ ...state, sanitaryRiskLevel: lvl })}
                  className={`py-1.5 text-[11px] font-semibold rounded capitalize border transition-all ${
                    state.sanitaryRiskLevel === lvl
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : 'bg-stone-900 text-stone-400 border-stone-800 hover:text-stone-200'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Card 5: Proteínas Concorrentes (Frango & Suíno) */}
        <div className="bg-stone-950/70 border border-stone-800/80 rounded-lg p-4 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-stone-200 border-b border-stone-800 pb-2">
            <Beef className="w-4 h-4 text-amber-400" />
            <span>Elasticidade Frango / Suíno</span>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-stone-400">Diferencial Preço Frango/Suíno:</span>
              <span className="font-mono font-bold text-amber-300">
                {state.poultrySwineSpread >= 0 ? `+${state.poultrySwineSpread}%` : `${state.poultrySwineSpread}%`}
              </span>
            </div>
            <input
              type="range"
              min="-20"
              max="30"
              step="1"
              value={state.poultrySwineSpread}
              onChange={(e) => onChange({ ...state, poultrySwineSpread: parseInt(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-stone-500 font-mono mt-0.5">
              <span>-20% (Frango muito barato)</span>
              <span>Neutro</span>
              <span>+30% (Frango caro)</span>
            </div>
            <span className="text-[10px] text-stone-500 block mt-2">
              Calibrado automaticamente pela API oficial IPCA/IBGE (Carnes vs Frango/Suíno). Valores negativos indicam proteínas concorrentes mais baratas que a carne bovina no varejo.
            </span>
          </div>
        </div>

        {/* Card 6: Confinamento & Custos Operacionais */}
        <div className="bg-stone-950/70 border border-stone-800/80 rounded-lg p-4 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-stone-200 border-b border-stone-800 pb-2">
            <CalendarCheck className="w-4 h-4 text-amber-400" />
            <span>Custo da Diária de Cocho</span>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-stone-400">Diária de Cocho (Alim. + Operacional):</span>
              <span className="font-mono font-bold text-amber-300">R$ {state.confinementCostDay.toFixed(2)}/cab</span>
            </div>
            <input
              type="range"
              min="9.00"
              max="24.00"
              step="0.50"
              value={state.confinementCostDay}
              onChange={(e) => onChange({ ...state, confinementCostDay: parseFloat(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-stone-500 font-mono mt-0.5">
              <span>R$ 9.00</span>
              <span>R$ 13.80 (Média)</span>
              <span>R$ 24.00</span>
            </div>
            <span className="text-[10px] text-stone-500 block mt-2">
              Calcula o ponto de equilíbrio dos lotes de terminação em cocho no período de 90 dias.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
