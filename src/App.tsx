/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { GameScreen, GameSettings } from './types';
import GameCanvas3D from './components/GameCanvas3D';
import OptionsMenu from './components/OptionsMenu';
import HowToPlay from './components/HowToPlay';
import HighScores from './components/HighScores';
import { GameAudio } from './components/AudioEngine';
import { Play, Settings, HelpCircle, Trophy } from 'lucide-react';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<GameScreen>('TITLE');
  const [settings, setSettings] = useState<GameSettings>({
    musicEnabled: true,
    sfxEnabled: true,
    touchControlsEnabled: true,
    keyBindings: {
      left: 'ArrowLeft',
      right: 'ArrowRight',
      jump: 'ArrowUp',
      action: 'KeyX',
    },
    characterColor: '#ef4444',
  });

  const handleSaveSettings = (newSettings: GameSettings) => {
    setSettings(newSettings);
  };

  const playClick = () => {
    if (settings.sfxEnabled) GameAudio.playSFX('click');
  };

  return (
    <div className="w-full h-screen bg-black overflow-hidden relative font-sans text-white">
      {currentScreen === 'GAME' && (
        <GameCanvas3D onBack={() => setCurrentScreen('TITLE')} />
      )}

      {currentScreen === 'TITLE' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black bg-opacity-95 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 to-black z-20">
          
          <div className="animate-float mb-8 flex flex-col items-center">
            {/* Logo Image requested by User */}
            <img 
              src="https://res.cloudinary.com/dsucg33fv/image/upload/v1782439979/logo_fj2ctz.png" 
              alt="Dan Sai Adventure Logo" 
              className="w-64 sm:w-80 md:w-96 drop-shadow-[0_0_25px_rgba(239,68,68,0.4)] mb-4"
              onError={(e) => {
                // Fallback if image fails to load
                e.currentTarget.style.display = 'none';
              }}
            />
            {/* Title Text */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-yellow-300 to-red-600 font-kanit tracking-wider drop-shadow-lg text-center uppercase">
              Dan Sai Adventure
            </h1>
            <p className="mt-4 text-slate-400 tracking-[0.2em] font-mono text-sm uppercase">
              Phi Ta Khon Festival
            </p>
          </div>

          <div className="flex flex-col gap-4 w-full max-w-xs font-kanit">
            <button
              onClick={() => { playClick(); setCurrentScreen('GAME'); }}
              className="group relative px-6 py-4 bg-gradient-to-r from-red-600 to-red-800 hover:from-red-500 hover:to-red-700 text-white rounded-xl font-bold text-lg overflow-hidden transition-all shadow-[0_0_20px_rgba(220,38,38,0.3)] active:scale-95 flex items-center justify-center gap-3 border border-red-500/50"
            >
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
              <Play className="w-6 h-6 fill-white" />
              <span>เข้าเล่นเกม (Play)</span>
            </button>

            <button
              onClick={() => { playClick(); setCurrentScreen('HOW_TO_PLAY'); }}
              className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-purple-400 hover:text-purple-300 border border-purple-500/30 hover:border-purple-500/60 rounded-xl font-semibold transition-all active:scale-95 flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(168,85,247,0.15)]"
            >
              <HelpCircle className="w-5 h-5" />
              <span>วิธีเล่น (How to Play)</span>
            </button>
            
            <button
              onClick={() => { playClick(); setCurrentScreen('HIGHSCORES'); }}
              className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-yellow-500 hover:text-yellow-400 border border-yellow-500/30 hover:border-yellow-500/60 rounded-xl font-semibold transition-all active:scale-95 flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(234,179,8,0.15)]"
            >
              <Trophy className="w-5 h-5" />
              <span>ทำเนียบผู้พิทักษ์</span>
            </button>

            <button
              onClick={() => { playClick(); setCurrentScreen('OPTIONS'); }}
              className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 hover:border-slate-500 rounded-xl font-semibold transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <Settings className="w-5 h-5" />
              <span>ตั้งค่าปุ่มบังคับ (Options)</span>
            </button>
          </div>

          <div className="absolute bottom-6 text-xs text-slate-600 font-mono">
            V 1.0.0 © 2026 Dan Sai Studio
          </div>
        </div>
      )}

      {/* OVERLAYS */}
      {currentScreen === 'OPTIONS' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <OptionsMenu 
            settings={settings} 
            onSave={handleSaveSettings} 
            onClose={() => setCurrentScreen('TITLE')} 
          />
        </div>
      )}

      {currentScreen === 'HOW_TO_PLAY' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <HowToPlay 
            settings={settings} 
            onClose={() => setCurrentScreen('TITLE')} 
          />
        </div>
      )}

      {currentScreen === 'HIGHSCORES' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <HighScores 
            onClose={() => setCurrentScreen('TITLE')} 
          />
        </div>
      )}
    </div>
  );
}

