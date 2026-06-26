import React, { useRef, useState, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Billboard, useTexture, OrthographicCamera, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { Heart, HeartOff } from 'lucide-react';

const groundTextureUrl = 'https://res.cloudinary.com/dbq6klhdt/image/upload/v1782440239/ground_c4vpe6.png';
const playerTextureUrl = 'https://res.cloudinary.com/dbq6klhdt/image/upload/v1782440242/player_mask_gjynzd.png';
const grass1Url = 'https://res.cloudinary.com/dbq6klhdt/image/upload/v1782440237/grass_1_s93erb.png';
const grass2Url = 'https://res.cloudinary.com/dbq6klhdt/image/upload/v1782440238/grass_2_jb8kyu.png';
const itemTextureUrl = 'https://res.cloudinary.com/dbq6klhdt/image/upload/v1782440240/item_v5yhit.png';
const enemyTextureUrl = 'https://res.cloudinary.com/dbq6klhdt/image/upload/v1782440236/enemy2_di96so.png';
const portalTextureUrl = 'https://res.cloudinary.com/dbq6klhdt/image/upload/v1782445075/%E0%B8%9B%E0%B8%A3%E0%B8%B0%E0%B8%95%E0%B8%B9%E0%B8%A7%E0%B8%B2%E0%B8%A3%E0%B9%8C%E0%B8%9B_fhvpit.png';
const bossTextureUrl = 'https://res.cloudinary.com/dbq6klhdt/image/upload/v1782440236/boss_vljlpc.png';

interface PlayerState {
  position: THREE.Vector3;
  action: 'IDLE' | 'WALK' | 'ATTACK' | 'DANCE' | 'DIE';
  frame: number;
  flipX: boolean;
}

const PLAYER_SPEED = 5;
const ANIMATION_SPEED = 10; // frames per second

function GrassPatches() {
  const tex1 = useTexture(grass1Url);
  const tex2 = useTexture(grass2Url);

  const patches = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 60; i++) {
      const type = Math.random() > 0.5 ? 1 : 2;
      const x = (Math.random() - 0.5) * 48; // -24 to 24
      const z = (Math.random() - 0.5) * 48;
      const scale = 1 + Math.random() * 0.8;
      arr.push({ id: i, x, z, type, scale });
    }
    return arr;
  }, []);

  return (
    <>
      {patches.map((patch) => (
        <Billboard
          key={patch.id}
          position={[patch.x, patch.scale / 2, patch.z]}
          follow={true}
          lockX={false}
          lockY={false}
          lockZ={false}
        >
          <mesh scale={[patch.scale, patch.scale, 1]}>
            <planeGeometry args={[1, 1]} />
            <meshStandardMaterial
              map={patch.type === 1 ? tex1 : tex2}
              transparent={true}
              side={THREE.DoubleSide}
              alphaTest={0.1}
            />
          </mesh>
        </Billboard>
      ))}
    </>
  );
}

function Ground() {
  const texture = useTexture(groundTextureUrl);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(20, 20); // Tiling

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <planeGeometry args={[50, 50]} />
      <meshStandardMaterial map={texture} />
    </mesh>
  );
}

function Player({ position, action, frame, flipX }: PlayerState) {
  const texture = useTexture(playerTextureUrl);
  
  // Clone texture to avoid mutating global texture state
  const clonedTexture = useMemo(() => {
    const t = texture.clone();
    t.needsUpdate = true;
    return t;
  }, [texture]);

  // Sprite sheet is 4x4
  // Rows: 0 = Idle, 1 = Walk, 2 = Attack, 3 = Die/Dance
  let row = 0;
  switch (action) {
    case 'IDLE': row = 0; break;
    case 'WALK': row = 1; break;
    case 'ATTACK': row = 2; break;
    case 'DANCE':
    case 'DIE': row = 3; break;
  }

  // Texture coords: U = frame / 4, V = (3 - row) / 4
  const u = frame / 4;
  const v = (3 - row) / 4;

  clonedTexture.repeat.set(1 / 4, 1 / 4);
  clonedTexture.offset.set(u, v);
  
  // Disable mipmaps and use nearest filter for pixel art look
  clonedTexture.magFilter = THREE.NearestFilter;
  clonedTexture.minFilter = THREE.NearestFilter;

  return (
    <Billboard position={position} follow={true} lockX={false} lockY={false} lockZ={false}>
      <mesh scale={flipX ? [-3, 3, 1] : [3, 3, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={clonedTexture} transparent={true} side={THREE.DoubleSide} alphaTest={0.1} />
      </mesh>
    </Billboard>
  );
}

function CameraController({ target }: { target: THREE.Vector3 }) {
  const { camera } = useThree();
  
  useFrame(() => {
    // Smoothly follow the target
    const targetCamPos = new THREE.Vector3(target.x, target.y + 5, target.z + 10);
    camera.position.lerp(targetCamPos, 0.1);
    camera.lookAt(target.x, target.y + 1.5, target.z);
  });

  return null;
}

function Item({ data, tex }: { data: { id: number, x: number, y: number, z: number, active: boolean }, tex: THREE.Texture }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (ref.current) {
      ref.current.position.set(data.x, data.y, data.z);
      ref.current.visible = data.active;
    }
  });
  return (
    <Billboard ref={ref as any}>
      <mesh scale={[1.5, 1.5, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={tex} transparent alphaTest={0.1} side={THREE.DoubleSide} />
      </mesh>
    </Billboard>
  );
}

function ItemManager({ playerPos, onCollect }: { playerPos: THREE.Vector3, onCollect: () => void }) {
  const texture = useTexture(itemTextureUrl);
  const tex = useMemo(() => {
    const t = texture.clone();
    t.needsUpdate = true;
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    return t;
  }, [texture]);

  const itemsRef = useRef<{ id: number, x: number, y: number, z: number, active: boolean }[]>([]);
  const lastSpawnRef = useRef(0);
  const idCounter = useRef(0);

  // Force re-render only when item array length changes to mount new Item components
  const [, setItemCount] = useState(0);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    if (time - lastSpawnRef.current > 4) { // spawn every 4 seconds
      lastSpawnRef.current = time;
      itemsRef.current.push({
        id: idCounter.current++,
        x: (Math.random() - 0.5) * 40,
        y: 10, // fall from sky
        z: (Math.random() - 0.5) * 40,
        active: true
      });
      setItemCount(itemsRef.current.length);
    }

    itemsRef.current.forEach(item => {
      if (item.active) {
        if (item.y > 0.75) item.y -= delta * 5;
        if (item.y < 0.75) item.y = 0.75;

        // Collision Check
        const dist = Math.hypot(playerPos.x - item.x, playerPos.z - item.z);
        if (dist < 1.5 && item.y < 2) {
          item.active = false;
          onCollect();
        }
      }
    });
  });

  return (
    <>
      {itemsRef.current.map(item => (
        <Item key={item.id} data={item} tex={tex} />
      ))}
    </>
  );
}

function Portal({ playerPos, active, onWarpStart, isWarping }: { playerPos: THREE.Vector3, active: boolean, onWarpStart: () => void, isWarping: boolean }) {
  const tex = useTexture(portalTextureUrl);
  const clonedTex = useMemo(() => {
    const t = tex.clone();
    t.needsUpdate = true;
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.repeat.set(1 / 5, 1);
    return t;
  }, [tex]);

  const pos = useMemo(() => new THREE.Vector3(0, 2, -10), []);

  useFrame(() => {
    if (!active) return;
    const dist = playerPos.distanceTo(pos);
    let frame = 0;
    if (dist < 2) frame = 4;
    else if (dist < 4) frame = 3;
    else if (dist < 6) frame = 2;
    else if (dist < 8) frame = 1;

    clonedTex.offset.set(frame / 5, 0);

    if (dist < 1.5 && !isWarping) {
      onWarpStart();
    }
  });

  if (!active) return null;

  return (
    <Billboard position={pos} follow={true}>
      <mesh scale={[5, 5, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={clonedTex} transparent blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </Billboard>
  );
}

interface EnemyData {
  id: number;
  position: THREE.Vector3;
  active: boolean;
  hp: number;
  action: 'IDLE' | 'WALK';
  frame: number;
  flipX: boolean;
  flash: 'red' | 'white' | null;
  knockbackDir?: THREE.Vector3;
  knockbackTime?: number;
  flashTimer?: number;
}

function Enemy({ data, tex }: { data: EnemyData, tex: THREE.Texture }) {
  const clonedTexture = useMemo(() => {
    const t = tex.clone();
    t.needsUpdate = true;
    return t;
  }, [tex]);

  const row = data.action === 'IDLE' ? 0 : 1;
  const u = data.frame / 4;
  const v = (1 - row) / 2;

  clonedTexture.repeat.set(1 / 4, 1 / 2);
  clonedTexture.offset.set(u, v);
  
  const color = data.flash === 'red' ? new THREE.Color('red') : data.flash === 'white' ? new THREE.Color('white') : new THREE.Color('white');
  const emissive = data.flash ? color : new THREE.Color(0x000000);

  return (
    <Billboard position={data.position} follow={true} lockX={false} lockY={false} lockZ={false}>
      <mesh scale={data.flipX ? [-3, 3, 1] : [3, 3, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial 
          map={clonedTexture} 
          transparent={true} 
          side={THREE.DoubleSide} 
          alphaTest={0.1} 
          color={color}
          emissive={emissive}
        />
      </mesh>
      {/* HP Bar */}
      <mesh position={[0, 1.8, 0]}>
        <planeGeometry args={[1, 0.1]} />
        <meshBasicMaterial color="red" />
      </mesh>
      <mesh position={[(data.hp / 3 - 1) / 2, 1.8, 0.01]}>
        <planeGeometry args={[data.hp / 3, 0.1]} />
        <meshBasicMaterial color="green" />
      </mesh>
    </Billboard>
  );
}

function EnemyManager({ playerPos, onDamagePlayer, playerAttacking, playerDir, wave, onWaveComplete }: { playerPos: THREE.Vector3, onDamagePlayer: () => void, playerAttacking: boolean, playerDir: THREE.Vector3, wave: number, onWaveComplete: () => void }) {
  const texture = useTexture(enemyTextureUrl);
  const tex = useMemo(() => {
    const t = texture.clone();
    t.needsUpdate = true;
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    return t;
  }, [texture]);

  const enemiesRef = useRef<EnemyData[]>([]);
  const lastSpawnRef = useRef(0);
  const idCounter = useRef(0);
  const [, setEnemyCount] = useState(0);

  const spawnedCountRef = useRef(0);
  const defeatedCountRef = useRef(0);

  // Determine wave size
  const maxSpawns = wave === 1 ? 5 : wave === 2 ? 10 : wave === 3 ? 15 : 0;

  useEffect(() => {
    spawnedCountRef.current = 0;
    defeatedCountRef.current = 0;
    enemiesRef.current = [];
    setEnemyCount(0);
  }, [wave]);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    if (time - lastSpawnRef.current > 2) { // spawn every 2 seconds
      lastSpawnRef.current = time;
      
      const activeEnemiesCount = enemiesRef.current.filter(e => e.active).length;
      if (activeEnemiesCount < 5 && spawnedCountRef.current < maxSpawns) {
        const remainingToSpawn = maxSpawns - spawnedCountRef.current;
        const spawnCount = Math.min(5 - activeEnemiesCount, Math.min(remainingToSpawn, Math.floor(Math.random() * 2) + 2)); // 2 to 3 enemies
        
        for (let i = 0; i < spawnCount; i++) {
          // Spawn scattered within map, avoiding edges (-20 to 20)
          const x = (Math.random() - 0.5) * 40;
          const z = (Math.random() - 0.5) * 40;

          enemiesRef.current.push({
            id: idCounter.current++,
            position: new THREE.Vector3(x, 1.5, z),
            active: true,
            hp: 3, // 3 hits
            action: 'WALK',
            frame: 0,
            flipX: false,
            flash: null
          });
          spawnedCountRef.current++;
        }
        setEnemyCount(enemiesRef.current.length);
      }
    }

    enemiesRef.current.forEach(enemy => {
      if (!enemy.active) return;

      const dirToPlayer = new THREE.Vector3().subVectors(playerPos, enemy.position);
      const distToPlayer = dirToPlayer.length();
      
      // Flash Timer
      if (enemy.flashTimer !== undefined && time < enemy.flashTimer) {
        // keep flash
        if (enemy.flash === 'white') {
           enemy.flash = Math.floor(time * 20) % 2 === 0 ? 'white' : null;
        }
      } else {
        enemy.flash = null;
      }

      // Knockback logic
      if (enemy.knockbackTime && time < enemy.knockbackTime && enemy.knockbackDir) {
         enemy.position.add(enemy.knockbackDir.clone().multiplyScalar(delta * 10));
      } else {
         // Walk towards player
         if (distToPlayer > 1.5) {
            dirToPlayer.y = 0;
            dirToPlayer.normalize();
            enemy.position.add(dirToPlayer.multiplyScalar(delta * 3));
            enemy.action = 'WALK';
            enemy.flipX = dirToPlayer.x > 0 ? true : false; // If default facing left, move right = true
         } else {
            enemy.action = 'IDLE';
            // Attack player
            if (time % 2 < 0.1 && !enemy.knockbackTime) {
              enemy.flash = 'red';
              enemy.flashTimer = time + 0.2;
              onDamagePlayer();
            }
         }
      }

      // Constrain enemy to ground
      enemy.position.x = Math.max(-24.5, Math.min(24.5, enemy.position.x));
      enemy.position.z = Math.max(-24.5, Math.min(24.5, enemy.position.z));

      // Player attacks enemy
      if (playerAttacking && distToPlayer < 3) {
         // Prevent multiple hits in same attack frame by checking flash
         if (enemy.flash !== 'white' && (!enemy.knockbackTime || time > enemy.knockbackTime + 0.5)) {
            enemy.hp -= 1;
            if (enemy.hp <= 0) {
              enemy.knockbackDir = playerDir.clone().normalize();
              enemy.knockbackTime = time + 0.5;
              enemy.flashTimer = time + 0.5;
              enemy.flash = 'white';
              setTimeout(() => { 
                enemy.active = false; 
                defeatedCountRef.current++;
                if (defeatedCountRef.current >= maxSpawns) {
                  onWaveComplete();
                }
              }, 500);
            } else {
              enemy.knockbackDir = playerDir.clone().normalize();
              enemy.knockbackTime = time + 0.2;
            }
         }
      }

      // Update frame
      if (time * ANIMATION_SPEED % 4 < 1) {
        enemy.frame = Math.floor(time * ANIMATION_SPEED) % 4;
      }
    });
  });

  return (
    <>
      {enemiesRef.current.map(enemy => (
        enemy.active && <Enemy key={enemy.id} data={enemy} tex={tex} />
      ))}
    </>
  );
}

interface Projectile {
  id: number;
  position: THREE.Vector3;
  targetPos: THREE.Vector3;
  active: boolean;
  phase: 'UP' | 'FALL';
  timer: number;
}

function BossManager({ playerPos, onDamagePlayer, playerAttacking, playerDir, wave, onBossDefeated }: { playerPos: THREE.Vector3, onDamagePlayer: () => void, playerAttacking: boolean, playerDir: THREE.Vector3, wave: number, onBossDefeated: () => void }) {
  const texture = useTexture(bossTextureUrl);
  const tex = useMemo(() => {
    const t = texture.clone();
    t.needsUpdate = true;
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.repeat.set(1 / 2, 1 / 2);
    return t;
  }, [texture]);

  const [bossActive, setBossActive] = useState(false);
  const bossRef = useRef({
    position: new THREE.Vector3(0, 10, -20),
    hp: 20,
    maxHp: 20,
    frame: 0,
    row: 0,
    flipX: false,
    flash: null as 'white' | null,
    flashTimer: 0,
    attackTimer: 0,
    moveTarget: new THREE.Vector3(0, 4, -10),
    knockbackTime: 0
  });

  const projRef = useRef<Projectile[]>([]);
  const projIdRef = useRef(0);
  const [, forceRender] = useState(0);

  useEffect(() => {
    if (wave === 4) {
      setBossActive(true);
      bossRef.current.hp = 20;
      bossRef.current.position.set(0, 15, -20);
      bossRef.current.moveTarget.set(0, 3, -10);
    }
  }, [wave]);

  useFrame((state, delta) => {
    if (!bossActive) return;
    const time = state.clock.elapsedTime;
    const boss = bossRef.current;

    if (boss.hp <= 0) return;

    // Movement
    if (!boss.knockbackTime || time > boss.knockbackTime) {
       const distToTarget = boss.position.distanceTo(boss.moveTarget);
       if (distToTarget < 1) {
         // Pick new target
         boss.moveTarget.set(
           playerPos.x + (Math.random() - 0.5) * 20,
           Math.random() * 3 + 2, // Hover between y=2 and y=5
           playerPos.z + (Math.random() - 0.5) * 20
         );
       } else {
         const dir = new THREE.Vector3().subVectors(boss.moveTarget, boss.position).normalize();
         boss.position.add(dir.multiplyScalar(delta * 4)); // speed 4
         boss.flipX = dir.x > 0; // Look at move dir
       }
    } else {
       // Knockback slightly
       boss.position.add(playerDir.clone().normalize().multiplyScalar(delta * 2));
    }

    // Flash
    if (boss.flashTimer && time < boss.flashTimer) {
       boss.flash = Math.floor(time * 20) % 2 === 0 ? 'white' : null;
    } else {
       boss.flash = null;
    }

    // Animation frames (2 frames, 2 rows)
    boss.frame = Math.floor(time * 5) % 2; // animate every 0.2s
    
    // Attack (Shoots projectiles)
    if (time - boss.attackTimer > 3) {
       boss.attackTimer = time;
       boss.row = 1; // Attack row
       // Spawn projectiles
       for (let i=0; i<5; i++) {
         projRef.current.push({
           id: projIdRef.current++,
           position: boss.position.clone(),
           targetPos: new THREE.Vector3(playerPos.x + (Math.random()-0.5)*10, 0.5, playerPos.z + (Math.random()-0.5)*10),
           active: true,
           phase: 'UP',
           timer: time
         });
       }
    } else if (time - boss.attackTimer > 0.5) {
       boss.row = 0; // Fly row
    }

    // Player attacks Boss
    const distToPlayer = boss.position.distanceTo(playerPos);
    if (playerAttacking && distToPlayer < 4) { // Boss is big, larger hitbox
      if (boss.flash !== 'white' && (!boss.knockbackTime || time > boss.knockbackTime + 0.5)) {
        boss.hp -= 1;
        boss.knockbackTime = time + 0.2;
        boss.flashTimer = time + 0.5;
        boss.flash = 'white';
        if (boss.hp <= 0) {
          setTimeout(() => {
             setBossActive(false);
             onBossDefeated();
          }, 1000); // 1s death animation/delay
        }
      }
    }

    // Update projectiles
    projRef.current.forEach(proj => {
      if (!proj.active) return;
      if (proj.phase === 'UP') {
        proj.position.y += delta * 20; // shoot up fast
        if (time - proj.timer > 1) {
           proj.phase = 'FALL';
           proj.position.copy(proj.targetPos);
           proj.position.y = 20; // fall from sky
        }
      } else if (proj.phase === 'FALL') {
        proj.position.y -= delta * 15; // fall speed
        if (proj.position.y <= 0.5) {
           proj.active = false;
           // Check damage to player
           if (proj.position.distanceTo(playerPos) < 2) {
             onDamagePlayer();
           }
        }
      }
    });

    forceRender(time);
  });

  if (!bossActive) return null;

  const bTex = tex.clone();
  bTex.offset.set(bossRef.current.frame / 2, (1 - bossRef.current.row) / 2);
  const color = bossRef.current.flash === 'white' ? new THREE.Color('white') : new THREE.Color('white');
  const emissive = bossRef.current.flash === 'white' ? color : new THREE.Color(0x000000);

  return (
    <>
      <Billboard position={bossRef.current.position} follow={true}>
        <mesh scale={bossRef.current.flipX ? [-6, 6, 1] : [6, 6, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial map={bTex} transparent side={THREE.DoubleSide} alphaTest={0.1} color={color} emissive={emissive} />
        </mesh>
        {/* Boss HP */}
        <mesh position={[0, 3.5, 0]}>
          <planeGeometry args={[3, 0.2]} />
          <meshBasicMaterial color="red" />
        </mesh>
        <mesh position={[(bossRef.current.hp / bossRef.current.maxHp * 3 - 3) / 2, 3.5, 0.01]}>
          <planeGeometry args={[bossRef.current.hp / bossRef.current.maxHp * 3, 0.2]} />
          <meshBasicMaterial color="green" />
        </mesh>
      </Billboard>
      
      {/* Projectiles */}
      {projRef.current.map(proj => proj.active && (
        <mesh key={proj.id} position={proj.position}>
          <sphereGeometry args={[0.3, 16, 16]} />
          <meshStandardMaterial color="purple" emissive="purple" emissiveIntensity={2} />
          {proj.phase === 'FALL' && (
            <mesh position={[0, -0.4, 0]}>
              <boxGeometry args={[0.5, 20, 0.5]} />
              <meshBasicMaterial color="red" transparent opacity={0.2} />
            </mesh>
          )}
        </mesh>
      ))}
    </>
  );
}

function GameScene({ health, setHealth, gameOver, setGameOver, wave, onWaveComplete, portalActive, isWarping, onWarpStart }: { health: number, setHealth: React.Dispatch<React.SetStateAction<number>>, gameOver: boolean, setGameOver: (b: boolean) => void, wave: number, onWaveComplete: () => void, portalActive: boolean, isWarping: boolean, onWarpStart: () => void }) {
  const [playerState, setPlayerState] = useState<PlayerState>({
    position: new THREE.Vector3(0, 1.5, 0), // Y is 1.5 so feet are on ground
    action: 'IDLE',
    frame: 0,
    flipX: false,
  });

  const keysRef = useRef<{ [key: string]: boolean }>({});
  const lastActionTimeRef = useRef(0);
  const actionLockRef = useRef(false); // To lock animations like ATTACK or DANCE
  const damageCooldownRef = useRef(0);
  const playerDirRef = useRef(new THREE.Vector3(1, 0, 0));

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.code;
      keysRef.current[key] = true;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) {
        e.preventDefault();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  useFrame((state, delta) => {
    const time = state.clock.getElapsedTime();
    const keys = keysRef.current;
    
    // Death sequence
    if (health <= 0) {
      let frame = playerState.frame;
      if (time - lastActionTimeRef.current > 1 / ANIMATION_SPEED) {
        if (frame < 3) frame++; // play death animation once
        lastActionTimeRef.current = time;
      }
      if (frame === 3 && !gameOver) {
        setGameOver(true);
      }
      if (playerState.action !== 'DIE' || playerState.frame !== frame) {
         setPlayerState({ ...playerState, action: 'DIE', frame });
      }
      return;
    }

    if (gameOver) return;

    let newAction: PlayerState['action'] = 'IDLE';
    const moveDir = new THREE.Vector3(0, 0, 0);

    // Simulate taking damage
    const now = performance.now() / 1000;
    if (keys['KeyH'] && now - damageCooldownRef.current > 1) {
      damageCooldownRef.current = now;
      setHealth(Math.max(0, health - 1));
    }

    // If locked into an animation, don't change state except frame
    if (!actionLockRef.current) {
      if (keys['KeyP']) {
        newAction = 'ATTACK';
        actionLockRef.current = true;
        setTimeout(() => { actionLockRef.current = false; }, 400); // 4 frames at 10fps
      } else if (keys['KeyO']) {
        newAction = 'DANCE';
        actionLockRef.current = true;
        setTimeout(() => { actionLockRef.current = false; }, 400);
      } else {
        if (keys['KeyW'] || keys['ArrowUp']) moveDir.z -= 1;
        if (keys['KeyS'] || keys['ArrowDown']) moveDir.z += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) moveDir.x -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) moveDir.x += 1;

        if (moveDir.lengthSq() > 0) {
          newAction = 'WALK';
          moveDir.normalize();
          playerDirRef.current.copy(moveDir);
        }
      }
    } else {
      newAction = playerState.action; // keep current locked action
    }

    // Update position
    const newPos = playerState.position.clone();
    if (newAction === 'WALK' && !actionLockRef.current) {
      const speed = keys['KeyQ'] ? PLAYER_SPEED * 1.75 : PLAYER_SPEED;
      newPos.add(moveDir.multiplyScalar(speed * delta));
      // Constrain to ground
      if (newPos.x > 24.5) newPos.x = 24.5;
      if (newPos.x < -24.5) newPos.x = -24.5;
      if (newPos.z > 24.5) newPos.z = 24.5;
      if (newPos.z < -24.5) newPos.z = -24.5;
    }

    // Determine flip
    let flipX = playerState.flipX;
    if (moveDir.x > 0) flipX = false;
    else if (moveDir.x < 0) flipX = true;

    // Update frame
    let frame = playerState.frame;
    if (time - lastActionTimeRef.current > 1 / ANIMATION_SPEED) {
      frame = (frame + 1) % 4;
      lastActionTimeRef.current = time;
    }
    
    if (newAction !== playerState.action && !actionLockRef.current) {
        frame = 0; // reset frame when action changes
    }

    setPlayerState({
      position: newPos,
      action: newAction,
      frame: frame,
      flipX: flipX,
    });
  });

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 20, 10]} intensity={1.5} castShadow />
      <Ground />
      <GrassPatches />
      <ItemManager 
        playerPos={playerState.position} 
        onCollect={() => {
           setHealth(health => Math.min(5, health + 1));
        }} 
      />
      <EnemyManager 
        playerPos={playerState.position}
        onDamagePlayer={() => {
           const now = performance.now() / 1000;
           if (now - damageCooldownRef.current > 1) {
             damageCooldownRef.current = now;
             setHealth(h => Math.max(0, h - 1));
           }
        }}
        playerAttacking={playerState.action === 'ATTACK'}
        playerDir={playerDirRef.current}
        wave={wave}
        onWaveComplete={onWaveComplete}
      />
      <BossManager 
        playerPos={playerState.position}
        onDamagePlayer={() => {
           const now = performance.now() / 1000;
           if (now - damageCooldownRef.current > 1) {
             damageCooldownRef.current = now;
             setHealth(h => Math.max(0, h - 1));
           }
        }}
        playerAttacking={playerState.action === 'ATTACK'}
        playerDir={playerDirRef.current}
        wave={wave}
        onBossDefeated={onWaveComplete}
      />
      <Portal 
        playerPos={playerState.position} 
        active={portalActive} 
        isWarping={isWarping} 
        onWarpStart={onWarpStart} 
      />
      <Player {...playerState} />
      <CameraController target={playerState.position} />
    </>
  );
}

export default function GameCanvas3D({ onBack }: { onBack: () => void }) {
  const [health, setHealth] = useState(5);
  const [gameOver, setGameOver] = useState(false);
  const [wave, setWave] = useState(1);
  const [waveNotice, setWaveNotice] = useState(true);
  const [portalActive, setPortalActive] = useState(false);
  const [isWarping, setIsWarping] = useState(false);
  const [gameWon, setGameWon] = useState(false);

  useEffect(() => {
    if (waveNotice) {
      const timer = setTimeout(() => setWaveNotice(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [waveNotice]);

  const handleWaveComplete = () => {
    if (wave < 4) {
      setWave(w => w + 1);
      setWaveNotice(true);
    } else {
      setPortalActive(true);
    }
  };

  const handleWarpStart = () => {
    setIsWarping(true);
  };

  return (
    <div className="w-full h-full relative">
      <Canvas shadows>
        <React.Suspense fallback={null}>
          <GameScene 
            health={health} 
            setHealth={setHealth} 
            gameOver={gameOver} 
            setGameOver={setGameOver} 
            wave={wave}
            onWaveComplete={handleWaveComplete}
            portalActive={portalActive}
            isWarping={isWarping}
            onWarpStart={handleWarpStart}
          />
        </React.Suspense>
      </Canvas>
      
      {/* UI Overlay */}
      <div className="absolute top-4 left-4 z-10">
        <button 
          onClick={onBack}
          className="px-4 py-2 bg-black/60 text-white font-kanit rounded-lg border border-slate-700 hover:bg-red-600/80 transition-colors backdrop-blur-sm shadow-md"
        >
          กลับเมนูหลัก (Back)
        </button>
      </div>

      <div className="absolute top-4 right-4 z-10 flex gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="bg-black/50 p-2 rounded-full backdrop-blur-sm">
            {i < health ? (
              <Heart className="w-8 h-8 text-red-500 fill-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.8)]" />
            ) : (
              <HeartOff className="w-8 h-8 text-slate-600" />
            )}
          </div>
        ))}
      </div>

      <div className="absolute bottom-4 left-4 text-white font-kanit drop-shadow-md bg-black/50 p-4 rounded-lg backdrop-blur-sm pointer-events-none">
        <h3 className="text-yellow-400 font-bold mb-2">วิธีบังคับ (Controls)</h3>
        <ul className="text-sm space-y-1">
          <li><kbd className="bg-slate-800 px-1 rounded">W A S D</kbd> / ลูกศร: เดิน</li>
          <li><kbd className="bg-slate-800 px-1 rounded">Q</kbd>: วิ่งเร็ว (Sprint)</li>
          <li><kbd className="bg-slate-800 px-1 rounded">P</kbd>: โจมตี (Attack)</li>
          <li><kbd className="bg-slate-800 px-1 rounded">O</kbd>: เต้น (Skill/Dance)</li>
        </ul>
      </div>

      {/* Wave Notification */}
      {waveNotice && !gameOver && !gameWon && (
        <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none">
          <h2 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-yellow-300 to-yellow-600 animate-pulse font-kanit uppercase drop-shadow-[0_0_20px_rgba(234,179,8,0.5)]">
            {wave === 4 ? "Boss Wave" : `Wave ${wave}`}
          </h2>
        </div>
      )}

      {/* Portal Active Notice */}
      {portalActive && !isWarping && !gameWon && !gameOver && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-40 text-center pointer-events-none animate-bounce">
          <p className="text-purple-300 font-bold font-kanit text-2xl drop-shadow-[0_0_15px_rgba(168,85,247,0.8)]">
            ประตูวาร์ปปรากฏขึ้นแล้ว! (Portal Opened!)
          </p>
        </div>
      )}

      {/* Warp Fade Out Overlay */}
      <div 
        className={`absolute inset-0 z-50 bg-black transition-opacity ease-in-out pointer-events-none flex items-center justify-center ${isWarping ? 'opacity-100 duration-[4000ms]' : 'opacity-0 duration-0'}`}
        onTransitionEnd={() => {
          if (isWarping) setGameWon(true);
        }}
      >
        {gameWon && (
          <div className="text-center font-kanit">
            <h2 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-purple-400 to-blue-500 mb-8 uppercase drop-shadow-[0_0_30px_rgba(168,85,247,0.8)]">
              Stage Cleared!
            </h2>
            <button
              onClick={onBack}
              className="px-8 py-4 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-bold transition-all text-xl pointer-events-auto shadow-[0_0_20px_rgba(168,85,247,0.5)]"
            >
              กลับเมนูหลัก (Return to Menu)
            </button>
          </div>
        )}
      </div>

      {/* Game Over Screen */}
      {gameOver && !isWarping && !gameWon && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm font-kanit">
          <div className="bg-slate-900 p-8 rounded-2xl border border-red-500/50 shadow-[0_0_50px_rgba(239,68,68,0.3)] flex flex-col items-center">
            <h2 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-red-400 to-red-700 mb-4 uppercase">
              Game Over
            </h2>
            <p className="text-slate-400 mb-8 text-lg">ผู้พิทักษ์ได้พ่ายแพ้แล้ว...</p>
            <div className="flex gap-4">
              <button
                onClick={() => {
                  setHealth(5);
                  setGameOver(false);
                  setWave(1);
                  setWaveNotice(true);
                  setPortalActive(false);
                }}
                className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white rounded-xl font-bold transition-all"
              >
                เล่นอีกครั้ง (Retry)
              </button>
              <button
                onClick={onBack}
                className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold transition-all border border-slate-600"
              >
                กลับเมนูหลัก (Menu)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
