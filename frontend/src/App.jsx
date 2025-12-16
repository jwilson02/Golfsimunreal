
import React, { useState, useEffect, useRef, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sky, Stars, Environment, Text, Html, Stats } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import ScrapyardScene from './components/ScrapyardScene';
import Ball from './components/Ball';
import Scoreboard from './components/Scoreboard';
import MouseController from './components/MouseController';
import FaceGame from './components/FaceGame';
import Zombie from './components/Zombie';
import Rain from './components/Rain';
import Spider from './components/Spider';
import SandWorm from './components/SandWorm';
import Lightning from './components/Lightning';
import Werewolf from './components/Werewolf';

// Game Constants
const ROWS = 12; // Deeper grid like reference
const COLS = 7;  // Wider grid
const COLORS = ['red', 'blue', 'green', 'yellow', 'purple']; // Added purple

function App() {
  const [shotData, setShotData] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastShot, setLastShot] = useState(null);
  const [score, setScore] = useState(0);
  const [orbitEnabled, setOrbitEnabled] = useState(true);

  // Initialize Grid State: 2D Array [Col][Row]
  const [grid, setGrid] = useState(() => {
    const newGrid = [];
    let idCounter = 0;
    for (let c = 0; c < COLS; c++) {
      const col = [];
      for (let r = 0; r < ROWS; r++) {
        col.push({
          id: idCounter++,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          isDestroyed: false,
          type: 'car',
          gridPos: { c, r }
        });
      }
      newGrid.push(col);
    }
    return newGrid;
  });

  // Flatten grid for physics targets
  // only return non-destroyed cars with their World Position attached for specific collision check
  // Flatten grid for physics targets
  // only return non-destroyed cars with their World Position attached for specific collision check
  const targets = React.useMemo(() => {
    const list = [];
    const COL_WIDTH = 3.0; // Updated to match ScrapyardScene
    const ROW_HEIGHT = 4.0; // Updated to match ScrapyardScene
    const BASE_Z = -20;
    const X_OFFSET = -((COLS * COL_WIDTH) / 2) + (COL_WIDTH / 2);

    grid.forEach((col, c) => {
      col.forEach((car, r) => {
        if (!car.isDestroyed) {
          const x = X_OFFSET + (c * COL_WIDTH);
          const y = 0; // Ground level
          const z = BASE_Z - (r * ROW_HEIGHT); // Correct Z depth map
          list.push({ ...car, position: new THREE.Vector3(x, y, z) });
        }
      });
    });
    return list;
  }, [grid]);


  // --- MATCH-3 LOGIC ---
  const handleHitTarget = (startId) => {
    // Find the car in the grid
    let startCar = null;
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS; r++) {
        if (grid[c][r].id === startId) startCar = grid[c][r];
      }
    }
    if (!startCar || startCar.isDestroyed) return;

    const toDestroy = new Set();
    let powerupToSpawn = null;
    let spawnTargetId = null;

    // --- POWERUP ACTIVATION LOGIC ---
    if (startCar.type === 'tnt') {
      console.log('🧨 TNT ACTIVATED! (3x3)');
      const { c, r } = startCar.gridPos;
      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
          const target = grid[c + i]?.[r + j];
          if (target && !target.isDestroyed) {
            toDestroy.add(target.id);
          }
        }
      }
    }
    else if (startCar.type === 'oil') {
      console.log('🛢️ OIL ACTIVATED! (Cross Blast)');
      const { c, r } = startCar.gridPos;
      // Row
      grid[c].forEach(car => !car.isDestroyed && toDestroy.add(car.id));
      // Column (iterate all cols for this row 'r')
      grid.forEach(col => {
        const car = col[r];
        if (car && !car.isDestroyed) toDestroy.add(car.id);
      });
    }
    else if (startCar.type === 'plasma') {
      console.log('⚛️ PLASMA ACTIVATED! (Color Nuke)');
      const colorToNuke = COLORS[Math.floor(Math.random() * COLORS.length)];
      grid.forEach(col => col.forEach(car => {
        if (!car.isDestroyed && car.color === colorToNuke) {
          toDestroy.add(car.id);
        }
      }));
      toDestroy.add(startCar.id);
    }
    else if (startCar.type === 'nuke') {
      console.log('☢️ NUKE ACTIVATED! (Board Wipe)');
      grid.forEach(col => col.forEach(car => {
        if (!car.isDestroyed) toDestroy.add(car.id);
      }));
    }
    else {
      // --- NORMAL MATCH LOGIC ---
      const matches = new Set();
      const targetColor = startCar.color;

      const checkStack = [startCar];
      matches.add(startId);

      while (checkStack.length > 0) {
        const current = checkStack.pop();
        const { c, r } = current.gridPos;
        const neighbors = [
          grid[c - 1]?.[r], grid[c + 1]?.[r],
          grid[c]?.[r - 1], grid[c]?.[r + 1]
        ];
        neighbors.forEach(n => {
          if (n && !n.isDestroyed && n.color === targetColor && n.type === 'car' && !matches.has(n.id)) {
            matches.add(n.id);
            checkStack.push(n);
          }
        });
      }

      matches.forEach(id => toDestroy.add(id));
      const matchCount = matches.size;
      console.log(`💥 Matched ${matchCount} cars!`);

      // Spawning Rules (User Defined)
      // 2->TNT, 3->Oil, 4->Plasma, 5->Nuke
      if (matchCount >= 2) {
        spawnTargetId = startCar.id;
        if (matchCount >= 5) powerupToSpawn = 'nuke';
        else if (matchCount === 4) powerupToSpawn = 'plasma';
        else if (matchCount === 3) powerupToSpawn = 'oil';
        else powerupToSpawn = 'tnt'; // 2 matches

        console.log(`✨ Spawning ${powerupToSpawn.toUpperCase()}!`);
        toDestroy.delete(spawnTargetId); // Save for transmute
      }

      const points = matchCount * 100 * (matchCount >= 3 ? 2 : 1);
      setScore(s => s + points);
    }

    // Apply Destruction & Spawning
    setGrid(prevGrid => {
      return prevGrid.map(col => col.map(car => {
        if (car.id === spawnTargetId && powerupToSpawn) {
          return { ...car, type: powerupToSpawn, isDestroyed: false };
        }
        if (toDestroy.has(car.id)) {
          return { ...car, isDestroyed: true };
        }
        return car;
      }));
    });

    // TRIGGER REFILL
    setTimeout(() => {
      setGrid(prevGrid => {
        const refilledGrid = prevGrid.map(col => {
          const activeCars = col.filter(c => !c.isDestroyed);
          const destroyedCount = ROWS - activeCars.length;

          const newCars = [];
          for (let i = 0; i < destroyedCount; i++) {
            newCars.push({
              id: Math.random(),
              color: COLORS[Math.floor(Math.random() * COLORS.length)],
              isDestroyed: false,
              type: 'car',
              gridPos: { c: col[0].gridPos.c, r: 0 }
            });
          }
          const finalCol = [...activeCars, ...newCars];
          return finalCol.map((car, r) => ({
            ...car,
            gridPos: { ...car.gridPos, r }
          }));
        });
        return refilledGrid;
      });
    }, 1200);
  };


  const wsRef = useRef(null);

  useEffect(() => {
    const ws = new WebSocket('ws://localhost:8765');
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('✅ Connected to Simulator Bridge');
      setIsConnected(true);
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === 'shot') {
          console.log('🏌️‍♂️ New Shot Received:', message.data);
          setShotData(message.data);
          setLastShot(message.data);
        }
      } catch (e) {
        console.error('Failed to parse WebSocket message', e);
      }
    };

    ws.onclose = () => {
      console.log('❌ Disconnected from Bridge');
      setIsConnected(false);
    };

    ws.onerror = (err) => {
      console.error('WS Error', err);
    };

    return () => {
      ws.close();
    };
  }, []);

  const [aimOffset, setAimOffset] = useState(0); // Degrees

  // Keyboard Aiming
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'a' || e.key === 'A') {
        setAimOffset(prev => prev + 2); // Left (+HLA -> -Rad -> Left? Wait, check Ball.jsx)
        // Ball.jsx: hlaRad = degToRad(-combinedHLA). 
        // If aiming LEFT means -X. vx = sin(hlaRad). sin(-val) = -val.
        // So we need hlaRad to be negative. 
        // So -combinedHLA must be negative. combinedHLA must be POSITIVE.
        // So 'A' (Left) should INCREASE aimOffset.
      } else if (e.key === 'd' || e.key === 'D') {
        setAimOffset(prev => prev - 2); // Right
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleVirtualShot = (data) => {
    console.log('🖱️ Virtual Shot:', data);
    setShotData(data);
    setLastShot(data);
  };

  const handleWerewolfCrush = (targetId) => {
    console.log('🐺 Werewolf SMASH:', targetId);
    setGrid(prevGrid => {
      return prevGrid.map(col => col.map(car => {
        if (car.id === targetId) {
          return { ...car, isDestroyed: true };
        }
        return car;
      }));
    });
    // Trigger refill after delay (optional, keeps game flowing)
    setTimeout(() => {
      // Reuse refill logic? Or just leave it destroyed.
      // Let's reuse basic refill if we want auto-replenish,
      // but handleHitTarget has complex refill logic.
      // For now, let's just destroy it. The user has to clear matches to drop more.
    }, 1000);
  };

  const [bloodMoon, setBloodMoon] = useState(false);

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#111' }}>

      {/* UI Overlay */}
      <div style={{ position: 'absolute', top: 20, left: 20, zIndex: 10, color: 'white', fontFamily: 'monospace' }}>
        <h1 style={{ margin: 0, color: '#e74c3c' }}>SCRAPYARD MATCH-3</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: 10, height: 10,
            borderRadius: '50%',
            background: isConnected ? '#2ecc71' : '#e74c3c'
          }} />
          <span>{isConnected ? 'Simulator Connected' : 'Simulator Disconnected'}</span>
        </div>
        <div>Aim Offset: {aimOffset}° (A/D to Adjust)</div>
        <div style={{ fontSize: '0.8em', color: '#888' }}>Middle Mouse to Orbit</div>
      </div>

      {/* Score Overlay */}
      <div style={{ position: 'absolute', top: 20, right: 20, zIndex: 10, color: 'white', fontFamily: 'monospace', textAlign: 'right' }}>
        <h2 style={{ margin: 0, fontSize: '3rem', color: bloodMoon ? '#e74c3c' : '#f1c40f' }}>{score}</h2>
        <span>POINTS</span>
      </div>

      <Scoreboard lastShot={lastShot} />
      <FaceGame shotData={lastShot} />

      <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 20, 25], fov: 45 }}>
        <color attach="background" args={[bloodMoon ? '#2c0000' : '#050510']} /> {/* Darker base for Bloom */}
        <fog attach="fog" args={[bloodMoon ? '#3e0000' : '#050510', 20, 100]} />

        <Suspense fallback={<Html center>Loading...</Html>}>
          <GameLighting bloodMoon={bloodMoon} />
          <ScrapyardScene grid={grid} />
          <Zombie />
          <Spider />
          <SandWorm />
          <Lightning />
          <Werewolf grid={grid} onCrush={handleWerewolfCrush} setBloodMoon={setBloodMoon} />
          <Rain count={5000} />
          <Ball
            shotData={shotData}
            aimOffset={aimOffset} // Pass offset
            onShotComplete={() => setShotData(null)}
            targets={targets}
            onHitTarget={handleHitTarget}
          />
          <MouseController onShot={handleVirtualShot} />
        </Suspense>

        <Stats />
        <EffectComposer disableNormalPass>
          <Bloom luminanceThreshold={1} mipmapBlur intensity={1.5} radius={0.6} />
          <Vignette eskil={false} offset={0.1} darkness={1.1} />
        </EffectComposer>

        <PerformanceLogger wsRef={wsRef} />
        <OrbitControls
          makeDefault
          maxPolarAngle={Math.PI / 2 - 0.1}
          target={[0, 0, -30]}
          listenToKeyEvents={window}
          mouseButtons={{
            LEFT: null, // Disable Left Click Rotate (Used for Shooting)
            MIDDLE: THREE.MOUSE.ROTATE, // MMB to Rotate
            RIGHT: THREE.MOUSE.PAN
          }}
        />
      </Canvas>
    </div>
  );
}

function PerformanceLogger({ wsRef }) {
  const frameCount = useRef(0);
  const lastTime = useRef(performance.now());

  useFrame(() => {
    frameCount.current++;
    const now = performance.now();
    if (now - lastTime.current >= 1000) {
      const fps = Math.round((frameCount.current * 1000) / (now - lastTime.current));

      // Send to Bridge
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'perf', fps }));
      }

      frameCount.current = 0;
      lastTime.current = now;
    }
  });
  return null;
}

function GameLighting({ bloodMoon }) {
  const searchLightRef = useRef();

  // Animate Searchlight (Cyberpunk scanner)
  useFrame(({ clock }) => {
    if (searchLightRef.current && !bloodMoon) {
      const t = clock.elapsedTime;
      // Swing back and forth over the car grid
      searchLightRef.current.target.position.set(Math.sin(t * 0.5) * 30, 0, -50 + Math.cos(t * 0.3) * 20);
      searchLightRef.current.target.updateMatrixWorld();
    }
  });

  return (
    <>
      {/* Standard Ambient - Dim if Blood Moon to let the Moon shine */}
      <ambientLight intensity={bloodMoon ? 0.2 : 1.0} color={bloodMoon ? "#5a0000" : "#ffffff"} />

      {/* MAIN SUN / MOON LIGHT */}
      <directionalLight
        position={bloodMoon ? [0, 60, -100] : [-50, 50, 50]}
        intensity={bloodMoon ? 2 : 2.5}
        color={bloodMoon ? "#ff0000" : "#fff5d0"} // Red vs Warm Daylight
        castShadow
        shadow-mapSize={[2048, 2048]}
      />

      {/* DYNAMIC SEARCHLIGHT (Normal Mode Only) */}
      {!bloodMoon && (
        <spotLight
          ref={searchLightRef}
          position={[30, 40, 10]}
          intensity={5}
          distance={200}
          angle={0.4}
          penumbra={0.5}
          color="#00ffff" // Cyan Security Light
          castShadow
        />
      )}

      {/* BLOOD MOON OBJECT & GLOW */}
      {bloodMoon && (
        <group position={[0, 60, -100]}>
          <mesh>
            <sphereGeometry args={[15, 32, 32]} />
            <meshStandardMaterial
              color="#ff0000"
              emissive="#ff0000"
              emissiveIntensity={10}
              toneMapped={false}
            />
          </mesh>
          <pointLight intensity={5} distance={200} decay={2} color="#ff0000" />
        </group>
      )}

      <Stars radius={100} depth={50} count={5000} factor={4} saturation={1} fade speed={1} />
    </>
  )
}

export default App;
