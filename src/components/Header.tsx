import React from 'react';
import { RegionKey } from '../types/cattle';
import { REGIONS } from '../data/mockHistoricalData';
import {
  TrendingUp,
  MapPin,
  RotateCcw,
  Wifi,
  WifiOff,
  BookOpen,
  Menu,
} from 'lucide-react';

interface HeaderProps {
  selectedRegion: RegionKey;
  setSelectedRegion: (region: RegionKey) => void;
  onResetWhatIf: () => void;
  isModified: boolean;
  isOfflineMode: boolean;
  setIsOfflineMode: (val: boolean) => void;
  onShowWelcome?: () => void;
  onOpenDidacticGuide?: () => void;
  onToggleMobileMenu?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  selectedRegion,
  setSelectedRegion,
  onResetWhatIf,
  isModified,
  isOfflineMode,
  setIsOfflineMode,
  onShowWelcome,
  onOpenDidacticGuide,
  onToggleMobileMenu,
}) => {
  return (
    <header className="border-b sticky top-0 z-40 backdrop-blur-md bg-stone-900/90 border-stone-800 text-stone-100 transition-colors">
      {/* Barra superior de status e controles de campo */}
      <div className="w-full px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Esquerda: Botão Menu Mobile + Marca */}
        <div className="flex items-center gap-2.5 shrink-0">
          {onToggleMobileMenu && (
            <button
              type="button"
              onClick={onToggleMobileMenu}
              className="lg:hidden p-2 rounded-lg border border-stone-800 bg-stone-950/80 text-stone-200 hover:text-amber-300 hover:border-amber-500/40 transition-colors cursor-pointer"
              aria-label="Abrir menu lateral"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}

          <div
            onClick={onShowWelcome}
            className="flex items-center gap-3 shrink-0 cursor-pointer group"
            title="Clique para voltar à tela de inicialização"
          >
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-white shadow-sm border border-amber-400/40 group-hover:scale-105 transition-transform">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white flex items-center gap-2 group-hover:text-amber-200 transition-colors">
                BovAnalytics{' '}
                <span className="hidden sm:inline text-xs font-semibold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  AgriTech Pro
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Direita: Controles rápidos de campo */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {/* Botão Guia Didático & Apoio à Decisão */}
          {onOpenDidacticGuide && (
            <button
              onClick={onOpenDidacticGuide}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20 transition-all cursor-pointer shadow-sm shrink-0"
              title="Abrir Enciclopédia & Guia Didático do Pecuarista"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Guia Didático</span>
            </button>
          )}

          {/* Toggle Modo Offline */}
          <button
            onClick={() => setIsOfflineMode(!isOfflineMode)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all shrink-0 cursor-pointer ${
              isOfflineMode
                ? 'bg-orange-500/20 text-orange-300 border-orange-500/50'
                : 'bg-stone-950/80 text-stone-400 border-stone-800 hover:text-stone-200'
            }`}
            title="Simular uso no curral sem sinal de internet"
          >
            {isOfflineMode ? (
              <WifiOff className="w-3.5 h-3.5 text-orange-400" />
            ) : (
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
            )}
            <span className="hidden sm:inline">{isOfflineMode ? 'Offline (04h AM)' : 'Online'}</span>
          </button>

          {/* Seletor de Praça Pecuária */}
          <div className="flex items-center gap-1.5 bg-stone-950/80 border border-stone-800 rounded-lg px-3 py-1.5 shrink-0">
            <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <label htmlFor="region-select" className="text-xs text-stone-400 font-medium whitespace-nowrap">
              Praça:
            </label>
            <select
              id="region-select"
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value as RegionKey)}
              className="bg-transparent text-xs font-semibold text-stone-100 focus:outline-none cursor-pointer"
            >
              {Object.values(REGIONS).map((reg) => (
                <option key={reg.id} value={reg.id} className="bg-stone-900 text-stone-200">
                  {reg.id} - {reg.name.split('(')[0].trim()} (R$ {reg.currentFatCattlePrice.toFixed(2)}/@)
                </option>
              ))}
            </select>
          </div>

          {isModified && (
            <button
              onClick={onResetWhatIf}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-amber-300 hover:text-amber-200 bg-amber-500/10 hover:bg-amber-500/20 rounded-lg border border-amber-500/30 transition-colors shrink-0 cursor-pointer"
              title="Restaurar parâmetros padrão do mercado"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Restaurar</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
