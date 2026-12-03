import React, { useState, useEffect, useRef } from 'react';
import { RegionKey, UserProfileMode } from '../types/cattle';
import { DidacticTooltip } from './DidacticTooltip';
import { DIDACTIC_DICTIONARY } from '../data/didacticExplanations';
import { fetchRealRegionalClimate, RealClimateSnapshot } from '../services/satelliteClimateService';
import { 
  Scale, 
  Flame, 
  Target, 
  CheckCircle2, 
  AlertTriangle, 
  HelpCircle,
  TrendingUp,
  DollarSign,
  ArrowRight,
  Snowflake,
  ThermometerSnowflake,
  Wind,
  Satellite,
  Compass,
  Sparkles,
  Info,
  Droplets,
  Sun,
  BookOpen,
  RefreshCw,
  Radio,
  CloudRain,
  RotateCcw,
  Eye,
  EyeOff
} from 'lucide-react';

interface RiskThermometerProps {
  replacementRatio: number;
  confinementMarginHead: number;
  opportunitySignal: 'COMPRA FORTE DE REPOSIÇÃO' | 'RETENÇÃO ESTRATÉGICA' | 'VENDA PROGRAMADA' | 'MOMENTO DE TRAVA B3 (PUT)';
  opportunityRationale: string;
  currentFatPrice: number;
  currentLeanPrice: number;
  cornPrice: number;
  dailyFeedCost: number;
  selectedRegion?: RegionKey;
  regionName?: string;
  profileMode?: UserProfileMode;
  onClimateSnapshotChange?: (snap: RealClimateSnapshot) => void;
}

interface RegionalClimateConfig {
  biomeTitle: string;
  badgeName: string;
  climateSensorDesc: string;
  climateParamName: string;
  climateParamUnit: string;
  defaultClimateValue: number;
  climateMinRange: number;
  climateMaxRange: number;
  climateStep: number;
  stations: Record<string, { lat: number; lon: number; elevation: string; ndvi1: number; ndvi2: number; ndvi1Label: string; ndvi2Label: string }>;
  evaluateRisk: (value: number) => {
    riskLevel: string;
    badgeColor: string;
    pastureText: string;
    animalText: string;
    marketText: string;
    impactR$: string;
  };
}

const REGIONAL_CLIMATE_PROFILES: Record<RegionKey, RegionalClimateConfig> = {
  RS: {
    biomeTitle: 'Monitor de Geadas & Resiliência Forrageira no Bioma Pampa (RS)',
    badgeName: 'Bioma Pampa (RS)',
    climateSensorDesc: 'NASA POWER API (T2M_MIN a 2m e Temperatura na Relva) & Sentinel-2 MSI (10m)',
    climateParamName: 'Temperatura Mínima (T2M_MIN)',
    climateParamUnit: '°C',
    defaultClimateValue: 1.8,
    climateMinRange: -4.0,
    climateMaxRange: 10.0,
    climateStep: 0.5,
    stations: {
      'Santa Maria': { lat: -29.68, lon: -53.80, elevation: '151m', ndvi1: 0.61, ndvi2: 0.72, ndvi1Label: 'Campo Nativo', ndvi2Label: 'Azevém/Aveia' },
      'Bagé / Campanha': { lat: -31.33, lon: -54.10, elevation: '242m', ndvi1: 0.58, ndvi2: 0.69, ndvi1Label: 'Campo Nativo', ndvi2Label: 'Azevém/Aveia' },
      'Uruguaiana / Fronteira': { lat: -29.75, lon: -57.08, elevation: '66m', ndvi1: 0.64, ndvi2: 0.70, ndvi1Label: 'Campo Nativo', ndvi2Label: 'Azevém/Aveia' },
      'Vacaria / Campos de Cima': { lat: -28.50, lon: -50.93, elevation: '960m', ndvi1: 0.55, ndvi2: 0.66, ndvi1Label: 'Campo Nativo', ndvi2Label: 'Azevém/Aveia' },
    },
    evaluateRisk: (val) => {
      if (val <= -1.0) {
        return {
          riskLevel: 'Geada Negra / Severa',
          badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/50',
          pastureText: 'Queima generalizada da folhagem do campo nativo (C4). Paralisação temporária do azevém/aveia e perda de biomassa digestível em 48h.',
          animalText: 'Vento Minuano severo: perda energética de até 250g/dia de peso em novilhos sem abrigo ou suplementação concentrada.',
          marketText: 'Pressão de desova forçada no RS: produtores sem reserva forrageira aumentam oferta nos frigoríficos.',
          impactR$: '-R$ 5,50/@ (Desova)',
        };
      } else if (val <= 2.5) {
        return {
          riskLevel: 'Geada Branca Moderada',
          badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
          pastureText: 'Formação de cristais de gelo na relva. Queima leve nas pontas de espécies nativas; azevém e aveia toleram bem e mantêm GMD.',
          animalText: 'Gado britânico (Angus/Hereford) suporta bem o frio com pelagem de inverno; manter cocho com mineral proteico.',
          marketText: 'Mercado estável no RS: sem pânico de desova, frigoríficos mantêm escala curta em 6,5 dias úteis.',
          impactR$: 'Estável a Leve Alta',
        };
      } else if (val <= 5.0) {
        return {
          riskLevel: 'Atenção / Geada Fraca',
          badgeColor: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
          pastureText: 'Orvalho denso e risco de geada isolada em baixadas. Pastagens temperadas (C3) em pleno desenvolvimento vegetativo.',
          animalText: 'Condição de conforto térmico ideal para raças britânicas no Pampa.',
          marketText: 'Firmeza nas cotações: retenção a pasto favorecida pelo alto ganho de peso (>1,2 kg/dia).',
          impactR$: '+R$ 2,00/@ (Retenção)',
        };
      } else {
        return {
          riskLevel: 'Nulo (Clima Ameno)',
          badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
          pastureText: 'Sem risco de geada. Temperatura amena e fotoperíodo favorável ao rebrote do campo nativo e azevém.',
          animalText: 'Sem estresse térmico por frio.',
          marketText: 'Curva de preços segue fundamentos macroeconômicos e exportações normais.',
          impactR$: '+R$ 3,00/@ (Sustentado)',
        };
      }
    }
  },
  MT: {
    biomeTitle: 'Monitor de Estresse Hídrico & Biomassa Forrageira no Cerrado/Amazônia (MT)',
    badgeName: 'Cerrado / Amazônia (MT)',
    climateSensorDesc: 'NASA POWER API (Balanço Hídrico & Precipitação Acumulada) & Sentinel-2 NDVI',
    climateParamName: 'Déficit Hídrico Acumulado (Dias sem Chuva)',
    climateParamUnit: 'dias',
    defaultClimateValue: 18,
    climateMinRange: 0,
    climateMaxRange: 60,
    climateStep: 2,
    stations: {
      'Vale do Araguaia (Barra do Garças)': { lat: -15.89, lon: -52.26, elevation: '318m', ndvi1: 0.68, ndvi2: 0.74, ndvi1Label: 'Brachiaria Brizantha', ndvi2Label: 'Mombaça / ILPF' },
      'Sinop / Norte': { lat: -11.86, lon: -55.50, elevation: '384m', ndvi1: 0.70, ndvi2: 0.76, ndvi1Label: 'Pasto de Transição', ndvi2Label: 'Integração Lavoura' },
      'Cáceres / Pantanal MT': { lat: -16.07, lon: -57.68, elevation: '118m', ndvi1: 0.62, ndvi2: 0.68, ndvi1Label: 'Pasto Nativo Pantaneiro', ndvi2Label: 'Pasto Cultivado' },
      'Rondonópolis / Sul': { lat: -16.47, lon: -54.64, elevation: '227m', ndvi1: 0.66, ndvi2: 0.71, ndvi1Label: 'Brachiaria', ndvi2Label: 'Pasto Adubado' },
    },
    evaluateRisk: (val) => {
      if (val >= 35) {
        return {
          riskLevel: 'Seca Severa / Desova Iminente',
          badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/50',
          pastureText: 'Secamento acelerado da brachiaria no Cerrado. Perda de proteína bruta forrageira e capacidade de suporte em declínio.',
          animalText: 'Gado a pasto perde até 200g/dia se não receber proteinado com ureia e sal energético.',
          marketText: 'Desova massiva nos frigoríficos do MT: escalas industriais se alongam para 12+ dias, pressionando a arroba para baixo.',
          impactR$: '-R$ 6,00/@ (Pressão de Escala)',
        };
      } else if (val >= 20) {
        return {
          riskLevel: 'Estresse Hídrico Moderado',
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
          pastureText: 'Pasto fibroso típico de entressafra. Confinadores aceleram entrada de lotes no 2º giro.',
          animalText: 'Estabilidade ponderal com suplementação.',
          marketText: 'Frigoríficos com escalas em 11,2 dias em MT mantendo preços balcão negociados.',
          impactR$: '-R$ 1,50/@',
        };
      } else {
        return {
          riskLevel: 'Fartura de Pastagem',
          badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
          pastureText: 'Biomassa verde plena (NDVI 0.68). Pecuarista retém animais a pasto com custo reduzido.',
          animalText: 'GMD positivo a pasto (>750g/dia).',
          marketText: 'Produtor com poder de barganha: frigoríficos forçados a pagar prêmio no Boi China.',
          impactR$: '+R$ 4,50/@ (Retenção)',
        };
      }
    }
  },
  MS: {
    biomeTitle: 'Monitor Hídrico & Risco no Pantanal e Cerrado Sul (MS)',
    badgeName: 'Pantanal & Cerrado (MS)',
    climateSensorDesc: 'NASA POWER API (Precipitação / Umidade Relativa) & Sentinel-2 MSI',
    climateParamName: 'Índice de Estresse de Pastagem',
    climateParamUnit: 'pts',
    defaultClimateValue: 35,
    climateMinRange: 0,
    climateMaxRange: 100,
    climateStep: 5,
    stations: {
      'Dourados / Sul': { lat: -22.22, lon: -54.80, elevation: '430m', ndvi1: 0.60, ndvi2: 0.70, ndvi1Label: 'Brachiaria', ndvi2Label: 'ILPF' },
      'Campo Grande': { lat: -20.44, lon: -54.64, elevation: '592m', ndvi1: 0.58, ndvi2: 0.66, ndvi1Label: 'Pasto Cerrado', ndvi2Label: 'Pasto Cultivado' },
      'Corumbá / Pantanal': { lat: -19.00, lon: -57.65, elevation: '118m', ndvi1: 0.54, ndvi2: 0.62, ndvi1Label: 'Campos Pantaneiros', ndvi2Label: 'Várzea' },
      'Três Lagoas / Leste': { lat: -20.78, lon: -51.70, elevation: '319m', ndvi1: 0.59, ndvi2: 0.65, ndvi1Label: 'Brachiaria Brizantha', ndvi2Label: 'Pasto Manejado' },
    },
    evaluateRisk: (val) => {
      if (val >= 60) {
        return {
          riskLevel: 'Alerta de Seca Pantaneira',
          badgeColor: 'bg-orange-500/20 text-orange-300 border-orange-500/50',
          pastureText: 'Nível das águas pantaneiras baixo e quebra de biomassa. Retirada antecipada de gado de recria.',
          animalText: 'Deslocamento de tropas para invernadas de terra firme.',
          marketText: 'Maior oferta regional de gado magro derruba o valor do bezerro temporariamente.',
          impactR$: '-R$ 3,80/@',
        };
      } else {
        return {
          riskLevel: 'Pastagem Adequada',
          badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
          pastureText: 'Biomassa e água estáveis nas bacias do Paraguai e Paraná.',
          animalText: 'Bom desempenho de ganho de peso a pasto.',
          marketText: 'Mercado firme em Dourados sustentando R$ 310,00/@.',
          impactR$: '+R$ 2,50/@',
        };
      }
    }
  },
  SP: {
    biomeTitle: 'Monitor Agrometeorológico no Noroeste Paulista (SP - B3/Cepea)',
    badgeName: 'Mata Atlântica / Cerrado (SP)',
    climateSensorDesc: 'NASA POWER API (Evapotranspiração & Umidade) & Sentinel-2',
    climateParamName: 'Índice de Balanço Hídrico',
    climateParamUnit: 'pts',
    defaultClimateValue: 28,
    climateMinRange: 0,
    climateMaxRange: 100,
    climateStep: 5,
    stations: {
      'Araçatuba': { lat: -21.20, lon: -50.43, elevation: '390m', ndvi1: 0.62, ndvi2: 0.70, ndvi1Label: 'Pasto Reformado', ndvi2Label: 'Pasto Intensivo' },
      'Barretos': { lat: -20.55, lon: -48.56, elevation: '530m', ndvi1: 0.63, ndvi2: 0.71, ndvi1Label: 'Brachiaria', ndvi2Label: 'Pasto Irrigado' },
      'Presidente Prudente': { lat: -22.12, lon: -51.38, elevation: '475m', ndvi1: 0.61, ndvi2: 0.68, ndvi1Label: 'Pasto Tradicional', ndvi2Label: 'Pasto Confinado' },
      'São José do Rio Preto': { lat: -20.81, lon: -49.37, elevation: '489m', ndvi1: 0.64, ndvi2: 0.72, ndvi1Label: 'Brachiaria', ndvi2Label: 'ILP' },
    },
    evaluateRisk: (val) => {
      return {
        riskLevel: val > 50 ? 'Seca Moderada no Interior' : 'Condição Estável SP',
        badgeColor: val > 50 ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        pastureText: 'Áreas de pastagem em transição com canaviais. Confinamentos paulistas regulam a oferta física.',
        animalText: 'GMD regulado pela alta adesão a dietas concentradas de cocho.',
        marketText: 'Praça de referência nacional (Cepea/B3) com liquidez imediata.',
        impactR$: val > 50 ? '-R$ 2,00/@' : '+R$ 3,50/@',
      };
    }
  },
  GO: {
    biomeTitle: 'Monitor de Safra & Pastagem no Sudoeste Goiano (GO)',
    badgeName: 'Cerrado Típico (GO)',
    climateSensorDesc: 'NASA POWER API & Sentinel-2',
    climateParamName: 'Déficit Hídrico de Safra',
    climateParamUnit: 'dias',
    defaultClimateValue: 15,
    climateMinRange: 0,
    climateMaxRange: 50,
    climateStep: 2,
    stations: {
      'Rio Verde': { lat: -17.79, lon: -50.91, elevation: '748m', ndvi1: 0.63, ndvi2: 0.73, ndvi1Label: 'Pasto Pós-Safra', ndvi2Label: 'ILPF' },
      'Jataí': { lat: -17.88, lon: -51.71, elevation: '708m', ndvi1: 0.62, ndvi2: 0.71, ndvi1Label: 'Brachiaria', ndvi2Label: 'Milho Consorciado' },
      'Goiânia / Central': { lat: -16.68, lon: -49.26, elevation: '749m', ndvi1: 0.60, ndvi2: 0.68, ndvi1Label: 'Pasto Tradicional', ndvi2Label: 'Pasto Manejado' },
      'Porangatu / Norte': { lat: -13.44, lon: -49.14, elevation: '397m', ndvi1: 0.58, ndvi2: 0.65, ndvi1Label: 'Cerrado Aberto', ndvi2Label: 'Pasto Adubado' },
    },
    evaluateRisk: (val) => {
      return {
        riskLevel: val > 25 ? 'Alerta Hídrico Sudoeste' : 'Balanço Hídrico Favorável',
        badgeColor: val > 25 ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        pastureText: 'Integração de milho com braquiária favorece o pastejo na palhada.',
        animalText: 'GMD robusto no pós-safrinha.',
        marketText: 'Frigoríficos de Rio Verde com escalas equilibradas de 9,5 dias.',
        impactR$: val > 25 ? '-R$ 1,80/@' : '+R$ 2,80/@',
      };
    }
  },
  MG: {
    biomeTitle: 'Monitor de Pastagem no Triângulo Mineiro & Norte de Minas (MG)',
    badgeName: 'Cerrado / Caatinga (MG)',
    climateSensorDesc: 'NASA POWER API & Sentinel-2',
    climateParamName: 'Estresse Hídrico Acumulado',
    climateParamUnit: 'pts',
    defaultClimateValue: 30,
    climateMinRange: 0,
    climateMaxRange: 100,
    climateStep: 5,
    stations: {
      'Uberaba / Triângulo': { lat: -19.74, lon: -47.93, elevation: '823m', ndvi1: 0.60, ndvi2: 0.69, ndvi1Label: 'Pasto Triângulo', ndvi2Label: 'ILP' },
      'Uberlândia': { lat: -18.91, lon: -48.27, elevation: '863m', ndvi1: 0.61, ndvi2: 0.70, ndvi1Label: 'Brachiaria', ndvi2Label: 'Pasto Intensivo' },
      'Montes Claros / Norte': { lat: -16.72, lon: -43.86, elevation: '678m', ndvi1: 0.49, ndvi2: 0.57, ndvi1Label: 'Caatinga/Cerrado', ndvi2Label: 'Pasto de Várzea' },
      'Paracatu / Noroeste': { lat: -17.22, lon: -46.87, elevation: '688m', ndvi1: 0.56, ndvi2: 0.64, ndvi1Label: 'Pasto Tradicional', ndvi2Label: 'Pasto Irrigado' },
    },
    evaluateRisk: (val) => {
      return {
        riskLevel: val > 45 ? 'Degradação em Pastagens no Norte' : 'Condição Estável no Triângulo',
        badgeColor: val > 45 ? 'bg-orange-500/20 text-orange-300 border-orange-500/50' : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        pastureText: 'Norte de Minas sofre estiagem; Triângulo Mineiro mantém bom suporte.',
        animalText: 'Gado no Norte requer suplementação energética urgente.',
        marketText: 'Arroba em MG sustentada pela proximidade do mercado consumidor de BH e SP.',
        impactR$: val > 45 ? '-R$ 2,50/@' : '+R$ 2,00/@',
      };
    }
  },
  PA: {
    biomeTitle: 'Monitor de Chuvas & Pastagem no Sul do Pará (PA)',
    badgeName: 'Bioma Amazônico (PA)',
    climateSensorDesc: 'NASA POWER API (Precipitação Tropical) & Sentinel-2',
    climateParamName: 'Índice de Chuvas Acumuladas',
    climateParamUnit: 'mm',
    defaultClimateValue: 140,
    climateMinRange: 0,
    climateMaxRange: 300,
    climateStep: 10,
    stations: {
      'Redenção': { lat: -8.02, lon: -50.03, elevation: '227m', ndvi1: 0.72, ndvi2: 0.78, ndvi1Label: 'Pasto Tropical', ndvi2Label: 'Mombaça' },
      'Marabá': { lat: -5.36, lon: -49.11, elevation: '84m', ndvi1: 0.73, ndvi2: 0.79, ndvi1Label: 'Brachiaria', ndvi2Label: 'Pasto Cultivado' },
      'Xinguara': { lat: -7.09, lon: -49.94, elevation: '279m', ndvi1: 0.74, ndvi2: 0.80, ndvi1Label: 'Pasto Amazônico', ndvi2Label: 'Pasto Manejado' },
      'Paragominas': { lat: -2.99, lon: -47.35, elevation: '90m', ndvi1: 0.71, ndvi2: 0.77, ndvi1Label: 'Pasto Recuperado', ndvi2Label: 'ILPF' },
    },
    evaluateRisk: (val) => {
      return {
        riskLevel: val < 40 ? 'Estiagem Amazônica' : 'Fartura de Biomassa Verde',
        badgeColor: val < 40 ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        pastureText: 'Biomassa tropical vigorosa (NDVI 0.74). Grande capacidade de suporte a pasto.',
        animalText: 'GMD vigoroso com pasto verde durante quase todo o ano.',
        marketText: 'Escalas longas de 12 dias nos frigoríficos do Pará amortecem altas abruptas da arroba.',
        impactR$: val < 40 ? '-R$ 3,00/@' : '+R$ 1,50/@',
      };
    }
  },
  RO: {
    biomeTitle: 'Monitor Agroclimático em Rondônia (RO)',
    badgeName: 'Transição Amazônia / Cerrado (RO)',
    climateSensorDesc: 'NASA POWER API & Sentinel-2',
    climateParamName: 'Índice Forrageiro de Pastagem',
    climateParamUnit: 'pts',
    defaultClimateValue: 75,
    climateMinRange: 0,
    climateMaxRange: 100,
    climateStep: 5,
    stations: {
      'Ji-Paraná': { lat: -10.88, lon: -61.94, elevation: '170m', ndvi1: 0.70, ndvi2: 0.76, ndvi1Label: 'Brachiaria Brizantha', ndvi2Label: 'Pasto Intensivo' },
      'Ariquemes': { lat: -9.91, lon: -63.04, elevation: '142m', ndvi1: 0.71, ndvi2: 0.77, ndvi1Label: 'Pasto Tropical', ndvi2Label: 'Pasto Manejado' },
      'Vilhena': { lat: -12.74, lon: -60.14, elevation: '615m', ndvi1: 0.68, ndvi2: 0.74, ndvi1Label: 'Pasto Chapada', ndvi2Label: 'ILP' },
      'Porto Velho': { lat: -8.76, lon: -63.90, elevation: '85m', ndvi1: 0.72, ndvi2: 0.78, ndvi1Label: 'Pasto Tradicional', ndvi2Label: 'Pasto Úmido' },
    },
    evaluateRisk: (val) => {
      return {
        riskLevel: 'Pastagem Saudável / Livre de Aftosa',
        badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        pastureText: 'Biomassa vigorosa no vale do Jamari e bacia do Machado.',
        animalText: 'Ganho de peso constante a pasto.',
        marketText: 'Status sanitário internacional consolidado atrai compras externas.',
        impactR$: '+R$ 2,20/@',
      };
    }
  },
  BA: {
    biomeTitle: 'Monitor Hídrico & Confinamento no Oeste Baiano / Recôncavo (BA)',
    badgeName: 'Cerrado / Caatinga (BA)',
    climateSensorDesc: 'NASA POWER API (Evapotranspiração & Umidade do Solo) & Sentinel-2 MSI',
    climateParamName: 'Índice de Estresse Hídrico',
    climateParamUnit: 'pts',
    defaultClimateValue: 42,
    climateMinRange: 0,
    climateMaxRange: 100,
    climateStep: 5,
    stations: {
      'Cotegipe / Oeste Baiano': { lat: -12.04, lon: -44.25, elevation: '462m', ndvi1: 0.58, ndvi2: 0.69, ndvi1Label: 'Cerrado Oeste', ndvi2Label: 'Pasto Irrigado / ILP' },
      'Barreiras': { lat: -12.15, lon: -44.99, elevation: '454m', ndvi1: 0.57, ndvi2: 0.68, ndvi1Label: 'Brachiaria', ndvi2Label: 'Milho Consorciado' },
      'Luís Eduardo Magalhães': { lat: -12.09, lon: -45.79, elevation: '720m', ndvi1: 0.60, ndvi2: 0.71, ndvi1Label: 'Pasto Chapadão', ndvi2Label: 'ILPF' },
      'Itapetinga / Sul': { lat: -15.25, lon: -40.25, elevation: '268m', ndvi1: 0.54, ndvi2: 0.63, ndvi1Label: 'Pasto Sul Baiano', ndvi2Label: 'Pasto Manejado' },
    },
    evaluateRisk: (val) => {
      if (val >= 58) {
        return {
          riskLevel: 'Estiagem Severa no Interior / Oeste',
          badgeColor: 'bg-orange-500/20 text-orange-300 border-orange-500/50',
          pastureText: 'Queda rápida de umidade superficial no Semiárido/Oeste; pasto sequeiro perde proteína bruta.',
          animalText: 'Confinamentos do Oeste Baiano (Cotegipe/LEM) absorvem bois magros para terminação intensiva.',
          marketText: 'Maior oferta pontual a pasto pressiona o físico no curto prazo.',
          impactR$: '-R$ 3,20/@ (Pressão Seca)',
        };
      }
      return {
        riskLevel: 'Suporte Estável (Oeste & Sul BA)',
        badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        pastureText: 'Boa disponibilidade forrageira e silagem de grãos abundante no Oeste Baiano.',
        animalText: 'Bom GMD a pasto e cocho com milho regional competitivo.',
        marketText: 'Escalas em 9,0 dias sustentam a arroba próxima de R$ 306,00/@.',
        impactR$: '+R$ 2,40/@',
      };
    }
  },
  TO: {
    biomeTitle: 'Monitor de Safra & Pastagens no MATOPIBA / Araguaia (TO)',
    badgeName: 'Cerrado / MATOPIBA (TO)',
    climateSensorDesc: 'NASA POWER API (Déficit Hídrico & Solo GWETTOP) & Sentinel-2',
    climateParamName: 'Déficit Hídrico Acumulado (Dias sem Chuva)',
    climateParamUnit: 'dias',
    defaultClimateValue: 16,
    climateMinRange: 0,
    climateMaxRange: 50,
    climateStep: 2,
    stations: {
      'Araguaína / Norte': { lat: -7.19, lon: -48.20, elevation: '227m', ndvi1: 0.67, ndvi2: 0.74, ndvi1Label: 'Mombaça / Brachiaria', ndvi2Label: 'Pasto Intensivo' },
      'Gurupi / Sul': { lat: -11.72, lon: -49.06, elevation: '287m', ndvi1: 0.63, ndvi2: 0.71, ndvi1Label: 'Cerrado Sul TO', ndvi2Label: 'ILPF' },
      'Paraíso do Tocantins': { lat: -10.17, lon: -48.88, elevation: '387m', ndvi1: 0.64, ndvi2: 0.70, ndvi1Label: 'Brachiaria Brizantha', ndvi2Label: 'Pasto Manejado' },
      'Palmas / Central': { lat: -10.18, lon: -48.33, elevation: '230m', ndvi1: 0.62, ndvi2: 0.69, ndvi1Label: 'Pasto Tradicional', ndvi2Label: 'Pasto Adubado' },
    },
    evaluateRisk: (val) => {
      if (val >= 28) {
        return {
          riskLevel: 'Estiagem de Entressafra (MATOPIBA)',
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
          pastureText: 'Transição seca do Cerrado tocantinense reduz digestibilidade do capim.',
          animalText: 'Suplementação proteico-energética recomendada para manter GMD > 600g/dia.',
          marketText: 'Plantas exportadoras de Araguaína e Gurupi alongam escalas para ~10,5+ dias.',
          impactR$: '-R$ 2,60/@',
        };
      }
      return {
        riskLevel: 'Balanço Hídrico Favorável (TO)',
        badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        pastureText: 'Pastos verdes no corredor Araguaia-Tocantins com boa taxa de lotação.',
        animalText: 'Excelente desempenho na recria e engorda a pasto.',
        marketText: 'Retenção firme a pasto sustenta ágio para lotes jovens padrão exportação.',
        impactR$: '+R$ 2,80/@',
      };
    }
  },
  AC: {
    biomeTitle: 'Monitor Pluviométrico & Biomassa Amazônica no Acre (AC)',
    badgeName: 'Bioma Amazônico (AC)',
    climateSensorDesc: 'NASA POWER API (Precipitação Tropical & Solo GWETTOP) & Sentinel-2',
    climateParamName: 'Índice de Chuvas Acumuladas',
    climateParamUnit: 'mm',
    defaultClimateValue: 155,
    climateMinRange: 0,
    climateMaxRange: 300,
    climateStep: 10,
    stations: {
      'Rio Branco': { lat: -9.97, lon: -67.81, elevation: '153m', ndvi1: 0.74, ndvi2: 0.79, ndvi1Label: 'Brachiaria Brizantha', ndvi2Label: 'Mombaça' },
      'Acrelândia': { lat: -10.07, lon: -67.05, elevation: '192m', ndvi1: 0.75, ndvi2: 0.80, ndvi1Label: 'Pasto Amazônico', ndvi2Label: 'Pasto Manejado' },
      'Sena Madureira': { lat: -9.06, lon: -68.65, elevation: '135m', ndvi1: 0.76, ndvi2: 0.80, ndvi1Label: 'Pasto Úmido', ndvi2Label: 'Pasto Intensivo' },
      'Cruzeiro do Sul': { lat: -7.63, lon: -72.67, elevation: '182m', ndvi1: 0.75, ndvi2: 0.79, ndvi1Label: 'Pasto Vale Juruá', ndvi2Label: 'Pasto Cultivado' },
    },
    evaluateRisk: (val) => {
      if (val < 45) {
        return {
          riskLevel: 'Veranico Amazônico (AC)',
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
          pastureText: 'Redução temporária de chuvas no verão amazônico reduz rebrote na fronteira.',
          animalText: 'Atenção à qualidade mineral e disponibilidade de aguadas.',
          marketText: 'Escalas locais tendem a subir para 12+ dias, limitando reajustes rápidos.',
          impactR$: '-R$ 2,40/@',
        };
      }
      return {
        riskLevel: 'Biomassa Plena · Livre de Aftosa (AC)',
        badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        pastureText: 'Pastos verdes e vigorosos (NDVI 0.75) com excelente suporte ao longo do ano.',
        animalText: 'GMD sólido a pasto em recria e terminação extensiva/semi-intensiva.',
        marketText: 'Status livre de aftosa sem vacinação fortalece demanda de exportação/corredor Pacífico.',
        impactR$: '+R$ 1,90/@',
      };
    }
  },
  RR: {
    biomeTitle: 'Monitor Agroclimático no Lavrado & Sul de Roraima (RR)',
    badgeName: 'Lavrado / Savana Amazônica (RR)',
    climateSensorDesc: 'NASA POWER API (Regime Equatorial Norte & Solo GWETTOP) & Sentinel-2',
    climateParamName: 'Índice Forrageiro do Lavrado',
    climateParamUnit: 'pts',
    defaultClimateValue: 72,
    climateMinRange: 0,
    climateMaxRange: 100,
    climateStep: 5,
    stations: {
      'Boa Vista / Lavrado': { lat: 2.82, lon: -60.67, elevation: '85m', ndvi1: 0.62, ndvi2: 0.70, ndvi1Label: 'Campo Lavrado', ndvi2Label: 'Pasto Cultivado' },
      'Mucajaí': { lat: 2.44, lon: -60.91, elevation: '88m', ndvi1: 0.66, ndvi2: 0.73, ndvi1Label: 'Brachiaria', ndvi2Label: 'Pasto Manejado' },
      'Caracaraí / Sul': { lat: 1.81, lon: -61.12, elevation: '66m', ndvi1: 0.70, ndvi2: 0.76, ndvi1Label: 'Pasto Amazônico', ndvi2Label: 'Mombaça' },
      'Bonfim / Fronteira': { lat: 3.36, lon: -59.83, elevation: '92m', ndvi1: 0.59, ndvi2: 0.67, ndvi1Label: 'Savana Lavrado', ndvi2Label: 'Pasto Adubado' },
    },
    evaluateRisk: (val) => {
      if (val < 48) {
        return {
          riskLevel: 'Estiagem no Lavrado (RR)',
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
          pastureText: 'Período seco de inverno boreal (dez–mar em RR) reduz suporte nos campos do Lavrado.',
          animalText: 'Suplementação proteica e reserva de volumoso evitam perda de escore.',
          marketText: 'Fluxo estadual ajustado pela demanda de Boa Vista, Manaus e fronteira norte.',
          impactR$: '-R$ 2,20/@',
        };
      }
      return {
        riskLevel: 'Pastagem Firme no Lavrado (RR)',
        badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        pastureText: 'Boa recuperação forrageira entre o Lavrado e a mata de transição ao sul.',
        animalText: 'Ganho de peso estável com boa conversão em pastagens manejadas.',
        marketText: 'Escalas em 10,8 dias mantendo equilíbrio entre oferta local e escoamento regional.',
        impactR$: '+R$ 1,80/@',
      };
    }
  },
  AM: {
    biomeTitle: 'Monitor Pluviométrico & Biomassa no Sul do Amazonas (AM)',
    badgeName: 'Bioma Amazônico (AM)',
    climateSensorDesc: 'NASA POWER API (Precipitação Equatorial & Solo GWETTOP) & Sentinel-2',
    climateParamName: 'Índice de Chuvas Acumuladas',
    climateParamUnit: 'mm',
    defaultClimateValue: 165,
    climateMinRange: 0,
    climateMaxRange: 300,
    climateStep: 10,
    stations: {
      'Boca do Acre / Sul': { lat: -8.75, lon: -67.39, elevation: '112m', ndvi1: 0.74, ndvi2: 0.79, ndvi1Label: 'Brachiaria Brizantha', ndvi2Label: 'Mombaça' },
      'Lábrea / Purus': { lat: -7.26, lon: -64.79, elevation: '75m', ndvi1: 0.75, ndvi2: 0.80, ndvi1Label: 'Pasto Amazônico', ndvi2Label: 'Pasto Manejado' },
      'Humaitá / Madeira': { lat: -7.51, lon: -63.02, elevation: '52m', ndvi1: 0.73, ndvi2: 0.78, ndvi1Label: 'Pasto Tropical', ndvi2Label: 'Pasto Intensivo' },
      'Apuí / Transamazônica': { lat: -7.20, lon: -59.89, elevation: '138m', ndvi1: 0.74, ndvi2: 0.79, ndvi1Label: 'Pasto Sul AM', ndvi2Label: 'Pasto Cultivado' },
    },
    evaluateRisk: (val) => {
      if (val < 45) {
        return {
          riskLevel: 'Vazante Severa / Veranico AM',
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
          pastureText: 'Veranico amazônico reduz rebrote em terras firmes do sul do Amazonas.',
          animalText: 'Reforçar sal proteinado e manejo de aguadas na transição de rios.',
          marketText: 'Logística fluvial e rodoviária da BR-319/BR-230 concentra embarques com escalas de 11+ dias.',
          impactR$: '-R$ 2,30/@',
        };
      }
      return {
        riskLevel: 'Biomassa Plena no Sul do AM',
        badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        pastureText: 'Vigor forrageiro elevado (NDVI 0.74) nas frentes de Boca do Acre, Lábrea e Apuí.',
        animalText: 'Bom ganho de peso a pasto com alta capacidade de suporte.',
        marketText: 'Escoamento integrado ao mercado de Manaus e eixo AC/RO com cotações estáveis.',
        impactR$: '+R$ 1,80/@',
      };
    }
  },
  MA: {
    biomeTitle: 'Monitor Hídrico no MATOPIBA & Pré-Amazônia Maranhense (MA)',
    badgeName: 'Cerrado / MATOPIBA & Pré-Amazônia (MA)',
    climateSensorDesc: 'NASA POWER API (Déficit Hídrico & Solo GWETTOP) & Sentinel-2',
    climateParamName: 'Déficit Hídrico Acumulado (Dias sem Chuva)',
    climateParamUnit: 'dias',
    defaultClimateValue: 15,
    climateMinRange: 0,
    climateMaxRange: 50,
    climateStep: 2,
    stations: {
      'Imperatriz / Tocantina': { lat: -5.52, lon: -47.48, elevation: '95m', ndvi1: 0.69, ndvi2: 0.75, ndvi1Label: 'Mombaça / Brachiaria', ndvi2Label: 'Pasto Intensivo' },
      'Balsas / Sul MATOPIBA': { lat: -7.53, lon: -46.03, elevation: '283m', ndvi1: 0.62, ndvi2: 0.70, ndvi1Label: 'Cerrado Sul MA', ndvi2Label: 'ILPF / Grãos' },
      'Açailândia / Oeste': { lat: -4.94, lon: -47.50, elevation: '240m', ndvi1: 0.71, ndvi2: 0.77, ndvi1Label: 'Pré-Amazônia', ndvi2Label: 'Pasto Manejado' },
      'Santa Inês / Pindaré': { lat: -3.66, lon: -45.38, elevation: '24m', ndvi1: 0.68, ndvi2: 0.74, ndvi1Label: 'Baixada / Várzea', ndvi2Label: 'Brachiaria' },
    },
    evaluateRisk: (val) => {
      if (val >= 28) {
        return {
          riskLevel: 'Estiagem no Sul / Cerrado Maranhense',
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
          pastureText: 'Queda de umidade superficial no eixo Balsas–Imperatriz exige suplementação na seca.',
          animalText: 'Confinamentos e integrações lavoura-pecuária com grãos do MATOPIBA sustentam terminação.',
          marketText: 'Plantas de Imperatriz e Açailândia mantêm escalas próximas de 10 dias.',
          impactR$: '-R$ 2,50/@',
        };
      }
      return {
        riskLevel: 'Suporte Estável (Imperatriz & MATOPIBA MA)',
        badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        pastureText: 'Pastos com bom vigor entre a Pré-Amazônia (Açailândia) e o Sul maranhense.',
        animalText: 'Desempenho consistente na recria e engorda com apoio de farelos regionais.',
        marketText: 'Demanda regional e corredor Ferrovia Norte-Sul/Itaqui dão firmeza à arroba.',
        impactR$: '+R$ 2,60/@',
      };
    }
  },
};

export const RiskThermometer: React.FC<RiskThermometerProps> = ({
  replacementRatio,
  confinementMarginHead,
  opportunitySignal,
  opportunityRationale,
  currentFatPrice,
  currentLeanPrice,
  cornPrice,
  dailyFeedCost,
  selectedRegion = 'RS',
  regionName = 'Rio Grande do Sul (Bioma Pampa)',
  profileMode = 'rancher',
  onClimateSnapshotChange,
}) => {
  // Posição percentual na régua de relação de troca (faixa de 1.70 a 2.60)
  const ratioMin = 1.70;
  const ratioMax = 2.60;
  const ratioClamped = Math.min(ratioMax, Math.max(ratioMin, replacementRatio));
  const ratioPercent = ((ratioClamped - ratioMin) / (ratioMax - ratioMin)) * 100;

  // Configuração climática da praça selecionada
  const activeProfile = REGIONAL_CLIMATE_PROFILES[selectedRegion] || REGIONAL_CLIMATE_PROFILES.RS;

  // Estado interativo do valor climático e da sub-região
  const stationKeys = Object.keys(activeProfile.stations);
  const [selectedSubRegion, setSelectedSubRegion] = useState<string>(stationKeys[0]);
  const [climateValue, setClimateValue] = useState<number>(activeProfile.defaultClimateValue);
  const [climateSnapshot, setClimateSnapshot] = useState<RealClimateSnapshot | null>(null);
  const [isLoadingClimate, setIsLoadingClimate] = useState<boolean>(false);
  const [isUserSimulatingClimate, setIsUserSimulatingClimate] = useState<boolean>(false);
  const isUserSimulatingRef = useRef<boolean>(false);
  const [reloadNonce, setReloadNonce] = useState<number>(0);
  const [isClimateExpanded, setIsClimateExpanded] = useState<boolean>(false);

  const effectiveSubRegion = activeProfile.stations[selectedSubRegion] ? selectedSubRegion : stationKeys[0];

  // Sincroniza automaticamente com a praça selecionada quando o usuário troca no header
  useEffect(() => {
    const newStationKeys = Object.keys(activeProfile.stations);
    setSelectedSubRegion(newStationKeys[0]);
    setClimateValue(activeProfile.defaultClimateValue);
    isUserSimulatingRef.current = false;
    setIsUserSimulatingClimate(false);
  }, [selectedRegion, activeProfile]);

  const currentStation = activeProfile.stations[effectiveSubRegion];

  // Busca dados reais via NASA POWER + Open-Meteo + Sentinel-2 NDVI para as coordenadas da estação
  useEffect(() => {
    let cancelled = false;
    setIsLoadingClimate(true);
    fetchRealRegionalClimate(selectedRegion, currentStation.lat, currentStation.lon, activeProfile.defaultClimateValue)
      .then((snap) => {
        if (cancelled) return;
        setClimateSnapshot(snap);
        onClimateSnapshotChange?.(snap);
        if (snap.source === 'live' && !isUserSimulatingRef.current) {
          setClimateValue(snap.computedClimateMetric);
        }
      })
      .catch(() => {
        // Fallback silencioso para perfil regional paramétrico
      })
      .finally(() => {
        if (!cancelled) setIsLoadingClimate(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedRegion, effectiveSubRegion, currentStation.lat, currentStation.lon, activeProfile.defaultClimateValue, reloadNonce]);

  const riskEval = activeProfile.evaluateRisk(climateValue);

  // Temperatura na relva (relevante especialmente para o Bioma Pampa / geada)
  const isPampa = selectedRegion === 'RS';
  const grassMinTemp = isPampa ? Number((climateValue - 3.2).toFixed(1)) : null;

  // Cor do sinalizador geral
  const getSignalBadgeColor = () => {
    switch (opportunitySignal) {
      case 'COMPRA FORTE DE REPOSIÇÃO':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      case 'RETENÇÃO ESTRATÉGICA':
        return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
      case 'VENDA PROGRAMADA':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      case 'MOMENTO DE TRAVA B3 (PUT)':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    }
  };

  return (
    <div className="space-y-5">
      {/* Grid Principal: 3 Cartões Estratégicos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 1. Sinalizador de Decisão e Janela de Oportunidade */}
        <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-stone-400">
                  {profileMode === 'rancher' ? `O QUE FAZER HOJE NA FAZENDA (${selectedRegion})` : `TERMÔMETRO DE DECISÃO (${selectedRegion})`}
                </span>
                <DidacticTooltip content={DIDACTIC_DICTIONARY.recomendacaoEstrategica} />
              </div>
              <Target className="w-4 h-4 text-amber-400" />
            </div>

            <div className="mt-4">
              <span className="text-[11px] text-stone-400 uppercase tracking-wider font-semibold">
                {profileMode === 'rancher' ? 'Orientação Prática de Manejo' : 'Recomendação Estratégica Atual'}
              </span>
              <div className={`mt-2 p-3 rounded-lg border flex items-center gap-3 ${getSignalBadgeColor()}`}>
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <div>
                  <span className="text-sm font-bold tracking-tight block">
                    {opportunitySignal}
                  </span>
                  <span className="text-[11px] opacity-80">
                    Janela calculada para {selectedRegion} com base no ciclo e custos
                  </span>
                </div>
              </div>

              <p className="mt-3.5 text-xs text-stone-300 leading-relaxed bg-stone-950/70 p-3 rounded-lg border border-stone-800/80">
                {opportunityRationale}
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-stone-800/60 flex items-center justify-between text-[11px] text-stone-400">
            <span>Praça: {regionName.split('(')[0].trim()} ({selectedRegion})</span>
            <span className="text-amber-400 font-medium">Atualizado diariamente</span>
          </div>
        </div>

        {/* 2. Relação de Troca Bezerro/Terneiro / Boi Gordo */}
        <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-stone-400">
                  {profileMode === 'rancher' ? `PODER DE COMPRA DE BEZERROS (${selectedRegion})` : `RELAÇÃO DE TROCA BEZERRO / @ (${selectedRegion})`}
                </span>
                <DidacticTooltip content={DIDACTIC_DICTIONARY.relacaoTroca} />
              </div>
              <Scale className="w-4 h-4 text-amber-400" />
            </div>

            <div className="mt-4">
              <div className="flex items-baseline justify-between">
                <div>
                  <div className="text-2xl font-bold text-white tabular-nums font-mono">
                    {replacementRatio.toFixed(2)}{' '}
                    <span className="text-xs font-normal text-stone-400 font-sans">
                      {selectedRegion === 'RS' ? 'terneiros' : 'bezerros'} por boi gordo de 18@
                    </span>
                  </div>
                  <span className="text-[11px] text-stone-400">
                    1 Boi Gordo (18@) = R$ {(currentFatPrice * 18).toFixed(2)} | Reposição = R$ {currentLeanPrice.toFixed(0)}
                  </span>
                </div>
              </div>

              {/* Barra de régua histórica */}
              <div className="mt-5 space-y-1.5">
                <div className="flex justify-between text-[10px] text-stone-400 font-mono">
                  <span className="text-rose-400 font-semibold">1.80 (Desfavorável)</span>
                  <span className="text-stone-300">2.15 (Média Hist.)</span>
                  <span className="text-emerald-400 font-semibold">2.45+ (Excelente)</span>
                </div>

                <div className="relative h-3 bg-stone-950 rounded-full overflow-hidden border border-stone-800">
                  <div className="absolute inset-0 bg-gradient-to-r from-rose-500/35 via-amber-500/20 to-emerald-500/35" />
                  <div 
                    className="absolute top-0 bottom-0 w-0.5 bg-stone-500 z-10" 
                    style={{ left: `${((2.15 - ratioMin) / (ratioMax - ratioMin)) * 100}%` }}
                  />
                </div>

                <div className="relative h-4">
                  <div 
                    className="absolute -top-1 transform -translate-x-1/2 flex flex-col items-center"
                    style={{ left: `${ratioPercent}%` }}
                  >
                    <div className={`w-2.5 h-2.5 rotate-45 border border-stone-900 shadow-sm ${
                      replacementRatio >= 2.20
                        ? 'bg-emerald-400'
                        : replacementRatio >= 2.05
                        ? 'bg-amber-400'
                        : 'bg-rose-400'
                    }`} />
                    <span className={`text-[10px] font-bold font-mono mt-0.5 ${
                      replacementRatio >= 2.20
                        ? 'text-emerald-300'
                        : replacementRatio >= 2.05
                        ? 'text-amber-300'
                        : 'text-rose-300'
                    }`}>
                      {replacementRatio.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-3 p-2.5 bg-stone-950/70 rounded-lg border border-stone-800/80 text-[11px] text-stone-300">
                {replacementRatio >= 2.20 ? (
                  <span className="text-emerald-300">
                    <strong>Poder de compra favorável em {selectedRegion}:</strong> Vender 1 boi gordo permite repor {replacementRatio.toFixed(2)} {selectedRegion === 'RS' ? 'terneiros' : 'bezerros'}, acima da média histórica (2,15).
                  </span>
                ) : replacementRatio >= 2.05 ? (
                  <span className="text-amber-300">
                    <strong>Poder de compra equilibrado em {selectedRegion}:</strong> Relação de {replacementRatio.toFixed(2)} {selectedRegion === 'RS' ? 'terneiros' : 'bezerros'} próxima à média histórica (2,15). Pesquise lotes antes de comprar.
                  </span>
                ) : (
                  <span className="text-rose-300">
                    <strong>Poder de compra comprimido em {selectedRegion}:</strong> Reposição cara em relação ao boi gordo ({replacementRatio.toFixed(2)} cabeças). Priorize ganho de peso a pasto ou aguarde leilões futuros.
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-stone-800/60 flex items-center justify-between text-[11px] text-stone-400">
            <span>Base: {selectedRegion === 'RS' ? 'Terneiro britânico (~200kg)' : 'Bezerro Nelore desmamado (~200kg)'}</span>
            <span className="text-stone-300">Praça: {selectedRegion}</span>
          </div>
        </div>

        {/* 3. Margem Estimada do Confinamento / Terminação */}
        <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-stone-400">
                  {profileMode === 'rancher' ? `LUCRO ESTIMADO NA ENGORDA (${selectedRegion})` : `SIMULAÇÃO DE TERMINAÇÃO (${selectedRegion})`}
                </span>
                <DidacticTooltip content={DIDACTIC_DICTIONARY.margemConfinamento} />
              </div>
              <Flame className="w-4 h-4 text-amber-400" />
            </div>

            <div className="mt-4">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-[11px] text-stone-400">
                    {profileMode === 'rancher' ? 'Lucro Líquido Estimado' : 'Margem Líquida Projetada'}
                  </span>
                  <div className={`text-2xl font-bold tabular-nums font-mono ${confinementMarginHead >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {confinementMarginHead >= 0 ? `+R$ ${confinementMarginHead.toFixed(2)}` : `-R$ ${Math.abs(confinementMarginHead).toFixed(2)}`}
                    <span className="text-xs font-normal text-stone-400 font-sans ml-1">/cabeça</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-2 bg-stone-950/70 p-3 rounded-lg border border-stone-800/80 text-xs">
                <div className="flex justify-between text-stone-300">
                  <span className="text-stone-400">Diária de Trato/Alimentação:</span>
                  <span className="font-mono font-semibold">R$ {dailyFeedCost.toFixed(2)}/dia</span>
                </div>
                <div className="flex justify-between text-stone-300">
                  <span className="text-stone-400">Custo Nutrição (90 dias):</span>
                  <span className="font-mono">R$ {(dailyFeedCost * 90).toFixed(0)}/cab</span>
                </div>
                <div className="flex justify-between text-stone-300">
                  <span className="text-stone-400">Custo da Reposição ({selectedRegion}):</span>
                  <span className="font-mono">R$ {currentLeanPrice.toFixed(0)}</span>
                </div>
                <div className="flex justify-between text-stone-300">
                  <span className="text-stone-400">Receita Prevista na Saída (19@):</span>
                  <span className="font-mono font-bold text-amber-300">R$ {(19 * (currentFatPrice * 1.05)).toFixed(0)}</span>
                </div>
                <div className="flex justify-between border-t border-stone-800 pt-1.5 font-semibold">
                  <div className="flex items-center gap-1">
                    <span className="text-stone-300">
                      {profileMode === 'rancher' ? 'Venda Mínima para Não Ter Prejuízo (Break-Even):' : 'Ponto de Equilíbrio (Break-Even):'}
                    </span>
                    <DidacticTooltip content={DIDACTIC_DICTIONARY.breakEven} />
                  </div>
                  <span className="font-mono text-amber-400">
                    R$ {((currentLeanPrice + dailyFeedCost * 90 + 220) / 19).toFixed(2)}/@
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-stone-800/60 flex items-center justify-between text-[11px] text-stone-400">
            <span>GMD estimado: {selectedRegion === 'RS' ? '1,45 kg/dia (Britânico)' : '1,55 kg/dia (Zebuíno)'}</span>
            <span>Milho: R$ {cornPrice.toFixed(1)}/sc</span>
          </div>
        </div>
      </div>

      {/* 4. INDICADOR DE RISCO CLIMÁTICO ESPECÍFICO DA PRAÇA SELECIONADA: NASA POWER + SENTINEL-2 NDVI */}
      <div className="bg-gradient-to-br from-stone-900 via-stone-900 to-sky-950/40 border border-sky-500/30 rounded-xl p-5 sm:p-6 shadow-sm">
        <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${isClimateExpanded ? 'pb-4 border-b border-stone-800' : ''}`}>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-400 flex-wrap">
              {isPampa ? (
                <Snowflake className="w-4 h-4 animate-spin-slow text-sky-300" />
              ) : (
                <Satellite className="w-4 h-4 text-emerald-400" />
              )}
              <span>
                {profileMode === 'rancher' ? 'ALERTA DE CLIMA E PASTAGENS NA SUA REGIÃO' : 'INDICADOR DE RISCO CLIMÁTICO REGIONAL'}
              </span>
              <span>·</span>
              <span className="text-amber-400 font-mono">
                {profileMode === 'rancher' ? 'NASA POWER & SENTINEL-2' : 'NASA POWER API & SENTINEL-2 (NDVI 10M)'}
              </span>
              <DidacticTooltip content={isPampa ? DIDACTIC_DICTIONARY.climaPampaGeada : DIDACTIC_DICTIONARY.climaCerradoSeca} />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-white mt-1 flex items-center gap-2 flex-wrap">
              <span>{activeProfile.biomeTitle}</span>
              <span className={`text-xs px-2 py-0.5 rounded border font-semibold ${riskEval.badgeColor}`}>
                {riskEval.riskLevel}
              </span>
              <span className={`text-xs px-2 py-0.5 rounded bg-stone-950 border border-stone-800 font-mono font-bold ${riskEval.impactR$.includes('-') ? 'text-rose-400' : 'text-emerald-400'}`}>
                {riskEval.impactR$}
              </span>
              {isLoadingClimate ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold">
                  <RefreshCw className="w-3 h-3 animate-spin" />
                  Consultando NASA POWER & Open-Meteo...
                </span>
              ) : climateSnapshot?.source === 'live' ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">
                  <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
                  Telemetria Real ({climateSnapshot.openMeteoDate})
                </span>
              ) : null}
            </h3>
            {isClimateExpanded && (
              <p className="text-xs text-stone-400 mt-1 max-w-3xl leading-relaxed">
                {isPampa
                  ? 'Cruza a temperatura mínima real (NASA POWER + Open-Meteo 7d) e temperatura na relva com o vigor vegetativo do dossel (Sentinel-2 NDVI 10m). Geadas severas queimam o campo nativo estival, induzindo perda de peso e desova nos frigoríficos do RS.'
                  : `Monitora em tempo real o balanço agroclimático de ${regionName.split('(')[0].trim()} cruzando dados meteorológicos reais da NASA POWER + Open-Meteo com leituras de NDVI Sentinel-2.`}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 self-start lg:self-auto shrink-0 flex-wrap">
            {isClimateExpanded && (
              <div className="flex items-center gap-1.5 bg-stone-950 p-1 rounded-lg border border-stone-800 flex-wrap">
                <Compass className="w-3.5 h-3.5 text-sky-400 ml-1.5" />
                <span className="text-[11px] text-stone-400 font-medium hidden sm:inline">Polo {selectedRegion}:</span>
                {stationKeys.map((polo) => (
                  <button
                    key={polo}
                    onClick={() => {
                      setSelectedSubRegion(polo);
                      isUserSimulatingRef.current = false;
                      setIsUserSimulatingClimate(false);
                    }}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                      effectiveSubRegion === polo
                        ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40'
                        : 'text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    {polo.split('/')[0].trim()}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    isUserSimulatingRef.current = false;
                    setIsUserSimulatingClimate(false);
                    setReloadNonce((n) => n + 1);
                  }}
                  className="p-1.5 rounded-md text-stone-400 hover:text-sky-300 hover:bg-stone-800 transition-colors cursor-pointer"
                  title="Reconsultar NASA POWER + Open-Meteo + Sentinel-2"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingClimate ? 'animate-spin text-amber-400' : ''}`} />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsClimateExpanded((prev) => !prev)}
              aria-expanded={isClimateExpanded}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-950 hover:bg-stone-800 border border-sky-500/40 text-sky-200 hover:text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              {isClimateExpanded ? (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-stone-400" />
                  <span>Ocultar</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5 text-sky-400" />
                  <span>Ver</span>
                </>
              )}
            </button>
          </div>
        </div>

        {isClimateExpanded && (
          <>

        {/* Métricas Agrometeorológicas da NASA POWER cruzadas com NDVI */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 py-4 border-b border-stone-800">
          {/* Card 1: Parâmetro Climático NASA POWER */}
          <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-3.5 space-y-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] text-stone-400 font-medium flex items-center gap-1">
                <span>{activeProfile.climateParamName}</span>
                <DidacticTooltip content={DIDACTIC_DICTIONARY.parametroClimaticoLocal} />
              </span>
              {isPampa ? (
                <ThermometerSnowflake className="w-4 h-4 text-sky-400 shrink-0" />
              ) : (
                <Sun className="w-4 h-4 text-amber-400 shrink-0" />
              )}
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-white tabular-nums">
                {isPampa
                  ? (climateValue > 0 ? `+${climateValue.toFixed(1)}°C` : `${climateValue.toFixed(1)}°C`)
                  : `${Number.isInteger(climateValue) ? climateValue : climateValue.toFixed(1)} ${activeProfile.climateParamUnit}`}
              </span>
              {isPampa && grassMinTemp !== null && (
                <span className="text-[11px] font-mono text-sky-300">
                  (Relva: {grassMinTemp > 0 ? `+${grassMinTemp}°C` : `${grassMinTemp}°C`})
                </span>
              )}
            </div>
            <span className="text-[10px] text-stone-500 block">
              Estação: {effectiveSubRegion} ({currentStation.elevation})
            </span>
          </div>

          {/* Card 2: Status do Risco Calculado */}
          <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-3.5 space-y-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] text-stone-400 font-medium flex items-center gap-1">
                <span>Classificação de Risco</span>
                <DidacticTooltip content={DIDACTIC_DICTIONARY.classificacaoRiscoClima} />
              </span>
              {isPampa ? <Snowflake className="w-4 h-4 text-sky-300 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />}
            </div>
            <div className="mt-1">
              <span className={`inline-block px-2.5 py-1 rounded-md text-xs font-bold border ${riskEval.badgeColor}`}>
                {riskEval.riskLevel}
              </span>
            </div>
            <span className="text-[10px] text-stone-400 block mt-1">
              Auditoria em tempo real via NASA POWER
            </span>
          </div>

          {/* Card 3: NDVI de Satélite na Região */}
          <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-3.5 space-y-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] text-stone-400 font-medium flex items-center gap-1">
                <span>NDVI Sentinel-2 ({selectedRegion})</span>
                <DidacticTooltip content={DIDACTIC_DICTIONARY.ndviPastagemSatelite} />
              </span>
              <Satellite className="w-4 h-4 text-emerald-400 shrink-0" />
            </div>
            <div className="flex items-baseline gap-3 mt-1">
              <div>
                <span className="text-xs text-stone-400 block text-[10px]">
                  {climateSnapshot?.realSentinelNdvi !== null && climateSnapshot?.realSentinelNdvi !== undefined
                    ? `Real (${climateSnapshot.realSentinelDate}):`
                    : `${currentStation.ndvi1Label}:`}
                </span>
                <span className="text-base font-bold font-mono text-stone-200">
                  {climateSnapshot?.realSentinelNdvi !== null && climateSnapshot?.realSentinelNdvi !== undefined
                    ? climateSnapshot.realSentinelNdvi.toFixed(2)
                    : currentStation.ndvi1.toFixed(2)}
                </span>
              </div>
              <div className="border-l border-stone-800 pl-3">
                <span className="text-xs text-emerald-400 block text-[10px]">{currentStation.ndvi2Label}:</span>
                <span className="text-base font-bold font-mono text-emerald-300">{currentStation.ndvi2.toFixed(2)}</span>
              </div>
            </div>
            <span className="text-[10px] text-stone-500 block">
              {climateSnapshot?.realSentinelNdvi !== null && climateSnapshot?.realSentinelNdvi !== undefined
                ? `Planetary Computer · Nuvens: ${climateSnapshot.realSentinelCloudPct}%`
                : 'Resolução de 10 metros por píxel'}
            </span>
          </div>

          {/* Card 4: Impacto Estimado na Arroba da Região */}
          <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-3.5 space-y-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] text-stone-400 font-medium flex items-center gap-1">
                <span>Impacto na Arroba ({selectedRegion})</span>
                <DidacticTooltip content={DIDACTIC_DICTIONARY.impactoClimaArroba} />
              </span>
              <DollarSign className="w-4 h-4 text-amber-400 shrink-0" />
            </div>
            <div className="text-lg font-bold font-mono text-white mt-1">
              <span className={riskEval.impactR$.includes('-') ? 'text-rose-400' : 'text-emerald-400'}>
                {riskEval.impactR$}
              </span>
            </div>
            <span className="text-[10px] text-stone-400 block">
              Ref. Cotação Física {selectedRegion} (R$ {currentFatPrice.toFixed(2)}/@)
            </span>
          </div>
        </div>

        {/* Faixa de Telemetria Real NASA POWER (Histórico) + Open-Meteo (Previsão 7 dias) */}
        {climateSnapshot?.source === 'live' && (
          <div className="py-3.5 border-b border-stone-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2 text-sky-300 font-semibold">
                <CloudRain className="w-3.5 h-3.5 text-sky-400" />
                <span>Leitura Real NASA POWER (14d) + Previsão Open-Meteo (7d) — {effectiveSubRegion.split('/')[0].trim()}</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-stone-300">
                <span>Mín. Hoje: <strong className="text-sky-300">{climateSnapshot.currentMinTempC}°C</strong></span>
                <span>Mín. 7d: <strong className={climateSnapshot.forecast7dMinTempC <= 3 ? 'text-indigo-300' : 'text-sky-300'}>{climateSnapshot.forecast7dMinTempC}°C</strong></span>
                <span>Chuva 14d: <strong className="text-emerald-300">{climateSnapshot.rainLast14dMm} mm</strong></span>
                <span>Prev. 7d: <strong className="text-amber-300">{climateSnapshot.rainNext7dMm.toFixed(1)} mm</strong></span>
                <span>Solo GWETTOP: <strong className={climateSnapshot.soilMoisturePct < 45 ? 'text-amber-300' : 'text-sky-300'}>{climateSnapshot.soilMoisturePct}%</strong></span>
                <span>THI: <strong className={climateSnapshot.thiIndex >= 79 ? 'text-rose-400' : climateSnapshot.thiIndex >= 72 ? 'text-amber-300' : 'text-emerald-400'}>{climateSnapshot.thiIndex} ({climateSnapshot.thiStatus})</strong></span>
              </div>
            </div>

            {climateSnapshot.dailySeries.length > 0 && (
              <div className="grid grid-cols-5 sm:grid-cols-7 lg:grid-cols-[repeat(14,minmax(0,1fr))] gap-1.5 overflow-x-auto pb-1">
                {climateSnapshot.dailySeries.slice(-14).map((d) => (
                  <div
                    key={d.date}
                    className={`rounded-lg p-1.5 border text-center font-mono ${
                      d.isForecast
                        ? 'bg-sky-950/30 border-sky-500/30'
                        : 'bg-stone-950/70 border-stone-800'
                    }`}
                  >
                    <span className="text-[9px] text-stone-400 block">{d.label}</span>
                    <span className={`text-[11px] font-bold block ${d.tMin <= 3 ? 'text-indigo-300' : 'text-white'}`}>
                      {d.tMin}°
                    </span>
                    <span className="text-[9px] text-emerald-400 block">
                      {d.rainMm > 0 ? `${d.rainMm}mm` : '0mm'}
                    </span>
                    <span className="text-[8px] uppercase text-stone-500 block">
                      {d.isForecast ? 'Prev' : 'NASA'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Simulador Interativo do Parâmetro Climático da Praça */}
        <div className="pt-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Slider de Simulação Climática (5 colunas) */}
          <div className="lg:col-span-5 bg-stone-950/70 border border-stone-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-stone-200 flex items-center gap-1.5">
                {isPampa ? <ThermometerSnowflake className="w-4 h-4 text-sky-400" /> : <Droplets className="w-4 h-4 text-amber-400" />}
                <span>{isUserSimulatingClimate ? 'Simulação Manual:' : 'Dado Real / Simular:'} {activeProfile.climateParamName}</span>
                <DidacticTooltip content={DIDACTIC_DICTIONARY.simuladorClimatico} />
              </span>
              <div className="flex items-center gap-2">
                {isUserSimulatingClimate && climateSnapshot?.source === 'live' && (
                  <button
                    type="button"
                    onClick={() => {
                      isUserSimulatingRef.current = false;
                      setIsUserSimulatingClimate(false);
                      setClimateValue(climateSnapshot.computedClimateMetric);
                    }}
                    className="text-[10px] px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40 hover:bg-sky-500/30 flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>Real</span>
                  </button>
                )}
                <span className="font-mono font-bold text-sm text-sky-300">
                  {isPampa
                    ? (climateValue > 0 ? `+${climateValue.toFixed(1)}°C` : `${climateValue.toFixed(1)}°C`)
                    : `${Number.isInteger(climateValue) ? climateValue : climateValue.toFixed(1)} ${activeProfile.climateParamUnit}`}
                </span>
              </div>
            </div>

            <input
              type="range"
              min={activeProfile.climateMinRange}
              max={activeProfile.climateMaxRange}
              step={activeProfile.climateStep}
              value={climateValue}
              onChange={(e) => {
                isUserSimulatingRef.current = true;
                setIsUserSimulatingClimate(true);
                setClimateValue(parseFloat(e.target.value));
              }}
              className="w-full accent-sky-400 cursor-pointer"
            />

            <div className="flex justify-between text-[10px] text-stone-500 font-mono">
              <span className="text-indigo-400 font-bold">{activeProfile.climateMinRange}{activeProfile.climateParamUnit}</span>
              <span className="text-stone-400">{((activeProfile.climateMinRange + activeProfile.climateMaxRange) / 2).toFixed(0)}{activeProfile.climateParamUnit}</span>
              <span className="text-emerald-400">{activeProfile.climateMaxRange}{activeProfile.climateParamUnit}</span>
            </div>

            <div className="p-2.5 bg-stone-900/80 rounded-lg border border-stone-800 text-[11px] text-stone-300 space-y-1">
              <div className="flex justify-between text-[10px] text-stone-400">
                <span>APIs Ativas (Gratuitas):</span>
                <span className="font-mono text-sky-400 truncate max-w-[210px]">NASA POWER · Open-Meteo · Sentinel-2</span>
              </div>
              <div className="flex justify-between text-[10px] text-stone-400">
                <span>Coordenadas da Estação:</span>
                <span className="font-mono text-stone-300">Lat {currentStation.lat}°, Lon {currentStation.lon}°</span>
              </div>
            </div>
          </div>

          {/* Diagnóstico Zootécnico e Agronômico Específico da Praça (7 colunas) */}
          <div className="lg:col-span-7 bg-stone-950/70 border border-stone-800 rounded-xl p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between border-b border-stone-800 pb-2">
              <span className="font-bold text-stone-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Diagnóstico de Manejo Zootécnico ({selectedRegion}):</span>
                <DidacticTooltip content={DIDACTIC_DICTIONARY.diagnosticoZootecnico} />
              </span>
              <span className="text-[10px] text-sky-400 font-mono font-semibold">NASA POWER x NDVI Cross</span>
            </div>

            <div className="space-y-2 text-stone-300 leading-relaxed">
              <p>
                <strong className="text-stone-200">Impacto no Pasto:</strong> {riskEval.pastureText}
              </p>
              <p>
                <strong className="text-stone-200">Estresse e Ganho de Peso:</strong> {riskEval.animalText}
              </p>
              <p>
                <strong className="text-stone-200">Dinâmica de Mercado Regional:</strong> {riskEval.marketText}
              </p>
            </div>

              <div className="pt-2 border-t border-stone-800/80 flex items-center justify-between text-[11px]">
              <span className="text-amber-400 font-semibold">
                Praça Selecionada: {regionName}
              </span>
              <span className="text-stone-500 font-mono">Polos de {selectedRegion}</span>
            </div>
          </div>
        </div>
          </>
        )}
      </div>
    </div>
  );
};
