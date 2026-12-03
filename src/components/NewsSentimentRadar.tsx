import React, { useState } from 'react';
import { AGRO_NEWS_FEED } from '../data/mockHistoricalData';
import { AgroNewsItem, NewsRadarPayload, UserProfileMode } from '../types/cattle';
import {
  Newspaper,
  Search,
  TrendingUp,
  TrendingDown,
  Globe2,
  ShieldAlert,
  Clock,
  Sparkles,
  ExternalLink,
  RefreshCw,
  Activity,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';

interface NewsSentimentRadarProps {
  payload?: NewsRadarPayload | null;
  isLoading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  profileMode?: UserProfileMode;
}

export const NewsSentimentRadar: React.FC<NewsSentimentRadarProps> = ({
  payload = null,
  isLoading = false,
  error = null,
  onRefresh,
  profileMode = 'rancher',
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const items: AgroNewsItem[] =
    payload && payload.items && payload.items.length > 0 ? payload.items : AGRO_NEWS_FEED;
  const summary = payload?.nlpRiskSummary;

  const filteredNews = items.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch =
      term.length === 0 ||
      item.title.toLowerCase().includes(term) ||
      item.summary.toLowerCase().includes(term) ||
      item.source.toLowerCase().includes(term) ||
      item.detectedKeywords.some((k) => k.toLowerCase().includes(term));
    return matchesCategory && matchesSearch;
  });

  const getSentimentBadge = (sentiment: string) => {
    switch (sentiment) {
      case 'alta':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            <TrendingUp className="w-3 h-3" />{' '}
            {profileMode === 'rancher' ? 'Favorece Alta (@)' : 'Impacto Positivo (@)'}
          </span>
        );
      case 'baixa':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
            <TrendingDown className="w-3 h-3" />{' '}
            {profileMode === 'rancher' ? 'Alerta de Pressão (@)' : 'Pressão de Baixa (@)'}
          </span>
        );
      default:
        return (
          <span className="text-[11px] font-semibold text-stone-400 bg-stone-800 px-2 py-0.5 rounded border border-stone-700">
            Neutro
          </span>
        );
    }
  };

  const getRiskBadgeColor = (score: number) => {
    if (score >= 70) return 'text-rose-400 border-rose-500/40 bg-rose-500/10';
    if (score >= 45) return 'text-amber-300 border-amber-500/40 bg-amber-500/10';
    return 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10';
  };

  const formatIngestedTime = (iso?: string) => {
    if (!iso) return 'Sincronizado';
    try {
      return new Date(iso).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return 'Recente';
    }
  };

  return (
    <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 sm:p-6 shadow-sm space-y-5">
      {/* Cabeçalho + Ação de Varredura em Tempo Real */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-400 flex-wrap">
            <Newspaper className="w-3.5 h-3.5 text-amber-400" />
            <span>RADAR NLP 24/7 (GDELT PROJECT + RSS AGRO/MAPA)</span>
            <span>·</span>
            <span className="text-amber-400">
              {payload ? `ATUALIZADO ${formatIngestedTime(payload.ingestedAt)}` : 'CONECTANDO FEEDS...'}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
            {profileMode === 'rancher'
              ? 'Radar de Notícias, China & Alertas Sanitários (Automático)'
              : 'Radar NLP 24/7 · Risco Geopolítico, Sanitário & Fluxo GDELT/RSS'}
          </h2>
          <p className="text-xs text-stone-400 mt-1 max-w-3xl">
            {profileMode === 'rancher'
              ? 'Varredura contínua de portais agropecuários e alertas globais (febre aftosa, vaca louca, embargos na China). Quando surge um alerta grave, o peso entra automaticamente nas projeções.'
              : 'Ingestão em tempo real via GDELT 2.0 Doc API e feeds RSS agro/sanitários PT-BR com classificador léxico-contextual ponderado alimentando o Ensemble TFT/LightGBM/VAR e SHAP.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          {/* Barra de Busca */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar (China, aftosa, embargo...)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-stone-950 border border-stone-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-stone-200 placeholder:text-stone-500 focus:outline-none focus:border-amber-500/50"
            />
          </div>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-stone-950 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? 'Varrendo Feeds...' : 'Atualizar Varredura Agora'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Status das Fontes Reais (Google Agro RSS, Alertas Sanitários RSS, GDELT 2.0) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-stone-950/70 border border-stone-800 rounded-xl px-4 py-2.5 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-stone-400 font-semibold mr-1">Fontes Monitoradas:</span>

          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-semibold ${
              payload?.feedStatus.rssAgro === 'live'
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                : 'bg-stone-900 text-stone-400 border-stone-700'
            }`}
          >
            {payload?.feedStatus.rssAgro === 'live' ? (
              <CheckCircle2 className="w-3 h-3" />
            ) : (
              <Activity className="w-3 h-3" />
            )}
            Google Agro RSS: {payload?.feedStatus.rssAgro === 'live' ? 'Ao Vivo' : 'Cache/Fallback'}
          </span>

          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-semibold ${
              payload?.feedStatus.rssSanitary === 'live'
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                : 'bg-stone-900 text-stone-400 border-stone-700'
            }`}
          >
            {payload?.feedStatus.rssSanitary === 'live' ? (
              <CheckCircle2 className="w-3 h-3" />
            ) : (
              <Activity className="w-3 h-3" />
            )}
            Alertas Sanitários RSS: {payload?.feedStatus.rssSanitary === 'live' ? 'Ao Vivo' : 'Cache/Fallback'}
          </span>

          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-semibold ${
              payload?.feedStatus.gdelt === 'live'
                ? 'bg-sky-500/10 text-sky-300 border-sky-500/30'
                : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
            }`}
            title="GDELT 2.0 Doc API limita chamadas a 1 a cada 5s; quando em janela de cooldown usa os feeds RSS e cache."
          >
            <Globe2 className="w-3 h-3" />
            GDELT 2.0 Global: {payload?.feedStatus.gdelt === 'live' ? 'Ao Vivo' : 'Cooldown / RSS Ativo'}
          </span>
        </div>

        <span className="text-stone-400 font-mono">
          {summary ? `${summary.articlesAnalyzed} notícias processadas` : `${items.length} registros`}
        </span>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-3 text-xs text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Falha momentânea na varredura ao vivo ({error}). Exibindo último snapshot local.</span>
        </div>
      )}

      {/* 4 Medidores NLP de Risco Sanitário, Geopolítico, Sentimento Líquido e Viés no Ensemble */}
      {summary && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className={`rounded-xl p-3.5 border ${getRiskBadgeColor(summary.sanitaryScore)}`}>
              <div className="flex items-center justify-between text-[11px] font-semibold opacity-90">
                <span>{profileMode === 'rancher' ? 'Risco Sanitário' : 'Score Sanitário NLP'}</span>
                <ShieldAlert className="w-4 h-4" />
              </div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono">{summary.sanitaryScore}/100</span>
                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-stone-950/60 border border-current/20">
                  {summary.derivedSanitaryRiskLevel}
                </span>
              </div>
              <p className="text-[10px] opacity-80 mt-1">
                Vigilância automática de aftosa, EEB e barreiras sanitárias.
              </p>
            </div>

            <div className={`rounded-xl p-3.5 border ${getRiskBadgeColor(summary.geopoliticalScore)}`}>
              <div className="flex items-center justify-between text-[11px] font-semibold opacity-90">
                <span>{profileMode === 'rancher' ? 'Risco China / Exportação' : 'Score Geopolítico NLP'}</span>
                <Globe2 className="w-4 h-4" />
              </div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-xl font-bold font-mono">{summary.geopoliticalScore}/100</span>
                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-stone-950/60 border border-current/20">
                  {summary.derivedChinaEmbargoRisk ? 'Alerta Embargo' : 'Embarque Normal'}
                </span>
              </div>
              <p className="text-[10px] opacity-80 mt-1">
                Monitora tarifas, habilitações GACC/China, EUA e câmbio global.
              </p>
            </div>

            <div className="rounded-xl p-3.5 border border-stone-800 bg-stone-950/80">
              <div className="flex items-center justify-between text-[11px] font-semibold text-stone-400">
                <span>{profileMode === 'rancher' ? 'Clima das Notícias' : 'Sentimento Líquido NLP'}</span>
                <Activity className="w-4 h-4 text-sky-400" />
              </div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span
                  className={`text-xl font-bold font-mono ${
                    summary.netSentimentScore >= 5
                      ? 'text-emerald-400'
                      : summary.netSentimentScore <= -10
                      ? 'text-rose-400'
                      : 'text-amber-300'
                  }`}
                >
                  {summary.netSentimentScore >= 0 ? '+' : ''}
                  {summary.netSentimentScore}
                </span>
                <span className="text-[10px] text-stone-400 font-mono">escala -100 a +100</span>
              </div>
              <p className="text-[10px] text-stone-400 mt-1">
                Balanço ponderado por relevância entre notícias de alta e baixa.
              </p>
            </div>

            <div className="rounded-xl p-3.5 border border-amber-500/30 bg-amber-500/10">
              <div className="flex items-center justify-between text-[11px] font-semibold text-amber-300">
                <span>{profileMode === 'rancher' ? 'Peso no Preço Previsto' : 'Viés NLP no Ensemble'}</span>
                <Sparkles className="w-4 h-4 text-amber-400" />
              </div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span
                  className={`text-xl font-bold font-mono ${
                    summary.nlpPriceBiasBrl >= 0 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {summary.nlpPriceBiasBrl >= 0 ? '+' : ''}R$ {summary.nlpPriceBiasBrl.toFixed(2)}/@
                </span>
                <span className="text-[10px] text-amber-200 font-semibold">Auto-calibrado</span>
              </div>
              <p className="text-[10px] text-stone-300 mt-1">
                Injetado automaticamente no motor TFT + LightGBM + VAR e SHAP.
              </p>
            </div>
          </div>

          {summary.topRiskTriggers.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 bg-stone-950/60 border border-stone-800 rounded-lg px-3 py-2 text-[11px]">
              <span className="text-stone-400 font-semibold mr-1">Gatilhos Ativos no NLP:</span>
              {summary.topRiskTriggers.map((trigger, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/25 font-mono text-[10px]"
                >
                  #{trigger}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Filtros Rápidos por Categoria */}
      <div className="py-3 border-y border-stone-800 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-stone-400 font-semibold flex items-center gap-1.5 mr-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          Filtros Rápidos:
        </span>
        {['all', 'Geopolítica', 'Sanitário', 'Safra', 'Frigoríficos', 'Câmbio'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
              selectedCategory === cat
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-stone-950 text-stone-400 border border-stone-800 hover:text-stone-200'
            }`}
          >
            {cat === 'all' ? `Todas as Fontes (${items.length})` : cat}
          </button>
        ))}
      </div>

      {/* Feed de Notícias Processadas com NLP */}
      <div className="space-y-3.5">
        {filteredNews.length === 0 ? (
          <div className="text-center py-8 text-stone-500 text-xs">
            Nenhuma notícia encontrada para os critérios selecionados.
          </div>
        ) : (
          filteredNews.map((news) => (
            <div
              key={news.id}
              className="bg-stone-950/70 border border-stone-800 hover:border-amber-500/30 rounded-xl p-4 transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-800/60 pb-2.5">
                <div className="flex items-center gap-2 text-xs flex-wrap">
                  <span className="font-bold text-amber-400">{news.source}</span>
                  <span className="text-stone-500">·</span>
                  <span className="text-stone-400 flex items-center gap-1 text-[11px]">
                    <Clock className="w-3 h-3" /> {news.timestamp}
                  </span>
                  <span className="text-stone-500">·</span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-stone-900 text-stone-300 border border-stone-800">
                    {news.category}
                  </span>
                  {news.sourceFeed && (
                    <span className="px-1.5 py-0.5 rounded text-[9px] uppercase font-mono bg-stone-900 text-stone-400 border border-stone-800">
                      {news.sourceFeed}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2.5 self-end sm:self-auto">
                  {getSentimentBadge(news.sentiment)}
                  <span className="font-mono text-xs font-bold text-amber-300 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                    {news.priceImpactEstimate}
                  </span>
                </div>
              </div>

              <div className="mt-2.5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm sm:text-base font-bold text-stone-100 leading-snug">
                    {news.url ? (
                      <a
                        href={news.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-amber-300 transition-colors inline-flex items-center gap-1.5"
                      >
                        <span>{news.title}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                      </a>
                    ) : (
                      news.title
                    )}
                  </h3>
                </div>
                <p className="mt-1 text-xs text-stone-300 leading-relaxed">{news.summary}</p>
              </div>

              {/* Tags de Entidades Extraídas pelo Modelo NLP */}
              <div className="mt-3 pt-2.5 border-t border-stone-800/40 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-stone-500 uppercase tracking-wider font-semibold mr-1">
                    Entidades NLP:
                  </span>
                  {news.detectedKeywords.map((kw, i) => (
                    <span
                      key={i}
                      className="text-[10px] font-mono bg-stone-900 text-stone-300 px-2 py-0.5 rounded border border-stone-800"
                    >
                      #{kw}
                    </span>
                  ))}
                </div>
                <span className="text-[10px] font-mono text-stone-500">
                  Relevância: {news.relevanceScore}/100
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
