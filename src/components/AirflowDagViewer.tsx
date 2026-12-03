import React, { useState } from 'react';
import { copyTextSafely } from '../utils/clipboard';
import { 
  Clock, 
  Workflow, 
  ShieldAlert, 
  CheckCircle2, 
  Copy, 
  Check, 
  Layers, 
  AlertCircle,
  Terminal,
  Server
} from 'lucide-react';

export const AirflowDagViewer: React.FC = () => {
  const [copied, setCopied] = useState<boolean>(false);

  const handleCopy = async (text: string) => {
    const ok = await copyTextSafely(text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const dagPythonCode = `# ============================================================================
# BOVANALYTICS: DAG DE ORQUESTRAÇÃO DIÁRIA NO APACHE AIRFLOW (AWS MWAA)
# Horário de Execução: Agendamento Reverso das 20:00 às 05:00 (Horário de Brasília)
# ============================================================================

from datetime import datetime, timedelta
from airflow import DAG
from airflow.sensors.http_sensor import HttpSensor
from airflow.operators.python import PythonOperator
from airflow.providers.amazon.aws.operators.sagemaker import SageMakerStartPipelineOperator
from airflow.providers.postgres.operators.postgres import PostgresOperator
from airflow.operators.bash import BashOperator

default_args = {
    'owner': 'data_engineering_agri',
    'depends_on_past': False,
    'start_date': datetime(2026, 1, 1),
    'email_on_failure': True,
    'email': ['alertas-dados@bovanalytics.ai'],
    'retries': 5, # Resiliência contra quedas de APIs governamentais instáveis
    'retry_delay': timedelta(minutes=10),
    'sla': timedelta(hours=4, minutes=30), # Alerta se não finalizar até 04:30 AM
}

with DAG(
    dag_id='bovanalytics_daily_pipeline_v3',
    default_args=default_args,
    schedule_interval='0 20 * * 1-5', # Acorda às 20:00 nos dias úteis (pós-fechamento B3/CEPEA)
    catchup=False,
    max_active_runs=1,
    tags=['agritech', 'commodities', 'pecuaria', 'production'],
) as dag:

    # 1. SENSORES DE DISPONIBILIDADE (WAITERS)
    # Evita que o pipeline rode com dados vazios se o órgão público atrasar
    wait_cepea_closing = HttpSensor(
        task_id='wait_cepea_closing',
        http_conn_id='cepea_api_conn',
        endpoint='/api/fechamento/boi-gordo',
        response_check=lambda response: response.json().get('status') == 'CONSOLIDADO',
        poke_interval=900, # Pooling a cada 15 minutos
        timeout=7200,      # Espera até 2 horas
        mode='reschedule',
    )

    wait_bcb_ptax = HttpSensor(
        task_id='wait_bcb_ptax',
        http_conn_id='bcb_sgs_conn',
        endpoint='/dados/series/bcdata.sgs.1/dados/ultimos/1',
        response_check=lambda r: len(r.json()) > 0,
        poke_interval=600,
        timeout=3600,
    )

    # 2. EXTRAÇÃO PARALELA (CAMADA BRONZE NO AMAZON S3)
    extract_b3_futures = BashOperator(
        task_id='extract_b3_futures',
        bash_command='python3 /opt/extractors/b3_futures_extractor.py --ticker BGI,CCM --env prod',
    )

    extract_satellite_ndvi = BashOperator(
        task_id='extract_satellite_ndvi',
        bash_command='python3 /opt/extractors/copernicus_ndvi_harvester.py --biomes cerrado,pantanal',
    )

    # 3. TRANSFORMAÇÃO & CRUZA DE FREQUÊNCIAS (CAMADAS SILVER & GOLD)
    # Aplica Forward-Fill, MAD outlier filtering e Rolling Robust Scaler
    process_silver_gold = BashOperator(
        task_id='process_silver_gold_lakehouse',
        bash_command='spark-submit --master k8s /opt/jobs/resample_multi_frequency_matrix.py',
    )

    # 4. INFERÊNCIA DE IA COM TEMPORAL FUSION TRANSFORMER (SAGEMAKER)
    trigger_ml_inference = SageMakerStartPipelineOperator(
        task_id='trigger_ml_inference',
        pipeline_name='bovanalytics-tft-stacking-pipeline',
        pipeline_params={'HORIZON_DAYS': '180', 'QUANTILES': '0.1,0.5,0.9'},
    )

    # 5. CARGA FINAL NO BANCO DO APP COM IDEMPOTÊNCIA (UPSERT)
    # Garante que rodar novamente o job nunca duplique cotações
    upsert_production_db = PostgresOperator(
        task_id='upsert_production_db',
        postgres_conn_id='app_postgres_production',
        sql="""
            INSERT INTO model_forecasts (target_ticker, region_code, horizon_date, quantile_p10, quantile_p50, quantile_p90)
            SELECT ticker, region, horizon, p10, p50, p90 FROM staging_predictions
            ON CONFLICT (target_ticker, region_code, horizon_date)
            DO UPDATE SET 
                quantile_p10 = EXCLUDED.quantile_p10,
                quantile_p50 = EXCLUDED.quantile_p50,
                quantile_p90 = EXCLUDED.quantile_p90,
                generated_at = NOW();
        """,
    )

    # Orquestração de Dependências
    [wait_cepea_closing, wait_bcb_ptax] >> extract_b3_futures >> extract_satellite_ndvi
    extract_satellite_ndvi >> process_silver_gold >> trigger_ml_inference >> upsert_production_db`;

  const timelineSteps = [
    {
      time: '20:00',
      title: 'Disparo da Ingestão T-0',
      desc: 'B3 e CEPEA fecham as cotações físicas e futuras. A DAG desperta e aciona os HttpSensors de validação.',
      status: 'Executado às 20:00',
    },
    {
      time: '01:00',
      title: 'Atualização Assíncrona de Safra & IBGE',
      desc: 'Dados mensais e trimestrais são consolidados sem travar o pipeline diário.',
      status: 'Executado às 01:00',
    },
    {
      time: '03:00',
      title: 'Processamento Silver & Gold',
      desc: 'Spark/DuckDB executa o alinhamento de frequências, Forward-Fill e detecção MAD de outliers.',
      status: 'Executado às 03:00',
    },
    {
      time: '04:00',
      title: 'Inferência de IA (TFT & Stacking)',
      desc: 'O modelo multivariado consome a matriz limpa e gera as curvas P10, P50 e P90 para 180 dias.',
      status: 'Executado às 04:00',
    },
    {
      time: '04:30',
      title: 'Auditoria de SLA & Alerta',
      desc: 'Se houver atraso ou falha em APIs externas, o arquiteto recebe alerta no Slack antes do café do produtor.',
      status: 'SLA Verificado',
    },
    {
      time: '05:00',
      title: 'Disponibilização no App do Pecuarista',
      desc: 'UPSERT concluído. Às 06:00, quando o pecuarista abre o app com o café na mão, tudo está pronto.',
      status: 'Pronto para Consumo',
    },
  ];

  return (
    <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 sm:p-6 shadow-sm">
      {/* Cabeçalho */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-400">
            <span>ENGENHARIA DE DADOS & ORQUESTRAÇÃO</span>
            <span>·</span>
            <span className="text-amber-400">APACHE AIRFLOW (AGENDAMENTO REVERSO)</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
            Cronograma Noturno da DAG (Das 20:00 às 05:00)
          </h2>
          <p className="text-xs text-stone-400 mt-1 max-w-2xl">
            Como os órgãos públicos atrasam relatórios e o pecuarista acessa o app às 06:00 da manhã, o orquestrador opera com sensores de disponibilidade, idempotência e alerta automático de SLA.
          </p>
        </div>

        <button
          onClick={() => handleCopy(dagPythonCode)}
          className="flex items-center gap-1.5 px-3 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-semibold transition-colors self-start lg:self-auto"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Código Copiado!' : 'Copiar DAG Python'}</span>
        </button>
      </div>

      {/* Grid da Linha do Tempo Noturna */}
      <div className="py-6 border-b border-stone-800">
        <span className="text-xs font-bold text-stone-300 block mb-4">
          Linha do Tempo de Execução dos Jobs Noturnos:
        </span>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
          {timelineSteps.map((step, i) => (
            <div key={i} className="bg-stone-950 border border-stone-800 rounded-xl p-3.5 space-y-2 relative">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-stone-900 text-amber-400 border border-stone-800">
                  {step.time}
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
              </div>
              <h4 className="text-xs font-bold text-white">{step.title}</h4>
              <p className="text-[11px] text-stone-400 leading-normal">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Visualizador de Código da DAG */}
      <div className="pt-5 space-y-3">
        <div className="flex items-center justify-between text-xs text-stone-400">
          <span className="font-semibold text-stone-300 flex items-center gap-1.5">
            <Terminal className="w-4 h-4 text-amber-400" />
            Código de Produção da DAG (Airflow 2.9+ / MWAA):
          </span>
          <span className="text-[11px] text-stone-500 font-mono">
            bovanalytics_daily_pipeline_v3.py
          </span>
        </div>

        <pre className="bg-stone-950 p-4 rounded-xl border border-stone-800 text-[11px] font-mono text-stone-300 overflow-x-auto leading-relaxed max-h-[420px]">
          {dagPythonCode}
        </pre>
      </div>
    </div>
  );
};
