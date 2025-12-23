import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { GameState, Direction, GhostState } from './types';
import { TILE_SIZE, MAZE_LAYOUT, MAZE_WIDTH, MAZE_HEIGHT, COLORS, GHOST_START_POS, FRUIT_SPAWN_POS, FRUIT_DATA } from './constants';
import MobileControls from './components/MobileControls';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Calculate total pellets for win condition
  const totalPellets = useMemo(() => {
    return MAZE_LAYOUT.flat().filter(cell => cell === 0 || cell === 3).length;
  }, []);
  
  const pacmanRef = useRef({
    pos: { x: 9 * TILE_SIZE, y: 15 * TILE_SIZE },
    dir: Direction.NONE,
    nextDir: Direction.NONE,
    frame: 0
  });
  
  const ghostsRef = useRef(GHOST_START_POS.map((start, i) => ({
    id: ['Blinky', 'Pinky', 'Inky', 'Clyde'][i],
    pos: { x: start.x * TILE_SIZE, y: start.y * TILE_SIZE },
    dir: Direction.LEFT,
    color: [COLORS.BLINKY, COLORS.PINKY, COLORS.INKY, COLORS.CLYDE][i],
    state: GhostState.SCATTER,
    timer: 0
  })));

  const fruitRef = useRef({
    active: false,
    typeIndex: 0,
    timer: 0
  });

  const pelletsEatenRef = useRef(0);
  const mazeRef = useRef(MAZE_LAYOUT.map(row => [...row]));
  const frightenedTimerRef = useRef(0);
  const globalFrameRef = useRef(0);

  const triggerVibration = (pattern: number | number[]) => {
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch (e) {}
    }
  };

  const resetPositions = useCallback(() => {
    pacmanRef.current = {
      pos: { x: 9 * TILE_SIZE, y: 15 * TILE_SIZE },
      dir: Direction.NONE,
      nextDir: Direction.NONE,
      frame: 0
    };
    ghostsRef.current = GHOST_START_POS.map((start, i) => ({
      id: ['Blinky', 'Pinky', 'Inky', 'Clyde'][i],
      pos: { x: start.x * TILE_SIZE, y: start.y * TILE_SIZE },
      dir: Direction.LEFT,
      color: [COLORS.BLINKY, COLORS.PINKY, COLORS.INKY, COLORS.CLYDE][i],
      state: GhostState.SCATTER,
      timer: 0
    }));
    fruitRef.current.active = false;
  }, []);

  const spawnFruit = () => {
    fruitRef.current = {
      active: true,
      typeIndex: Math.min(Math.floor(score / 2000), FRUIT_DATA.length - 1),
      timer: 600
    };
  };

  const startGame = () => {
    setScore(0);
    setLives(3);
    pelletsEatenRef.current = 0;
    mazeRef.current = MAZE_LAYOUT.map(row => [...row]);
    resetPositions();
    setGameState(GameState.PLAYING);
    triggerVibration(50);
  };

  const togglePause = useCallback(() => {
    setGameState(prev => {
      if (prev === GameState.PLAYING) return GameState.PAUSED;
      if (prev === GameState.PAUSED) return GameState.PLAYING;
      return prev;
    });
  }, []);

  const checkCollision = (pos: { x: number, y: number }, dir: Direction, isGhost: boolean = false) => {
    let nextX = pos.x;
    let nextY = pos.y;
    const speed = isGhost ? 1.5 : 2;

    if (dir === Direction.UP) nextY -= speed;
    if (dir === Direction.DOWN) nextY += speed;
    if (dir === Direction.LEFT) nextX -= speed;
    if (dir === Direction.RIGHT) nextX += speed;

    const gX1 = Math.floor(nextX / TILE_SIZE);
    const gY1 = Math.floor(nextY / TILE_SIZE);
    const gX2 = Math.floor((nextX + TILE_SIZE - 1) / TILE_SIZE);
    const gY2 = Math.floor((nextY + TILE_SIZE - 1) / TILE_SIZE);

    if (gX1 < 0 || gX2 >= MAZE_WIDTH) return false;
    if (gY1 < 0 || gY2 >= MAZE_HEIGHT) return true;

    const cells = [
      mazeRef.current[gY1][gX1],
      mazeRef.current[gY1][gX2],
      mazeRef.current[gY2][gX1],
      mazeRef.current[gY2][gX2]
    ];

    // Pacman treats 1 (Wall), 4 (Door), 5 (House) as walls
    if (!isGhost) {
      return cells.some(cell => cell === 1 || cell === 4 || cell === 5);
    }
    // Ghosts only treat 1 (Wall) as walls. Door (4) is passable.
    return cells.some(cell => cell === 1);
  };

  useEffect(() => {
    if (gameState !== GameState.PLAYING) return;

    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    let animationFrame: number;

    const loop = () => {
      globalFrameRef.current++;
      const pac = pacmanRef.current;
      
      // PACMAN MOVEMENT
      if (pac.nextDir !== Direction.NONE && !checkCollision(pac.pos, pac.nextDir)) {
        if (pac.nextDir === Direction.UP || pac.nextDir === Direction.DOWN) {
           if (pac.pos.x % TILE_SIZE === 0) pac.dir = pac.nextDir;
        } else {
           if (pac.pos.y % TILE_SIZE === 0) pac.dir = pac.nextDir;
        }
      }

      if (!checkCollision(pac.pos, pac.dir)) {
        if (pac.dir === Direction.UP) pac.pos.y -= 2;
        if (pac.dir === Direction.DOWN) pac.pos.y += 2;
        if (pac.dir === Direction.LEFT) pac.pos.x -= 2;
        if (pac.dir === Direction.RIGHT) pac.pos.x += 2;
      }

      // Tunnel wrapping
      if (pac.pos.x < -TILE_SIZE) pac.pos.x = (MAZE_WIDTH - 1) * TILE_SIZE;
      if (pac.pos.x > (MAZE_WIDTH - 1) * TILE_SIZE) pac.pos.x = 0;

      // GRID INTERACTIONS
      const gX = Math.floor((pac.pos.x + TILE_SIZE/2) / TILE_SIZE);
      const gY = Math.floor((pac.pos.y + TILE_SIZE/2) / TILE_SIZE);
      
      if (mazeRef.current[gY] && mazeRef.current[gY][gX] === 0) {
        mazeRef.current[gY][gX] = 2;
        setScore(s => s + 10);
        pelletsEatenRef.current++;
        if (pelletsEatenRef.current === 70 || pelletsEatenRef.current === 170) spawnFruit();
        if (pelletsEatenRef.current >= totalPellets) {
          setGameState(GameState.LEVEL_COMPLETE);
          triggerVibration([100, 50, 100, 50, 200]);
        }
      } else if (mazeRef.current[gY] && mazeRef.current[gY][gX] === 3) {
        mazeRef.current[gY][gX] = 2;
        setScore(s => s + 50);
        frightenedTimerRef.current = 400;
        triggerVibration([50, 30, 50]);
        ghostsRef.current.forEach(g => {
          if (g.state !== GhostState.EATEN) {
             g.state = GhostState.FRIGHTENED;
             // Reverse direction
             if (g.dir === Direction.UP) g.dir = Direction.DOWN;
             else if (g.dir === Direction.DOWN) g.dir = Direction.UP;
             else if (g.dir === Direction.LEFT) g.dir = Direction.RIGHT;
             else if (g.dir === Direction.RIGHT) g.dir = Direction.LEFT;
          }
        });
      }

      // FRUIT LOGIC
      if (fruitRef.current.active) {
        const fX = FRUIT_SPAWN_POS.x * TILE_SIZE;
        const fY = FRUIT_SPAWN_POS.y * TILE_SIZE;
        const distToFruit = Math.hypot(pac.pos.x - fX, pac.pos.y - fY);
        if (distToFruit < TILE_SIZE * 0.8) {
          const fruit = FRUIT_DATA[fruitRef.current.typeIndex];
          setScore(s => s + fruit.points);
          fruitRef.current.active = false;
          triggerVibration(100);
        }
        fruitRef.current.timer--;
        if (fruitRef.current.timer <= 0) fruitRef.current.active = false;
      }

      if (frightenedTimerRef.current > 0) {
        frightenedTimerRef.current--;
        if (frightenedTimerRef.current === 0) {
           ghostsRef.current.forEach(g => {
             if (g.state === GhostState.FRIGHTENED) g.state = GhostState.CHASE;
           });
        }
      }

      // GHOST LOGIC
      ghostsRef.current.forEach(ghost => {
        const speed = ghost.state === GhostState.FRIGHTENED ? 1 : 1.5;
        
        // Basic AI decision at tiles
        if (ghost.pos.x % TILE_SIZE === 0 && ghost.pos.y % TILE_SIZE === 0) {
          const dirs = [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT];
          let valid = dirs.filter(d => {
            // Prevent 180 degree turns unless forced
            if (ghost.dir === Direction.UP && d === Direction.DOWN) return false;
            if (ghost.dir === Direction.DOWN && d === Direction.UP) return false;
            if (ghost.dir === Direction.LEFT && d === Direction.RIGHT) return false;
            if (ghost.dir === Direction.RIGHT && d === Direction.LEFT) return false;
            return !checkCollision(ghost.pos, d, true);
          });

          if (valid.length === 0) { // Corner case: force turn
             valid = dirs.filter(d => !checkCollision(ghost.pos, d, true));
          }

          if (valid.length > 0) {
            if (ghost.id === 'Blinky' && ghost.state === GhostState.CHASE) {
              // Target Pacman
              valid.sort((a, b) => {
                const nextPosA = { x: ghost.pos.x, y: ghost.pos.y };
                const nextPosB = { x: ghost.pos.x, y: ghost.pos.y };
                if (a === Direction.UP) nextPosA.y -= TILE_SIZE;
                if (a === Direction.DOWN) nextPosA.y += TILE_SIZE;
                if (b === Direction.UP) nextPosB.y -= TILE_SIZE;
                if (b === Direction.DOWN) nextPosB.y += TILE_SIZE;
                const distA = Math.hypot(nextPosA.x - pac.pos.x, nextPosA.y - pac.pos.y);
                const distB = Math.hypot(nextPosB.x - pac.pos.x, nextPosB.y - pac.pos.y);
                return distA - distB;
              });
              ghost.dir = valid[0];
            } else {
              ghost.dir = valid[Math.floor(Math.random() * valid.length)];
            }
          }
        }

        if (!checkCollision(ghost.pos, ghost.dir, true)) {
          if (ghost.dir === Direction.UP) ghost.pos.y -= speed;
          if (ghost.dir === Direction.DOWN) ghost.pos.y += speed;
          if (ghost.dir === Direction.LEFT) ghost.pos.x -= speed;
          if (ghost.dir === Direction.RIGHT) ghost.pos.x += speed;
        }

        // Ghost wrapping
        if (ghost.pos.x < -TILE_SIZE) ghost.pos.x = (MAZE_WIDTH - 1) * TILE_SIZE;
        if (ghost.pos.x > (MAZE_WIDTH - 1) * TILE_SIZE) ghost.pos.x = 0;

        // Collision with Pacman
        const dist = Math.hypot(pac.pos.x - ghost.pos.x, pac.pos.y - ghost.pos.y);
        if (dist < TILE_SIZE * 0.7) {
          if (ghost.state === GhostState.FRIGHTENED) {
            ghost.state = GhostState.EATEN;
            ghost.pos = { x: 9 * TILE_SIZE, y: 9 * TILE_SIZE };
            setScore(s => s + 200);
            triggerVibration(80);
          } else if (ghost.state !== GhostState.EATEN) {
            triggerVibration([200, 100, 200]);
            setLives(l => {
              if (l <= 1) {
                setGameState(GameState.GAME_OVER);
                return 0;
              }
              resetPositions();
              return l - 1;
            });
          }
        }
      });

      // RENDERING
      ctx.fillStyle = COLORS.BG;
      ctx.fillRect(0, 0, MAZE_WIDTH * TILE_SIZE, MAZE_HEIGHT * TILE_SIZE);
      
      mazeRef.current.forEach((row, y) => {
        row.forEach((cell, x) => {
          if (cell === 1) {
            ctx.shadowBlur = 10; ctx.shadowColor = COLORS.WALL; ctx.fillStyle = COLORS.WALL;
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
            ctx.strokeRect(x * TILE_SIZE + 4, y * TILE_SIZE + 4, TILE_SIZE - 8, TILE_SIZE - 8);
            ctx.fillRect(x * TILE_SIZE + 6, y * TILE_SIZE + 6, TILE_SIZE - 12, TILE_SIZE - 12);
          } else if (cell === 0) {
            ctx.shadowBlur = 4; ctx.shadowColor = COLORS.PELLET; ctx.fillStyle = COLORS.PELLET;
            ctx.beginPath(); ctx.arc(x * TILE_SIZE + TILE_SIZE/2, y * TILE_SIZE + TILE_SIZE/2, 2, 0, Math.PI * 2); ctx.fill();
          } else if (cell === 3) {
            const pulse = Math.abs(Math.sin(globalFrameRef.current * 0.1));
            ctx.shadowBlur = 10 + pulse * 10; ctx.shadowColor = COLORS.PELLET; ctx.fillStyle = COLORS.PELLET;
            ctx.beginPath(); ctx.arc(x * TILE_SIZE + TILE_SIZE/2, y * TILE_SIZE + TILE_SIZE/2, 5 + pulse * 2, 0, Math.PI * 2); ctx.fill();
          } else if (cell === 4) {
             ctx.fillStyle = '#fff'; ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE + TILE_SIZE/2 - 1, TILE_SIZE, 2);
          }
        });
      });

      // Entities...
      ctx.shadowBlur = 15; ctx.shadowColor = COLORS.PACMAN; ctx.fillStyle = COLORS.PACMAN;
      pac.frame = (pac.frame + 1) % 20;
      const mouth = Math.abs(Math.sin(pac.frame * 0.3)) * 0.2 * Math.PI;
      let startAngle = mouth; let endAngle = 2 * Math.PI - mouth;
      if (pac.dir === Direction.UP) { startAngle += 1.5 * Math.PI; endAngle += 1.5 * Math.PI; }
      if (pac.dir === Direction.DOWN) { startAngle += 0.5 * Math.PI; endAngle += 0.5 * Math.PI; }
      if (pac.dir === Direction.LEFT) { startAngle += 1.0 * Math.PI; endAngle += 1.0 * Math.PI; }
      ctx.beginPath(); ctx.moveTo(pac.pos.x + TILE_SIZE/2, pac.pos.y + TILE_SIZE/2); ctx.arc(pac.pos.x + TILE_SIZE/2, pac.pos.y + TILE_SIZE/2, TILE_SIZE/2 - 1, startAngle, endAngle); ctx.fill();

      ghostsRef.current.forEach(ghost => {
        const isFrightened = ghost.state === GhostState.FRIGHTENED;
        const color = isFrightened ? COLORS.SCARED : ghost.color;
        ctx.shadowBlur = 12; ctx.shadowColor = color; ctx.fillStyle = color;
        if (ghost.state === GhostState.EATEN) { ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.shadowColor = 'transparent'; }
        
        ctx.beginPath();
        ctx.arc(ghost.pos.x + TILE_SIZE/2, ghost.pos.y + TILE_SIZE/3, TILE_SIZE/2 - 1, Math.PI, 0);
        ctx.lineTo(ghost.pos.x + TILE_SIZE - 1, ghost.pos.y + TILE_SIZE - 1);
        ctx.lineTo(ghost.pos.x + 1, ghost.pos.y + TILE_SIZE - 1);
        ctx.fill();
        
        // Eyes
        ctx.shadowBlur = 0; ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(ghost.pos.x + TILE_SIZE/3, ghost.pos.y + TILE_SIZE/3, 2, 0, Math.PI*2);
        ctx.arc(ghost.pos.x + 2*TILE_SIZE/3, ghost.pos.y + TILE_SIZE/3, 2, 0, Math.PI*2); ctx.fill();
      });

      animationFrame = requestAnimationFrame(loop);
    };

    animationFrame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrame);
  }, [gameState, resetPositions, totalPellets]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp') pacmanRef.current.nextDir = Direction.UP;
      if (e.key === 'ArrowDown') pacmanRef.current.nextDir = Direction.DOWN;
      if (e.key === 'ArrowLeft') pacmanRef.current.nextDir = Direction.LEFT;
      if (e.key === 'ArrowRight') pacmanRef.current.nextDir = Direction.RIGHT;
      if (e.key.toLowerCase() === 'p' || e.key === 'Escape') togglePause();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [togglePause]);

  return (
    <div className="h-screen w-full flex flex-col bg-black overflow-hidden select-none">
      <div className="bg-zinc-950 border-b border-blue-900/50 p-4 pt-8 flex justify-between items-center z-10">
        <div className="flex flex-col">
          <span className="text-[10px] text-blue-500 font-bold tracking-[0.2em] uppercase">Status / Score</span>
          <span className="text-2xl font-mono text-yellow-400 neon-text-yellow">{score.toString().padStart(6, '0')}</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex gap-2 mr-2">
            {Array.from({ length: lives }).map((_, i) => (
              <div key={i} className="w-5 h-5 bg-yellow-400 rounded-full shadow-[0_0_8px_#ffff00]" style={{ clipPath: 'polygon(100% 0, 100% 40%, 50% 50%, 100% 60%, 100% 100%, 0 100%, 0 0)' }} />
            ))}
          </div>
          <button onClick={togglePause} className="p-2 bg-zinc-900 border border-blue-500/30 rounded-lg text-blue-400 active:scale-95 transition-all">
            {gameState === GameState.PAUSED ? <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg> : <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>}
          </button>
        </div>
      </div>

      <div className="flex-1 relative flex flex-col items-center justify-center p-4 bg-[radial-gradient(circle_at_center,_#111_0%,_#000_100%)]">
        <div className="neon-border rounded-2xl overflow-hidden bg-black p-2 bg-zinc-950 shadow-[0_0_50px_rgba(33,33,255,0.1)]">
          <canvas ref={canvasRef} width={MAZE_WIDTH * TILE_SIZE} height={MAZE_HEIGHT * TILE_SIZE} className="w-full max-w-[85vw] h-auto" />
        </div>

        {gameState === GameState.START && (
          <div className="absolute inset-0 bg-black/90 flex items-center justify-center z-40 backdrop-blur-md text-center space-y-10">
            <div className="space-y-10">
              <div className="space-y-2">
                <h1 className="text-6xl font-black italic text-yellow-400 tracking-tighter drop-shadow-[0_0_15px_#ffff00] animate-pulse">PAC-CLONE</h1>
                <h2 className="text-2xl font-light tracking-[0.4em] text-blue-500 neon-text-blue">CYBER EDITION</h2>
              </div>
              <div className="flex justify-center py-4"><div className="pacman-loader"></div></div>
              <div className="flex flex-col gap-4 items-center">
                <button onClick={startGame} className="group relative px-16 py-5 bg-transparent border-2 border-yellow-400 text-yellow-400 font-bold rounded-full text-2xl overflow-hidden transition-all hover:bg-yellow-400 hover:text-black hover:shadow-[0_0_30px_#ffff00]">
                  <span className="relative z-10 uppercase">PRESS START</span>
                  <div className="absolute inset-0 bg-yellow-400/10 group-hover:bg-transparent transition-colors"></div>
                </button>
              </div>
            </div>
          </div>
        )}

        {gameState === GameState.PAUSED && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-40 backdrop-blur-[2px]">
            <div className="text-center space-y-6">
              <h2 className="text-5xl font-black text-blue-400 neon-text-blue italic tracking-widest animate-pulse">SYSTEM PAUSED</h2>
              <button onClick={togglePause} className="px-12 py-3 bg-blue-500/20 border border-blue-400 text-blue-400 font-bold rounded-full text-lg hover:bg-blue-500/40 transition-all shadow-[0_0_15px_rgba(33,33,255,0.3)]">RESUME</button>
            </div>
          </div>
        )}

        {gameState === GameState.LEVEL_COMPLETE && (
           <div className="absolute inset-0 bg-black/95 flex items-center justify-center z-40 backdrop-blur-xl text-center space-y-8 px-6">
             <div className="space-y-8">
               <h2 className="text-7xl font-black text-yellow-400 drop-shadow-[0_0_20px_#ffff00]">VICTORY</h2>
               <div className="space-y-1">
                 <p className="text-zinc-500 uppercase tracking-widest text-xs">Final Transmission</p>
                 <p className="text-4xl font-mono text-blue-400 neon-text-blue">{score}</p>
               </div>
               <button onClick={startGame} className="px-14 py-4 border-2 border-yellow-400 text-yellow-400 font-bold rounded-full text-xl hover:bg-yellow-400 hover:text-black hover:shadow-[0_0_25px_#ffff00] transition-all">PLAY AGAIN</button>
             </div>
           </div>
        )}

        {gameState === GameState.GAME_OVER && (
          <div className="absolute inset-0 bg-black/95 flex items-center justify-center z-40 backdrop-blur-xl text-center space-y-8 px-6">
            <div className="space-y-8">
              <h2 className="text-7xl font-black text-red-600 drop-shadow-[0_0_20px_#ff0000]">FATAL ERROR</h2>
              <div className="space-y-1">
                <p className="text-zinc-500 uppercase tracking-widest text-xs">Total Data Collected</p>
                <p className="text-4xl font-mono text-yellow-400 neon-text-yellow">{score}</p>
              </div>
              <button onClick={startGame} className="px-14 py-4 border-2 border-blue-500 text-blue-500 font-bold rounded-full text-xl hover:bg-blue-500 hover:text-white hover:shadow-[0_0_25px_#2121ff] transition-all">REBOOT SYSTEM</button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-zinc-950 border-t border-blue-900/30 pt-4 pb-10 flex flex-col items-center shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
        <MobileControls onDirectionChange={(dir) => pacmanRef.current.nextDir = dir} />
        <div className="mt-6 w-36 h-1 bg-zinc-800/50 rounded-full shadow-inner" />
      </div>
    </div>
  );
};

export default App;