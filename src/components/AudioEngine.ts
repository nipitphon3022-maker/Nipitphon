// Web Audio API Sound Synthesizer for Dan Sai Adventure
// Generates local Thai Isan folk synth loops and game sound effects programmatically.

class AudioEngine {
  private ctx: AudioContext | null = null;
  private musicInterval: any = null;
  private isMusicPlaying: boolean = false;
  private volumeMusic: number = 0.15;
  private volumeSFX: number = 0.35;
  private tempo: number = 132; // Energetic tempo (BPM)
  private beatStep: number = 0;

  // Thai Isan Pentatonic scale (A Minor Pentatonic: A, C, D, E, G)
  private melodyNotes = [220, 261.63, 293.66, 329.63, 392.00, 440, 523.25, 587.33, 659.25, 783.99, 880];

  constructor() {
    // Lazy initialized on user interaction to satisfy browser policies
  }

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playSFX(type: 'jump' | 'collect' | 'hurt' | 'cleanse' | 'level_up' | 'game_over' | 'click') {
    try {
      this.init();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);

      const now = this.ctx.currentTime;

      if (type === 'click') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
        gain.gain.setValueAtTime(this.volumeSFX, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === 'jump') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.15);
        gain.gain.setValueAtTime(this.volumeSFX, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === 'collect') {
        osc.type = 'sine';
        // Elegant Thai chime chord (pentatonic harmony)
        osc.frequency.setValueAtTime(523.25, now); // C5
        osc.frequency.setValueAtTime(659.25, now + 0.06); // E5
        osc.frequency.setValueAtTime(880.00, now + 0.12); // A5
        gain.gain.setValueAtTime(this.volumeSFX * 0.8, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
      } else if (type === 'hurt') {
        // Low scary thud
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.linearRampToValueAtTime(40, now + 0.3);
        gain.gain.setValueAtTime(this.volumeSFX, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        
        // Add a bit of noise frequency for a splashy thud
        const noiseOsc = this.ctx.createOscillator();
        const noiseGain = this.ctx.createGain();
        noiseOsc.type = 'triangle';
        noiseOsc.frequency.setValueAtTime(90, now);
        noiseOsc.frequency.linearRampToValueAtTime(20, now + 0.4);
        noiseOsc.connect(noiseGain);
        noiseGain.connect(this.ctx.destination);
        noiseGain.gain.setValueAtTime(this.volumeSFX * 0.5, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
        
        noiseOsc.start(now);
        noiseOsc.stop(now + 0.4);

        osc.start(now);
        osc.stop(now + 0.3);
      } else if (type === 'cleanse') {
        // Magic holy blast sound
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(1200, now + 0.4);
        gain.gain.setValueAtTime(this.volumeSFX * 0.6, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);

        // Sub oscillator for deep rumble
        const sub = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        sub.type = 'sawtooth';
        sub.frequency.setValueAtTime(110, now);
        sub.frequency.exponentialRampToValueAtTime(440, now + 0.3);
        sub.connect(subGain);
        subGain.connect(this.ctx.destination);
        subGain.gain.setValueAtTime(this.volumeSFX * 0.4, now);
        subGain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);

        sub.start(now);
        sub.stop(now + 0.3);

        osc.start(now);
        osc.stop(now + 0.4);
      } else if (type === 'level_up') {
        // Joyful short ascending riff (Am pentatonic)
        const notes = [440, 523.25, 587.33, 659.25, 880];
        notes.forEach((freq, idx) => {
          const o = this.ctx!.createOscillator();
          const g = this.ctx!.createGain();
          o.type = 'triangle';
          o.frequency.setValueAtTime(freq, now + idx * 0.08);
          g.gain.setValueAtTime(this.volumeSFX * 0.6, now + idx * 0.08);
          g.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.08 + 0.2);
          o.connect(g);
          g.connect(this.ctx!.destination);
          o.start(now + idx * 0.08);
          o.stop(now + idx * 0.08 + 0.2);
        });
      } else if (type === 'game_over') {
        // Melancholic descending notes
        const notes = [329.63, 293.66, 261.63, 220, 146.83];
        notes.forEach((freq, idx) => {
          const o = this.ctx!.createOscillator();
          const g = this.ctx!.createGain();
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(freq, now + idx * 0.15);
          g.gain.setValueAtTime(this.volumeSFX * 0.6, now + idx * 0.15);
          g.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.15 + 0.3);
          o.connect(g);
          g.connect(this.ctx!.destination);
          o.start(now + idx * 0.15);
          o.stop(now + idx * 0.15 + 0.35);
        });
      }
    } catch (e) {
      console.warn("Sound playback disabled: ", e);
    }
  }

  startMusic() {
    if (this.isMusicPlaying) return;
    this.isMusicPlaying = true;
    this.init();

    const stepDuration = 60 / this.tempo / 2; // Eighth notes
    this.beatStep = 0;

    const playStep = () => {
      try {
        if (!this.ctx || !this.isMusicPlaying) return;
        const now = this.ctx.currentTime;

        // --- BASSDLINE (Pulsing traditional Thai rhythm) ---
        // Funky constant thumping bass line matching the beat
        if (this.beatStep % 2 === 0) {
          const bassOsc = this.ctx.createOscillator();
          const bassGain = this.ctx.createGain();
          bassOsc.type = 'triangle';
          
          // Bass pattern in A (A1 / A2)
          let bassFreq = 110; // A2
          if (this.beatStep % 16 >= 12) bassFreq = 130.81; // C3
          else if (this.beatStep % 16 >= 8) bassFreq = 98.00; // G2
          else if (this.beatStep % 16 >= 4) bassFreq = 110; // A2
          
          bassOsc.frequency.setValueAtTime(bassFreq, now);
          bassGain.gain.setValueAtTime(this.volumeMusic * 1.5, now);
          bassGain.gain.exponentialRampToValueAtTime(0.01, now + stepDuration * 0.95);
          
          bassOsc.connect(bassGain);
          bassGain.connect(this.ctx.destination);
          bassOsc.start(now);
          bassOsc.stop(now + stepDuration * 0.95);
        }

        // --- MELODY / LEAD (Phin Simulation) ---
        // Dynamic simulated string pluck of a Thai phin lute using pentatonic scale.
        // Let's create a beautiful traditional dance pattern (ลายพิณ)
        const phinPattern = [
          5, -1, 5, 7,   8, 7, 5, -1, // bar 1
          7, -1, 7, 8,  10, 8, 7, -1, // bar 2
          8, 10, 8, 7,   5, 4, 2, -1, // bar 3
          4, -1, 5, -1,  7, 4, 5, -1  // bar 4
        ];

        const noteIndex = phinPattern[this.beatStep % 32];
        if (noteIndex >= 0) {
          const leadOsc = this.ctx.createOscillator();
          const leadGain = this.ctx.createGain();
          
          // Slightly sharper wave for a "plucky" string phin sound
          leadOsc.type = 'sawtooth';
          const freq = this.melodyNotes[noteIndex];
          leadOsc.frequency.setValueAtTime(freq, now);
          
          // Slight vibrato for expression
          const lfo = this.ctx.createOscillator();
          const lfoGain = this.ctx.createGain();
          lfo.frequency.value = 6; // 6Hz vibrato
          lfoGain.gain.value = 4; // Frequency deviation
          lfo.connect(lfoGain);
          lfoGain.connect(leadOsc.frequency);
          lfo.start(now);
          lfo.stop(now + stepDuration * 0.9);

          leadGain.gain.setValueAtTime(this.volumeMusic * 0.7, now);
          leadGain.gain.exponentialRampToValueAtTime(0.01, now + stepDuration * 1.5);
          
          leadOsc.connect(leadGain);
          leadGain.connect(this.ctx.destination);
          
          leadOsc.start(now);
          leadOsc.stop(now + stepDuration * 1.5);
        }

        // --- PERCUSSION (Thai Klong-Yao drum & Ching cymbals) ---
        // Simulating high-pitched 'Ching' and open 'Chab' cymbals
        // Ching on upbeat (beat 2, 4, 6, 8...), Chab on downbeat
        if (this.beatStep % 4 === 1) {
          // Ching: high ringing metallic frequency
          const cymbalOsc = this.ctx.createOscillator();
          const cymbalGain = this.ctx.createGain();
          cymbalOsc.type = 'sine';
          cymbalOsc.frequency.setValueAtTime(3500, now);
          cymbalGain.gain.setValueAtTime(this.volumeMusic * 0.4, now);
          // Ching has long ring decay
          cymbalGain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
          cymbalOsc.connect(cymbalGain);
          cymbalGain.connect(this.ctx.destination);
          cymbalOsc.start(now);
          cymbalOsc.stop(now + 0.35);
        } else if (this.beatStep % 4 === 3) {
          // Chab: shorter clashing high frequency
          const cymbalOsc = this.ctx.createOscillator();
          const cymbalGain = this.ctx.createGain();
          cymbalOsc.type = 'triangle';
          cymbalOsc.frequency.setValueAtTime(2000, now);
          cymbalGain.gain.setValueAtTime(this.volumeMusic * 0.5, now);
          // Chab is damp and short
          cymbalGain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
          cymbalOsc.connect(cymbalGain);
          cymbalGain.connect(this.ctx.destination);
          cymbalOsc.start(now);
          cymbalOsc.stop(now + 0.12);
        }

        // Deep Klong-Yao ethnic drum thud
        if (this.beatStep % 8 === 0 || this.beatStep % 8 === 3 || this.beatStep % 8 === 6) {
          const drumOsc = this.ctx.createOscillator();
          const drumGain = this.ctx.createGain();
          drumOsc.type = 'sine';
          drumOsc.frequency.setValueAtTime(80, now);
          drumOsc.frequency.exponentialRampToValueAtTime(30, now + 0.15);
          drumGain.gain.setValueAtTime(this.volumeMusic * 1.8, now);
          drumGain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
          drumOsc.connect(drumGain);
          drumGain.connect(this.ctx.destination);
          drumOsc.start(now);
          drumOsc.stop(now + 0.15);
        }

        this.beatStep = (this.beatStep + 1) % 64;
      } catch (err) {
        console.warn("Melody step failed: ", err);
      }
    };

    // Schedule ticks precisely
    const startTick = () => {
      if (!this.isMusicPlaying) return;
      playStep();
      this.musicInterval = setTimeout(startTick, stepDuration * 1000);
    };

    startTick();
  }

  stopMusic() {
    this.isMusicPlaying = false;
    if (this.musicInterval) {
      clearTimeout(this.musicInterval);
      this.musicInterval = null;
    }
  }

  setMusicEnabled(enabled: boolean) {
    if (enabled) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }
}

export const GameAudio = new AudioEngine();
