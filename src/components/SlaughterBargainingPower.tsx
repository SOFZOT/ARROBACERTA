import React, { useState } from 'react';
import { RegionKey, UserProfileMode } from '../types/cattle';
import { REGIONS } from '../data/mockHistoricalData';
import { DidacticTooltip } from './DidacticTooltip';
import { DIDACTIC_DICTIONARY } from '../data/didacticExplanations';
import {
  Handshake,
  Building2,
  Scale,
  DollarSign,
  Clock,
  Users,
  Calculator,
  MapPin,
  Eye,
  EyeOff
} from 'lucide-react';

interface SlaughterBargainingPowerProps {
  selectedRegion: RegionKey;
  regionName: string;
  effectiveSlaughterScaleDays: number;
  currentFatPrice: number;
  projectedFat30d: number;
  chinaEmbargoActive: boolean;
  pastureNdviDrought: number;
  profileMode?: UserProfileMode;
  onSelectRegion?: (region: RegionKey) => void;
  onNavigateTab: (tab: string) => void;
  onOpenBatchCalculator?: () => void;
}

export const SlaughterBargainingPower: React.FC<SlaughterBargainingPowerProps> = ({
  selectedRegion,
  regionName,
  effectiveSlaughterScaleDays,
  currentFatPrice,
  projectedFat30d,
  chinaEmbargoActive,
  pastureNdviDrought,
  profileMode = 'rancher',
  onSelectRegion,
  onNavigateTab,
  onOpenBatchCalculator,
}) => {
  const [isRegionsExpanded, setIsRegionsExpanded] = useState<boolean>(false);
  const isRancher = profileMode === 'rancher';

  // Escala em dias úteis: de 3 dias (curral vazio, máximo poder do produtor) a 15 dias (curral lotado, máximo poder do frigorífico)
  const clampedDays = Math.min(15, Math.max(3, effectiveSlaughterScaleDays));
  // Posição no medidor (0% = Produtor manda totalmente [3d], 50% = Equilíbrio [8.5d], 100% = Frigorífico manda totalmente [15d])
  const gaugePositionPercent = Math.min(96, Math.max(4, ((clampedDays - 3) / (15 - 3)) * 100));

  // Score do produtor (0 a 100): quanto menor a escala, maior o poder do pecuarista
  let rancherPowerScore = Math.round(Math.max(10, Math.min(95, 100 - ((clampedDays - 3) / 12) * 85)));
  if (chinaEmbargoActive) rancherPowerScore = Math.max(8, rancherPowerScore - 22);
  if (pastureNdviDrought > 15) rancherPowerScore = Math.max(10, rancherPowerScore - 12);

  // Classificação do poder de barganha
  const getBargainingProfile = () => {
    if (chinaEmbargoActive) {
      return {
        owner: 'FRIGORÍFICO NO COMANDO (CHOQUE EXTERNO)',
        shortTag: '🔴 Pressão de Baixa Severa',
        badgeStyle: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
        borderStyle: 'border-rose-500/30',
        glowBg: 'from-rose-950/30 via-stone-900 to-stone-900',
        headline: isRancher
          ? 'Indústria travou compras por embargo. Não entregue no susto sem piso garantido.'
          : 'Choque exógeno de demanda (embargo) anula poder de retenção no curto prazo.',
        corralStatus: 'Frigoríficos recuam balcão e reduzem ritmo de abate para proteger margem.',
        agioTip: 'Evite fechar no balcão à vista sem referência; espere reprecificação ou acione trava B3 (PUT).',
        paymentTip: 'Exija garantia bancária/depósito antecipado caso embarque lotes urgentes.',
        deliveryTip: 'Segure gado com pasto/silagem disponível e use contrato a termo para diluir risco.',
        spreadEstimate: '-R$ 10,00 a -R$ 18,00/@ de pressão',
      };
    }

    if (effectiveSlaughterScaleDays <= 7.0) {
      return {
        owner: 'PECUARISTA NO COMANDO DA MESA',
        shortTag: '🟢 Currais Curtos / Falta Boi',
        badgeStyle: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        borderStyle: 'border-emerald-500/35',
        glowBg: 'from-emerald-950/30 via-stone-900 to-stone-900',
        headline: isRancher
          ? `Currais dos frigoríficos com apenas ${effectiveSlaughterScaleDays.toFixed(1)} dias! Falta boi pronto e você dita o preço.`
          : `Escala de abate comprimida (${effectiveSlaughterScaleDays.toFixed(1)} d.u.) eleva o custo de ociosidade industrial e favorece ágio ao produtor.`,
        corralStatus: `Indústria precisa comprar hoje para não parar a linha de abate na próxima semana.`,
        agioTip: isRancher
          ? 'Peça de +R$ 3,00 a +R$ 6,00/@ acima da tabela do dia. Não aceite o primeiro preço do comprador.'
          : 'Elasticidade positiva de escala sugere prêmio de +1,5% a +2,5% sobre indicador base.',
        paymentTip: 'Exija pagamento À VISTA (ou 2 a 7 dias) e frete integral por conta do frigorífico.',
        deliveryTip: selectedRegion === 'RS'
          ? 'Valorize novilhos britânicos (Angus/Hereford) com premiação de carcaça precoce.'
          : 'Lotes padrão exportação (Boi China / até 4 dentes) têm ágio extra imediato na negociação.',
        spreadEstimate: '+R$ 3,00 a +R$ 6,50/@ acima do balcão',
      };
    }

    if (effectiveSlaughterScaleDays <= 9.8) {
      return {
        owner: 'BRAÇO DE FERRO EQUILIBRADO',
        shortTag: '🟡 Escala Média / Negociação Técnica',
        badgeStyle: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        borderStyle: 'border-amber-500/30',
        glowBg: 'from-amber-950/20 via-stone-900 to-stone-900',
        headline: isRancher
          ? `Frigoríficos têm boi garantido para ${effectiveSlaughterScaleDays.toFixed(1)} dias. Mercado empatado: quem pesquisar melhor fecha negócio acima da média.`
          : `Escalas próximas do ponto neutro (${effectiveSlaughterScaleDays.toFixed(1)} d.u.). Dispersão regional de preços favorece arbitragem entre plantas.`,
        corralStatus: 'Currais abastecidos para pouco mais de 1 semana e meia; indústria testa ofertas sem desespero.',
        agioTip: 'Cote com pelo menos 3 compradores diferentes e confira os preços fechados no Waze do Boi antes de bater o martelo.',
        paymentTip: 'Negocie prazo máximo de 15 a 20 dias ou bonificação por rendimento de carcaça acima de 53%.',
        deliveryTip: 'Se o pasto está bom e o milho estável, simule esperar 30 dias para ganhar peso e tentar escala mais curta.',
        spreadEstimate: 'De -R$ 1,00 a +R$ 2,50/@ conforme lote',
      };
    }

    return {
      owner: 'FRIGORÍFICO NO COMANDO (CURRAL CHEIO)',
      shortTag: '🔴 Escala Longa / Pressão de Baixa',
      badgeStyle: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
      borderStyle: 'border-rose-500/30',
      glowBg: 'from-rose-950/25 via-stone-900 to-stone-900',
      headline: isRancher
        ? `Currais cheios com ${effectiveSlaughterScaleDays.toFixed(1)} dias de abate garantidos. O comprador está confortável e tentando derrubar o preço.`
        : `Folga nas escalas (${effectiveSlaughterScaleDays.toFixed(1)} d.u.) transfere o poder de precificação à indústria, aumentando o deságio no spot.`,
      corralStatus: 'Planta com programação de embarque folgada por mais de 2 semanas; indústria alonga prazos.',
      agioTip: 'Evite vender lote inteiro no mercado à vista sob pressão. Negocie apenas animais terminados que já estão perdendo eficiência.',
      paymentTip: 'Atenção redobrada: frigoríficos tentam empurrar 30 a 45 dias de prazo e descontar frete/quebra.',
      deliveryTip: 'Se houver reserva de pasto, retenha ou trave preço mínimo na B3. Se precisar embarcar, busque nicho Boi China/cota.',
      spreadEstimate: '-R$ 3,00 a -R$ 7,00/@ de deságio no balcão',
    };
  };

  const profile = getBargainingProfile();

  // Praças de referência para o comparativo rápido de escalas
  const benchmarkKeys: RegionKey[] = ['RS', 'MG', 'SP', 'MS', 'GO', 'BA', 'TO', 'MA', 'MT', 'PA', 'RO', 'AM', 'AC', 'RR'];
  const priceDelta30d = projectedFat30d - currentFatPrice;

  return (
    <section
      aria-label="Indicador de Poder de Barganha com o Frigorífico"
      className={`rounded-2xl border bg-gradient-to-br ${profile.glowBg} ${profile.borderStyle} p-5 sm:p-6 shadow-xl transition-all`}
    >
      {/* Cabeçalho */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-stone-800/80">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-stone-950 text-amber-300 border border-stone-700">
              <Handshake className="w-3.5 h-3.5 text-amber-400" />
              <span>{isRancher ? 'QUEM MANDA NA NEGOCIAÇÃO HOJE?' : 'PODER DE BARGANHA INDÚSTRIA vs PRODUTOR'}</span>
            </span>

            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold border ${profile.badgeStyle}`}>
              {profile.shortTag}
            </span>

            <DidacticTooltip content={DIDACTIC_DICTIONARY.escalaAbate} />
          </div>

          <h3 className="text-lg sm:text-xl font-extrabold text-white tracking-tight pt-1">
            {profile.owner}
          </h3>
          <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-3xl">
            {profile.headline}
          </p>
        </div>

        {/* Bloco Numérico de Escala e Força na Mesa */}
        <div className="flex items-stretch gap-3 shrink-0">
          <div className="bg-stone-950/85 border border-stone-800 rounded-xl px-4 py-3 flex flex-col justify-center min-w-[140px]">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">
                Escala em {selectedRegion}
              </span>
              <DidacticTooltip content={DIDACTIC_DICTIONARY.escalaAbate} />
            </div>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl font-black font-mono tabular-nums text-white">
                {effectiveSlaughterScaleDays.toFixed(1)}
              </span>
              <span className="text-xs font-semibold text-stone-400">dias úteis</span>
            </div>
            <span className="text-[10px] text-stone-500 mt-0.5 truncate max-w-[160px]">
              {regionName}
            </span>
          </div>

          <div className="bg-stone-950/85 border border-stone-800 rounded-xl px-4 py-3 flex flex-col justify-center min-w-[145px]">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">
                {isRancher ? 'Força do Produtor' : 'Barganha Score'}
              </span>
              <DidacticTooltip content={DIDACTIC_DICTIONARY.forcaBarganhaProdutor} />
            </div>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className={`text-2xl font-black font-mono tabular-nums ${
                rancherPowerScore >= 60 ? 'text-emerald-400' : rancherPowerScore >= 40 ? 'text-amber-300' : 'text-rose-400'
              }`}>
                {rancherPowerScore}%
              </span>
              <span className="text-[11px] font-medium text-stone-400">na mesa</span>
            </div>
            <span className="text-[10px] text-stone-400 mt-0.5">
              {profile.spreadEstimate}
            </span>
          </div>
        </div>
      </div>

      {/* Termômetro Visual: Cabo de Guerra Currais Vazios vs Cheios */}
      <div className="py-5 space-y-3">
        <div className="flex items-center justify-between text-xs font-bold">
          <div className="flex items-center gap-1.5 text-emerald-400">
            <span className="text-base">🤠</span>
            <span>{isRancher ? 'Curral Vazio (Produtor Dita o Preço)' : 'Escala Curta (< 7d)'}</span>
          </div>
          <div className="hidden sm:flex items-center gap-1 text-amber-300 text-[11px]">
            <Scale className="w-3.5 h-3.5" />
            <span>Zona Neutra (7–9,5 dias)</span>
          </div>
          <div className="flex items-center gap-1.5 text-rose-400 text-right">
            <span>{isRancher ? 'Curral Cheio (Frigorífico Pressiona)' : 'Escala Longa (> 10d)'}</span>
            <span className="text-base">🏭</span>
          </div>
        </div>

        {/* Barra Gradiente com Marcador */}
        <div className="relative pt-2 pb-4">
          <div className="h-4 w-full rounded-full overflow-hidden flex border border-stone-800 shadow-inner bg-stone-950">
            <div className="w-[36%] bg-gradient-to-r from-emerald-600 to-emerald-400/80" title="3 a 7 dias: Currais Curtos" />
            <div className="w-[24%] bg-gradient-to-r from-amber-500/80 to-amber-400/80" title="7 a 9,8 dias: Equilíbrio" />
            <div className="w-[40%] bg-gradient-to-r from-orange-500/80 to-rose-600" title="9,8 a 15+ dias: Currais Cheios" />
          </div>

          {/* Marcador da Praça Atual */}
          <div
            className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all duration-500"
            style={{ left: `${gaugePositionPercent}%` }}
          >
            <div className="w-6 h-6 rounded-full bg-white border-4 border-stone-950 shadow-lg ring-2 ring-amber-400 flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-stone-950" />
            </div>
            <div className="mt-1 px-2 py-0.5 rounded bg-stone-950 border border-stone-700 text-[10px] font-bold font-mono text-white whitespace-nowrap shadow">
              {selectedRegion}: {effectiveSlaughterScaleDays.toFixed(1)}d
            </div>
          </div>
        </div>

        <div className="flex justify-between text-[10px] text-stone-500 font-mono px-1">
          <span>3 dias (Falta Boi)</span>
          <span>6 dias</span>
          <span>8,5 dias (Média)</span>
          <span>11 dias</span>
          <span>15 dias (Lotado)</span>
        </div>
      </div>

      {/* Playbook de Mesa: 3 Recomendações Práticas de Negociação */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-2">
        <div className="bg-stone-950/70 border border-stone-800/90 rounded-xl p-4 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-amber-300">
            <span className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-amber-400 shrink-0" />
              <span>1. Preço & Ágio na Arroba</span>
            </span>
            <DidacticTooltip content={DIDACTIC_DICTIONARY.barganhaAgio} />
          </div>
          <p className="text-xs text-stone-300 leading-relaxed">
            {profile.agioTip}
          </p>
        </div>

        <div className="bg-stone-950/70 border border-stone-800/90 rounded-xl p-4 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-sky-300">
            <span className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-400 shrink-0" />
              <span>2. Prazo de Pagamento & Frete</span>
            </span>
            <DidacticTooltip content={DIDACTIC_DICTIONARY.barganhaPrazoFrete} />
          </div>
          <p className="text-xs text-stone-300 leading-relaxed">
            {profile.paymentTip}
          </p>
        </div>

        <div className="bg-stone-950/70 border border-stone-800/90 rounded-xl p-4 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-emerald-300">
            <span className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>3. Estratégia de Embarque</span>
            </span>
            <DidacticTooltip content={DIDACTIC_DICTIONARY.barganhaEmbarque} />
          </div>
          <p className="text-xs text-stone-300 leading-relaxed">
            {profile.deliveryTip}
          </p>
        </div>
      </div>

      {/* Comparativo Rápido entre Praças (Termômetro Regional das Escalas - recolhível) */}
      <div className="mt-4 pt-4 border-t border-stone-800/80 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-stone-300 flex-wrap">
            <MapPin className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {isRancher
                ? 'Como estão as escalas nos outros estados hoje? (14 Praças)'
                : 'Comparativo Interestadual de Escalas de Abate (14 Praças)'}
            </span>
            <DidacticTooltip content={DIDACTIC_DICTIONARY.comparativoPracasEscala} />
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-[11px] text-stone-400 font-mono">
              Tendência 30d em {selectedRegion}:{' '}
              <strong className={priceDelta30d >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                {priceDelta30d >= 0 ? '+' : ''}R$ {priceDelta30d.toFixed(2)}/@
              </strong>
            </span>
            <button
              type="button"
              onClick={() => setIsRegionsExpanded((prev) => !prev)}
              aria-expanded={isRegionsExpanded}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-950 hover:bg-stone-800 border border-stone-700 text-stone-300 hover:text-amber-300 text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
            >
              {isRegionsExpanded ? (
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

        {isRegionsExpanded && (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {benchmarkKeys.map((key) => {
              const reg = REGIONS[key];
              if (!reg) return null;
              const days = key === selectedRegion ? effectiveSlaughterScaleDays : reg.currentSlaughterScaleDays;
              const isActive = key === selectedRegion;
              const statusColor =
                days <= 7.0
                  ? 'text-emerald-400 border-emerald-500/30'
                  : days <= 9.8
                  ? 'text-amber-300 border-amber-500/30'
                  : 'text-rose-400 border-rose-500/30';

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelectRegion && onSelectRegion(key)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    isActive
                      ? 'bg-amber-500/15 border-amber-500 ring-1 ring-amber-500/40'
                      : 'bg-stone-950/60 border-stone-800 hover:border-stone-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-white">{key}</span>
                    <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-stone-900 border ${statusColor}`}>
                      {days.toFixed(1)}d
                    </span>
                  </div>
                  <div className="text-[10px] text-stone-400 mt-1 truncate">
                    R$ {reg.currentFatCattlePrice.toFixed(0)}/@
                  </div>
                  <div className="text-[9px] font-semibold mt-0.5 truncate">
                    {days <= 7.0 ? (
                      <span className="text-emerald-400">🤠 Produtor forte</span>
                    ) : days <= 9.8 ? (
                      <span className="text-amber-400">⚖️ Empatado</span>
                    ) : (
                      <span className="text-rose-400">🏭 Frigorífico forte</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Rodapé de Ação Direta */}
      <div className="mt-4 pt-3 border-t border-stone-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-stone-400">
          💡 <strong>Dica de Ouro:</strong> {profile.corralStatus}
        </span>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => onNavigateTab('waze')}
            className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-amber-300 border border-stone-700 rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Checar Balcão dos Vizinhos ({selectedRegion})</span>
          </button>

          {onOpenBatchCalculator && (
            <button
              type="button"
              onClick={onOpenBatchCalculator}
              className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Calcular Espera do Lote</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
