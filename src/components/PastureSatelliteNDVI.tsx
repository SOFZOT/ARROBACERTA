import React, { useState } from 'react';
import { PASTURE_NDVI_DATA } from '../data/mockHistoricalData';
import { NdviBiomeData, RegionKey } from '../types/cattle';
import { 
  Satellite, 
  Flame, 
  Trees, 
  AlertTriangle, 
  CheckCircle2, 
  Info,
  Calendar,
  Layers,
  ArrowUpRight
} from 'lucide-react';

interface PastureSatelliteNDVIProps {
  onSelectRegion?: (regionId: RegionKey) => void;
}

export const PastureSatelliteNDVI: React.FC<PastureSatelliteNDVIProps> = ({ onSelectRegion }) => {
  const [selectedBiome, setSelectedBiome] = useState<string>('all');
  const [activeItem, setActiveItem] = useState<NdviBiomeData>(PASTURE_NDVI_DATA[0]);

  const filteredData = selectedBiome === 'all'
    ? PASTURE_NDVI_DATA
    : PASTURE_NDVI_DATA.filter((d) => {
        const biomeLower = d.biome.toLowerCase();
        if (selectedBiome === 'Amazônia') {
          return biomeLower.includes('amazôn');
        }
        return biomeLower.includes(selectedBiome.toLowerCase());
      });

  const displayedItem =
    filteredData.find((d) => d.regionId === activeItem.regionId) ||
    filteredData[0] ||
    PASTURE_NDVI_DATA[0];

  const getConditionColor = (condition: string) => {
    switch (condition) {
      case 'Excelente': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      case 'Adequada': return 'text-sky-400 bg-sky-500/10 border-sky-500/20';
      case 'Em Alerta de Seca': return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'Degradação Severa': return 'text-rose-400 bg-rose-500/10 border-rose-500/20';
      default: return 'text-stone-300 bg-stone-800 border-stone-700';
    }
  };

  const getRiskBadge = (risk: string) => {
    switch (risk) {
      case 'Baixo': return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      case 'Moderado': return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      case 'Alto': return 'bg-orange-500/15 text-orange-300 border-orange-500/30';
      case 'Iminente': return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
      default: return 'bg-stone-800 text-stone-300 border-stone-700';
    }
  };

  return (
    <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 sm:p-6 shadow-sm">
      {/* Cabeçalho */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-400">
            <span>SENSORIAMENTO REMOTO ORBITAL</span>
            <span>·</span>
            <span className="text-amber-400">SENTINEL-2 & NASA MODIS (NDVI 10M)</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
            Índice de Pastagem via Satélite & Risco de Desova
          </h2>
          <p className="text-xs text-stone-400 mt-1 max-w-2xl">
            Quando o capim seca, o produtor é forçado a desovar o gado nos frigoríficos para não perder peso. Nosso modelo rastreia a quebra de pastagem antes que a enxurrada de oferta chegue ao mercado físico.
          </p>
        </div>

        {/* Filtros rápidos de Bioma */}
        <div className="flex flex-wrap items-center gap-1 bg-stone-950 p-1 rounded-lg border border-stone-800">
          <button
            onClick={() => setSelectedBiome('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              selectedBiome === 'all'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            Todos os Polos
          </button>
          <button
            onClick={() => setSelectedBiome('Cerrado')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              selectedBiome === 'Cerrado'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            Cerrado / MATOPIBA
          </button>
          <button
            onClick={() => setSelectedBiome('Amazônia')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              selectedBiome === 'Amazônia'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            Amazônia / Norte
          </button>
          <button
            onClick={() => setSelectedBiome('Pantanal')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              selectedBiome === 'Pantanal'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            Pantanal
          </button>
          <button
            onClick={() => setSelectedBiome('Pampa')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              selectedBiome === 'Pampa'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            Bioma Pampa (RS)
          </button>
        </div>
      </div>

      {/* Grid Principal: Lista de Polos + Detalhe Orbital */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-5">
        {/* Coluna 1 & 2: Tabela de Monitoramento dos Polos Pecuários */}
        <div className="lg:col-span-2 space-y-3">
          <span className="text-xs font-semibold text-stone-300 block mb-2">
            Polos Produtores Pecuários Monitorados 24/7 por Satélite:
          </span>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-stone-800 text-stone-400 font-semibold bg-stone-950/60">
                  <th className="py-2.5 px-3">Região / Polo</th>
                  <th className="py-2.5 px-3">Bioma</th>
                  <th className="py-2.5 px-3 text-right">NDVI Atual</th>
                  <th className="py-2.5 px-3 text-right">Desvio 10 anos</th>
                  <th className="py-2.5 px-3">Condição Pasto</th>
                  <th className="py-2.5 px-3">Risco de Desova</th>
                  <th className="py-2.5 px-3 text-center">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/60 font-mono">
                {filteredData.map((item) => {
                  const isSelected = displayedItem.regionId === item.regionId;
                  return (
                    <tr
                      key={item.regionId}
                      onClick={() => setActiveItem(item)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-amber-500/10' : 'hover:bg-stone-800/40'
                      }`}
                    >
                      <td className="py-3 px-3 font-sans font-bold text-stone-200">
                        {item.regionName}
                      </td>
                      <td className="py-3 px-3 font-sans text-stone-400 text-[11px]">
                        {item.biome}
                      </td>
                      <td className="py-3 px-3 text-right text-stone-100 font-bold tabular-nums">
                        {item.currentNdvi.toFixed(2)}
                      </td>
                      <td className={`py-3 px-3 text-right font-bold tabular-nums ${
                        item.deviationPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}>
                        {item.deviationPercent >= 0 ? `+${item.deviationPercent.toFixed(1)}%` : `${item.deviationPercent.toFixed(1)}%`}
                      </td>
                      <td className="py-3 px-3 font-sans">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${getConditionColor(item.pastureCondition)}`}>
                          {item.pastureCondition}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-sans">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${getRiskBadge(item.forcedSlaughterRisk)}`}>
                          {item.forcedSlaughterRisk}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-sans">
                        {onSelectRegion && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectRegion(item.regionId);
                            }}
                            className="text-amber-400 hover:text-amber-300 text-[11px] font-semibold underline flex items-center justify-center gap-0.5"
                          >
                            <span>Prever</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-stone-950/70 border border-stone-800/80 rounded-lg text-xs text-stone-300 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Como o modelo cruza o NDVI com o preço futuro:</strong> Regiões com desvio de NDVI inferior a -10% e risco de desova "Alto" ou "Iminente" sofrem pressão vendedora de animais terminados a pasto em 15 a 30 dias. O modelo antecipa aumento na escala dos frigoríficos locais em +2.5 dias, amortecendo a cotação da arroba.
            </p>
          </div>
        </div>

        {/* Coluna 3: Radar Detalhado do Polo Selecionado */}
        <div className="bg-stone-950 border border-amber-500/30 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <span className="text-xs font-semibold text-amber-400">DETALHE ORBITAL DO POLO</span>
              <Satellite className="w-4 h-4 text-amber-400" />
            </div>

            <div className="mt-4">
              <span className="text-base font-bold text-white block">{displayedItem.regionName}</span>
              <span className="text-xs text-stone-400">{displayedItem.biome}</span>

              {/* Card de Vigor Vegetativo */}
              <div className="mt-4 p-3.5 bg-stone-900/80 rounded-lg border border-stone-800">
                <div className="flex justify-between items-baseline">
                  <span className="text-xs text-stone-400">NDVI Médio Atual:</span>
                  <span className="text-xl font-bold font-mono text-white tabular-nums">
                    {displayedItem.currentNdvi.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-baseline mt-1">
                  <span className="text-[11px] text-stone-400">Média Histórica (2016-2025):</span>
                  <span className="text-xs font-mono text-stone-300 tabular-nums">
                    {displayedItem.historic10yNdvi.toFixed(2)}
                  </span>
                </div>

                {/* Barra de progresso do NDVI */}
                <div className="mt-3">
                  <div className="w-full h-2.5 bg-stone-800 rounded-full overflow-hidden flex">
                    <div
                      className={`h-full ${
                        displayedItem.currentNdvi >= 0.65
                          ? 'bg-emerald-500'
                          : displayedItem.currentNdvi >= 0.55
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${displayedItem.currentNdvi * 100}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-stone-500 font-mono mt-1">
                    <span>0.00 (Solo Exposto)</span>
                    <span>0.50</span>
                    <span>1.00 (Biomassa Máx.)</span>
                  </div>
                </div>
              </div>

              {/* Indicadores de Rebanho e Capacidade */}
              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between p-2.5 bg-stone-900/50 rounded border border-stone-800/80">
                  <span className="text-stone-400">Rebanho Estimado no Polo:</span>
                  <span className="font-mono font-bold text-stone-200">
                    {displayedItem.herdVolumeHead.toFixed(1)} milhões de cab.
                  </span>
                </div>

                <div className="flex justify-between p-2.5 bg-stone-900/50 rounded border border-stone-800/80">
                  <span className="text-stone-400">Capacidade de Suporte Restante:</span>
                  <span className="font-mono font-bold text-amber-300">
                    ~{displayedItem.estimatedDaysToGrassExhaustion} dias de pastejo
                  </span>
                </div>

                <div className="flex justify-between p-2.5 bg-stone-900/50 rounded border border-stone-800/80">
                  <span className="text-stone-400">Sensores Utilizados:</span>
                  <span className="font-mono text-[10px] text-stone-400 truncate max-w-[170px]">
                    {displayedItem.satelliteSensor}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-stone-800 text-[11px] text-stone-500 flex justify-between">
            <span>Passagem orbital: cada 5 dias</span>
            <span>Resolução: 10m píxel</span>
          </div>
        </div>
      </div>
    </div>
  );
};
