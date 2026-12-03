import React, { useState, useEffect } from 'react';
import { 
  Mic, 
  MicOff, 
  Volume2, 
  MessageSquare, 
  Sparkles, 
  Play, 
  Square,
  CheckCircle2,
  Clock
} from 'lucide-react';

interface VoiceAssistantAgroProps {
  currentFatPrice: number;
  projectedFat90d: number;
  replacementRatio: number;
  regionName: string;
}

export const VoiceAssistantAgro: React.FC<VoiceAssistantAgroProps> = ({
  currentFatPrice,
  projectedFat90d,
  replacementRatio,
  regionName,
}) => {
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const defaultQuestion = 'Qual a previsão do boi gordo para os próximos 90 dias se o milho continuar subindo?';
  const defaultAnswer = `Bom dia, companheiro! Aqui para ${regionName}, a arroba do boi gordo tá saindo hoje a R$ ${currentFatPrice.toFixed(2)}. Com a variação do milho, os confinadores avaliam o ritmo do segundo giro, ajustando a oferta lá na frente. Nossa inteligência projeta a arroba para R$ ${projectedFat90d.toFixed(2)} em 90 dias. A relação de troca tá em ${replacementRatio.toFixed(2)} bezerros por boi gordo!`;

  const quickAudios = [
    {
      label: 'Previsão com milho em alta',
      question: 'Qual a previsão do boi gordo para 90 dias se o milho continuar subindo?',
      answer: `Companheiro, milho mais caro desestimula o confinamento. A oferta de animais terminados cai na entressafra e a arroba em ${regionName} tende a buscar R$ ${projectedFat90d.toFixed(2)}. Recomendo não desovar no desespero e avaliar suplementação no pasto.`
    },
    {
      label: 'Vale a pena comprar bezerro hoje?',
      question: 'A relação de troca tá boa para comprar bezerro no leilão hoje?',
      answer: `Em ${regionName}, você tá trocando 1 boi gordo por ${replacementRatio.toFixed(2)} bezerros de desmama. A média histórica é de 2,15. Compare sempre esse indicador com o peso de entrada do seu pasto antes de fechar o lote!`
    },
    {
      label: 'E se a China embargar amanhã?',
      question: 'Se sair notícia de embargo chinês atípico, quanto a arroba cai?',
      answer: `Em caso de suspensão voluntária da China, o modelo calcula uma perda imediata de cerca de 12% a 15% na arroba, empurrando o preço para perto de R$ ${(currentFatPrice * 0.86).toFixed(2)}. Nesse cenário, a recomendação imediata é travar um seguro de Put na B3 a R$ ${(currentFatPrice * 0.98).toFixed(2)} para blindar o lote.`
    },
    {
      label: 'Bioma Pampa & Terneiro no RS',
      question: 'Como tá a previsão no Rio Grande do Sul com pastagem de azevém e terneiros britânicos?',
      answer: `Buenas, tchê! No Bioma Pampa gaúcho, o novilho precoce britânico (Angus e Hereford) opera com ágio de carcaça, tendo referência regional em R$ ${currentFatPrice.toFixed(2)}/@ na praça selecionada (${regionName}). Com o azevém e aveia respondendo bem, o ganho de peso a pasto passa de 1,2 kg/dia.`
    },
  ];

  const currentPrompt = selectedIdx !== null ? quickAudios[selectedIdx].question : defaultQuestion;
  const responseMessage = selectedIdx !== null ? quickAudios[selectedIdx].answer : defaultAnswer;

  const handleSelectQuickAudio = (idx: number) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && isPlayingAudio) {
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
    }
    setSelectedIdx(idx);
  };

  const handleSpeak = () => {
    setAudioNotice(null);
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setAudioNotice('Síntese de voz não suportada neste navegador.');
      return;
    }

    if (isPlayingAudio) {
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(responseMessage);
    utterance.lang = 'pt-BR';
    utterance.rate = 1.05;
    utterance.onend = () => setIsPlayingAudio(false);
    utterance.onerror = () => setIsPlayingAudio(false);
    setIsPlayingAudio(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="bg-stone-900 border border-stone-800 rounded-xl p-5 sm:p-6 shadow-sm">
      {/* Cabeçalho */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-stone-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-400">
            <span>INTERFACE DE VOZ PARA O CAMPO</span>
            <span>·</span>
            <span className="text-amber-400">AGENTE DE ÁUDIO & WHATSAPP AGRO</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
            Assistente de Voz na Caminhonete & No Curral
          </h2>
          <p className="text-xs text-stone-400 mt-1 max-w-2xl">
            O pecuarista muitas vezes está dirigindo na poeira ou de luva no mangueiro. Mande áudios ou selecione consultas rápidas e ouça a inteligência de mercado sem tirar a mão do volante.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs bg-emerald-500/10 text-emerald-300 px-3 py-1.5 rounded-lg border border-emerald-500/20">
          <CheckCircle2 className="w-4 h-4" />
          <span>Integrável via API ao WhatsApp Business</span>
        </div>
      </div>

      {/* Grid: Simulação de Conversa de Áudio WhatsApp */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5">
        {/* Lado Esquerdo: Sugestões de Áudios Frequentes (5 colunas) */}
        <div className="lg:col-span-5 space-y-3">
          <span className="text-xs font-bold text-stone-300 block">
            Perguntas Frequentes por Áudio no Campo:
          </span>

          <div className="space-y-2">
            {quickAudios.map((qa, i) => (
              <button
                key={i}
                onClick={() => handleSelectQuickAudio(i)}
                className={`w-full text-left p-3 rounded-xl border text-xs transition-all ${
                  selectedIdx === i
                    ? 'bg-amber-500/10 border-amber-500/40 text-stone-100 shadow-sm'
                    : 'bg-stone-950/70 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-amber-400">{qa.label}</span>
                  <MessageSquare className="w-3.5 h-3.5 text-stone-500" />
                </div>
                <p className="text-[11px] text-stone-300 line-clamp-2">
                  "{qa.question}"
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Lado Direito: Player de Áudio & Resposta do Agente (7 colunas) */}
        <div className="lg:col-span-7 bg-stone-950 border border-stone-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-stone-800 pb-2.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xs font-bold">
                B
              </div>
              <div>
                <span className="text-xs font-bold text-white block">BovAnalytics WhatsApp Agent</span>
                <span className="text-[10px] text-stone-400">Áudio sintetizado via LLM + Séries B3/CEPEA</span>
              </div>
            </div>
            <span className="text-[10px] text-stone-500 font-mono">Online</span>
          </div>

          {/* Balão de Pergunta do Usuário */}
          <div className="bg-stone-900 border border-stone-800 rounded-xl rounded-tr-none p-3.5 ml-auto max-w-[85%] text-xs space-y-1">
            <span className="text-[10px] text-amber-400 font-semibold block">Seu Áudio:</span>
            <p className="text-stone-200">"{currentPrompt}"</p>
          </div>

          {/* Balão de Resposta do Agente */}
          <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-xl rounded-tl-none p-4 mr-auto max-w-[90%] text-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1.5">
                <Volume2 className="w-4 h-4" /> Resposta de Áudio do Agente
              </span>
              <span className="text-[10px] text-stone-500 font-mono">1m 15s</span>
            </div>

            <p className="text-stone-200 leading-relaxed text-xs">
              {responseMessage}
            </p>

            {/* Controle de Play do Áudio */}
            <div className="pt-2 flex items-center gap-3 border-t border-emerald-500/20">
              <button
                onClick={handleSpeak}
                className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold rounded-lg text-xs transition-colors"
              >
                {isPlayingAudio ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Pausar Áudio</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Ouvir Resposta em Voz Alta</span>
                  </>
                )}
              </button>
              <span className="text-[11px] text-stone-400">
                {audioNotice ? (
                  <span className="text-amber-300">{audioNotice}</span>
                ) : isPlayingAudio ? (
                  'Reproduzindo voz...'
                ) : (
                  'Pronto para reprodução'
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
