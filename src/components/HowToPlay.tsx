import React from 'react';
import { GameSettings } from '../types';
import { GameAudio } from './AudioEngine';
import { HelpCircle, Star, ShieldAlert, Award, Smile } from 'lucide-react';

interface HowToPlayProps {
  settings: GameSettings;
  onClose: () => void;
}

export default function HowToPlay({ settings, onClose }: HowToPlayProps) {
  const formatKey = (key: string) => {
    if (key.startsWith('Key')) return key.substring(3);
    if (key.startsWith('Arrow')) return key.substring(5);
    if (key === 'Space') return 'Spacebar';
    return key;
  };

  return (
    <div className="w-full max-w-2xl bg-[#0d0d12]/95 border-2 border-purple-500/40 rounded-2xl p-6 sm:p-8 shadow-[0_0_40px_rgba(168,85,247,0.15)] backdrop-blur-md text-white font-sans animate-fade-in">
      {/* Header */}
      <div className="text-center mb-6">
        <h2 className="text-3xl font-bold tracking-wider text-purple-400 font-kanit">
          วิธีการเล่น <span className="text-slate-400">/ How To Play</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          เรียนรู้วิธีสำรวจและเคลียร์ด่านดินแดนผีตาโขนด่านซ้าย จ.เลย
        </p>
      </div>

      {/* Story & Lore */}
      <div className="bg-slate-900/40 border border-purple-500/10 rounded-xl p-4 mb-6">
        <h3 className="text-sm font-bold text-amber-400 font-kanit flex items-center gap-1.5 mb-1.5">
          <Smile className="w-4 h-4" /> ตํานานผีตาโขนด่านซ้าย (Dan Sai Festival Lore)
        </h3>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-kanit">
          ยินดีต้อนรับสู่ <span className="text-red-400 font-semibold">อ.ด่านซ้าย จ.เลย</span> เมืองแห่งประเพณีละเล่นที่ยิ่งใหญ่ที่สุด! 
          คุณจะสวมบทบาทเป็นผู้สวมหน้ากากผีตาโขนสีสันสดใส ออกวิ่งท่องเที่ยวข้ามพื้นที่สำคัญในเทศกาลด่านซ้ายเพื่อปกป้องและนำความสมบูรณ์กลับมา 
          แต่ต้องระวังเหล่าสปิริตผีเร่ร่อนและสิ่งกีดขวางเกเรที่คอยป่วนเมือง!
        </p>
      </div>

      {/* Mechanics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 font-kanit">
        {/* Objectives */}
        <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800">
          <h4 className="text-sm font-semibold text-purple-400 mb-3 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
            <Star className="w-4 h-4 text-purple-400" />
            <span>ภารกิจเก็บแต้ม (Collectibles)</span>
          </h4>
          <ul className="space-y-2.5 text-xs sm:text-sm">
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 bg-green-500 rounded-full inline-block"></span>
              <span><strong>กระติบข้าวเหนียว:</strong> เพิ่มพลังชีวิต +10 และคะแนน +50</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 bg-purple-500 rounded-full inline-block"></span>
              <span><strong>หมากกะแหล่ง (กระดิ่ง):</strong> สะสมพลังปัดเป่าเพิ่มความเร็ว</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 bg-yellow-500 rounded-full inline-block"></span>
              <span><strong>หน้ากากทองคำโบราณ:</strong> เพิ่มคะแนนโบนัส +500!</span>
            </li>
          </ul>
        </div>

        {/* Hazards */}
        <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800">
          <h4 className="text-sm font-semibold text-red-400 mb-3 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
            <ShieldAlert className="w-4 h-4 text-red-400" />
            <span>อุปสรรคที่ต้องระวัง (Hazards)</span>
          </h4>
          <ul className="space-y-2.5 text-xs sm:text-sm">
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 bg-red-500 rounded-full inline-block"></span>
              <span><strong>ผีตาโขนเกเร:</strong> สปิริตชนแหลก ชนแล้วเสียพลังชีวิต</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 bg-amber-700 rounded-full inline-block"></span>
              <span><strong>กองโคลนด่านซ้าย:</strong> เดินช้าลงและลื่นไหล เสียจังหวะ</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 bg-slate-600 rounded-full inline-block"></span>
              <span><strong>ลังไม้เทศกาล:</strong> สิ่งกีดขวางชนล้มสะดุดล้มลง</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Control Summary */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4 font-kanit">
        <h4 className="text-sm font-bold text-slate-300 mb-3 flex items-center gap-1.5">
          <HelpCircle className="w-4 h-4 text-slate-400" /> ปัจจุบันปุ่มของคุณตั้งค่าไว้ดังนี้:
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-900">
            <div className="text-[10px] text-slate-400 uppercase">เดินซ้าย</div>
            <div className="text-base font-bold font-mono text-red-400">{formatKey(settings.keyBindings.left)}</div>
          </div>
          <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-900">
            <div className="text-[10px] text-slate-400 uppercase">เดินขวา</div>
            <div className="text-base font-bold font-mono text-red-400">{formatKey(settings.keyBindings.right)}</div>
          </div>
          <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-900">
            <div className="text-[10px] text-slate-400 uppercase">กระโดด</div>
            <div className="text-base font-bold font-mono text-red-400">{formatKey(settings.keyBindings.jump)}</div>
          </div>
          <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-900">
            <div className="text-[10px] text-slate-400 uppercase">คลื่นพลังปัดเป่า</div>
            <div className="text-base font-bold font-mono text-red-400">{formatKey(settings.keyBindings.action)}</div>
          </div>
        </div>
        <p className="text-[11px] text-slate-400 text-center mt-2.5">
          *สามารถเปลี่ยนปุ่มบังคับเหล่านี้ได้ตลอดเวลาในหน้าเมนู <strong>ตัวเลือกตั้งค่า (Options)</strong>
        </p>
      </div>

      {/* Close button */}
      <div className="mt-6 flex justify-center">
        <button
          onClick={() => { GameAudio.playSFX('click'); onClose(); }}
          className="px-8 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl active:scale-95 transition-all font-kanit shadow-lg shadow-purple-600/20"
        >
          เข้าใจแล้ว (Okay)
        </button>
      </div>
    </div>
  );
}
