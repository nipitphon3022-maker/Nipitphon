import React, { useState, useEffect } from 'react';
import { HighScore } from '../types';
import { GameAudio } from './AudioEngine';
import { Award, Trash2, Calendar, Star, Medal } from 'lucide-react';

interface HighScoresProps {
  onClose: () => void;
}

export default function HighScores({ onClose }: HighScoresProps) {
  const [scores, setScores] = useState<HighScore[]>([]);

  useEffect(() => {
    const rawScores = localStorage.getItem('dansai_high_scores');
    if (rawScores) {
      try {
        const parsed = JSON.parse(rawScores) as HighScore[];
        // Sort descending by score
        parsed.sort((a, b) => b.score - a.score);
        setScores(parsed.slice(0, 10)); // Top 10
      } catch (e) {
        console.error("Failed to parse scores", e);
      }
    }
  }, []);

  const clearScores = () => {
    if (confirm("ต้องการรีเซ็ตคะแนนทั้งหมดหรือไม่?")) {
      localStorage.removeItem('dansai_high_scores');
      setScores([]);
      GameAudio.playSFX('cleanse');
    }
  };

  return (
    <div className="w-full max-w-xl bg-[#0d0d12]/95 border-2 border-yellow-500/40 rounded-2xl p-6 sm:p-8 shadow-[0_0_40px_rgba(234,179,8,0.15)] backdrop-blur-md text-white font-sans animate-fade-in">
      {/* Header */}
      <div className="text-center mb-6">
        <h2 className="text-3xl font-bold tracking-wider text-yellow-500 font-kanit">
          ทำเนียบผู้พิทักษ์ <span className="text-slate-400">/ Highscores</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          รายนามผู้พิทักษ์เทศกาลผีตาโขนด่านซ้ายที่ได้คะแนนสูงสุด
        </p>
      </div>

      {/* Leaderboard Table */}
      <div className="bg-slate-900/50 rounded-xl overflow-hidden border border-slate-800 mb-6">
        {scores.length === 0 ? (
          <div className="p-8 text-center text-slate-500 font-kanit">
            <Medal className="w-12 h-12 text-slate-700 mx-auto mb-2 animate-bounce" />
            <p className="text-sm">ยังไม่มีสถิติถูกบันทึกไว้ในขณะนี้</p>
            <p className="text-xs mt-1">มาร่วมประลองฝีมือเป็นคนแรกกันเลย!</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800 max-h-[300px] overflow-y-auto">
            {/* Table Header */}
            <div className="grid grid-cols-12 gap-2 px-4 py-2 bg-slate-950/80 text-[11px] uppercase tracking-wider font-bold text-yellow-500/80">
              <div className="col-span-2 text-center">อันดับ</div>
              <div className="col-span-4">ชื่อผู้พิทักษ์</div>
              <div className="col-span-3 text-right">คะแนน</div>
              <div className="col-span-3 text-right">ระยะทาง</div>
            </div>

            {/* Rows */}
            {scores.map((score, idx) => {
              const rank = idx + 1;
              const isTop3 = rank <= 3;
              const medalColor = 
                rank === 1 ? 'text-yellow-400 font-extrabold' : 
                rank === 2 ? 'text-slate-300' : 
                rank === 3 ? 'text-amber-600' : 'text-slate-500';

              return (
                <div key={idx} className={`grid grid-cols-12 gap-2 px-4 py-3 items-center text-sm transition-colors ${idx % 2 === 0 ? 'bg-slate-900/30' : 'bg-transparent'} hover:bg-slate-800/40`}>
                  <div className="col-span-2 text-center flex justify-center">
                    {rank === 1 ? (
                      <span className="text-xl">🏆</span>
                    ) : isTop3 ? (
                      <span className={`text-md ${medalColor}`}>🏅</span>
                    ) : (
                      <span className="font-mono text-slate-500 font-semibold">{rank}</span>
                    )}
                  </div>
                  <div className={`col-span-4 font-kanit font-medium ${isTop3 ? 'text-white' : 'text-slate-300'}`}>
                    {score.name}
                  </div>
                  <div className="col-span-3 text-right font-mono font-bold text-yellow-400">
                    {score.score.toLocaleString()}
                  </div>
                  <div className="col-span-3 text-right font-mono text-slate-400 text-xs">
                    {score.distance} ม.
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Buttons */}
      <div className="flex justify-between items-center font-kanit gap-4">
        {scores.length > 0 ? (
          <button
            onClick={clearScores}
            className="px-4 py-2 bg-slate-950 hover:bg-red-950/40 border border-slate-800 hover:border-red-900/50 text-slate-400 hover:text-red-400 rounded-lg text-xs transition-all flex items-center gap-1.5 active:scale-95"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>ลบสถิติทั้งหมด (Reset)</span>
          </button>
        ) : <div />}

        <button
          onClick={() => { GameAudio.playSFX('click'); onClose(); }}
          className="px-8 py-2.5 bg-yellow-600 hover:bg-yellow-500 text-white font-bold rounded-xl active:scale-95 transition-all shadow-lg shadow-yellow-600/20"
        >
          ตกลง (Close)
        </button>
      </div>
    </div>
  );
}
