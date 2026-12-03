import React, { useState } from 'react';
import { 
  Smartphone, 
  Sun, 
  WifiOff, 
  TrendingUp, 
  Scale, 
  ShieldCheck, 
  Bell, 
  MapPin, 
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers
} from 'lucide-react';

export const MobileJourneyPreview: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<number>(1);

  const journeySteps = [
    {
      id: 1,
      time: '06:30',
      moment: 'Café da Manhã na Sede',
      title: 'Briefing Matinal & Abertura da Arroba',
      description: 'O pecuarista recebe uma notificação push simplificada com a cotação balcão da sua região, status das escalas frigoríficas e o viés preditivo do dia.',
      screenContent: {
        badge: 'BRIEFING DIÁRIO · RS (PAMPA) & CENTRO-OESTE',
        mainVal: 'R$ 334,50/@',
        subVal: '+R$ 3,20 no novilho precoce',
        scaleVal: 'Escalas locais curtas: 6,5 dias úteis',
        action: 'Frigoríficos pagando prêmio para raças britânicas Angus/Hereford. Firmeza no mercado físico.',
      }
    },
    {
      id: 2,
      time: '09:15',
      moment: 'No Curral / Na Mangueira (Offline)',
      title: 'Auditoria de Lote & Relação de Troca',
      description: 'Mesmo sem sinal 4G, o app funciona via Service Worker e SQLite/IndexedDB local. O produtor digita o peso médio do lote e vê a relação de troca exata.',
      screenContent: {
        badge: 'MODO OFFLINE ATIVO · NA MANGUEIRA',
        mainVal: '2,12 Terneiros',
        subVal: 'Troca por 1 Boi Gordo (18@)',
        scaleVal: 'Poder de compra: +6% acima da média histórica',
        action: 'RECOMENDAÇÃO: Venda o lote gordo terminado no azevém e compre a reposição nos remates.',
      }
    },
    {
      id: 3,
      time: '14:00',
      moment: 'No Pasto / Vistoria de Campo',
      title: 'Alerta Antecipado de Vigor de Pastagem (NDVI)',
      description: 'O satélite Sentinel-2 detecta anomalia de NDVI no Bioma Pampa ou Cerrado e envia alerta de capacidade de suporte de pasto.',
      screenContent: {
        badge: 'ALERTA ORBITAL · SENTINEL-2 (NDVI 0.66)',
        mainVal: 'Pasto de Inverno em Pleno Vigor',
        subVal: 'Capacidade de suporte estendida por 110 dias',
        scaleVal: 'GMD estimado no azevém: 1,25 kg/dia',
        action: 'ESTRATÉGIA: Reter lotes a pasto para atingir peso nobre de carcaça.',
      }
    },
    {
      id: 4,
      time: '17:30',
      moment: 'No Escritório / Fechamento',
      title: 'Trava de Hedge B3 ou Venda Direta',
      description: 'Com a curva projetada de 90 dias e a margem de confinamento na tela, o pecuarista executa o hedge ou fecha o contrato a termo com o frigorífico.',
      screenContent: {
        badge: 'DECISÃO ESTRATÉGICA FINAL',
        mainVal: 'Margem R$ 420/cab',
        subVal: 'Ponto de equilíbrio garantido a R$ 295/@',
        scaleVal: 'Trava de Put B3 sugerida: R$ 310,00',
        action: 'BLINDAGEM CONCLUÍDA: Lucro travado contra choques geopolíticos ou embargos.',
      }
    },
  ];

  const activeStepData = journeySteps.find(s => s.id === currentStep) || journeySteps[0];

  return (
    <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 sm:p-6 shadow-sm">
      {/* Cabeçalho */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-400">
            <span>EXPERIÊNCIA DO USUÁRIO NO CAMPO</span>
            <span>·</span>
            <span className="text-amber-400">MOBILE UX & JORNADA DO PECUARISTA</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
            Jornada do Produtor: Da Alvorada à Tomada de Decisão
          </h2>
          <p className="text-xs text-stone-400 mt-1 max-w-2xl">
            Projetado com zero jargões acadêmicos, contraste adaptado para uso sob sol forte na fazenda e funcionamento offline-first na mangueira sem sinal de internet.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-stone-400 bg-stone-950 px-3 py-1.5 rounded-lg border border-stone-800">
          <Sun className="w-3.5 h-3.5 text-amber-400" />
          <span>Alto Contraste Solar</span>
          <span className="text-stone-600">·</span>
          <WifiOff className="w-3.5 h-3.5 text-emerald-400" />
          <span>Offline PWA</span>
        </div>
      </div>

      {/* Grid: Etapas da Jornada + Simulador de Tela Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 items-start">
        {/* Lado Esquerdo: Timeline Interativa da Jornada (7 colunas) */}
        <div className="lg:col-span-7 space-y-3.5">
          <span className="text-xs font-semibold text-stone-300 block mb-1">
            Selecione um momento do dia do pecuarista:
          </span>

          {journeySteps.map((step) => {
            const isSelected = step.id === currentStep;
            return (
              <div
                key={step.id}
                onClick={() => setCurrentStep(step.id)}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-amber-500/10 border-amber-500/50 shadow-sm'
                    : 'bg-stone-950/70 border-stone-800 hover:border-stone-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-stone-900 text-amber-400 border border-stone-800">
                      {step.time}
                    </span>
                    <span className="text-xs font-semibold text-stone-400">
                      {step.moment}
                    </span>
                  </div>
                  {isSelected && (
                    <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                      Visualizando no App <ArrowRight className="w-3 h-3" />
                    </span>
                  )}
                </div>

                <h3 className="text-sm font-bold text-white mt-2">
                  {step.title}
                </h3>
                <p className="text-xs text-stone-300 mt-1 leading-relaxed">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Lado Direito: Mockup Interativo de Smartphone (5 colunas) */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="w-[320px] rounded-[36px] bg-stone-950 border-[6px] border-stone-800 p-4 shadow-2xl relative overflow-hidden">
            {/* Notch superior do smartphone */}
            <div className="w-24 h-4 bg-stone-800 rounded-b-xl mx-auto -mt-4 mb-4 flex items-center justify-center">
              <div className="w-2.5 h-2.5 rounded-full bg-stone-900" />
            </div>

            {/* Tela Interna do App */}
            <div className="space-y-4 text-xs font-sans">
              {/* Header do App Mobile */}
              <div className="flex items-center justify-between border-b border-stone-800/80 pb-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-5 h-5 rounded bg-amber-500 flex items-center justify-center text-[10px] font-bold text-stone-950">
                    B
                  </div>
                  <span className="font-bold text-stone-200">BovAnalytics Mobile</span>
                </div>
                <div className="flex items-center gap-1.5 text-stone-400 font-mono text-[10px]">
                  <Clock className="w-3 h-3 text-amber-400" />
                  <span>{activeStepData.time}</span>
                </div>
              </div>

              {/* Badge de Contexto */}
              <div className="text-[10px] font-bold text-amber-400 uppercase tracking-wide">
                {activeStepData.screenContent.badge}
              </div>

              {/* Card Principal da Tela Mobile */}
              <div className="p-4 bg-stone-900 rounded-2xl border border-stone-800 space-y-1.5">
                <span className="text-[11px] text-stone-400">Indicador Chave</span>
                <div className="text-2xl font-extrabold text-white font-mono tabular-nums">
                  {activeStepData.screenContent.mainVal}
                </div>
                <div className="text-xs text-emerald-400 font-semibold">
                  {activeStepData.screenContent.subVal}
                </div>
                <div className="text-[11px] text-stone-400 pt-2 border-t border-stone-800/80">
                  {activeStepData.screenContent.scaleVal}
                </div>
              </div>

              {/* Caixa de Ação do Produtor */}
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-1">
                <div className="flex items-center gap-1.5 text-amber-400 font-bold text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Decisão Recomendada</span>
                </div>
                <p className="text-[11px] text-stone-200 leading-normal">
                  {activeStepData.screenContent.action}
                </p>
              </div>

              {/* Botão de Ação Direta Mobile */}
              <button className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 shadow-sm">
                <span>Executar no Mercado</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              {/* Barra de Navegação Inferior Mobile */}
              <div className="pt-2 border-t border-stone-800 flex justify-around text-stone-500 text-[10px]">
                <span className="text-amber-400 font-bold">Cotação</span>
                <span>Reposição</span>
                <span>Pasto Sat</span>
                <span>Alertas</span>
              </div>
            </div>

            {/* Barra Home inferior */}
            <div className="w-28 h-1 bg-stone-700 rounded-full mx-auto mt-4" />
          </div>
        </div>
      </div>
    </div>
  );
};
