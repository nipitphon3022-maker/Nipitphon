export interface KeyBindings {
  left: string;
  right: string;
  jump: string;
  action: string;
}

export interface GameSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  touchControlsEnabled: boolean;
  keyBindings: KeyBindings;
  characterColor: string; // Red, Green, Blue, or Gold mask variants!
}

export interface HighScore {
  name: string;
  score: number;
  distance: number;
  date: string;
}

export type GameScreen = 'TITLE' | 'GAME' | 'OPTIONS' | 'HOW_TO_PLAY' | 'HIGHSCORES' | 'GAME_OVER' | 'WIN';

export interface GameObstacle {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'GHOST_RED' | 'GHOST_GREEN' | 'MUD' | 'TEMPLE_CRATE';
  speedX: number;
  animFrame: number;
  cleansed: boolean;
}

export interface GameCollectible {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'STICKY_RICE' | 'BELL' | 'GOLDEN_MASK';
  collected: boolean;
  animY: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
}
