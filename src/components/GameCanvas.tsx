import React, { useEffect, useRef, useState } from 'react';
import { GameSettings, GameObstacle, GameCollectible, Particle, HighScore, GameScreen } from '../types';
import { GameAudio } from './AudioEngine';
import { Heart, Trophy, Zap, Shield, Pause, Play, RefreshCw, ArrowLeft, Volume2, VolumeX } from 'lucide-react';

interface GameCanvasProps {
  settings: GameSettings;
  onChangeScreen: (screen: GameScreen) => void;
  onPauseToggle?: (isPaused: boolean) => void;
}

export default function GameCanvas({ settings, onChangeScreen }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Game states managed in React for HUD overlay
  const [gameState, setGameState] = useState({
    health: 100,
    score: 0,
    distance: 0,
    level: 1, // 1: Wat Phon Chai, 2: Dan Sai Market, 3: Phu Ruea
    cleansingCooldown: 0,
    isPaused: false,
    gameOver: false,
    victory: false,
  });

  const [playerName, setPlayerName] = useState('ผู้พิทักษ์ด่านซ้าย');
  const [submittingScore, setSubmittingScore] = useState(false);

  // References for the loop to access hot/fast data
  const stateRef = useRef({
    player: {
      x: 150,
      y: 350,
      vy: 0,
      width: 45,
      height: 75,
      isGrounded: false,
      speedX: 0,
      animTime: 0,
      isCleansing: false,
      cleansingTime: 0,
      mudSlowing: false,
      invulnerableTime: 0,
    },
    groundY: 420,
    bgOffset: 0,
    score: 0,
    distance: 0,
    health: 100,
    obstacles: [] as GameObstacle[],
    collectibles: [] as GameCollectible[],
    particles: [] as Particle[],
    activeKeys: new Set<string>(),
    obstacleIdCounter: 0,
    collectibleIdCounter: 0,
    lastSpawnTime: 0,
    cleansingCooldown: 0,
    isPaused: false,
    gameOver: false,
    victory: false,
    canvasWidth: 1000,
    canvasHeight: 500,
    scaleX: 1,
    scaleY: 1,
  });

  // Track key actions matching bindings
  const isActionActive = (action: 'left' | 'right' | 'jump' | 'action') => {
    const bind = settings.keyBindings[action];
    return stateRef.current.activeKeys.has(bind);
  };

  // Setup keyboard event listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent scrolling on Space or Arrow keys
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      
      const key = e.code || e.key;
      stateRef.current.activeKeys.add(key);

      // Handle Pause Toggle on escape
      if (e.key === 'Escape') {
        togglePause();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.code || e.key;
      stateRef.current.activeKeys.delete(key);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // Auto-start music if enabled
    GameAudio.setMusicEnabled(settings.musicEnabled);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      GameAudio.stopMusic();
    };
  }, [settings.keyBindings, settings.musicEnabled]);

  // Touch Controller Helpers (for Mobile)
  const [touchState, setTouchState] = useState({
    left: false,
    right: false,
    jump: false,
    action: false,
  });

  const setVirtualKey = (action: 'left' | 'right' | 'jump' | 'action', pressed: boolean) => {
    const key = settings.keyBindings[action];
    if (pressed) {
      stateRef.current.activeKeys.add(key);
      setTouchState(prev => ({ ...prev, [action]: true }));
    } else {
      stateRef.current.activeKeys.delete(key);
      setTouchState(prev => ({ ...prev, [action]: false }));
    }
  };

  // Toggle Pause
  const togglePause = () => {
    const s = stateRef.current;
    if (s.gameOver || s.victory) return;
    
    s.isPaused = !s.isPaused;
    setGameState((prev) => ({ ...prev, isPaused: s.isPaused }));
    GameAudio.playSFX('click');
    GameAudio.setMusicEnabled(settings.musicEnabled && !s.isPaused);
  };

  // Particle Spawner Helper
  const spawnExplosion = (x: number, y: number, color: string, count = 10) => {
    const s = stateRef.current;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 5 + 2;
      s.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (Math.random() * 2), // upward bias
        color,
        size: Math.random() * 4 + 2,
        alpha: 1,
        life: 0,
        maxLife: Math.random() * 20 + 20,
      });
    }
  };

  // Submit Score Function
  const handleSubmitScore = () => {
    if (!playerName.trim()) return;
    setSubmittingScore(true);

    const newScore: HighScore = {
      name: playerName.trim(),
      score: stateRef.current.score,
      distance: Math.floor(stateRef.current.distance),
      date: new Date().toLocaleDateString('th-TH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
    };

    try {
      const rawScores = localStorage.getItem('dansai_high_scores');
      const scoreList = rawScores ? JSON.parse(rawScores) : [];
      scoreList.push(newScore);
      localStorage.setItem('dansai_high_scores', JSON.stringify(scoreList));
      GameAudio.playSFX('level_up');
    } catch (err) {
      console.error(err);
    }

    setTimeout(() => {
      setSubmittingScore(false);
      onChangeScreen('HIGHSCORES');
    }, 800);
  };

  // Core Game Canvas rendering loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Reset loop ref state
    const s = stateRef.current;
    s.player = {
      x: 150,
      y: 350,
      vy: 0,
      width: 45,
      height: 75,
      isGrounded: false,
      speedX: 0,
      animTime: 0,
      isCleansing: false,
      cleansingTime: 0,
      mudSlowing: false,
      invulnerableTime: 0,
    };
    s.score = 0;
    s.distance = 0;
    s.health = 100;
    s.obstacles = [];
    s.collectibles = [];
    s.particles = [];
    s.cleansingCooldown = 0;
    s.isPaused = false;
    s.gameOver = false;
    s.victory = false;
    s.obstacleIdCounter = 0;
    s.collectibleIdCounter = 0;
    s.lastSpawnTime = 0;

    let animFrameId: number;

    // Background decoration assets (stars/fireflies)
    const backgroundStars: { x: number; y: number; speed: number; size: number }[] = [];
    for (let i = 0; i < 40; i++) {
      backgroundStars.push({
        x: Math.random() * s.canvasWidth,
        y: Math.random() * 250,
        speed: Math.random() * 0.2 + 0.05,
        size: Math.random() * 2 + 1,
      });
    }

    // Dynamic scale observer
    const handleResize = () => {
      const container = containerRef.current;
      if (!container || !canvas) return;

      const rect = container.getBoundingClientRect();
      const containerWidth = rect.width;
      const containerHeight = Math.min(rect.width * 0.5, rect.height, 550); // aspect-ratio lock

      canvas.style.width = `${containerWidth}px`;
      canvas.style.height = `${containerHeight}px`;

      canvas.width = s.canvasWidth;
      canvas.height = s.canvasHeight;

      s.scaleX = containerWidth / s.canvasWidth;
      s.scaleY = containerHeight / s.canvasHeight;
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    // Spawning function
    const spawnElements = (time: number) => {
      // Spawn items every 1.5 - 2.5 seconds based on speed
      const baseInterval = Math.max(1200, 2400 - (s.distance * 0.2)); 
      if (time - s.lastSpawnTime > baseInterval) {
        s.lastSpawnTime = time;

        const stage = s.distance < 1000 ? 1 : s.distance < 2000 ? 2 : 3;
        
        // 55% chance obstacle, 45% chance collectible
        if (Math.random() < 0.55) {
          // Spawn Obstacle
          const obstacleTypes: GameObstacle['type'][] = [];
          if (stage === 1) {
            obstacleTypes.push('TEMPLE_CRATE', 'MUD');
          } else if (stage === 2) {
            obstacleTypes.push('TEMPLE_CRATE', 'MUD', 'GHOST_GREEN');
          } else {
            obstacleTypes.push('MUD', 'GHOST_RED', 'GHOST_GREEN');
          }

          const chosenType = obstacleTypes[Math.floor(Math.random() * obstacleTypes.length)];
          let oWidth = 40;
          let oHeight = 40;
          let oY = s.groundY - 40;
          let oSpeed = -4.5 - (s.distance * 0.001); // speeds up as distance grows

          if (chosenType === 'GHOST_RED') {
            oWidth = 50;
            oHeight = 60;
            oY = s.groundY - 110; // floating high ghost
          } else if (chosenType === 'GHOST_GREEN') {
            oWidth = 45;
            oHeight = 55;
            oY = s.groundY - 55; // flying or ground level
          } else if (chosenType === 'MUD') {
            oWidth = 65;
            oHeight = 15;
            oY = s.groundY - 8;
            oSpeed = -4.5; // ground scrolling
          }

          s.obstacles.push({
            id: s.obstacleIdCounter++,
            x: s.canvasWidth + 100,
            y: oY,
            width: oWidth,
            height: oHeight,
            type: chosenType,
            speedX: oSpeed,
            animFrame: 0,
            cleansed: false,
          });
        } else {
          // Spawn Collectible
          const colTypes: GameCollectible['type'][] = ['STICKY_RICE', 'BELL'];
          
          // Rare Golden Mask spawns only in Stage 3 or with very low probability
          if (stage === 3 && Math.random() < 0.25) {
            colTypes.push('GOLDEN_MASK');
          } else if (Math.random() < 0.08) {
            colTypes.push('GOLDEN_MASK');
          }

          const chosenType = colTypes[Math.floor(Math.random() * colTypes.length)];
          const itemHeight = 30;
          const itemWidth = 30;
          
          // Random heights: low (ground), mid (jump target), high (floating)
          const heights = [s.groundY - 35, s.groundY - 95, s.groundY - 145];
          const itemY = heights[Math.floor(Math.random() * heights.length)];

          s.collectibles.push({
            id: s.collectibleIdCounter++,
            x: s.canvasWidth + 100,
            y: itemY,
            width: itemWidth,
            height: itemHeight,
            type: chosenType,
            collected: false,
            animY: 0,
          });
        }
      }
    };

    // Physics & update ticks
    const updateGame = () => {
      if (s.isPaused || s.gameOver || s.victory) return;

      // 1. Distance & Score ticks
      s.distance += 0.12; // Running speed
      s.score += 1;

      // Stage tracking
      const currentStage = s.distance < 1000 ? 1 : s.distance < 2000 ? 2 : 3;

      // Victory Condition (3000m reached!)
      if (s.distance >= 3000) {
        s.distance = 3000;
        s.victory = true;
        GameAudio.stopMusic();
        GameAudio.playSFX('level_up');
        setGameState(prev => ({ ...prev, victory: true, score: s.score, distance: 3000 }));
        return;
      }

      // Sync React state periodically (every ~10 frames)
      if (Math.floor(s.distance) % 8 === 0) {
        setGameState({
          health: s.health,
          score: s.score,
          distance: Math.floor(s.distance),
          level: currentStage,
          cleansingCooldown: Math.max(0, Math.ceil(s.cleansingCooldown / 60)),
          isPaused: s.isPaused,
          gameOver: s.gameOver,
          victory: s.victory,
        });
      }

      // 2. Player horizontal movement
      let targetSpeedX = 0;
      if (isActionActive('left')) targetSpeedX = -4.5;
      else if (isActionActive('right')) targetSpeedX = 4.5;

      // Apply mud slow friction
      if (s.player.mudSlowing) {
        targetSpeedX *= 0.45;
      }

      // Smooth horizontal lerping
      s.player.speedX += (targetSpeedX - s.player.speedX) * 0.15;
      s.player.x += s.player.speedX;

      // Keep player inside bounds
      if (s.player.x < 20) s.player.x = 20;
      if (s.player.x > s.canvasWidth - s.player.width - 20) {
        s.player.x = s.canvasWidth - s.player.width - 20;
      }

      // 3. Jump and Gravity
      const gravity = 0.52;
      s.player.y += s.player.vy;
      s.player.vy += gravity;

      const playerBottom = s.player.y + s.player.height;
      if (playerBottom >= s.groundY) {
        s.player.y = s.groundY - s.player.height;
        s.player.vy = 0;
        s.player.isGrounded = true;
      } else {
        s.player.isGrounded = false;
      }

      // Perform Jump
      if (isActionActive('jump') && s.player.isGrounded) {
        // Jump impulse
        s.player.vy = -12.5;
        s.player.isGrounded = false;
        if (settings.sfxEnabled) GameAudio.playSFX('jump');
        
        // Spawn dirt particles at feet
        for (let i = 0; i < 5; i++) {
          s.particles.push({
            x: s.player.x + s.player.width / 2,
            y: s.groundY,
            vx: (Math.random() - 0.5) * 4,
            vy: -Math.random() * 3,
            color: s.player.mudSlowing ? '#5c4033' : '#a1a1aa',
            size: Math.random() * 3 + 2,
            alpha: 1,
            life: 0,
            maxLife: 20,
          });
        }
      }

      // 4. Special Cleansing Spirit Wave (Dashing Action)
      if (s.cleansingCooldown > 0) {
        s.cleansingCooldown--;
      }

      if (isActionActive('action') && s.cleansingCooldown === 0 && !s.player.isCleansing) {
        s.player.isCleansing = true;
        s.player.cleansingTime = 22; // ticks of cleansing aura
        s.cleansingCooldown = 180; // 3 seconds cooldown at 60fps
        if (settings.sfxEnabled) GameAudio.playSFX('cleanse');

        // Spawning wave particles
        for (let i = 0; i < 15; i++) {
          s.particles.push({
            x: s.player.x + s.player.width,
            y: s.player.y + s.player.height / 2,
            vx: Math.random() * 8 + 4,
            vy: (Math.random() - 0.5) * 6,
            color: 'rgba(239, 68, 68, 0.8)', // glowing red/gold trail
            size: Math.random() * 6 + 3,
            alpha: 1,
            life: 0,
            maxLife: 30,
          });
        }
      }

      if (s.player.isCleansing) {
        s.player.cleansingTime--;
        if (s.player.cleansingTime <= 0) {
          s.player.isCleansing = false;
        }
      }

      // 5. Update Invulnerability timer
      if (s.player.invulnerableTime > 0) {
        s.player.invulnerableTime--;
      }

      // 6. Spawn new obstacles & collectibles
      spawnElements(Date.now());

      // 7. Update particles
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life++;
        p.alpha = 1 - (p.life / p.maxLife);
        
        // Slowly fall or float
        if (p.color.includes('rgba(239') || p.color.includes('yellow')) {
          p.vy -= 0.05; // float upward
        } else {
          p.vy += 0.12; // gravitational fall
        }

        if (p.life >= p.maxLife) {
          s.particles.splice(i, 1);
        }
      }

      // 8. Update collectibles & collisions
      let hitMudThisFrame = false;
      
      for (let i = s.collectibles.length - 1; i >= 0; i--) {
        const col = s.collectibles[i];
        col.x += -4.5 - (s.distance * 0.001); // scroll left matching speed
        col.animY = Math.sin(col.x * 0.05) * 4; // floating hover

        // Filter out off-screen
        if (col.x < -100) {
          s.collectibles.splice(i, 1);
          continue;
        }

        // AABB Collision with Player
        const colRect = { x: col.x, y: col.y + col.animY, w: col.width, h: col.height };
        const playerRect = { x: s.player.x, y: s.player.y, w: s.player.width, h: s.player.height };

        if (
          playerRect.x < colRect.x + colRect.w &&
          playerRect.x + playerRect.w > colRect.x &&
          playerRect.y < colRect.y + colRect.h &&
          playerRect.y + playerRect.h > colRect.y
        ) {
          // Collected!
          if (settings.sfxEnabled) GameAudio.playSFX('collect');
          col.collected = true;

          // Process effects
          if (col.type === 'STICKY_RICE') {
            s.health = Math.min(100, s.health + 15);
            s.score += 80;
            spawnExplosion(col.x + col.width/2, col.y + col.height/2, '#22c55e', 8);
          } else if (col.type === 'BELL') {
            s.score += 150;
            spawnExplosion(col.x + col.width/2, col.y + col.height/2, '#a855f7', 10);
            // Give distance boost particles
            for (let k = 0; k < 6; k++) {
              s.particles.push({
                x: s.player.x,
                y: s.player.y + Math.random() * s.player.height,
                vx: -Math.random() * 5 - 2,
                vy: (Math.random() - 0.5) * 2,
                color: '#a855f7',
                size: 3,
                alpha: 1,
                life: 0,
                maxLife: 25,
              });
            }
          } else if (col.type === 'GOLDEN_MASK') {
            s.score += 500;
            spawnExplosion(col.x + col.width/2, col.y + col.height/2, '#eab308', 25);
          }

          s.collectibles.splice(i, 1);
        }
      }

      // 9. Update obstacles, cleanings, and harm collisions
      for (let i = s.obstacles.length - 1; i >= 0; i--) {
        const obs = s.obstacles[i];
        obs.x += obs.speedX;
        obs.animFrame += 0.12;

        // Custom behaviors for ghosts
        if (obs.type === 'GHOST_RED') {
          // Jumping ghost
          obs.y = (s.groundY - 110) + Math.sin(obs.animFrame) * 45;
        } else if (obs.type === 'GHOST_GREEN') {
          // Fast hovering ghost
          obs.x += Math.sin(obs.animFrame * 2) * 2.5;
        }

        // Filter out off-screen
        if (obs.x < -100) {
          s.obstacles.splice(i, 1);
          continue;
        }

        // Collision bounds
        const obsRect = { x: obs.x, y: obs.y, w: obs.width, h: obs.height };
        const playerRect = { x: s.player.x, y: s.player.y, w: s.player.width, h: s.player.height };

        // Cleansing wave intersection
        if (s.player.isCleansing && !obs.cleansed && ['GHOST_RED', 'GHOST_GREEN'].includes(obs.type)) {
          // Wave hitbox travels in front of player
          const waveRect = {
            x: s.player.x + s.player.width - 10,
            y: s.player.y - 20,
            w: 180,
            h: s.player.height + 40,
          };

          if (
            waveRect.x < obsRect.x + obsRect.w &&
            waveRect.x + waveRect.w > obsRect.x &&
            waveRect.y < obsRect.y + obsRect.h &&
            waveRect.y + waveRect.h > obsRect.y
          ) {
            // Defeated / Cleansed!
            obs.cleansed = true;
            s.score += 250;
            spawnExplosion(obs.x + obs.width/2, obs.y + obs.height/2, 'rgba(239, 68, 68, 0.9)', 18);
            if (settings.sfxEnabled) GameAudio.playSFX('collect');
            
            // Turn ghost into glowing floating spark particles
            s.obstacles.splice(i, 1);
            continue;
          }
        }

        // Standard player contact collision
        if (
          playerRect.x < obsRect.x + obsRect.w &&
          playerRect.x + playerRect.w > obsRect.x &&
          playerRect.y < obsRect.y + obsRect.h &&
          playerRect.y + playerRect.h > obsRect.y
        ) {
          if (obs.type === 'MUD') {
            hitMudThisFrame = true;
          } else {
            // Harmful collision (only if not invulnerable)
            if (s.player.invulnerableTime === 0) {
              s.health -= 25;
              s.player.invulnerableTime = 60; // 1 second of invuln frames
              
              if (settings.sfxEnabled) GameAudio.playSFX('hurt');
              spawnExplosion(s.player.x + s.player.width/2, s.player.y + s.player.height/2, '#ff4444', 15);

              // Push player back
              s.player.speedX = -5.5;
              s.player.vy = -4.5;

              if (s.health <= 0) {
                s.health = 0;
                s.gameOver = true;
                GameAudio.stopMusic();
                GameAudio.playSFX('game_over');
                setGameState(prev => ({ ...prev, gameOver: true, health: 0, score: s.score }));
                return;
              }
            }
          }
        }
      }

      s.player.mudSlowing = hitMudThisFrame;

      // Scroll background elements
      s.bgOffset -= 1.2;
      if (s.bgOffset <= -s.canvasWidth) {
        s.bgOffset = 0;
      }
    };

    // Draw functions
    const renderGame = () => {
      ctx.clearRect(0, 0, s.canvasWidth, s.canvasHeight);

      const stage = s.distance < 1000 ? 1 : s.distance < 2000 ? 2 : 3;

      // --- 1. Draw Sky Gradient depending on Stage ---
      const skyGrad = ctx.createLinearGradient(0, 0, 0, s.canvasHeight);
      if (stage === 1) {
        // Sunset / Dusk (Wat Phon Chai)
        skyGrad.addColorStop(0, '#100b1d'); // deep night
        skyGrad.addColorStop(0.5, '#2e1022'); // maroon plum
        skyGrad.addColorStop(1, '#812420'); // sunrise red
      } else if (stage === 2) {
        // Midnight Festival (Dan Sai Market)
        skyGrad.addColorStop(0, '#040209'); // rich obsidian
        skyGrad.addColorStop(0.5, '#0c0a1a'); // dark navy
        skyGrad.addColorStop(1, '#230b2c'); // glowing violet
      } else {
        // Misty Mountains (Phu Ruea)
        skyGrad.addColorStop(0, '#04090f'); // deep ink
        skyGrad.addColorStop(0.5, '#0b1924'); // steel grey blue
        skyGrad.addColorStop(1, '#2c474d'); // misty sea green
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, s.canvasWidth, s.canvasHeight);

      // --- 2. Draw Background Decorative Stars / Fireflies ---
      ctx.fillStyle = stage === 3 ? 'rgba(165, 243, 252, 0.4)' : 'rgba(254, 240, 138, 0.3)'; // teal or gold
      backgroundStars.forEach((star) => {
        // drift star left
        star.x -= star.speed;
        if (star.x < 0) star.x = s.canvasWidth;
        
        ctx.beginPath();
        // Pulsate sizes
        const sizeMult = 0.8 + Math.sin(Date.now() * 0.003 + star.x) * 0.2;
        ctx.arc(star.x, star.y, star.size * sizeMult, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw floating festival paper lanterns rising up in Stage 2
      if (stage === 2) {
        ctx.fillStyle = 'rgba(249, 115, 22, 0.45)'; // warm orange glow
        for (let i = 0; i < 6; i++) {
          const lX = (s.bgOffset * 0.3 + i * 220) % s.canvasWidth;
          const lY = 250 - ((Date.now() * 0.03 + i * 150) % 240);
          ctx.beginPath();
          ctx.rect(lX, lY, 8, 12);
          ctx.fill();
          // Lantern glow
          ctx.fillStyle = 'rgba(253, 224, 71, 0.15)';
          ctx.beginPath();
          ctx.arc(lX + 4, lY + 6, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(249, 115, 22, 0.45)';
        }
      }

      // --- 3. Draw Parallax Mountains & Landmark Silhouettes ---
      // Distant range (Slow parallax speed: x * 0.1)
      ctx.fillStyle = stage === 3 ? '#0e242a' : stage === 2 ? '#0b0914' : '#1d0c17';
      ctx.beginPath();
      const mOffset1 = s.bgOffset * 0.08;
      ctx.moveTo(0, s.canvasHeight);
      for (let x = 0; x <= s.canvasWidth; x += 50) {
        const peakY = s.canvasHeight - 160 + Math.sin((x - mOffset1) * 0.005) * 45 + Math.cos((x - mOffset1) * 0.01) * 15;
        ctx.lineTo(x, peakY);
      }
      ctx.lineTo(s.canvasWidth, s.canvasHeight);
      ctx.fill();

      // Midground trees / temple stupas (Mid parallax: x * 0.3)
      ctx.fillStyle = stage === 3 ? '#163138' : stage === 2 ? '#131021' : '#2f1525';
      ctx.beginPath();
      const mOffset2 = s.bgOffset * 0.25;
      ctx.moveTo(0, s.canvasHeight);
      for (let x = 0; x <= s.canvasWidth; x += 80) {
        // Draw sharp local Loei mountains / pagodas silhouettes
        let heightBase = 120;
        if (stage === 1 && x % 400 === 160) {
          // Draw Wat Phon Chai Stupa outline dynamically!
          const sX = x;
          const sY = s.canvasHeight - 230;
          ctx.lineTo(sX - 40, s.canvasHeight);
          ctx.lineTo(sX - 15, sY + 60);
          ctx.lineTo(sX - 8, sY + 30);
          ctx.lineTo(sX, sY); // peak tip
          ctx.lineTo(sX + 8, sY + 30);
          ctx.lineTo(sX + 15, sY + 60);
          ctx.lineTo(sX + 40, s.canvasHeight);
        } else {
          const peakY = s.canvasHeight - heightBase + Math.sin((x - mOffset2) * 0.015) * 30;
          ctx.lineTo(x, peakY);
        }
      }
      ctx.lineTo(s.canvasWidth, s.canvasHeight);
      ctx.fill();

      // Foreground decorations: Traditional Flags (ตุง) and temple rails (Parallax: x * 0.6)
      ctx.fillStyle = stage === 3 ? '#1c3e46' : stage === 2 ? '#1c1830' : '#442037';
      ctx.fillRect(0, s.groundY, s.canvasWidth, s.canvasHeight - s.groundY); // solid ground bottom

      // Drawing cute colorful flags (ตุง Isan flags) swaying in foreground
      const flagOffset = s.bgOffset * 0.55;
      for (let i = 0; i < 7; i++) {
        const flagX = ((flagOffset + i * 200) % (s.canvasWidth + 200)) - 100;
        // Pole
        ctx.strokeStyle = '#27272a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(flagX, s.groundY);
        ctx.lineTo(flagX, s.groundY - 140);
        ctx.stroke();

        // Flag body (triangular streaming layers)
        const colors = ['#ef4444', '#f59e0b', '#3b82f6', '#10b981', '#ec4899'];
        const flagColor = colors[i % colors.length];
        ctx.fillStyle = flagColor;
        ctx.beginPath();
        ctx.moveTo(flagX, s.groundY - 140);
        // sway using Math.sin
        const sway = Math.sin(Date.now() * 0.003 + i) * 12;
        ctx.lineTo(flagX + 30 + sway, s.groundY - 120);
        ctx.lineTo(flagX, s.groundY - 100);
        ctx.fill();
      }

      // --- 4. Draw Collectibles ---
      s.collectibles.forEach((col) => {
        const curY = col.y + col.animY;
        
        ctx.save();
        if (col.type === 'STICKY_RICE') {
          // Woven bamboo canister design (กระติบข้าวเหนียว)
          // Draw bottom body
          ctx.fillStyle = '#f59e0b'; // golden orange bamboo
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(col.x + col.width/2, curY + 18, col.width/2 - 2, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillRect(col.x + 2, curY + 10, col.width - 4, 8);
          ctx.strokeRect(col.x + 2, curY + 10, col.width - 4, 8);

          // Draw lid
          ctx.fillStyle = '#b45309'; // darker lid
          ctx.beginPath();
          ctx.ellipse(col.x + col.width/2, curY + 10, col.width/2, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillRect(col.x, curY + 4, col.width, 6);
          ctx.strokeRect(col.x, curY + 4, col.width, 6);

          // Top lid ellipse
          ctx.beginPath();
          ctx.ellipse(col.x + col.width/2, curY + 4, col.width/2, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Green leaf base lines
          ctx.strokeStyle = '#15803d';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(col.x + 4, curY + 22);
          ctx.lineTo(col.x + col.width - 4, curY + 22);
          ctx.stroke();

        } else if (col.type === 'BELL') {
          // Shiny brass cowbell / noisemaker (หมากกะแหล่ง)
          ctx.fillStyle = '#eab308'; // rich gold
          ctx.strokeStyle = '#713f12';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          // trapezoid bell
          ctx.moveTo(col.x + 8, curY);
          ctx.lineTo(col.x + col.width - 8, curY);
          ctx.lineTo(col.x + col.width, curY + col.height - 8);
          ctx.lineTo(col.x, curY + col.height - 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Bell clapper
          ctx.fillStyle = '#78350f';
          ctx.beginPath();
          ctx.arc(col.x + col.width/2, curY + col.height - 4, 4, 0, Math.PI * 2);
          ctx.fill();

          // Red ribbon on top
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.moveTo(col.x + col.width/2, curY);
          ctx.lineTo(col.x + col.width/2 - 6, curY - 8);
          ctx.lineTo(col.x + col.width/2 + 6, curY - 8);
          ctx.closePath();
          ctx.fill();

        } else if (col.type === 'GOLDEN_MASK') {
          // Grand Glowing Golden Mask
          ctx.shadowColor = '#eab308';
          ctx.shadowBlur = 15;

          ctx.fillStyle = '#eab308';
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1;
          
          // Outer tall peaked hat
          ctx.beginPath();
          ctx.moveTo(col.x + col.width/2, curY - 10);
          ctx.lineTo(col.x + col.width, curY + 10);
          ctx.lineTo(col.x, curY + 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Oval face plate
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.ellipse(col.x + col.width/2, curY + 18, col.width/2, col.height/2 - 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Red nose
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(col.x + col.width/2, curY + 18, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // --- 5. Draw Obstacles ---
      s.obstacles.forEach((obs) => {
        ctx.save();
        if (obs.type === 'MUD') {
          // Splotchy mud puddle
          ctx.fillStyle = '#5c4033'; // dark brown mud
          ctx.beginPath();
          ctx.ellipse(obs.x + obs.width/2, obs.y + obs.height/2 + 3, obs.width/2, obs.height/2, 0, 0, Math.PI * 2);
          ctx.fill();
          // muddy bumps
          ctx.beginPath();
          ctx.arc(obs.x + 15, obs.y + 4, 6, 0, Math.PI * 2);
          ctx.arc(obs.x + 35, obs.y + 2, 7, 0, Math.PI * 2);
          ctx.arc(obs.x + 50, obs.y + 5, 5, 0, Math.PI * 2);
          ctx.fill();
        } else if (obs.type === 'TEMPLE_CRATE') {
          // Wooden crate box
          ctx.fillStyle = '#78350f'; // wood brown
          ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
          
          // Cross brace
          ctx.beginPath();
          ctx.moveTo(obs.x + 4, obs.y + 4);
          ctx.lineTo(obs.x + obs.width - 4, obs.y + obs.height - 4);
          ctx.moveTo(obs.x + obs.width - 4, obs.y + 4);
          ctx.lineTo(obs.x + 4, obs.y + obs.height - 4);
          ctx.stroke();
          
          // Orange festival ribbon warning
          ctx.fillStyle = '#f97316';
          ctx.fillRect(obs.x, obs.y + 12, obs.width, 6);
        } else if (['GHOST_RED', 'GHOST_GREEN'].includes(obs.type)) {
          // Mischievous floating Phi Ta Khon rogue spirit!
          const gColor = obs.type === 'GHOST_RED' ? '#dc2626' : '#16a34a';
          const faceColor = obs.type === 'GHOST_RED' ? '#fecaca' : '#bbf7d0';

          // Floating bobbing offset
          const floatY = Math.sin(obs.animFrame * 2.5) * 6;
          const curY = obs.y + floatY;

          // Peaked woven hat basket (กระติบข้าวเหนียว)
          ctx.fillStyle = '#a16207'; // bamboo brown
          ctx.beginPath();
          ctx.moveTo(obs.x + obs.width/2 - 12, curY);
          ctx.lineTo(obs.x + obs.width/2 + 12, curY);
          ctx.lineTo(obs.x + obs.width/2 + 18, curY - 24);
          ctx.lineTo(obs.x + obs.width/2 - 18, curY - 24);
          ctx.closePath();
          ctx.fill();
          
          // Basket stripes
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 1;
          for (let l = -14; l <= 14; l += 7) {
            ctx.beginPath();
            ctx.moveTo(obs.x + obs.width/2 + l, curY);
            ctx.lineTo(obs.x + obs.width/2 + l * 1.2, curY - 24);
            ctx.stroke();
          }

          // Face plate (Coconut spathe mask)
          ctx.fillStyle = faceColor;
          ctx.beginPath();
          ctx.ellipse(obs.x + obs.width/2, curY + 16, obs.width/2, obs.height/2 - 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Angry eyes
          ctx.fillStyle = '#000';
          ctx.beginPath();
          // left eye
          ctx.moveTo(obs.x + obs.width/2 - 14, curY + 10);
          ctx.lineTo(obs.x + obs.width/2 - 4, curY + 13);
          ctx.lineTo(obs.x + obs.width/2 - 12, curY + 16);
          ctx.closePath();
          // right eye
          ctx.moveTo(obs.x + obs.width/2 + 14, curY + 10);
          ctx.lineTo(obs.x + obs.width/2 + 4, curY + 13);
          ctx.lineTo(obs.x + obs.width/2 + 12, curY + 16);
          ctx.closePath();
          ctx.fill();

          // Iconic long wooden nose
          ctx.fillStyle = gColor;
          ctx.beginPath();
          ctx.moveTo(obs.x + obs.width/2, curY + 14);
          // Curved sharp nose pointing forward
          ctx.quadraticCurveTo(obs.x - 14, curY + 15, obs.x - 18, curY + 22);
          ctx.quadraticCurveTo(obs.x - 8, curY + 22, obs.x + obs.width/2, curY + 19);
          ctx.fill();
          ctx.stroke();

          // Ghost ghostly transparent tail (floating look)
          const tailGrad = ctx.createLinearGradient(0, curY + 25, 0, curY + obs.height);
          tailGrad.addColorStop(0, gColor);
          tailGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = tailGrad;
          ctx.beginPath();
          ctx.moveTo(obs.x + 5, curY + 25);
          ctx.quadraticCurveTo(obs.x + obs.width/2, curY + obs.height + 5, obs.x + obs.width - 5, curY + 25);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      });

      // --- 6. Draw Player (Phi Ta Khon Hero) ---
      // Apply flickering if invulnerable
      let skipPlayerDraw = false;
      if (s.player.invulnerableTime > 0 && Math.floor(s.player.invulnerableTime / 4) % 2 === 0) {
        skipPlayerDraw = true;
      }

      if (!skipPlayerDraw) {
        ctx.save();

        const pX = s.player.x;
        const pY = s.player.y;
        const pW = s.player.width;
        const pH = s.player.height;

        // Cleansing Aura Glow
        if (s.player.isCleansing) {
          ctx.shadowColor = 'rgba(239, 68, 68, 0.8)';
          ctx.shadowBlur = 20;
          ctx.fillStyle = 'rgba(239, 68, 68, 0.15)';
          ctx.beginPath();
          ctx.arc(pX + pW/2, pY + pH/2, 60, 0, Math.PI * 2);
          ctx.fill();
        }

        // Running cycle calculation
        const runCycle = Math.sin(Date.now() * 0.012) * 12;

        // A. Draw Legs
        ctx.fillStyle = '#1e293b'; // pants dark slate
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1.5;
        if (s.player.isGrounded) {
          // Left Leg moving
          ctx.fillRect(pX + 8, pY + pH - 18, 10, 18 + runCycle * 0.2);
          ctx.strokeRect(pX + 8, pY + pH - 18, 10, 18 + runCycle * 0.2);
          // Right Leg moving opposite
          ctx.fillRect(pX + pW - 18, pY + pH - 18, 10, 18 - runCycle * 0.2);
          ctx.strokeRect(pX + pW - 18, pY + pH - 18, 10, 18 - runCycle * 0.2);
        } else {
          // Jumping posed legs
          ctx.fillRect(pX + 6, pY + pH - 12, 10, 8);
          ctx.strokeRect(pX + 6, pY + pH - 12, 10, 8);
          ctx.fillRect(pX + pW - 16, pY + pH - 18, 10, 14);
          ctx.strokeRect(pX + pW - 16, pY + pH - 18, 10, 14);
        }

        // B. Draw Body (Traditional colorful patchwork shirt)
        ctx.fillStyle = settings.characterColor; // Custom selected skin base
        ctx.fillRect(pX + 4, pY + pH - 46, pW - 8, 30);
        ctx.strokeRect(pX + 4, pY + pH - 46, pW - 8, 30);
        
        // Patchwork vertical striped details
        ctx.fillStyle = '#eab308'; // gold stripes
        ctx.fillRect(pX + 12, pY + pH - 46, 5, 30);
        ctx.fillStyle = '#3b82f6'; // blue stripes
        ctx.fillRect(pX + 24, pY + pH - 46, 5, 30);

        // C. Draw Arms
        ctx.fillStyle = settings.characterColor;
        if (s.player.isCleansing) {
          // Cleansing blast forward-pointing arm
          ctx.fillRect(pX + pW - 5, pY + pH - 40, 20, 8);
          ctx.strokeRect(pX + pW - 5, pY + pH - 40, 20, 8);
        } else if (s.player.isGrounded) {
          // Swaying running arms
          ctx.fillRect(pX - 4 + runCycle * 0.3, pY + pH - 38, 8, 18);
          ctx.strokeRect(pX - 4 + runCycle * 0.3, pY + pH - 38, 8, 18);
        } else {
          // Floating jump arms
          ctx.fillRect(pX - 6, pY + pH - 44, 8, 14);
          ctx.strokeRect(pX - 6, pY + pH - 44, 8, 14);
        }

        // D. Draw Iconic PHI TA KHON MASK
        const maskY = pY + 4;

        // 1. Streamers / Fabric ribbons flowing backwards (ริ้วผ้าผีตาโขน)
        ctx.fillStyle = '#ef4444'; // Red ribbon
        ctx.beginPath();
        ctx.moveTo(pX + 8, maskY + 12);
        ctx.bezierCurveTo(pX - 25, maskY + 16, pX - 10, maskY + 36, pX - 35, maskY + 28);
        ctx.lineTo(pX - 30, maskY + 36);
        ctx.bezierCurveTo(pX - 5, maskY + 44, pX - 15, maskY + 20, pX + 8, maskY + 24);
        ctx.fill();

        ctx.fillStyle = '#f59e0b'; // Gold ribbon
        ctx.beginPath();
        ctx.moveTo(pX + 12, maskY + 20);
        ctx.bezierCurveTo(pX - 20, maskY + 28, pX - 8, maskY + 44, pX - 30, maskY + 38);
        ctx.lineTo(pX - 25, maskY + 44);
        ctx.bezierCurveTo(pX - 2, maskY + 48, pX - 10, maskY + 28, pX + 12, maskY + 28);
        ctx.fill();

        // 2. High basket hat (กระติบเหนียวทรงกระบอกสูง)
        ctx.fillStyle = '#b45309'; // woven bamboo dark
        ctx.beginPath();
        ctx.moveTo(pX + 6, maskY + 10);
        ctx.lineTo(pX + pW - 6, maskY + 10);
        ctx.lineTo(pX + pW + 4, maskY - 32); // slanted tall peak
        ctx.lineTo(pX - 4, maskY - 32);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Basket weave textures
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1;
        for (let l = -16; l <= 16; l += 8) {
          ctx.beginPath();
          ctx.moveTo(pX + pW/2 + l, maskY + 10);
          ctx.lineTo(pX + pW/2 + l * 1.25, maskY - 32);
          ctx.stroke();
        }

        // 3. Face shield plate (Coconut spathe sheet, painted white/cream)
        ctx.fillStyle = '#fafaf9'; // stone/white color
        ctx.beginPath();
        ctx.ellipse(pX + pW/2, maskY + 24, pW/2 + 2, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Painted decorative swirl mask patterns (กนก / ลายไทย)
        ctx.fillStyle = '#ef4444'; // Red details
        ctx.beginPath();
        // left cheek swirl
        ctx.arc(pX + 12, maskY + 24, 4, 0, Math.PI * 2);
        // right cheek swirl
        ctx.arc(pX + pW - 12, maskY + 24, 4, 0, Math.PI * 2);
        ctx.fill();

        // Black outline eyes
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(pX + 14, maskY + 18, 3, 0, Math.PI * 2);
        ctx.arc(pX + pW - 14, maskY + 18, 3, 0, Math.PI * 2);
        ctx.fill();

        // 4. BIG Curved Carved Nose (จมูกงอนงาม)
        ctx.fillStyle = '#ef4444'; // Red nose
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pX + pW/2, maskY + 18);
        // curves forward pointing to the right (the direction of running!)
        ctx.quadraticCurveTo(pX + pW + 18, maskY + 12, pX + pW + 22, maskY + 6);
        ctx.quadraticCurveTo(pX + pW + 10, maskY + 26, pX + pW/2, maskY + 24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // White stripes on nose
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pX + pW/2 + 6, maskY + 19);
        ctx.quadraticCurveTo(pX + pW + 12, maskY + 15, pX + pW + 15, maskY + 11);
        ctx.stroke();

        ctx.restore();
      }

      // --- 7. Draw Cleansing Wave Effect Blast ---
      if (s.player.isCleansing) {
        ctx.save();
        const waveX = s.player.x + s.player.width - 10;
        const waveY = s.player.y - 20;
        const waveW = 180;
        const waveH = s.player.height + 40;

        // Draw multiple translucent rings of cleansing power
        const grad = ctx.createLinearGradient(waveX, 0, waveX + waveW, 0);
        grad.addColorStop(0, 'rgba(239, 68, 68, 0.45)');
        grad.addColorStop(0.5, 'rgba(245, 158, 11, 0.3)');
        grad.addColorStop(1, 'rgba(239, 68, 68, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(waveX, waveY + waveH/2);
        ctx.bezierCurveTo(waveX + waveW/2, waveY - 10, waveX + waveW, waveY + 20, waveX + waveW, waveY + waveH/2);
        ctx.bezierCurveTo(waveX + waveW, waveY + waveH - 20, waveX + waveW/2, waveY + waveH + 10, waveX, waveY + waveH/2);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      }

      // --- 8. Draw Programmatic Particles ---
      s.particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // --- 9. Stage Info Overlay text in Canvas (Atmospheric) ---
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.fillText(`LANDMARK: ${
        stage === 1 ? 'WAT PHON CHAI' : stage === 2 ? 'DAN SAI MARKET' : 'PHU RUEA CLIFFS'
      }`, 35, s.canvasHeight - 20);
    };

    // The main engine loop ticker running at 60fps
    const loop = (time: number) => {
      updateGame();
      renderGame();
      animFrameId = requestAnimationFrame(loop);
    };

    animFrameId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [settings]);

  // Restart Game Helper
  const handleRestart = () => {
    stateRef.current.gameOver = false;
    stateRef.current.victory = false;
    stateRef.current.health = 100;
    stateRef.current.score = 0;
    stateRef.current.distance = 0;
    stateRef.current.obstacles = [];
    stateRef.current.collectibles = [];
    stateRef.current.particles = [];

    setGameState({
      health: 100,
      score: 0,
      distance: 0,
      level: 1,
      cleansingCooldown: 0,
      isPaused: false,
      gameOver: false,
      victory: false,
    });

    GameAudio.playSFX('cleanse');
    GameAudio.setMusicEnabled(settings.musicEnabled);
  };

  return (
    <div className="relative w-full h-full flex flex-col justify-between overflow-hidden bg-[#07070a]" ref={containerRef}>
      {/* 1. TOP STATS HUD BOARD */}
      <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-start z-10 pointer-events-none select-none font-kanit">
        {/* Lives / Hearts */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 bg-black/60 px-3 py-1.5 rounded-full border border-red-500/30 backdrop-blur-sm shadow-md">
            <Heart className="w-5 h-5 text-red-500 fill-red-500 animate-pulse" />
            <div className="w-24 h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-red-600 to-red-400 transition-all duration-300"
                style={{ width: `${gameState.health}%` }}
              />
            </div>
            <span className="text-xs font-mono font-bold text-red-400 min-w-[28px] text-right">
              {gameState.health}
            </span>
          </div>

          {/* Cleansing Blast Indicator */}
          <div className="flex items-center gap-1 bg-black/50 px-2.5 py-1 rounded-full border border-amber-500/20 w-fit">
            <Zap className={`w-3.5 h-3.5 ${gameState.cleansingCooldown === 0 ? 'text-amber-400 animate-bounce' : 'text-slate-500'}`} />
            <span className="text-[10px] text-slate-300">
              พลังปัดเป่า: {gameState.cleansingCooldown === 0 ? 'พร้อมใช้งาน (X)' : `${gameState.cleansingCooldown}s`}
            </span>
          </div>
        </div>

        {/* Stage Landmarking Indicator */}
        <div className="hidden sm:flex flex-col items-center bg-black/60 px-4 py-1.5 rounded-full border border-slate-800 backdrop-blur-sm text-center">
          <span className="text-[10px] text-slate-400 uppercase tracking-widest font-mono">
            LANDMARK {gameState.level}/3
          </span>
          <span className="text-xs font-bold text-amber-400">
            {gameState.level === 1 ? 'วัดโพนชัย (Wat Phon Chai)' : 
             gameState.level === 2 ? 'ตลาดด่านซ้าย (Dan Sai Market)' : 
             'ยอดเขาภูเรือ (Phu Ruea Peaks)'}
          </span>
        </div>

        {/* Distance and Score */}
        <div className="flex flex-col gap-1.5 items-end">
          <div className="bg-black/60 px-3 py-1 rounded-full border border-yellow-500/30 backdrop-blur-sm shadow-md flex items-center gap-2">
            <Trophy className="w-4 h-4 text-yellow-400" />
            <span className="text-xs text-slate-300">คะแนน:</span>
            <span className="text-sm font-mono font-bold text-yellow-400">
              {gameState.score.toLocaleString()}
            </span>
          </div>

          <div className="bg-black/50 px-2.5 py-1 rounded-full border border-slate-700/50 backdrop-blur-sm">
            <span className="text-[11px] text-slate-300 font-mono">
              ระยะทาง: <strong className="text-emerald-400">{gameState.distance}</strong> / 3,000 ม.
            </span>
          </div>
        </div>
      </div>

      {/* 2. PROGRESS PROGRESS BAR BAR */}
      <div className="absolute top-24 left-1/2 -translate-x-1/2 w-3/4 max-w-md bg-slate-900/60 p-1.5 rounded-full border border-slate-800/80 backdrop-blur-sm z-10 select-none pointer-events-none">
        <div className="relative w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-red-500 via-amber-500 to-emerald-500 transition-all"
            style={{ width: `${(gameState.distance / 3000) * 100}%` }}
          />
        </div>
        <div className="flex justify-between text-[9px] font-mono text-slate-400 mt-1 px-1">
          <span>สตาร์ต</span>
          <span className={gameState.level >= 2 ? 'text-amber-400 font-bold' : ''}>วัดโพนชัย</span>
          <span className={gameState.level >= 3 ? 'text-emerald-400 font-bold' : ''}>ตลาดด่านซ้าย</span>
          <span>ยอดเขาภูเรือ</span>
        </div>
      </div>

      {/* 3. CORE HTML CANVAS ELEMENT */}
      <div className="flex-1 w-full flex items-center justify-center bg-[#050508] relative">
        <canvas
          ref={canvasRef}
          className="block border-b-4 border-slate-900 shadow-2xl transition-all"
        />

        {/* 4. ON-SCREEN MOBILE / TOUCH CONTROL VIRTUAL BUTTONS BUTTONS */}
        {settings.touchControlsEnabled && !gameState.gameOver && !gameState.victory && !gameState.isPaused && (
          <div className="absolute inset-0 w-full h-full pointer-events-none z-20 select-none flex justify-between items-end p-6">
            
            {/* Left Controls (Movement D-Pad) */}
            <div className="flex gap-3 pointer-events-auto">
              {/* Left Arrow Button */}
              <button
                onTouchStart={() => setVirtualKey('left', true)}
                onTouchEnd={() => setVirtualKey('left', false)}
                onMouseDown={() => setVirtualKey('left', true)}
                onMouseUp={() => setVirtualKey('left', false)}
                onMouseLeave={() => setVirtualKey('left', false)}
                className={`w-14 h-14 rounded-full flex items-center justify-center border-2 text-white font-bold select-none ${
                  touchState.left 
                    ? 'bg-red-500/60 border-red-400 scale-90' 
                    : 'bg-black/40 border-slate-500/40'
                } backdrop-blur-sm active:scale-90 transition-transform`}
              >
                ◀
              </button>

              {/* Right Arrow Button */}
              <button
                onTouchStart={() => setVirtualKey('right', true)}
                onTouchEnd={() => setVirtualKey('right', false)}
                onMouseDown={() => setVirtualKey('right', true)}
                onMouseUp={() => setVirtualKey('right', false)}
                onMouseLeave={() => setVirtualKey('right', false)}
                className={`w-14 h-14 rounded-full flex items-center justify-center border-2 text-white font-bold select-none ${
                  touchState.right 
                    ? 'bg-red-500/60 border-red-400 scale-90' 
                    : 'bg-black/40 border-slate-500/40'
                } backdrop-blur-sm active:scale-90 transition-transform`}
              >
                ▶
              </button>
            </div>

            {/* In-Game Mini Pause Button */}
            <button
              onClick={togglePause}
              className="pointer-events-auto w-12 h-12 mb-2 rounded-full bg-black/55 border border-slate-700 text-slate-300 flex items-center justify-center hover:bg-slate-800 active:scale-90 transition-all"
            >
              <Pause className="w-5 h-5" />
            </button>

            {/* Right Controls (Jump & Cleansing Blast) */}
            <div className="flex gap-3 pointer-events-auto">
              {/* Special Cleansing blast button */}
              <button
                onTouchStart={() => setVirtualKey('action', true)}
                onTouchEnd={() => setVirtualKey('action', false)}
                onMouseDown={() => setVirtualKey('action', true)}
                onMouseUp={() => setVirtualKey('action', false)}
                className={`w-14 h-14 rounded-full flex flex-col items-center justify-center border-2 text-xs font-bold font-kanit select-none ${
                  touchState.action 
                    ? 'bg-amber-500/60 border-amber-400 scale-90' 
                    : 'bg-black/40 border-slate-500/40'
                } backdrop-blur-sm active:scale-90 transition-transform`}
              >
                <Zap className="w-4 h-4 text-amber-400" />
                <span>ปัดเป่า</span>
              </button>

              {/* Jump button */}
              <button
                onTouchStart={() => setVirtualKey('jump', true)}
                onTouchEnd={() => setVirtualKey('jump', false)}
                onMouseDown={() => setVirtualKey('jump', true)}
                onMouseUp={() => setVirtualKey('jump', false)}
                className={`w-14 h-14 rounded-full flex flex-col items-center justify-center border-2 text-xs font-bold font-kanit select-none ${
                  touchState.jump 
                    ? 'bg-blue-500/60 border-blue-400 scale-90' 
                    : 'bg-black/40 border-slate-500/40'
                } backdrop-blur-sm active:scale-90 transition-transform`}
              >
                <span>▲ JUMP</span>
              </button>
            </div>
          </div>
        )}

        {/* 5. PAUSE MENU DIALOG MODAL */}
        {gameState.isPaused && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center z-30 backdrop-blur-sm font-kanit p-6">
            <div className="w-full max-w-sm bg-[#0e0e13] border-2 border-slate-800 rounded-2xl p-6 text-center shadow-[0_0_50px_rgba(0,0,0,0.8)] animate-fade-in">
              <h3 className="text-2xl font-bold text-slate-300 tracking-wider mb-2">เกมหยุดชั่วคราว</h3>
              <p className="text-xs text-slate-500 mb-6">คุณสามารถเปลี่ยนการตั้งค่า หรือกลับเข้าสู่การผจญภัยด่านซ้ายได้</p>

              <div className="space-y-3.5 mb-6">
                <button
                  onClick={togglePause}
                  className="w-full py-2.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold rounded-xl active:scale-95 transition-all shadow-md flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>เล่นต่อ (Resume Game)</span>
                </button>

                <button
                  onClick={handleRestart}
                  className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl active:scale-95 transition-all border border-slate-700 flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>เริ่มเกมใหม่ (Restart)</span>
                </button>

                <button
                  onClick={() => { GameAudio.playSFX('click'); onChangeScreen('TITLE'); }}
                  className="w-full py-2.5 bg-slate-950 hover:bg-red-950/30 text-red-400 font-semibold rounded-xl border border-red-950/40 transition-colors flex items-center justify-center gap-1"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>กลับหน้าหลัก (Main Menu)</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 6. GAME OVER BOARD SCREEN */}
        {gameState.gameOver && (
          <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-30 font-kanit p-4">
            <div className="w-full max-w-md bg-[#0e0202] border-2 border-red-900/60 rounded-2xl p-6 text-center shadow-[0_0_50px_rgba(220,38,38,0.2)] animate-scale-up">
              <span className="text-5xl block mb-2">🏮</span>
              <h3 className="text-3xl font-black text-red-500 tracking-wide mb-1">สปิริตหมดพลัง!</h3>
              <p className="text-xs text-slate-400 mb-5">คุณพ่ายแพ้ให้กับความปั่นป่วนของเหล่าวิญญาณเร่ร่อน</p>

              {/* Score Display Card */}
              <div className="bg-slate-950 p-4 rounded-xl border border-red-950/30 mb-6">
                <div className="grid grid-cols-2 gap-2 text-center divide-x divide-slate-800">
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">คะแนนที่ได้</div>
                    <div className="text-xl font-mono font-bold text-yellow-400">{gameState.score.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">ระยะทางผู้พิทักษ์</div>
                    <div className="text-xl font-mono font-bold text-red-400">{gameState.distance} ม.</div>
                  </div>
                </div>
              </div>

              {/* Leaderboard Submission */}
              <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 text-left mb-6">
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                  บันทึกชื่อของคุณลงตารางสถิติ:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={16}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="ใส่ชื่อผู้พิทักษ์..."
                    className="flex-1 px-3 py-1.5 bg-slate-950 text-white border border-slate-800 rounded-lg text-sm focus:outline-none focus:border-red-500/50"
                  />
                  <button
                    onClick={handleSubmitScore}
                    disabled={submittingScore || !playerName.trim()}
                    className="px-4 py-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
                  >
                    {submittingScore ? 'กำลังเซฟ...' : 'เซฟคะแนน'}
                  </button>
                </div>
              </div>

              {/* Action Rows */}
              <div className="flex gap-3 font-semibold">
                <button
                  onClick={() => onChangeScreen('TITLE')}
                  className="flex-1 py-2.5 bg-slate-950 hover:bg-slate-900 text-slate-400 rounded-xl border border-slate-800 text-xs transition-colors"
                >
                  กลับเมนูหลัก (Home)
                </button>
                <button
                  onClick={handleRestart}
                  className="flex-1 py-2.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white rounded-xl text-xs shadow-lg shadow-red-600/10 transition-all flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>ลองใหม่อีกครั้ง (Retry)</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 7. VICTORY WIN SCREEN BOARD */}
        {gameState.victory && (
          <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-30 font-kanit p-4">
            <div className="w-full max-w-md bg-[#020e06] border-2 border-emerald-900/60 rounded-2xl p-6 text-center shadow-[0_0_50px_rgba(16,185,129,0.25)] animate-scale-up">
              <span className="text-5xl block mb-2">🏆</span>
              <h3 className="text-3xl font-black text-emerald-400 tracking-wide mb-1">พิชิตเทศกาลด่านซ้าย!</h3>
              <p className="text-xs text-slate-300 mb-5">คุณวิ่งข้ามยอดเขาภูเรือ นำความสงบและอุดมสมบูรณ์กลับคืนสู่เลยสําเร็จ!</p>

              {/* Win Stats Card */}
              <div className="bg-slate-950 p-4 rounded-xl border border-emerald-950/30 mb-6">
                <div className="grid grid-cols-2 gap-2 text-center divide-x divide-slate-800">
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">คะแนนพิทักษ์สูงสุด</div>
                    <div className="text-2xl font-mono font-bold text-yellow-400">{(gameState.score + 1000).toLocaleString()}</div>
                    <div className="text-[9px] text-emerald-400 mt-0.5">+1,000 ชนะการเดินทาง</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">ระยะทางที่พิชิต</div>
                    <div className="text-2xl font-mono font-bold text-emerald-400">3,000 ม.</div>
                    <div className="text-[9px] text-emerald-400 mt-0.5">ผ่านครบ 3 Landmark!</div>
                  </div>
                </div>
              </div>

              {/* Leaderboard Submission */}
              <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 text-left mb-6">
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                  บันทึกชื่อของคุณลงตารางสถิติแชมเปี้ยน:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={16}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="ใส่ชื่อผู้พิทักษ์..."
                    className="flex-1 px-3 py-1.5 bg-slate-950 text-white border border-slate-800 rounded-lg text-sm focus:outline-none focus:border-emerald-500/50"
                  />
                  <button
                    onClick={() => {
                      // Add win bonus of 1000 before submit
                      stateRef.current.score += 1000;
                      handleSubmitScore();
                    }}
                    disabled={submittingScore || !playerName.trim()}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
                  >
                    {submittingScore ? 'กำลังเซฟ...' : 'เซฟคะแนน'}
                  </button>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 font-semibold">
                <button
                  onClick={() => onChangeScreen('TITLE')}
                  className="flex-1 py-2.5 bg-slate-950 hover:bg-slate-900 text-slate-400 rounded-xl border border-slate-800 text-xs transition-colors"
                >
                  กลับเมนูหลัก (Home)
                </button>
                <button
                  onClick={handleRestart}
                  className="flex-1 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs shadow-lg shadow-emerald-600/10 transition-all flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>เล่นใหม่อีกรอบ (Play Again)</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
