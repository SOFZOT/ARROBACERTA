import React, { useState } from 'react';
import {
  TrendingUp,
  SlidersHorizontal,
  BrainCircuit,
  Satellite,
  Newspaper,
  Network,
  Smartphone,
  Users,
  ShieldCheck,
  Mic,
  Workflow,
  Award,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';

export interface SidebarNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isModified: boolean;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: 'emerald';
  showModifiedDot?: boolean;
}

const NAV_SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Decisão & Mercado',
    items: [
      {
        id: 'cockpit',
        label: 'Previsões & Decisão',
        icon: TrendingUp,
      },
      {
        id: 'what-if',
        label: 'Testar Cenários (E se...?)',
        icon: SlidersHorizontal,
        showModifiedDot: true,
      },
      {
        id: 'waze',
        label: 'Preços de Balcão (Waze)',
        icon: Users,
      },
      {
        id: 'portfolio',
        label: 'Minha Fazenda & Seguro B3',
        icon: ShieldCheck,
      },
      {
        id: 'audit',
        label: 'Prova Real (Acertos)',
        icon: Award,
        accent: 'emerald',
      },
    ],
  },
  {
    title: 'Inteligência & Monitoramento',
    items: [
      {
        id: 'xai',
        label: 'Por que o Preço Move?',
        icon: BrainCircuit,
      },
      {
        id: 'pasture',
        label: 'Pasto por Satélite',
        icon: Satellite,
      },
      {
        id: 'news',
        label: 'Notícias & Alertas',
        icon: Newspaper,
      },
    ],
  },
  {
    title: 'Campo & Engenharia',
    items: [
      {
        id: 'voice',
        label: 'Áudio no WhatsApp',
        icon: Mic,
      },
      {
        id: 'airflow',
        label: 'Horários do Mercado',
        icon: Workflow,
      },
      {
        id: 'architecture',
        label: 'Dados & Sistema',
        icon: Network,
      },
      {
        id: 'mobile',
        label: 'Jornada do App',
        icon: Smartphone,
      },
    ],
  },
];

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeTab,
  setActiveTab,
  isModified,
  isMobileOpen,
  onCloseMobile,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleSelect = (tabId: string) => {
    setActiveTab(tabId);
    onCloseMobile();
  };

  const renderNavContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full">
      {/* Cabeçalho da barra lateral */}
      <div className="flex items-center justify-between px-3 py-3 border-b border-stone-800/80">
        {!collapsed && (
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
            Navegação
          </span>
        )}
        {/* Botão recolher/expandir apenas em desktop */}
        <button
          type="button"
          onClick={() => setIsCollapsed((prev) => !prev)}
          className={`hidden lg:flex items-center justify-center p-1.5 rounded-md transition-colors cursor-pointer text-stone-400 hover:text-stone-100 hover:bg-stone-800/70 ${
            collapsed ? 'mx-auto' : ''
          }`}
          title={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
          aria-label={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>

        {/* Botão fechar no drawer mobile */}
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-stone-400 hover:text-stone-100 hover:bg-stone-800 cursor-pointer"
          aria-label="Fechar menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Lista vertical de módulos */}
      <nav aria-label="Menu principal" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="space-y-1">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-stone-500">
                {section.title}
              </div>
            )}

            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              const activeStyle =
                item.accent === 'emerald'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 font-bold'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/35 font-bold';

              const inactiveStyle =
                'text-stone-400 hover:text-stone-100 hover:bg-stone-800/60 border border-transparent';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center ${
                    collapsed ? 'justify-center px-2 py-2.5' : 'justify-between gap-2.5 px-3 py-2'
                  } rounded-lg text-xs transition-colors cursor-pointer text-left ${
                    isActive ? activeStyle : inactiveStyle
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {item.showModifiedDot && isModified && (
                    <span
                      className="w-2 h-2 rounded-full bg-amber-400 shrink-0"
                      title="Simulação What-If ativa"
                    />
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <>
      {/* Sidebar fixa à esquerda no Desktop */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r sticky top-16 h-[calc(100vh-4rem)] transition-all duration-200 bg-stone-900/75 border-stone-800 text-stone-100 ${
          isCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        {renderNavContent(isCollapsed)}
      </aside>

      {/* Drawer lateral esquerdo no Mobile/Tablet */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full border-r shadow-2xl flex flex-col bg-stone-900 border-stone-800 text-stone-100">
            {renderNavContent(false)}
          </aside>
        </div>
      )}
    </>
  );
};
