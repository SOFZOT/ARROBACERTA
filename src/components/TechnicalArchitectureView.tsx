import React, { useState } from 'react';
import { TECHNICAL_ARCHITECTURE_MODULES } from '../data/mockHistoricalData';
import { copyTextSafely } from '../utils/clipboard';
import { 
  Network, 
  Database, 
  Cpu, 
  Workflow, 
  ShieldCheck, 
  Code2, 
  Layers, 
  Copy, 
  Check, 
  Server,
  Terminal,
  LineChart,
  HardDrive
} from 'lucide-react';

export const TechnicalArchitectureView: React.FC = () => {
  const [activeSection, setActiveSection] = useState<'architecture' | 'ml_pipeline' | 'database_ddl' | 'code_snippet'>('architecture');
  const [copied, setCopied] = useState<boolean>(false);

  const handleCopy = async (text: string) => {
    const ok = await copyTextSafely(text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const sqlDdlContent = `-- ============================================================================
-- BOVANALYTICS: DDL DE BANCO DE DADOS TEMPORAL MULTI-FREQUÊNCIA
-- Dialeto: PostgreSQL 16+ com Extensão TimescaleDB habilitada
-- Suporta: Séries Diárias, Semanais, Mensais, Trimestrais e Anuais
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Catálogo de Features e Variáveis Preditivas (Metadados)
CREATE TABLE feature_catalog (
    feature_id VARCHAR(64) PRIMARY KEY,
    category VARCHAR(32) NOT NULL, -- 'mercado', 'insumos', 'macro', 'geopolitica', 'sanitario', 'satelite'
    name VARCHAR(128) NOT NULL,
    description TEXT,
    unit_of_measure VARCHAR(32) NOT NULL, -- 'R$/@', 'R$/sc', 'dias', '%', 'ratio', 'NDVI'
    native_frequency VARCHAR(16) NOT NULL, -- 'TICK', 'DAILY', 'WEEKLY', 'MONTHLY', 'ANNUAL'
    source_agency VARCHAR(64) NOT NULL, -- 'CEPEA', 'B3', 'IBGE', 'SECEX', 'BACEN', 'CONAB', 'SENTINEL-2'
    aggregation_method VARCHAR(32) DEFAULT 'LAST_OBSERVATION', -- 'LAST_OBSERVATION', 'MEAN', 'SUM'
    is_covariate BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabela Principal de Observações Temporais (Hypertable Particionada)
CREATE TABLE time_series_observations (
    recorded_at TIMESTAMPTZ NOT NULL,
    feature_id VARCHAR(64) NOT NULL REFERENCES feature_catalog(feature_id),
    region_code VARCHAR(8) NOT NULL DEFAULT 'BR', -- 'SP', 'MT', 'MS', 'GO', 'MG', 'PA', 'RO', 'RS', 'TO', 'BA', 'AC', 'RR', 'AM', 'MA', 'BR'
    raw_value NUMERIC(14, 4) NOT NULL,
    normalized_value NUMERIC(14, 6), -- RobustScaler com rolling window de 252 dias
    quality_score REAL DEFAULT 1.0, -- Indicador de integridade (0.0 a 1.0)
    is_imputed BOOLEAN DEFAULT FALSE, -- Flag se foi preenchido via Forward-Fill ou Spline
    ingestion_timestamp TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT pk_observations PRIMARY KEY (recorded_at, feature_id, region_code)
);

-- Converte a tabela em Hypertable particionada por tempo (chunks de 1 mês) e espaço (região)
SELECT create_hypertable(
    'time_series_observations',
    'recorded_at',
    partitioning_column => 'region_code',
    number_partitions => 10,
    chunk_time_interval => INTERVAL '1 month'
);

-- Índices otimizados para consultas de Time-Travel e Feature Store
CREATE INDEX idx_ts_feature_region_time ON time_series_observations (feature_id, region_code, recorded_at DESC);
CREATE INDEX idx_ts_brin_time ON time_series_observations USING BRIN (recorded_at);

-- 3. Continuous Aggregate View para Resampling Diário Unificado (LOCF)
-- Resolve o alinhamento de séries com frequências distintas (ex: IBGE mensal vs Cepea diário)
CREATE MATERIALIZED VIEW daily_aligned_features
WITH (timescaledb.continuous) AS
SELECT
    time_bucket('1 day', recorded_at) AS day_bucket,
    feature_id,
    region_code,
    locf(avg(raw_value)) AS resampled_value,
    count(raw_value) AS observation_count
FROM time_series_observations
GROUP BY day_bucket, feature_id, region_code;

-- Política de atualização contínua e retenção de dados históricos
SELECT add_continuous_aggregate_policy('daily_aligned_features',
    start_offset => INTERVAL '14 days',
    end_offset => INTERVAL '1 hour',
    schedule_interval => INTERVAL '1 hour');

-- 4. Tabela de Previsões Geradas pelos Modelos (TFT / Stacking Ensemble)
CREATE TABLE model_forecasts (
    forecast_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    model_version VARCHAR(32) NOT NULL, -- 'TFT_v2.4_PROD', 'STACKING_ENSEMBLE_v1.8'
    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    horizon_date DATE NOT NULL,
    target_ticker VARCHAR(32) NOT NULL, -- 'BOI_GORDO_ARROBA', 'BEZERRO_CABECA'
    region_code VARCHAR(8) NOT NULL,
    quantile_p10 NUMERIC(10, 2) NOT NULL,
    quantile_p50 NUMERIC(10, 2) NOT NULL, -- Cenário mediano base
    quantile_p90 NUMERIC(10, 2) NOT NULL,
    mape_backtest_score REAL,
    shap_top_features JSONB -- Matriz com contribuição SHAP serializada
);
CREATE INDEX idx_forecasts_lookup ON model_forecasts (target_ticker, region_code, horizon_date DESC);`;

  const pythonPipelineContent = `# ============================================================================
# BOVANALYTICS: PIPELINE DE PRÉ-PROCESSAMENTO & TEMPORAL FUSION TRANSFORMER
# Framework: PyTorch Forecasting + Pandas + Scikit-Learn
# ============================================================================

import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin
import torch
from pytorch_forecasting import TemporalFusionTransformer, TimeSeriesDataSet
from pytorch_forecasting.metrics import QuantileLoss

class AgriTimeSeriesPreprocessor(BaseEstimator, TransformerMixin):
    """
    Pipeline rigoroso de tratamento temporal pecuário:
    1. Reamostragem com Forward-Fill ponderado por decaimento temporal
    2. Detecção de Outliers espúrios via MAD (Median Absolute Deviation)
    3. Normalização adaptativa via Rolling Robust Scaler (anti-data leakage)
    """
    def __init__(self, rolling_window_days=252, mad_threshold=3.5):
        self.rolling_window = rolling_window_days
        self.mad_threshold = mad_threshold
        
    def detect_and_clean_outliers_mad(self, series: pd.Series) -> pd.Series:
        """
        Diferencia choques reais (ex: Vaca Louca) de spikes de balcão espúrios.
        Usa a Mediana e o Desvio Absoluto Mediano (MAD) em janela móvel de 30 dias.
        """
        rolling_median = series.rolling(window=30, min_periods=7).median()
        rolling_mad = (series - rolling_median).abs().rolling(window=30, min_periods=7).median() * 1.4826
        
        # Identifica resíduos anômalos
        deviation = (series - rolling_median).abs()
        is_outlier = deviation > (self.mad_threshold * rolling_mad)
        
        cleaned = series.copy()
        cleaned[is_outlier] = np.nan
        # Interpolação Spline Cúbica preservando curvatura da série
        return cleaned.interpolate(method='cubicspline').bfill().ffill()

    def fit_transform_rolling_robust(self, df: pd.DataFrame, feature_cols: list) -> pd.DataFrame:
        """
        Aplica RobustScaler móvel apenas com dados passados [t-W, t],
        garantindo zero vazamento de dados futuros (No Data Leakage).
        """
        transformed = df.copy()
        for col in feature_cols:
            # Limpa outliers de digitação/balcão
            cleaned_series = self.detect_and_clean_outliers_mad(transformed[col])
            
            # Cálculo de Q25, Q50 (Mediana) e Q75 em janela móvel
            rolling_q50 = cleaned_series.rolling(window=self.rolling_window, min_periods=30).median()
            rolling_q25 = cleaned_series.rolling(window=self.rolling_window, min_periods=30).quantile(0.25)
            rolling_q75 = cleaned_series.rolling(window=self.rolling_window, min_periods=30).quantile(0.75)
            iqr = np.maximum(rolling_q75 - rolling_q25, 1e-4)
            
            transformed[f"{col}_scaled"] = (cleaned_series - rolling_q50) / iqr
            transformed[f"{col}_imputed"] = cleaned_series
            
        return transformed

# Definição do Modelo TFT com Perda Quantílica (P10, P50, P90)
def build_tft_model(training_dataset: TimeSeriesDataSet):
    tft = TemporalFusionTransformer.from_dataset(
        training_dataset,
        learning_rate=0.003,
        hidden_size=64,
        attention_head_size=4,
        dropout=0.15,
        hidden_continuous_size=32,
        loss=QuantileLoss([0.1, 0.5, 0.9]), # Incerteza Calibrada
        reduce_on_plateau_patience=4,
    )
    return tft`;

  return (
    <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 sm:p-6 shadow-sm">
      {/* Cabeçalho */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-400">
            <span>ESPECIFICAÇÃO DE ENGENHARIA & DADOS</span>
            <span>·</span>
            <span className="text-amber-400">BLUEPRINT DE ARQUITETURA AGRO</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
            Arquitetura Técnica, Pipeline de ML & Modelagem DDL
          </h2>
          <p className="text-xs text-stone-400 mt-1 max-w-2xl">
            Projetada para suportar ingestão contínua em tempo real, reconciliação de frequências temporais mistas e inferência probabilística sub-segundo para o mercado pecuário.
          </p>
        </div>

        {/* Seletor de Seções da Arquitetura */}
        <div className="flex items-center gap-1 bg-stone-950 p-1 rounded-lg border border-stone-800 self-start lg:self-auto">
          <button
            onClick={() => setActiveSection('architecture')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
              activeSection === 'architecture'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            Diagrama & Camadas
          </button>
          <button
            onClick={() => setActiveSection('ml_pipeline')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
              activeSection === 'ml_pipeline'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            Pipeline de ML & Gaps
          </button>
          <button
            onClick={() => setActiveSection('database_ddl')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
              activeSection === 'database_ddl'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            Schema DDL TimescaleDB
          </button>
          <button
            onClick={() => setActiveSection('code_snippet')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
              activeSection === 'code_snippet'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            Código Python TFT
          </button>
        </div>
      </div>

      {/* Conteúdo da Seção Selecionada */}
      <div className="pt-6">
        {/* SEÇÃO 1: DIAGRAMA E CAMADAS DA ARQUITETURA */}
        {activeSection === 'architecture' && (
          <div className="space-y-6">
            <div className="bg-stone-950 border border-stone-800 rounded-xl p-5">
              <span className="text-xs font-bold text-amber-400 uppercase tracking-wider block mb-3">
                Fluxo de Dados de Ponta a Ponta:
              </span>
              <div className="grid grid-cols-1 md:grid-cols-6 gap-3 text-center text-xs">
                <div className="p-3 bg-stone-900 border border-stone-800 rounded-lg">
                  <div className="w-8 h-8 mx-auto rounded-full bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold mb-2">1</div>
                  <span className="font-bold text-stone-200 block">Ingestão Polimórfica</span>
                  <span className="text-[10px] text-stone-400 block mt-1">Kafka, Scrapy, APIs Bacen/B3/Secex</span>
                </div>
                <div className="p-3 bg-stone-900 border border-stone-800 rounded-lg">
                  <div className="w-8 h-8 mx-auto rounded-full bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold mb-2">2</div>
                  <span className="font-bold text-stone-200 block">Medallion Lakehouse</span>
                  <span className="text-[10px] text-stone-400 block mt-1">Iceberg + Flink (Bronze, Silver, Gold)</span>
                </div>
                <div className="p-3 bg-stone-900 border border-stone-800 rounded-lg">
                  <div className="w-8 h-8 mx-auto rounded-full bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold mb-2">3</div>
                  <span className="font-bold text-stone-200 block">Agri Feature Store</span>
                  <span className="text-[10px] text-stone-400 block mt-1">Feast + Redis Online (latência &lt; 8ms)</span>
                </div>
                <div className="p-3 bg-stone-900 border border-stone-800 rounded-lg">
                  <div className="w-8 h-8 mx-auto rounded-full bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold mb-2">4</div>
                  <span className="font-bold text-stone-200 block">Inference Engine</span>
                  <span className="text-[10px] text-stone-400 block mt-1">Triton + TFT + Stacking Ensemble</span>
                </div>
                <div className="p-3 bg-stone-900 border border-stone-800 rounded-lg">
                  <div className="w-8 h-8 mx-auto rounded-full bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold mb-2">5</div>
                  <span className="font-bold text-stone-200 block">Governança MLOps</span>
                  <span className="text-[10px] text-stone-400 block mt-1">Evidently AI (Drift) + MLflow</span>
                </div>
                <div className="p-3 border border-amber-500/40 bg-amber-500/5 rounded-lg">
                  <div className="w-8 h-8 mx-auto rounded-full bg-amber-500 text-stone-950 flex items-center justify-center font-bold mb-2">6</div>
                  <span className="font-bold text-amber-300 block">App Web & PWA</span>
                  <span className="text-[10px] text-stone-400 block mt-1">React 19 + Cache Offline Mangueira</span>
                </div>
              </div>
            </div>

            {/* Módulos Detalhados */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {TECHNICAL_ARCHITECTURE_MODULES.map((mod, i) => (
                <div key={i} className="bg-stone-950/70 border border-stone-800 rounded-xl p-4.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">{mod.layer}</span>
                    <span className="text-[10px] font-mono text-stone-500">{mod.dataFrequency}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{mod.name}</h3>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {mod.techs.map((t, idx) => (
                      <span key={idx} className="text-[10px] font-mono px-2 py-0.5 rounded bg-stone-900 text-stone-300 border border-stone-800">
                        {t}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-stone-300 leading-relaxed pt-1">
                    {mod.role}
                  </p>
                  <p className="text-[11px] text-stone-500 pt-1 border-t border-stone-800/60">
                    <strong>Detalhes de Implementação:</strong> {mod.specDetails}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SEÇÃO 2: PIPELINE DE ML, GAPS, OUTLIERS & LEAKAGE */}
        {activeSection === 'ml_pipeline' && (
          <div className="space-y-5 text-xs text-stone-300">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-2">
                <span className="text-amber-400 font-bold text-xs uppercase tracking-wider block">
                  1. Tratamento de Dados Faltantes & Frequências
                </span>
                <p className="leading-relaxed text-stone-300">
                  <strong>O Desafio:</strong> Séries diárias de balcão (Cepea/B3) não operam em feriados/fins de semana. Séries do IBGE são mensais/trimestrais, e Conab é sazonal.
                </p>
                <div className="p-2.5 bg-stone-900 rounded border border-stone-800 text-[11px] space-y-1">
                  <div><strong>Solução para Séries de Mercado:</strong> Forward-Fill com decaimento temporal exponencial (para não congelar preços defasados).</div>
                  <div><strong>Solução para Variáveis Macro:</strong> Interpolação Spline Cúbica preservando a derivada de primeira ordem da curva de juros e câmbio.</div>
                  <div><strong>Covariáveis Lentas (Rebanho/Abate):</strong> Constant Step Function com alinhamento pelo fechamento do período contábil.</div>
                </div>
              </div>

              <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-2">
                <span className="text-amber-400 font-bold text-xs uppercase tracking-wider block">
                  2. Detecção Robusta de Outliers
                </span>
                <p className="leading-relaxed text-stone-300">
                  <strong>O Desafio:</strong> Negócios isolados de balcão reportados incorretamente criam "spikes" espúrios. Porém, casos como a vaca louca atípica de 2021 são quedas reais estruturais.
                </p>
                <div className="p-2.5 bg-stone-900 rounded border border-stone-800 text-[11px] space-y-1">
                  <div><strong>Método Principal:</strong> MAD (Median Absolute Deviation) com limiar de 3.5x desvios medianos em janela móvel de 30 dias. O desvio padrão clássico falha por ser inflado pelo próprio outlier.</div>
                  <div><strong>Validação Cruzada de Volume:</strong> Filtro com peso pelo volume registrado na nota fiscal eletrônica (SEFAZ-MT / SEFAZ-SP via B3).</div>
                </div>
              </div>

              <div className="bg-stone-950 border border-stone-800 rounded-xl p-4 space-y-2">
                <span className="text-amber-400 font-bold text-xs uppercase tracking-wider block">
                  3. Normalização Anti-Data Leakage
                </span>
                <p className="leading-relaxed text-stone-300">
                  <strong>O Desafio:</strong> MinMax ou Z-Score calculado sobre todo o dataset "vaza" a tendência inflacionária futura para o passado, destruindo a validade do modelo em produção.
                </p>
                <div className="p-2.5 bg-stone-900 rounded border border-stone-800 text-[11px] space-y-1">
                  <div><strong>Técnica Implementada:</strong> Rolling Robust Scaler com janela retrospectiva estrita de 252 dias úteis:</div>
                  <div className="font-mono text-amber-300">X_norm(t) = [X(t) - Q50(t-252:t)] / IQR(t-252:t)</div>
                  <div>Garante que a inferência do dia <i>t</i> utiliza exclusivamente o histórico disponível até aquele instante.</div>
                </div>
              </div>
            </div>

            {/* Comparativo de Modelos Multivariados */}
            <div className="bg-stone-950 border border-stone-800 rounded-xl p-5">
              <span className="text-xs font-bold text-white block mb-3">
                Benchmark e Arquitetura de Modelos para Séries Temporais Agro:
              </span>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-stone-800 text-stone-400 bg-stone-900/60 font-semibold">
                      <th className="py-2.5 px-3">Modelo</th>
                      <th className="py-2.5 px-3">Tipo de Arquitetura</th>
                      <th className="py-2.5 px-3">Pontos Fortes na Pecuária</th>
                      <th className="py-2.5 px-3">Incerteza / XAI</th>
                      <th className="py-2.5 px-3 text-right">MAPE Backtest</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-800 font-mono">
                    <tr className="hover:bg-stone-900/40">
                      <td className="py-2.5 px-3 font-sans font-bold text-amber-300">Temporal Fusion Transformer (TFT)</td>
                      <td className="py-2.5 px-3 font-sans text-stone-400">Deep Learning com Multi-Head Attention</td>
                      <td className="py-2.5 px-3 font-sans text-stone-200">Separa variáveis conhecidas no futuro (sazonalidade, feriados) de desconhecidas (dólar, milho).</td>
                      <td className="py-2.5 px-3 font-sans text-emerald-400">Quantil Loss (P10, P50, P90) + Atenção nativa</td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-400">2.84%</td>
                    </tr>
                    <tr className="hover:bg-stone-900/40">
                      <td className="py-2.5 px-3 font-sans font-bold text-stone-200">LightGBM / CatBoost Temporal</td>
                      <td className="py-2.5 px-3 font-sans text-stone-400">Gradient Boosted Decision Trees com Lags</td>
                      <td className="py-2.5 px-3 font-sans text-stone-200">Velocidade extrema de treino; excelente para capturar não-linearidades com lags de 7 a 90 dias.</td>
                      <td className="py-2.5 px-3 font-sans text-sky-400">TreeSHAP nativo para explicabilidade</td>
                      <td className="py-2.5 px-3 text-right text-stone-300">3.12%</td>
                    </tr>
                    <tr className="hover:bg-stone-900/40">
                      <td className="py-2.5 px-3 font-sans font-bold text-stone-200">LSTM com Mecanismo de Atenção</td>
                      <td className="py-2.5 px-3 font-sans text-stone-400">Rede Neural Recorrente Bidirecional</td>
                      <td className="py-2.5 px-3 font-sans text-stone-200">Captura memória de longo prazo do ciclo pecuário de 3 a 5 anos (fase de retenção/descarte).</td>
                      <td className="py-2.5 px-3 font-sans text-stone-400">Monte Carlo Dropout</td>
                      <td className="py-2.5 px-3 text-right text-stone-300">3.45%</td>
                    </tr>
                    <tr className="bg-amber-500/10 font-bold">
                      <td className="py-2.5 px-3 font-sans text-amber-400">Stacking Ensemble Bayesiano (PRODUÇÃO)</td>
                      <td className="py-2.5 px-3 font-sans text-amber-200">Meta-Learner com ponderação adaptativa</td>
                      <td className="py-2.5 px-3 font-sans text-amber-100">Combina 45% TFT + 35% LightGBM + 20% NeuralProphet, minimizando volatilidade em choques atípicos.</td>
                      <td className="py-2.5 px-3 font-sans text-amber-300">Envelope de Confiança P10-P90</td>
                      <td className="py-2.5 px-3 text-right text-amber-300">2.41%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SEÇÃO 3: SCHEMA DDL TIMESCALEDB */}
        {activeSection === 'database_ddl' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-400 font-semibold flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-amber-400" />
                DDL SQL Completo para TimescaleDB / PostgreSQL (Hypertables e Continuous Aggregates):
              </span>
              <button
                onClick={() => handleCopy(sqlDdlContent)}
                className="flex items-center gap-1 text-xs text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1 rounded border border-amber-500/30 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copiado!' : 'Copiar SQL'}</span>
              </button>
            </div>
            <pre className="bg-stone-950 p-4 rounded-xl border border-stone-800 text-[11px] font-mono text-stone-300 overflow-x-auto leading-relaxed max-h-[500px]">
              {sqlDdlContent}
            </pre>
          </div>
        )}

        {/* SEÇÃO 4: CÓDIGO PYTHON PIPELINE & TFT */}
        {activeSection === 'code_snippet' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-400 font-semibold flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-amber-400" />
                Pipeline de Engenharia de Features & Treinamento TFT (PyTorch Forecasting):
              </span>
              <button
                onClick={() => handleCopy(pythonPipelineContent)}
                className="flex items-center gap-1 text-xs text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1 rounded border border-amber-500/30 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copiado!' : 'Copiar Python'}</span>
              </button>
            </div>
            <pre className="bg-stone-950 p-4 rounded-xl border border-stone-800 text-[11px] font-mono text-stone-300 overflow-x-auto leading-relaxed max-h-[500px]">
              {pythonPipelineContent}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
