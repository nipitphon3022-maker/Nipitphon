import React, { useState, useEffect } from 'react';
import { GameSettings, KeyBindings } from '../types';
import { GameAudio } from './AudioEngine';
import { Volume2, VolumeX, Keyboard, Sparkles, Smartphone, Check, RefreshCw } from 'lucide-react';

interface OptionsMenuProps {
  settings: GameSettings;
  onSave: (newSettings: GameSettings) => void;
  onClose: () => void;
}

const DEFAULT_BINDINGS: KeyBindings = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  action: 'KeyX',
};

export default function OptionsMenu({ settings, onSave, onClose }: OptionsMenuProps) {
  const [localSettings, setLocalSettings] = useState<GameSettings>({ ...settings });
  const [bindingKey, setBindingKey] = useState<keyof KeyBindings | null>(null);

  // Handle keyboard inputs when listening for key binding
  useEffect(() => {
    if (!bindingKey) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      // Use e.code for precise layout-independent keys, fallback to e.key
      const newKey = e.code || e.key;
      
      const updatedBindings = {
        ...localSettings.keyBindings,
        [bindingKey]: newKey,
      };

      setLocalSettings((prev) => ({
        ...prev,
        keyBindings: updatedBindings,
      }));
      setBindingKey(null);
      GameAudio.playSFX('collect');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [bindingKey, localSettings]);

  const toggleMusic = () => {
    const newVal = !localSettings.musicEnabled;
    setLocalSettings((prev) => ({ ...prev, musicEnabled: newVal }));
    GameAudio.setMusicEnabled(newVal);
    GameAudio.playSFX('click');
  };

  const toggleSFX = () => {
    const newVal = !localSettings.sfxEnabled;
    setLocalSettings((prev) => ({ ...prev, sfxEnabled: newVal }));
    GameAudio.playSFX('click');
  };

  const toggleTouch = () => {
    const newVal = !localSettings.touchControlsEnabled;
    setLocalSettings((prev) => ({ ...prev, touchControlsEnabled: newVal }));
    GameAudio.playSFX('click');
  };

  const selectColor = (color: string) => {
    setLocalSettings((prev) => ({ ...prev, characterColor: color }));
    GameAudio.playSFX('click');
  };

  const resetToDefault = () => {
    setLocalSettings((prev) => ({
      ...prev,
      keyBindings: { ...DEFAULT_BINDINGS },
    }));
    GameAudio.playSFX('cleanse');
  };

  const handleSave = () => {
    onSave(localSettings);
    GameAudio.playSFX('level_up');
    onClose();
  };

  const formatKeyName = (key: string) => {
    if (key.startsWith('Key')) return key.substring(3);
    if (key.startsWith('Arrow')) return key.substring(5);
    if (key === 'Space') return 'Spacebar';
    return key;
  };

  return (
    <div className="w-full max-w-2xl bg-[#0d0d12]/95 border-2 border-red-500/40 rounded-2xl p-6 sm:p-8 shadow-[0_0_40px_rgba(239,68,68,0.15)] backdrop-blur-md text-white font-sans animate-fade-in">
      {/* Title */}
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold tracking-wider text-red-500 font-kanit">
          ตัวเลือกตั้งค่า <span className="text-slate-400">/ Options</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          ปรับแต่งปุ่มบังคับและตั้งค่าระบบเกม Dan Sai Adventure
        </p>
      </div>

      <div className="space-y-6">
        {/* Key Bindings Section */}
        <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800">
          <div className="flex items-center gap-2 mb-4 text-red-400 font-semibold font-kanit text-lg">
            <Keyboard className="w-5 h-5 text-red-500" />
            <span>ปุ่มบังคับตัวละคร (Character Controls)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Left Control */}
            <div className="flex justify-between items-center bg-slate-950/70 p-3 rounded-lg border border-slate-900">
              <span className="text-sm font-kanit text-slate-300">เดินซ้าย (Move Left):</span>
              <button
                onClick={() => { GameAudio.playSFX('click'); setBindingKey('left'); }}
                className={`px-4 py-1.5 rounded text-xs font-mono font-bold transition-all min-w-[100px] border ${
                  bindingKey === 'left'
                    ? 'bg-red-500 text-white border-red-400 animate-pulse'
                    : 'bg-slate-800 hover:bg-slate-700 text-red-400 border-slate-700'
                }`}
              >
                {bindingKey === 'left' ? 'กดปุ่มใดๆ...' : formatKeyName(localSettings.keyBindings.left)}
              </button>
            </div>

            {/* Right Control */}
            <div className="flex justify-between items-center bg-slate-950/70 p-3 rounded-lg border border-slate-900">
              <span className="text-sm font-kanit text-slate-300">เดินขวา (Move Right):</span>
              <button
                onClick={() => { GameAudio.playSFX('click'); setBindingKey('right'); }}
                className={`px-4 py-1.5 rounded text-xs font-mono font-bold transition-all min-w-[100px] border ${
                  bindingKey === 'right'
                    ? 'bg-red-500 text-white border-red-400 animate-pulse'
                    : 'bg-slate-800 hover:bg-slate-700 text-red-400 border-slate-700'
                }`}
              >
                {bindingKey === 'right' ? 'กดปุ่มใดๆ...' : formatKeyName(localSettings.keyBindings.right)}
              </button>
            </div>

            {/* Jump Control */}
            <div className="flex justify-between items-center bg-slate-950/70 p-3 rounded-lg border border-slate-900">
              <span className="text-sm font-kanit text-slate-300">กระโดด (Jump):</span>
              <button
                onClick={() => { GameAudio.playSFX('click'); setBindingKey('jump'); }}
                className={`px-4 py-1.5 rounded text-xs font-mono font-bold transition-all min-w-[100px] border ${
                  bindingKey === 'jump'
                    ? 'bg-red-500 text-white border-red-400 animate-pulse'
                    : 'bg-slate-800 hover:bg-slate-700 text-red-400 border-slate-700'
                }`}
              >
                {bindingKey === 'jump' ? 'กดปุ่มใดๆ...' : formatKeyName(localSettings.keyBindings.jump)}
              </button>
            </div>

            {/* Special Action Control */}
            <div className="flex justify-between items-center bg-slate-950/70 p-3 rounded-lg border border-slate-900">
              <span className="text-sm font-kanit text-slate-300">ปัดเป่า / แดช (Mask Wave):</span>
              <button
                onClick={() => { GameAudio.playSFX('click'); setBindingKey('action'); }}
                className={`px-4 py-1.5 rounded text-xs font-mono font-bold transition-all min-w-[100px] border ${
                  bindingKey === 'action'
                    ? 'bg-red-500 text-white border-red-400 animate-pulse'
                    : 'bg-slate-800 hover:bg-slate-700 text-red-400 border-slate-700'
                }`}
              >
                {bindingKey === 'action' ? 'กดปุ่มใดๆ...' : formatKeyName(localSettings.keyBindings.action)}
              </button>
            </div>
          </div>
          <div className="text-right mt-2">
            <button
              onClick={resetToDefault}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-red-400 transition-colors"
            >
              <RefreshCw className="w-3 h-3" />
              <span>คืนค่าเริ่มต้น (Reset Controls)</span>
            </button>
          </div>
        </div>

        {/* Character Skin Selection */}
        <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800">
          <div className="flex items-center gap-2 mb-3 text-red-400 font-semibold font-kanit text-lg">
            <Sparkles className="w-5 h-5 text-yellow-500" />
            <span>เลือกหน้ากากผีตาโขน (Phi Ta Khon Mask Skin)</span>
          </div>
          <div className="grid grid-cols-4 gap-3">
            {[
              { id: '#ef4444', name: 'แดงชาด (Red)' },
              { id: '#22c55e', name: 'เขียวดง (Green)' },
              { id: '#3b82f6', name: 'ฟ้าน้ำเงิน (Blue)' },
              { id: '#eab308', name: 'ทองคำ (Gold)' },
            ].map((color) => (
              <button
                key={color.id}
                onClick={() => selectColor(color.id)}
                className={`relative flex flex-col items-center gap-2 p-3 rounded-lg border-2 transition-all ${
                  localSettings.characterColor === color.id
                    ? 'bg-slate-800/80 border-red-500 text-red-400 scale-105'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div
                  className="w-8 h-8 rounded-full border border-white/20 shadow-inner flex items-center justify-center"
                  style={{ backgroundColor: color.id }}
                >
                  {localSettings.characterColor === color.id && <Check className="w-4 h-4 text-white drop-shadow-md" />}
                </div>
                <span className="text-xs font-kanit font-medium text-center">{color.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* System Settings */}
        <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Music */}
            <button
              onClick={toggleMusic}
              className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                localSettings.musicEnabled
                  ? 'bg-purple-950/20 border-purple-500/50 text-purple-300'
                  : 'bg-slate-950/30 border-slate-800 text-slate-500'
              }`}
            >
              <div className="flex items-center gap-2">
                {localSettings.musicEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span className="text-sm font-kanit">เสียงเพลงประกอบ</span>
              </div>
              <span className="text-xs font-bold font-kanit">{localSettings.musicEnabled ? 'เปิด (ON)' : 'ปิด (OFF)'}</span>
            </button>

            {/* SFX */}
            <button
              onClick={toggleSFX}
              className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                localSettings.sfxEnabled
                  ? 'bg-red-950/20 border-red-500/50 text-red-300'
                  : 'bg-slate-950/30 border-slate-800 text-slate-500'
              }`}
            >
              <div className="flex items-center gap-2">
                {localSettings.sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span className="text-sm font-kanit">เสียงเอฟเฟกต์</span>
              </div>
              <span className="text-xs font-bold font-kanit">{localSettings.sfxEnabled ? 'เปิด (ON)' : 'ปิด (OFF)'}</span>
            </button>

            {/* Virtual Buttons for Touch / Mouse Clickers */}
            <button
              onClick={toggleTouch}
              className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                localSettings.touchControlsEnabled
                  ? 'bg-amber-950/20 border-amber-500/50 text-amber-300'
                  : 'bg-slate-950/30 border-slate-800 text-slate-500'
              }`}
            >
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4" />
                <span className="text-sm font-kanit">ปุ่มสัมผัสบนจอ</span>
              </div>
              <span className="text-xs font-bold font-kanit">{localSettings.touchControlsEnabled ? 'เปิด (ON)' : 'ปิด (OFF)'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Save and Back Buttons */}
      <div className="flex gap-4 mt-8 font-kanit">
        <button
          onClick={() => { GameAudio.playSFX('click'); onClose(); }}
          className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl border border-slate-700 active:scale-95 transition-all"
        >
          ย้อนกลับ (Cancel)
        </button>
        <button
          onClick={handleSave}
          className="flex-1 py-3 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold rounded-xl shadow-lg shadow-red-600/20 active:scale-95 transition-all"
        >
          บันทึกตั้งค่า (Save Settings)
        </button>
      </div>
    </div>
  );
}
