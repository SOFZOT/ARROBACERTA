import React from 'react';
import {
  TrendingUp,
  ArrowRight,
  ShieldCheck,
  Satellite,
  BrainCircuit,
} from 'lucide-react';
import nelorePoster from '../assets/images/nelore_pasture_dawn_1795086199416.jpg';

interface WelcomeSplashScreenProps {
  onEnter: () => void;
}

export const WelcomeSplashScreen: React.FC<WelcomeSplashScreenProps> = ({ onEnter }) => {
  const [videoFailed, setVideoFailed] = React.useState(false);

  return (
    <div className="relative min-h-screen w-full bg-stone-950 text-stone-100 flex flex-col justify-between overflow-hidden select-none font-sans">
      {/* Vídeo de fundo referente ao objetivo do app (opacity-95) */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden bg-stone-950">
        {!videoFailed ? (
          <video
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            poster={nelorePoster}
            onError={() => setVideoFailed(true)}
            className="w-full h-full object-cover opacity-95"
          >
            <source src="/assets/bovanalytics-splash-bg.mp4" type="video/mp4" />
          </video>
        ) : (
          <img
            src={nelorePoster}
            alt="Pecuária de precisão e confinamentos no Brasil"
            className="w-full h-full object-cover opacity-95"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-stone-950/45 via-stone-950/20 to-stone-950/55" />
      </div>

      {/* Topo minimalista */}
      <header className="relative z-10 max-w-6xl mx-auto w-full px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-white shadow-lg border border-amber-400/40">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-extrabold tracking-tight text-white drop-shadow">
            BovAnalytics
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-stone-200 bg-stone-900/75 backdrop-blur-md px-3 py-1.5 rounded-full border border-stone-700/80">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Dados ao vivo</span>
        </div>
      </header>

      {/* Centro: Mensagem direta e botão de entrada */}
      <main className="relative z-10 max-w-3xl mx-auto w-full px-6 py-8 text-center flex flex-col items-center justify-center my-auto">
        <h1
          className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight max-w-2xl drop-shadow-[0_2px_16px_rgba(0,0,0,0.85)]"
          style={{ textWrap: 'balance' }}
        >
          Previsão da Arroba e Decisão na Porteira
        </h1>

        <p className="mt-4 text-sm sm:text-base text-stone-100 max-w-xl leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
          Projeções de 7 a 180 dias, poder de barganha e clima em tempo real com dados oficiais.
        </p>

        <div className="mt-8">
          <button
            type="button"
            onClick={onEnter}
            className="group px-9 py-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-stone-950 font-extrabold text-base rounded-2xl shadow-xl shadow-amber-500/25 transition-all transform hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-3 cursor-pointer"
          >
            <span>Entrar na Plataforma</span>
            <ArrowRight className="w-5 h-5 text-stone-950 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* 3 pontos diretos */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-2xl text-left">
          <div className="p-3.5 rounded-xl bg-stone-900/75 backdrop-blur-md border border-stone-700/80 flex items-center gap-2.5">
            <BrainCircuit className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <div className="text-xs font-bold text-white">Previsões 7–180d</div>
              <div className="text-[11px] text-stone-300">Faixa P10–P90 e acurácia</div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-stone-900/75 backdrop-blur-md border border-stone-700/80 flex items-center gap-2.5">
            <Satellite className="w-4 h-4 text-sky-400 shrink-0" />
            <div>
              <div className="text-xs font-bold text-white">Clima & Confinamentos</div>
              <div className="text-[11px] text-stone-300">Satélite e umidade do solo</div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-stone-900/75 backdrop-blur-md border border-stone-700/80 flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <div className="text-xs font-bold text-white">B3, IBGE & Comex</div>
              <div className="text-[11px] text-stone-300">Cotações reais e hedge</div>
            </div>
          </div>
        </div>
      </main>

      {/* Rodapé enxuto */}
      <footer className="relative z-10 max-w-6xl mx-auto w-full px-6 py-5 border-t border-stone-900/80 flex items-center justify-between text-xs text-stone-500">
        <span>BovAnalytics AI</span>
        <span className="font-mono text-[11px]">Acesso livre</span>
      </footer>
    </div>
  );
};
