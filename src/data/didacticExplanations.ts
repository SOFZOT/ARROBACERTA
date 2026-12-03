import { DidacticContent } from '../components/DidacticTooltip';

export const DIDACTIC_DICTIONARY = {
  boiGordo: {
    title: 'Preço da Arroba do Boi Gordo (@)',
    badge: 'Conceito Fundamental',
    concept: 'A arroba (@) equivale a 15 kg de carcaça limpa e desossada (metade do peso vivo do boi com rendimento médio de 50% a 54%). É a moeda padrão da pecuária brasileira.',
    ruleOfThumb: 'Um boi terminado vai para o gancho com 18 a 20 arrobas (~540 a 600 kg vivos). Compare sempre o valor da sua região com São Paulo (B3/CEPEA).',
    practicalDecision: 'Quando o preço da sua região encosta no de São Paulo, os frigoríficos locais estão com falta de boi e disputando lotes.',
    example: 'Um boi de 18@ vendido a R$ 334,50/@ gera R$ 6.021,00 brutos por cabeça.',
  },

  bezerro: {
    title: 'Cotação do Bezerro / Terneiro (Reposição)',
    badge: 'Custo de Reposição',
    concept: 'Preço de compra de um macho desmamado (7 a 8 meses, ~180 a 220 kg). No RS é chamado de terneiro e negociado em feiras e remates.',
    ruleOfThumb: 'A compra do bezerro representa de 60% a 70% de todo o dinheiro gasto até o boi ficar gordo.',
    practicalDecision: 'Compre reposição preferencialmente na safra de desmama (outono/início do inverno), quando há mais oferta e preços menores.',
    example: 'Bezerro a R$ 2.500 exige controle rigoroso da diária de pasto ou cocho para sobrar lucro no abate.',
  },

  relacaoTroca: {
    title: 'Relação de Troca (Bezerros por Boi Gordo)',
    badge: 'Termômetro de Poder de Compra',
    concept: 'Mostra quantos bezerros você consegue comprar com o dinheiro da venda de 1 boi gordo de 18 arrobas.',
    ruleOfThumb: '• Acima de 2,20 bezerros: Excelente momento para repor o pasto;\n• Entre 2,05 e 2,15: Equilibrado (média histórica);\n• Abaixo de 1,95: Bezerro caro (margem apertada para quem engorda).',
    practicalDecision: 'Nunca olhe só o preço do boi gordo. Se o boi subir 5% mas o bezerro subir 15%, seu poder de compra caiu.',
    example: 'Boi de 18@ a R$ 334,50 = R$ 6.021. Bezerro a R$ 2.560 → Relação de 2,35 bezerros (ótimo poder de compra).',
  },

  escalaAbate: {
    title: 'Escala de Abate dos Frigoríficos',
    badge: 'Quem Manda no Preço Hoje',
    concept: 'Número de dias úteis de abate que o frigorífico já tem garantidos com bois comprados e agendados nos currais.',
    ruleOfThumb: '• Menos de 7 dias: Curral vazio — frigorífico precisa comprar logo e tende a pagar mais;\n• De 7 a 9,5 dias: Equilíbrio na mesa;\n• Acima de 10 dias: Curral cheio — comprador confortável tentando baixar o preço.',
    practicalDecision: 'Com escala curta (< 7 dias), negocie firme e não aceite o primeiro preço. Com escala longa (> 10 dias), evite vender lotes no susto.',
    example: 'Escala de 6,5 dias indica falta de gado pronto e favorece pedido de ágio ou pagamento à vista.',
  },

  p10p50p90: {
    title: 'Faixa de Previsão (P10 · P50 · P90)',
    badge: 'Leitura Fácil de Risco',
    concept: 'Em vez de dar um único chute, a IA mostra o preço mais provável (P50) e os limites pessimista (P10) e otimista (P90) dentro de uma margem estatística de 80% de confiança.',
    ruleOfThumb: '• P10 (Piso): Só há 10% de chance do boi cair abaixo desse valor;\n• P50 (Provável): Cenário central mais esperado;\n• P90 (Teto): Cenário de alta forte se faltar boi ou disparar exportação.',
    practicalDecision: 'Planeje o lucro esperado pelo P50, mas garanta que o seu custo de produção fique abaixo do P10 para não ter prejuízo mesmo se o mercado azedar.',
    example: 'Se em 90 dias o P10 é R$ 318/@ e o P50 é R$ 342/@, quem produz a R$ 305/@ tem margem segura nos dois cenários.',
  },

  horizonte7d: {
    title: 'Previsão para +7 Dias (Curto Prazo)',
    badge: 'Decisão da Semana',
    concept: 'Mostra a tendência da arroba na próxima semana, guiada pelo ritmo imediato das escalas de abate, negócios reais do Waze do Campo e contratos curtos da B3.',
    ruleOfThumb: 'A porcentagem verde no canto do card mostra o histórico de acerto do modelo exatamente para previsões de 7 dias.',
    practicalDecision: 'Se seu lote já está acabado (19@+) e a projeção de +7d aponta queda, antecipe a ligação para o comprador ainda esta semana.',
    example: 'Projeção de queda de -0,8% em 7 dias com boi pronto no pasto recomenda fechar o embarque antes da sexta-feira.',
  },

  horizonte15d: {
    title: 'Previsão para +15 Dias (Quinzenal)',
    badge: 'Giro da Quinzena',
    concept: 'Estima o comportamento do balcão nas próximas duas semanas considerando a reposição das escalas dos frigoríficos e o ritmo semanal de exportação.',
    ruleOfThumb: 'Ideal para decidir se vale segurar um lote quase pronto por mais 10–15 dias para ganhar acabamento sem perder preço.',
    practicalDecision: 'Compare a alta prevista em 15 dias com o custo de manter o boi na fazenda por duas semanas.',
    example: 'Se o ganho previsto em +15d paga mais que 15 diárias de suplemento + risco de pasto, segure o lote.',
  },

  horizonte30d: {
    title: 'Previsão para +30 Dias (Fechamento de Mês)',
    badge: 'Decisão Mensal de Venda',
    concept: 'Projeta a arroba daqui a 1 mês cruzando margem dos frigoríficos, curva futura da B3 (Open Interest) e peso das carcaças abatidas.',
    ruleOfThumb: 'É o principal horizonte para usar na "Calculadora de Lote": vender hoje à vista ou esperar 30 dias?',
    practicalDecision: 'Se o lucro extra do ganho de peso em 30 dias somado à previsão de +30d superar o custo de diária, segure o lote.',
    example: 'Boi ganhando 1 kg/dia no pasto + alta prevista de R$ 5/@ em 30 dias costuma compensar a espera.',
  },

  horizonte45d: {
    title: 'Previsão para +45 Dias (Pasto & Cocho)',
    badge: 'Transição Climática e Cocho',
    concept: 'Capta o tempo que a umidade do solo (GWETTOP) e a ocupação dos confinamentos (Sentinel-2) levam para virar oferta real de bois no mercado.',
    ruleOfThumb: 'Chuva ou seca no solo hoje mudam a oferta de gado pronto justamente entre 30 e 45 dias depois.',
    practicalDecision: 'Use este prazo para planejar lotes de semiconfinamento ou suplementação estratégica antes de virar o mês.',
    example: 'Solo secando agora + cochos cheios no Sentinel-2 indicam maior oferta pressionando o preço daqui a 45 dias.',
  },

  horizonte60d: {
    title: 'Previsão para +60 Dias (Troca de Giro)',
    badge: 'Custo da Dieta & Fluxo',
    concept: 'Reflete a saída de lotes confinados de ciclo curto e o impacto do custo da ração (milho, farelo de soja e frete diesel) sobre novos alojamentos.',
    ruleOfThumb: 'Ração muito cara reduz o alojamento hoje, o que tende a enxugar a oferta de boi gordo em 60–90 dias.',
    practicalDecision: 'Bom prazo para negociar contratos a termo com frigoríficos ou comprar insumos antecipados.',
    example: 'Milho disparando pode encarecer a engorda agora, mas sustentar a arroba de quem já está com boi no cocho daqui a 60 dias.',
  },

  horizonte90d: {
    title: 'Horizonte Chave de +90 Dias',
    badge: 'Ciclo Completo de Engorda',
    concept: 'É o prazo padrão de 1 giro completo de confinamento ou terminação intensiva. Corresponde ao tempo em que o animal entra magro e sai pronto para o gancho.',
    ruleOfThumb: 'Em 90 dias de cocho (~1,5 kg/dia), o boi ganha cerca de 5 a 6 arrobas líquidas de carcaça.',
    practicalDecision: 'Antes de fechar a porteira do confinamento hoje, compare a projeção de +90d com o seu Break-Even (custo zero a zero).',
    example: 'Se o Break-Even é R$ 310/@ e a previsão de +90d é R$ 342/@ com boa acurácia, o giro tem folga positiva.',
  },

  horizonte180d: {
    title: 'Previsão para +180 Dias (6 Meses)',
    badge: 'Planejamento de Safra & Recria',
    concept: 'Olha meio ano à frente usando retenção de fêmeas/novilhas (IBGE), competitividade do boi brasileiro em dólar no mundo e clima oceânico El Niño / La Niña (NOAA ONI).',
    ruleOfThumb: 'Horizonte mais distante tem faixa P10–P90 naturalmente mais larga porque o clima e o dólar podem mudar.',
    practicalDecision: 'Use para decidir compra de bezerros de recria ou contratação de seguro de preço (Put longa na B3).',
    example: 'Retenção forte de novilhas + El Niño moderado costumam dar suporte estrutural aos preços em 6 meses.',
  },

  taxaAcuraciaHorizonte: {
    title: 'Taxa de Acurácia Auditada (%)',
    badge: 'Confiança Histórica Real',
    concept: 'Mostra o quanto o modelo acertou o preço naquele mesmo prazo (7d, 15d, 30d... 180d) em testes cegos históricos (Walk-Forward), onde ele nunca vê o futuro antes de prever.',
    ruleOfThumb: '• Porcentagem verde (ex: 99,2%): Precisão média no valor da arroba (100% menos o erro percentual);\n• ±R$ X/@: Erro médio em reais por arroba;\n• Dir. XX%: Quantas vezes o modelo acertou se o preço ia subir ou cair.',
    practicalDecision: 'Quanto maior a acurácia e o acerto direcional do prazo escolhido, maior a segurança para usar aquele card na sua decisão de venda ou trava.',
    example: 'Acurácia de 99,4% com ±R$ 1,90/@ e Dir. 91% significa que, em média, o erro foi menor que R$ 2/@ e a direção acertou 9 de 10 vezes.',
  },

  categoriaAnimalLote: {
    title: 'Categoria do Seu Lote',
    badge: 'Diferencial de Balcão',
    concept: 'Ajusta todas as previsões e gráficos para o tipo exato de animal que você tem na fazenda, aplicando o ágio ou deságio típico de cada categoria.',
    ruleOfThumb: '• Boi Comum: Referência padrão de mercado interno;\n• Boi China: Jovem (até 4 dentes), costuma receber prêmio de exportação;\n• Vaca Gorda: Sofre deságio maior quando há muita fêmea indo para abate;\n• Novilho Precoce: Carcaça nobre/britânica bonificada.',
    practicalDecision: 'Sempre selecione a categoria correta do seu lote antes de olhar o preço previsto ou abrir a Calculadora de Lote.',
    example: 'Em momentos de abate alto de matrizes, a Vaca Gorda pode abrir até 10% de deságio frente ao Boi China.',
  },

  ensembleConsenso: {
    title: 'Consenso dos 3 Motores de IA (Ensemble)',
    badge: 'Por Que Não Dependemos de 1 Só Modelo',
    concept: 'Em vez de apostar em uma fórmula só, o app combina 3 algoritmos diferentes (Ciclo Longo, Curto Prazo e Sazonalidade). Cada prazo dá mais peso para quem acerta melhor naquela janela.',
    ruleOfThumb: '• Em 7–15 dias: Manda mais o modelo de curto prazo (LightGBM);\n• Em 90–180 dias: Mandam mais os modelos de ciclo longo e sazonalidade (TFT + VAR).',
    practicalDecision: 'Se os 3 modelos apontam preços muito parecidos (σ pequeno), o sinal de mercado é altamente consensual.',
    example: 'Clique nos botões 7d, 15d, 30d... 180d para conferir quanto cada motor está pesando naquele prazo.',
  },

  modeloTftCiclo: {
    title: 'Motor 1: Tendência de Ciclo (TFT)',
    badge: 'Visão Estrutural',
    concept: 'Rede neural especializada em séries temporais (Temporal Fusion Transformer) que aprende como exportações, retenção de matrizes e câmbio empurram a arroba ao longo de meses.',
    ruleOfThumb: 'Ganha mais peso nas projeções de 45 a 180 dias, quando os ciclos pecuários fazem diferença.',
    practicalDecision: 'Compare o preço deste motor com o spot atual para enxergar a tendência de médio/longo prazo.',
    example: 'Se o TFT está bem acima do preço de hoje, o ciclo estrutural favorece retenção ou recria.',
  },

  modeloLgbmCurto: {
    title: 'Motor 2: Curto Prazo & Escala (LightGBM)',
    badge: 'Sensibilidade Imediata',
    concept: 'Modelo de árvores de decisão extremamente sensível a mudanças rápidas nas escalas de abate, negócios de balcão (Waze), contratos B3 e margem imediata dos frigoríficos.',
    ruleOfThumb: 'É o motor dominante nos cards de +7, +15 e +30 dias.',
    practicalDecision: 'Observe este motor para decisões rápidas de embarque nesta semana ou neste mês.',
    example: 'Quando a escala cai rápido, o LightGBM reage antes dos modelos de longo prazo.',
  },

  modeloVarSazonal: {
    title: 'Motor 3: Sazonalidade Histórica (VAR)',
    badge: 'Memória das Safras',
    concept: 'Modelo econométrico vetorial que captura o padrão clássico do calendário pecuário brasileiro: seca/safra de capim, entrada e saída dos giros de confinamento e entressafra.',
    ruleOfThumb: 'Evita que a previsão exagere movimentos passageiros e mantém coerência com o mês do ano.',
    practicalDecision: 'Ajuda a conferir se a alta ou queda prevista faz sentido para a época do ano (ex: safra de pasto vs entressafra de outubro/novembro).',
    example: 'Em abril/maio (desova das águas), o VAR lembra o histórico de pressão de oferta a pasto.',
  },

  faixaConformalSegura: {
    title: 'Faixa Segura (Split-Conformal 80% CI)',
    badge: 'Intervalo Calibrado',
    concept: 'Calcula o piso e o teto esperados do preço usando os erros reais cometidos pelo modelo no passado, garantindo que cerca de 80% dos preços reais fiquem dentro dessa janela.',
    ruleOfThumb: 'Quanto menor a largura (±R$ X/@), mais previsível está o mercado naquele horizonte.',
    practicalDecision: 'Use o valor mínimo da faixa como referência de segurança ao travar preço ou contratar financiamento.',
    example: 'Faixa R$ 325 – R$ 350 significa que seu ponto de equilíbrio deve ficar abaixo de R$ 325/@ para dormir tranquilo.',
  },

  dadosOficiaisPipeline: {
    title: 'Dados Oficiais Conectados em Tempo Real',
    badge: 'Fontes Reais (Zero Chute)',
    concept: 'Esta faixa mostra os números verdadeiros coletados automaticamente no Banco Central, B3, IBGE, ANP, Ministério da Economia (Comex Stat), NOAA e bolsas internacionais.',
    ruleOfThumb: 'Pílulas verdes/ao vivo indicam dados reais buscados diretamente dos órgãos oficiais; clique em "Ver Séries Oficiais" para auditar cada tabela.',
    practicalDecision: 'Se você mexeu no simulador What-If e quiser voltar ao mercado real, clique em "Aplicar Dados Oficiais no Modelo".',
    example: 'Se o Dólar PTAX ou o contrato futuro da B3 subir hoje, o painel atualiza automaticamente o impacto na sua arroba.',
  },

  ptaxCambio: {
    title: 'Dólar PTAX, Selic, Inflação & Custo',
    badge: 'Economia Real',
    concept: 'Reúne as séries do Banco Central (Dólar PTAX, Selic, IPCA e endividamento das famílias) mais cotações de milho, farelo de soja e diesel S10 da ANP.',
    ruleOfThumb: 'Dólar firme ajuda a exportação e puxa o boi para cima; juros e endividamento altos apertam o consumo do açougue interno.',
    practicalDecision: 'Fique atento se o dólar cair muito junto com alta no milho/diesel: isso aperta o lucro do confinamento.',
    example: 'PTAX subindo de R$ 5,50 para R$ 5,90 dá competitividade imediata à carne brasileira lá fora.',
  },

  ibgeAbateCarcaca: {
    title: 'Abate Oficial IBGE & Peso de Carcaça',
    badge: 'Censo Trimestral da Oferta',
    concept: 'Traz os dados oficiais do IBGE (Tabela 1092): quantas cabeças foram abatidas no Brasil, quantas eram fêmeas/novilhas e o peso médio das carcaças em quilos e arrobas.',
    ruleOfThumb: '• Abate de fêmeas > 46%: Estão matando vacas e novilhas (excesso de carne hoje, mas falta de bezerro no futuro);\n• Peso de carcaça caindo rápido: Sinal de seca ou venda apressada.',
    practicalDecision: 'Quando o abate de fêmeas e novilhas começa a cair, prepare-se: o ciclo tende a virar para alta nos trimestres seguintes.',
    example: 'Carcaça média caindo abaixo de 16,5@ mostra bois mais leves chegando cedo aos frigoríficos.',
  },

  comexBalancaCarne: {
    title: 'Exportações & Importações (Comex Stat)',
    badge: 'Balança Oficial de Carne',
    concept: 'Acompanha oficialmente quanto o Brasil exportou de carne bovina em toneladas e dólares FOB (e para quais países, como China e EUA), além do quanto importou do Mercosul.',
    ruleOfThumb: 'Exportação acima de 200 mil toneladas/mês enxuga o mercado interno e sustenta a arroba; importação muito barata do Paraguai/Uruguai funciona como teto para cortes populares.',
    practicalDecision: 'Acompanhe o percentual da China nos embarques: dependência muito alta torna o preço mais sensível a qualquer notícia sanitária asiática.',
    example: 'Preço médio FOB subindo em dólar aumenta a margem do frigorífico para pagar mais pela arroba no Brasil.',
  },

  b3CurvaOpenInterest: {
    title: 'Curva Futura B3 & Contratos em Aberto (OI)',
    badge: 'Onde Está o Dinheiro Grande',
    concept: 'Mostra os preços negociados na Bolsa B3 para os vencimentos futuros do Boi Gordo (BGI) e quantos contratos em aberto (Open Interest) existem nesses vencimentos.',
    ruleOfThumb: '• Curva subindo (futuro mais caro que hoje): Mercado apostando em alta e premiando quem segurar ou travar preço;\n• Open Interest alto: Frigoríficos e fundos colocando dinheiro real naquela direção.',
    practicalDecision: 'Use os contratos futuros da B3 como farol: se a B3 para daqui a 60–90 dias estiver bem acima do físico da sua praça, avalie travar sua margem.',
    example: 'Vencimento futuro R$ 8/@ acima do balcão hoje indica expectativa de entressafra firme.',
  },

  competitividadeGlobalUsd: {
    title: 'Boi Brasileiro vs Mundo (EUA, Austrália, Uruguai)',
    badge: 'Poder de Exportação em Dólar',
    concept: 'Converte o preço da arroba da sua praça para dólares por kg de carcaça e compara com os principais concorrentes globais: Estados Unidos, Austrália e Uruguai.',
    ruleOfThumb: 'Quanto maior o desconto do boi brasileiro frente aos EUA e Austrália, mais compradores estrangeiros vêm buscar carne no Brasil.',
    practicalDecision: 'Desconto grande em dólar sustenta as previsões de 90 a 180 dias porque cria um piso firme pelas exportações.',
    example: 'Brasil a US$ 3,80/kg frente a EUA a US$ 6,80/kg mantém a exportação brasileira super competitiva.',
  },

  indiceOniEnso: {
    title: 'El Niño / La Niña (Índice NOAA ONI)',
    badge: 'Clima Global 3 a 6 Meses',
    concept: 'Mede o aquecimento ou resfriamento do Oceano Pacífico (índice oficial da NOAA dos EUA), que antecipa chuvas ou secas no Cerrado e geadas/excesso de chuva no Sul (Pampa).',
    ruleOfThumb: '• ONI >= +0,5°C (El Niño): Tende a trazer mais chuva no RS e veranicos no Norte/Cerrado;\n• ONI <= -0,5°C (La Niña): Aumenta risco de seca e geada no Sul (RS) e mais chuva no Centro-Oeste.',
    practicalDecision: 'Como o efeito demora de 90 a 180 dias para atingir o pasto, use esse card para planejar reserva de silagem, suplemento e lotação da próxima estação.',
    example: 'La Niña se formando sugere atenção redobrada com pastagens de inverno/estiagem no RS e MS.',
  },

  semaforoPorteira: {
    title: 'Semáforo da Porteira (Decisão Rápida)',
    badge: 'Resumo em 1 Segundo',
    concept: 'Traduz todos os gráficos e cálculos da IA em uma única placa prática de trânsito para você saber o que fazer hoje na fazenda:',
    ruleOfThumb: '• 🟢 Verde (Reter ou Comprar): Mercado a seu favor — segure o boi para ganhar peso ou compre reposição em boa troca;\n• 🟡 Amarelo (Venda Programada): Escalas alongando — programe o embarque de bois já prontos;\n• 🔴 Vermelho (Travar Preço): Risco alto de queda — proteja o preço mínimo na B3.',
    practicalDecision: 'Ouça o botão "Resumo do Dia (30s)" para receber a orientação narrada enquanto estiver na estrada ou no curral.',
    example: 'Sinal Amarelo não significa pânico: apenas alerta para não deixar boi acabado perder eficiência esperando preço que pode recuar.',
  },

  impactoEstimadoSemaforo: {
    title: 'Impacto Financeiro Estimado',
    badge: 'Conta no Bolso',
    concept: 'Mostra em reais por arroba (ou em relação de troca) quanto a decisão sugerida pelo Semáforo pode preservar ou adicionar no seu resultado.',
    ruleOfThumb: 'Multiplique o valor por 18@ para saber o impacto aproximado por cabeça, e depois pelo tamanho do seu lote.',
    practicalDecision: 'Use o botão "Simular Meu Lote" logo abaixo para fazer a conta exata com a sua diária e o seu peso de saída.',
    example: 'Ganhar ou defender +R$ 6,00/@ em um lote de 100 bois de 19@ representa R$ 11.400 de diferença líquida.',
  },

  pilarSituacaoGado: {
    title: 'Pilar 1: Situação do Seu Gado',
    badge: 'Pasto & Acabamento',
    concept: 'Avalia se o ganho de peso atual no pasto ou no cocho ainda está pagando o custo de manter os animais na propriedade.',
    ruleOfThumb: 'Boi abaixo do peso ideal e com pasto verde ganha arroba barata; boi já terminado (>19–20@) começa a converter menos alimento em carne.',
    practicalDecision: 'Nunca segure gado acabado sem pasto ou silagem garantidos: boi perdendo peso custa caro duas vezes.',
    example: 'Em pastagem de azevém no RS ou capim adubado nas águas, segurar mais 20–30 dias costuma aumentar muito o faturamento.',
  },

  pilarBolsoDecisao: {
    title: 'Pilar 3: O Que Fazer no Bolso',
    badge: 'Gestão de Caixa & Risco',
    concept: 'Indica a postura financeira recomendada para o momento: segurar caixa, aproveitar janela de reposição, pesquisar compradores ou contratar seguro de piso.',
    ruleOfThumb: 'Separe sempre a decisão zootécnica (peso do boi) da decisão financeira (prazo de pagamento e proteção contra quedas).',
    practicalDecision: 'Se precisar vender em semana de escala longa, negocie à vista ou com prazo curto e compare 3 frigoríficos.',
    example: 'Quando o risco sanitário ou externo sobe, travar um piso na B3 protege todo o investimento feito no ano.',
  },

  vetorLiquidoEnsemble: {
    title: 'Pressão Combinada na Arroba (Vetor Líquido)',
    badge: 'Soma de Todas as Forças',
    concept: 'Mostra a soma líquida (em R$/@) de todos os 12 termômetros abaixo — fatores de alta em verde (+) menos fatores de baixa em vermelho (-).',
    ruleOfThumb: '• Valor positivo (+R$): Fundamentos de mercado estão empurrando o preço futuro para cima;\n• Valor negativo (-R$): Há mais forças pesando para baixo do que puxando para cima.',
    practicalDecision: 'Veja quais dos 12 cards abaixo estão positivos ou negativos para entender exatamente o porquê da previsão.',
    example: 'Vetor líquido de +R$ 6,50/@ mostra que exportações e clima firme estão superando a pressão de oferta.',
  },

  margemFrigorificoCarcaca: {
    title: 'Margem do Frigorífico (Spread Carcaça)',
    badge: 'Capacidade de Pagamento',
    concept: 'Calcula quanto o frigorífico ganha vendendo a carne no atacado (casado) e exportando (FOB), já descontando o que ele paga pela arroba do boi gordo.',
    ruleOfThumb: '• Margem > 13,5%: Frigorífico lucrando bem e com apetite para disputar boi pagando mais;\n• Margem < 8,5%: Indústria apertada tentando forçar desconto no balcão do pecuarista.',
    practicalDecision: 'Quando a margem industrial está gorda, você tem espaço para negociar ágio pelo seu lote.',
    example: 'Carne no atacado subindo mais rápido que a arroba abre espaço para altas do boi gordo em 15 a 30 dias.',
  },

  zScoreOrbitalClima: {
    title: 'Pasto Orbital (NDVI + Solo GWETTOP + THI)',
    badge: 'Alerta Antes da Seca Visível',
    concept: 'Cruza a cor verde do pasto por satélite (NDVI), a umidade na raiz do solo (GWETTOP da NASA, que avisa 15–25 dias antes do pasto amarelar) e o conforto térmico do gado (THI).',
    ruleOfThumb: '• Z-Score muito negativo (< -0,8σ) e Prob. de Desova alta: Risco de falta de pasto forçar vendas;\n• THI >= 79: Calor/umidade estressam o gado e diminuem o ganho diário de peso.',
    practicalDecision: 'Use o aviso antecipado de umidade do solo para vender lotes prontos ou comprar suplemento antes de todo mundo ir para o frigorífico.',
    example: 'Solo caindo abaixo de 40% antecipa perda de suporte de pastagem antes mesmo do capim secar visualmente.',
  },

  girosConfinamentoSentinel: {
    title: 'Ocupação Sentinel-2 nos 16 Confinamentos Reais',
    badge: 'Satélite em Cochos Reais',
    concept: 'Usa imagens gratuitas do satélite europeu Sentinel-2 (10m) nas coordenadas exatas dos maiores confinamentos comerciais do Brasil para medir se os currais estão mais cheios ou mais vazios que o normal.',
    ruleOfThumb: '• Ocupação muito acima da média (+): Mais boi confinado vai sair para o abate em 45 a 90 dias (pressão de oferta);\n• Ocupação baixa (-): Menos gado confinado chegando ao gancho (sustenta preços).',
    practicalDecision: 'Cruze a ocupação dos cochos com a relação de troca do milho: se o milho ficar caro e o cocho esvaziar, a entressafra tende a pagar melhor.',
    example: 'Ocupação 8 p.p. acima da média histórica sinaliza pico maior de saída do 2º giro no último trimestre.',
  },

  macroDemandaBcb: {
    title: 'Selic, Inflação (IPCA) & Endividamento',
    badge: 'Bolso do Consumidor (~70% da Carne)',
    concept: 'Como cerca de 70% da carne bovina produzida fica no Brasil, juros altos (Selic), inflação mensal e famílias endividadas afetam direto o consumo no açougue e o custo do capital do confinamento.',
    ruleOfThumb: 'Selic muito alta encarece o dinheiro parado no cocho (força giro mais rápido) e endividamento alto trava repasses de preço no varejo.',
    practicalDecision: 'Quando o mercado interno está travado pelo endividamento, aposte mais no padrão exportação (Boi China), que depende menos do consumo local.',
    example: 'Endividamento das famílias acima de 49% limita altas bruscas de cortes populares no mercado doméstico.',
  },

  retencaoNovilhasIbge: {
    title: 'Abate de Novilhas vs. Vacas (IBGE)',
    badge: 'Virada do Ciclo Pecuário',
    concept: 'Separa o abate de fêmeas jovens (novilhas, futuras mães) do abate de vacas velhas de descarte. É o indicador líder mais preciso para saber quando o ciclo pecuário está virando.',
    ruleOfThumb: '• Queda no abate de novilhas: Pecuaristas estão segurando fêmeas para criar bezerros → sinal forte de ciclo de alta pela frente;\n• Alta no abate de novilhas: Ainda há liquidação de matrizes (muita oferta no curto prazo).',
    practicalDecision: 'Quando o abate de novilhas começa a cair dois trimestres seguidos, é o primeiro sinal de valorização estrutural para os próximos 6 a 18 meses.',
    example: 'Novilhas caindo abaixo de 31% do total de fêmeas abatidas antecipa escassez futura de reposição.',
  },

  pesoCarcacaIbge: {
    title: 'Peso Médio da Carcaça Abatida (IBGE)',
    badge: 'Volume Real de Carne',
    concept: 'Mostra quantos quilos (e arrobas) em média cada animal abatido rendeu no Brasil. Às vezes o número de cabeças cai, mas bois mais pesados compensam produzindo a mesma quantidade de carne.',
    ruleOfThumb: '• Peso subindo (> 17,2@): Bois saindo bem terminados e gerando mais toneladas de carne por cabeça;\n• Peso caindo forte: Venda apressada de gado leve por seca ou aperto financeiro.',
    practicalDecision: 'Combine sempre a leitura de cabeças abatidas com o peso médio para não ser enganado por estatísticas incompletas.',
    example: 'Abate 2% menor em cabeças, mas com carcaça 3% mais pesada, ainda mantém a oferta de carne elevada.',
  },

  proteinasSubstitutasIpca: {
    title: 'Concorrência no Açougue (Boi vs Frango & Porco)',
    badge: 'Substituição no Varejo',
    concept: 'Compara a inflação oficial (IPCA) da carne bovina contra a do frango e do suíno nos últimos 12 meses. Quando o boi encarece muito mais rápido que o frango, a dona de casa troca a carne no carrinho.',
    ruleOfThumb: '• Spread muito negativo (boi subiu bem mais que frango/suíno): Risco do varejo travar novas altas da arroba;\n• Frango e porco também caros: Folga maior para a carne bovina subir.',
    practicalDecision: 'Em períodos de boi muito mais caro que o frango, reduza a expectativa de altas explosivas no mercado interno sem apoio das exportações.',
    example: 'Bovino +18% em 12 meses contra frango +2% cria resistência natural nos supermercados.',
  },

  cestaDietaCocho: {
    title: 'Custo Completo do Cocho (Milho + Farelo + Diesel)',
    badge: 'Ponto de Equilíbrio da Engorda',
    concept: 'Calcula o custo diário real da alimentação combinando energia (milho), proteína (farelo de soja) e logística/frete (Diesel S10 oficial da ANP).',
    ruleOfThumb: 'Dieta muito cara reduz a vontade de confinar novos lotes (menos oferta futura em 60–90d), mas aperta a margem de quem compra insumos na hora.',
    practicalDecision: 'Se o custo da diária subir acima da sua margem prevista, busque suplementação a pasto ou trave o custo dos grãos antes de alojar.',
    example: 'Alta conjunta de milho, farelo e diesel pode elevar em mais de R$ 2,00/dia o custo por cabeça confinada.',
  },

  comexImportacaoMercosul: {
    title: 'Importação de Carne & Arbitragem Mercosul',
    badge: 'Teto do Mercado Interno',
    concept: 'Mede quanto o Brasil importa de carne bovina (principalmente de Paraguai, Uruguai e Argentina) e compara o volume importado com o total exportado (taxa de penetração).',
    ruleOfThumb: 'Embora o Brasil seja exportador líquido gigante, picos de importação barata do Mercosul seguram preços de cortes dianteiros e traseiros no varejo nacional.',
    practicalDecision: 'Fique de olho se as importações dispararem em dólar baixo: isso limita repasses rápidos no atacado interno.',
    example: 'Importação representando 2% do volume exportado exerce pressão leve; acima de 4–5% passa a funcionar como teto claro no balcão.',
  },

  forcaBarganhaProdutor: {
    title: 'Força do Produtor na Mesa (0 a 100%)',
    badge: 'Termômetro de Negociação',
    concept: 'Transforma a escala de abate em dias úteis (ajustada por clima e exportações) em uma nota clara de 0% a 100% mostrando quem está com a faca e o queijo na mão hoje.',
    ruleOfThumb: '• Acima de 60% (Verde): Você manda na mesa — peça ágio e pagamento curto;\n• 40% a 59% (Amarelo): Equilíbrio — cote com 3 frigoríficos;\n• Abaixo de 40% (Vermelho): Frigorífico confortável — só embarque o estritamente pronto.',
    practicalDecision: 'Antes de atender o comprador do frigorífico, confira sua pontuação na mesa para saber até onde pode exigir preço e prazo.',
    example: 'Nota 75% com escala de 6 dias justifica pedir R$ 3 a R$ 6/@ acima da tabela balcão.',
  },

  barganhaAgio: {
    title: '1. Preço & Ágio na Arroba',
    badge: 'Tática Comercial',
    concept: 'Orientação direta sobre pedir prêmio (ágio) acima da tabela ou defender seu preço quando os compradores tentarem aplicar descontos (deságio).',
    ruleOfThumb: 'Lotes padronizados, jovens (até 4 dentes) e com bom acabamento de gordura valem prêmio extra na maioria das plantas exportadoras.',
    practicalDecision: 'Sempre confirme antes os negócios reais fechados por outros produtores na aba "Waze da Pecuária".',
    example: 'Nunca aceite a primeira oferta sem checar se o vizinho fechou Boi China com +R$ 5/@ ontem.',
  },

  barganhaPrazoFrete: {
    title: '2. Prazo de Pagamento & Frete',
    badge: 'Proteção de Fluxo de Caixa',
    concept: 'Quando o frigorífico não quer subir o preço da arroba, ele costuma ceder no prazo (pagar à vista em vez de 30 dias) ou assumir o custo do frete da fazenda até a planta.',
    ruleOfThumb: 'Receber em 30 dias com juros altos (Selic > 10%) equivale a perder cerca de 1% do preço da sua arroba.',
    practicalDecision: 'Em escala curta, exija pagamento à vista (2–7 dias) e frete por conta do comprador. Em escala longa, exija garantia.',
    example: 'Trocar pagamento de 30 dias para à vista em um boi de R$ 330/@ equivale a ganhar ~R$ 3,50/@ no bolso.',
  },

  barganhaEmbarque: {
    title: '3. Estratégia de Embarque',
    badge: 'Timing da Porteira',
    concept: 'Ajuda a decidir se você deve segurar o lote no pasto/cocho ganhando mais peso, dividir em embarques parciais ou fechar contrato a termo.',
    ruleOfThumb: 'Segure apenas os animais que ainda ganham peso barato; embarque os animais pesados que já pararam de render.',
    practicalDecision: 'Cruze essa dica com a Calculadora de Lote ("Vendo Hoje ou Daqui a 30 Dias?") antes de bater o martelo.',
    example: 'Apartar as cabeças mais pesadas agora e segurar as demais por 30 dias maximiza o rendimento médio.',
  },

  comparativoPracasEscala: {
    title: 'Comparativo de Escalas Entre Estados',
    badge: 'Visão Nacional',
    concept: 'Mostra quantos dias de gado já estão agendados nos frigoríficos de 7 grandes estados pecuários (RS, MG, SP, MS, GO, MT, PA) no mesmo painel.',
    ruleOfThumb: 'Se estados vizinhos estiverem com escala muito curta, compradores de fora podem vir disputar gado na sua região nos próximos dias.',
    practicalDecision: 'Clique em qualquer estado para trocar instantaneamente toda a análise e os gráficos do painel para aquela praça.',
    example: 'SP com escala curta (6d) costuma puxar compras de bois de MS, MG e GO.',
  },

  parametroClimaticoLocal: {
    title: 'Parâmetro Climático Local (NASA POWER + Open-Meteo)',
    badge: 'Estação Meteorológica Real',
    concept: 'Mede em tempo real a variável climática crítica da sua região: temperatura mínima/risco de geada no RS ou dias sem chuva / índice hídrico no Centro-Oeste, Sudeste e Norte.',
    ruleOfThumb: 'Os números reais vêm direto dos satélites da NASA e da previsão de 7 dias do Open-Meteo para as coordenadas do polo selecionado.',
    practicalDecision: 'Se quiser testar um cenário extremo ("e se vier uma geada ou seca maior?"), basta arrastar a barra de simulação logo abaixo.',
    example: 'No RS, T2M_MIN abaixo de 0°C aciona alerta vermelho de geada severa na relva.',
  },

  classificacaoRiscoClima: {
    title: 'Classificação de Risco Climático',
    badge: 'Alerta de Desova ou Retenção',
    concept: 'Traduz a temperatura, chuva, umidade do solo e vento em um selo claro de risco para o pasto e para o peso do rebanho.',
    ruleOfThumb: '• Verde: Pasto crescendo bem (pecuarista retém boi);\n• Amarelo/Laranja: Alerta moderado (atenção ao suplemento);\n• Vermelho/Roxo: Risco de perda de peso e desova forçada nos frigoríficos.',
    practicalDecision: 'Ao ver risco alto no seu polo, garanta reserva de silagem/ração ou antecipe a venda dos lotes prontos antes de a oferta regional disparar.',
    example: 'Seca severa em MT costuma alongar escalas e pressionar preços regionais nas semanas seguintes.',
  },

  ndviPastagemSatelite: {
    title: 'NDVI Sentinel-2 (Saúde Verde do Pasto)',
    badge: 'Visão Orbital 10m',
    concept: 'Índice de vegetação medido pelo satélite europeu Sentinel-2 que varia de 0 a 1: quanto maior o número, mais verde, denso e nutritivo está o capim na região.',
    ruleOfThumb: '• Acima de 0,65: Pastagem vigorosa (bom ganho de peso a pasto);\n• Entre 0,50 e 0,64: Pasto em transição/fibroso;\n• Abaixo de 0,50: Pastagem seca/degradada.',
    practicalDecision: 'Compare o NDVI do campo nativo/tradicional com o pasto manejado/ILPF para decidir o momento de suplementar no cocho.',
    example: 'NDVI caindo rápido na sua bacia indica necessidade de ajustar a lotação dos piquetes.',
  },

  impactoClimaArroba: {
    title: 'Impacto do Clima na Arroba (R$/@)',
    badge: 'Clima Convertido em Dinheiro',
    concept: 'Estima quantos reais por arroba o cenário climático atual (bom pasto que permite segurar gado vs. seca/geada que força venda) tende a somar ou subtrair no mercado regional.',
    ruleOfThumb: 'Clima bom = pecuarista segura boi = preço firme (+R$); clima extremo = desova nos currais = pressão de baixa (-R$).',
    practicalDecision: 'Leve esse impacto em conta antes de travar vendas longas: uma seca severa costuma derrubar os preços físicos antes da melhora.',
    example: 'Alerta de geada severa no RS aplica ajuste negativo de curto prazo por risco de oferta apressada.',
  },

  simuladorClimatico: {
    title: 'Simulador Interativo de Clima',
    badge: 'Teste "E Se?" Climático',
    concept: 'Por padrão, mostra a leitura real da NASA POWER e Open-Meteo. Ao arrastar a barra, você simula o que aconteceria com o pasto, o gado e a arroba se o clima piorar ou melhorar.',
    ruleOfThumb: 'Use para testar planos B da fazenda ("se ficar 40 dias sem chuva" ou "se fizer -2°C na Campanha").',
    practicalDecision: 'Clique no botão azul "Real" a qualquer momento para voltar automaticamente aos dados reais do satélite.',
    example: 'Simular 40 dias de seca em GO mostra imediatamente a transição para alerta hídrico e pressão de escala.',
  },

  diagnosticoZootecnico: {
    title: 'Diagnóstico Zootécnico de Campo',
    badge: 'Pasto · Animal · Mercado',
    concept: 'Resume em linguagem de fazenda como a condição climática atual afeta o capim, o ganho de peso diário do gado (GMD) e o comportamento dos frigoríficos locais.',
    ruleOfThumb: 'Conecte o manejo nutricional (proteinado, sal energético, azevém) com o comportamento esperado do mercado comprador.',
    practicalDecision: 'Use essas 3 linhas de diagnóstico nas reuniões com seu gerente de fazenda ou zootecnista.',
    example: 'Alerta de perda de 200g/dia no pasto seco mostra quando entrar com proteinado compensa financeiramente.',
  },

  driverShapCard: {
    title: 'Fator de Preço Explicado (XAI SHAP)',
    badge: 'Por Que Esse Fator Mexeu na Arroba?',
    concept: 'Mostra quanto cada força real do mercado está adicionando (+R$ em verde) ou tirando (-R$ em vermelho) do preço projetado da sua arroba hoje.',
    ruleOfThumb: 'Os 3 cards mostram apenas os campeões de influência do dia — quanto maior o valor em reais, mais aquele fator está mandando no mercado.',
    practicalDecision: 'Foque sua atenção comercial no fator nº 1: se for "Escala" ou "Exportação", acompanhe-o de perto toda semana.',
    example: 'Um fator com +R$ 6,40/@ significa que ele está segurando a arroba para cima frente à média neutra.',
  },

  auditoriaWalkForward: {
    title: 'Prova Real (Auditoria Walk-Forward Out-of-Sample)',
    badge: 'Sem Maquiagem de Dados',
    concept: 'Testa o modelo no passado como se fosse ao vivo: em cada semana histórica, a IA prevê o futuro usando APENAS informações disponíveis até aquele dia, e depois conferimos com o preço real que aconteceu.',
    ruleOfThumb: 'Quanto menor o erro (MAPE e RMSE) e maior a Direção (%), mais confiável foi o motor em testes cegos reais.',
    practicalDecision: 'Clique em "Ver Gráfico Previu vs Real" para inspecionar semana a semana onde o algoritmo acertou e onde errou.',
    example: 'Acerto de direção em 11 de 12 meses prova que o sistema não apenas chuta a média, mas antecipa viradas.',
  },

  metricaMape: {
    title: 'MAPE (Erro Médio em %)',
    badge: 'Precisão Relativa',
    concept: 'Mean Absolute Percentage Error: mede de forma simples quantos por cento, em média, a previsão ficou longe do preço real.',
    ruleOfThumb: '• Abaixo de 1,5%: Precisão excelente para commodities agrícolas;\n• A Taxa de Acurácia exibida nos cards acima é exatamente 100% − MAPE.',
    practicalDecision: 'Compare sempre o MAPE do Ensemble com o do "Random Walk" (chute ingênuo) para confirmar o ganho real da IA.',
    example: 'MAPE de 0,65% em uma arroba de R$ 330 equivale a um erro médio de apenas R$ 2,15/@.',
  },

  metricaRmse: {
    title: 'RMSE (Erro Típico em R$/@)',
    badge: 'Desvio em Reais',
    concept: 'Root Mean Squared Error: mede o tamanho típico do erro em R$/@, penalizando mais os erros grandes para não esconder surpresas bruscas.',
    ruleOfThumb: 'Quanto menor o valor em R$, mais colada no preço real a curva de previsão andou.',
    practicalDecision: 'Use o RMSE como margem de segurança extra ao montar planilhas de fluxo de caixa e financiamento.',
    example: 'RMSE de R$ 2,80/@ significa que mesmo desvios maiores ficaram dentro de uma banda estreita de segurança.',
  },

  metricaDirecao: {
    title: 'Acerto Direcional (Subiu vs. Caiu)',
    badge: 'Acertar o Rumo do Mercado',
    concept: 'Porcentagem de vezes em que o modelo acertou a direção do movimento do preço (previu alta e o boi subiu, ou previu queda e o boi caiu).',
    ruleOfThumb: '• 50% seria cara ou coroa;\n• Acima de 75% já entrega forte vantagem prática para decidir se segura ou vende o lote.',
    practicalDecision: 'Para decidir o "timing" da venda (segurar ou embarcar), o acerto direcional é ainda mais importante do que acertar os centavos exatos.',
    example: 'Direção de 88% significa que em quase 9 de cada 10 janelas o produtor seguiu para o lado certo do mercado.',
  },

  wazePecuariaCard: {
    title: 'Waze da Pecuária (Negócios Reais de Balcão)',
    badge: 'Preço Fechado na Porteira',
    concept: 'Rede colaborativa onde pecuaristas informam negócios fechados hoje na região (valor, prazo, quantidade de cabeças), com filtro automático anti-fraude contra valores fora da curva.',
    ruleOfThumb: 'Diferente de tabelas teóricas, mostra quanto os frigoríficos realmente estão pagando na negociação real da sua praça.',
    practicalDecision: 'Clique neste card antes de fechar venda para comparar a oferta do comprador com negócios recentes da sua região.',
    example: 'Se produtores vizinhos estão fechando a R$ 336/@, você tem argumento concreto para recusar oferta de R$ 328/@.',
  },

  radarNlpCard: {
    title: 'Radar NLP Geopolítico & Sanitário 24/7',
    badge: 'Leitor Automático de Notícias',
    concept: 'Inteligência Artificial que lê automaticamente manchetes agropecuárias e sanitárias (GDELT e feeds RSS) 24 horas por dia em busca de sinais sobre China, embargos, aftosa e habilitações SIF.',
    ruleOfThumb: 'Notícias críticas viram uma pontuação de 0 a 100 e um ajuste imediato em R$/@ antes mesmo de sair a cotação do dia seguinte.',
    practicalDecision: 'Se a pontuação sanitária ou geopolítica disparar, avalie proteger o rebanho com trava B3 (Put) rapidamente.',
    example: 'Notícia de suspensão temporária de planta exportadora para a China já reduz automaticamente o viés de curto prazo.',
  },

  hedgePutB3Card: {
    title: 'Carteira & Seguro de Preço (Put na B3)',
    badge: 'Blindagem Contra Quedas',
    concept: 'Simula uma Opção de Venda (Put) na Bolsa B3 — funciona exatamente como um seguro de carro para a sua arroba: você paga um pequeno prêmio para garantir um preço mínimo de venda, mas continua livre para lucrar se o boi subir!',
    ruleOfThumb: 'Você nunca fica preso a um teto se o mercado disparar, mas fica 100% protegido se a arroba despencar.',
    practicalDecision: 'Clique neste card quando o seu lucro já estiver garantido no papel ou quando o risco sanitário/externo estiver alto.',
    example: 'Pagar R$ 4,50/@ de prêmio para garantir piso de R$ 325/@ protege seu confinamento contra qualquer crise inesperada.',
  },

  climaPampaGeada: {
    title: 'Monitor de Geadas & Clima no Bioma Pampa (RS)',
    badge: 'Agrometeorologia & Satélite',
    concept: 'Cruza a temperatura mínima do ar a 2m (T2M_MIN) e temperatura na relva (NASA POWER) com o índice de vegetação Sentinel-2 (NDVI 10m) nas regiões produtoras do Rio Grande do Sul.',
    ruleOfThumb: '• Geada Branca (0°C a 3°C): Queima leve do campo nativo, mas azevém e aveia continuam bem;\n• Geada Negra (< -1°C com ar seco): Mata a folhagem e pode forçar venda rápida de gado.',
    practicalDecision: 'Ao ver alerta de Geada Negra nos próximos 5–7 dias, reforce suplementação ou ajuste a carga dos potreiros.',
    example: 'Santa Maria registrando 1,8°C (relva -1,4°C) indica geada branca moderada sem pânico de desova.',
  },

  climaCerradoSeca: {
    title: 'Déficit Hídrico & Pastagens (NASA POWER + NDVI)',
    badge: 'Monitoramento Orbital',
    concept: 'Detecta por satélite a falta de chuvas e queda do vigor verde dos pastos no Cerrado, Pantanal, Sudeste e Amazônia. Quando o NDVI cai abaixo de 0,55, a lotação do pasto cai rápido.',
    ruleOfThumb: 'Seca prolongada obriga fazendas sem reserva a enviar gado mais cedo aos frigoríficos, derrubando a arroba por 2 a 4 semanas.',
    practicalDecision: 'Antecipar a venda de lotes acabados antes do pico de seca evita vender no pior momento da oferta regional.',
    example: 'NDVI caindo de 0,72 para 0,58 sinaliza perda de qualidade do pasto e necessidade de suplemento.',
  },

  shapExplainability: {
    title: 'IA Explicável (O Que Mexe no Preço Hoje)',
    badge: 'Transparência Total',
    concept: 'Decompõe a previsão da IA mostrando exatamente quanto cada variável (escala, dólar, milho, clima, China, B3) está empurrando o preço para cima ou para baixo em R$/@.',
    ruleOfThumb: 'Verde (+) = força puxando o preço para cima; Vermelho (-) = força pressionando para baixo.',
    practicalDecision: 'Não confie em caixa-preta: olhe os 3 principais fatores para saber qual notícia ou indicador acompanhar esta semana.',
    example: 'Escala curta (+R$ 8,20/@) vencendo milho alto (-R$ 4,10/@) explica por que a projeção continua positiva.',
  },

  recomendacaoEstrategica: {
    title: 'Sinalizadores de Decisão do Termômetro',
    badge: 'Regra Auditável de Decisão',
    concept: 'Cruza relação de troca, margem de engorda, pasto e escalas para escolher uma de 4 ações práticas:',
    ruleOfThumb: '1. COMPRA FORTE DE REPOSIÇÃO: Troca > 2,15 e margem positiva;\n2. RETENÇÃO ESTRATÉGICA: Pasto bom + escalas curtas;\n3. VENDA PROGRAMADA: Escalas longas (>10d) pedindo embarque dos prontos;\n4. TRAVA B3 (PUT): Risco sanitário ou externo elevado.',
    practicalDecision: 'Sempre valide a recomendação com a disponibilidade real de pasto e o caixa da sua fazenda.',
    example: 'Sinal de RETENÇÃO ESTRATÉGICA sugere segurar o gado ganhando arroba enquanto os frigoríficos disputam lotes.',
  },

  margemConfinamento: {
    title: 'Lucro Estimado na Engorda / Terminação',
    badge: 'Resultado por Cabeça',
    concept: 'Calcula quanto dinheiro deve sobrar livre no bolso por boi terminado (19@) após descontar a compra do bezerro/boi magro, 90 dias de trato e custos operacionais da fazenda.',
    ruleOfThumb: '• Valor verde (+R$): O giro está pagando os custos e deixando lucro por cabeça;\n• Valor vermelho (-R$): Os custos atuais superam a receita prevista (alerta para revisar dieta ou travar venda).',
    practicalDecision: 'Nunca aloje ou compre lote novo sem conferir se essa margem estimada deixa folga contra oscilações do milho e da arroba.',
    example: 'Lucro estimado de +R$ 480/cabeça em 100 bois representa R$ 48.000 líquidos previstos no giro.',
  },

  breakEven: {
    title: 'Ponto de Equilíbrio (Break-Even)',
    badge: 'Preço Mínimo de Empate',
    concept: 'É o preço mínimo da arroba que você precisa receber na venda do boi gordo para empatar todos os gastos (zero a zero — sem lucro e sem prejuízo).',
    ruleOfThumb: '• Venda prevista acima do Break-Even: Cada real acima dessa linha é lucro líquido no seu bolso;\n• Venda abaixo do Break-Even: Operação rodando no prejuízo.',
    practicalDecision: 'Use o Break-Even como régua principal para travar piso de preço (Put na B3 ou contrato a termo) quando o mercado estiver pagando bem acima dele.',
    example: 'Se o seu Break-Even é R$ 308/@ e o mercado futuro oferece R$ 334/@, há R$ 26/@ de margem protegida.',
  },
} satisfies Record<string, DidacticContent>;
