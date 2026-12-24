import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  User,
} from 'lucide-react';
import { playCoinSound, playFlagpoleSound, playJumpSound, playPipeSound } from '../../lib/retroAudio';
import {
  LAST_PLAYER_KEY,
  LeaderboardEntry,
  clearLeaderboard,
  loadLeaderboard,
  upsertPlayerScore,
} from '../../lib/leaderboard';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

interface Obstacle {
  kind: 'pipe' | 'goomba';
  x: number;
  y: number;
  w: number;
  h: number;
  stomped?: boolean;
  stompedTimer?: number;
}

interface CoinItem {
  x: number;
  y: number;
  r: number;
  collected: boolean;
}

interface PopText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface CloudBg {
  x: number;
  y: number;
  scale: number;
}

interface HillBg {
  x: number;
  w: number;
  h: number;
}

interface CanvasDims {
  w: number;
  h: number;
  groundY: number;
  playerX: number;
  isPortrait: boolean;
}

const DESKTOP_DIMS: CanvasDims = {
  w: 860,
  h: 310,
  groundY: 258,
  playerX: 112,
  isPortrait: false,
};

const PORTRAIT_DIMS: CanvasDims = {
  w: 460,
  h: 340,
  groundY: 280,
  playerX: 68,
  isPortrait: true,
};

const PLAYER_W = 30;
const PLAYER_H = 40;
const GRAVITY = 2150;
const JUMP_VELOCITY = -740;

function drawPixelHero(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  frame: number,
  grounded: boolean,
  ducking: boolean
) {
  ctx.save();
  if (ducking && grounded) {
    ctx.translate(x, y + 10);
    ctx.scale(1, 0.75);
    y = 0;
    x = 0;
  }

  const px = w / 12;
  const py = h / 16;
  const rect = (cx: number, cy: number, cw: number, ch: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(x + cx * px),
      Math.round(y + cy * py),
      Math.ceil(cw * px),
      Math.ceil(ch * py)
    );
  };

  // Cap
  rect(3, 0, 5, 1, '#E52521');
  rect(2, 1, 9, 1, '#E52521');
  // Hair & face
  rect(2, 2, 3, 1, '#6B3E26');
  rect(5, 2, 3, 1, '#FFCC99');
  rect(8, 2, 1, 1, '#111827');
  rect(9, 2, 1, 1, '#FFCC99');
  rect(1, 3, 1, 2, '#6B3E26');
  rect(2, 3, 1, 1, '#FFCC99');
  rect(3, 3, 1, 1, '#6B3E26');
  rect(4, 3, 4, 1, '#FFCC99');
  rect(8, 3, 1, 1, '#111827');
  rect(9, 3, 2, 1, '#FFCC99');
  // Nose & mustache
  rect(2, 4, 2, 1, '#6B3E26');
  rect(4, 4, 8, 1, '#FFCC99');
  rect(2, 5, 2, 1, '#6B3E26');
  rect(4, 5, 3, 1, '#FFCC99');
  rect(7, 5, 4, 1, '#3B2314');
  rect(3, 6, 7, 1, '#FFCC99');
  // Shirt & overalls
  rect(2, 7, 8, 1, '#E52521');
  rect(4, 7, 1, 1, '#049CD8');
  rect(7, 7, 1, 1, '#049CD8');

  if (!grounded) {
    rect(0, 7, 2, 2, '#E52521');
    rect(10, 5, 2, 2, '#E52521');
    rect(11, 4, 1, 1, '#FFCC99');
  } else if (frame === 0) {
    rect(1, 8, 2, 2, '#E52521');
    rect(9, 8, 2, 1, '#E52521');
    rect(10, 8, 2, 1, '#FFCC99');
  } else {
    rect(1, 8, 2, 2, '#E52521');
    rect(9, 8, 2, 2, '#E52521');
  }

  rect(3, 8, 6, 4, '#049CD8');
  rect(4, 9, 1, 1, '#FBD000');
  rect(7, 9, 1, 1, '#FBD000');

  if (!grounded) {
    rect(2, 11, 3, 2, '#049CD8');
    rect(1, 12, 2, 2, '#6B3E26');
    rect(7, 11, 3, 2, '#049CD8');
    rect(9, 12, 2, 2, '#6B3E26');
  } else if (frame === 0) {
    rect(1, 12, 3, 2, '#049CD8');
    rect(0, 14, 3, 2, '#6B3E26');
    rect(7, 12, 3, 2, '#049CD8');
    rect(8, 14, 4, 2, '#6B3E26');
  } else {
    rect(2, 12, 3, 2, '#049CD8');
    rect(2, 14, 3, 2, '#6B3E26');
    rect(6, 12, 3, 2, '#049CD8');
    rect(6, 14, 4, 2, '#6B3E26');
  }
  ctx.restore();
}

function drawPipeObstacle(ctx: CanvasRenderingContext2D, obs: Obstacle) {
  const { x, y, w, h } = obs;
  const lipH = 16;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(x + 3, y + lipH - 2, w - 6, h - lipH + 2);
  ctx.fillStyle = '#43B047';
  ctx.fillRect(x + 5, y + lipH - 2, w - 10, h - lipH + 2);
  ctx.fillStyle = '#86EFAC';
  ctx.fillRect(x + 8, y + lipH - 2, 6, h - lipH + 2);
  ctx.fillStyle = '#166534';
  ctx.fillRect(x + w - 12, y + lipH - 2, 7, h - lipH + 2);

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(x, y, w, lipH);
  ctx.fillStyle = '#43B047';
  ctx.fillRect(x + 2, y + 2, w - 4, lipH - 4);
  ctx.fillStyle = '#86EFAC';
  ctx.fillRect(x + 5, y + 2, 7, lipH - 4);
  ctx.fillStyle = '#166534';
  ctx.fillRect(x + w - 10, y + 2, 8, lipH - 4);
}

function drawGoombaObstacle(ctx: CanvasRenderingContext2D, obs: Obstacle, animTime: number) {
  const { x, y, w, h, stomped } = obs;
  if (stomped) {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(x, y + h - 10, w, 10);
    ctx.fillStyle = '#A16207';
    ctx.fillRect(x + 2, y + h - 8, w - 4, 6);
    return;
  }

  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h * 0.62, [14, 14, 5, 5]);
  ctx.fill();
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, w - 4, h * 0.54, [12, 12, 4, 4]);
  ctx.fill();

  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(x + 7, y + 9, 6, 7);
  ctx.fillRect(x + w - 13, y + 9, 6, 7);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(x + 10, y + 11, 2, 4);
  ctx.fillRect(x + w - 12, y + 11, 2, 4);
  ctx.fillRect(x + 6, y + 7, 7, 2);
  ctx.fillRect(x + w - 13, y + 7, 7, 2);

  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(x + 8, y + h * 0.6, w - 16, h * 0.24);
  const footShift = Math.floor(animTime * 8) % 2 === 0 ? 0 : 2;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(x + 3 + footShift, y + h - 7, 10, 7);
  ctx.fillRect(x + w - 13 - footShift, y + h - 7, 10, 7);
}

interface EndlessMarioGameProps {
  soundEnabled: boolean;
  onActivePlayChange?: (playing: boolean) => void;
  onLeaderboardChange?: (entries: LeaderboardEntry[]) => void;
  onOpenLeaderboard?: () => void;
}

export default function EndlessMarioGame({
  soundEnabled,
  onActivePlayChange,
  onLeaderboardChange,
  onOpenLeaderboard,
}: EndlessMarioGameProps) {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isShortLandscape, setIsShortLandscape] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight < 520 && window.innerWidth > window.innerHeight : false
  );
  const [dims, setDims] = useState<CanvasDims>(() =>
    typeof window !== 'undefined' &&
    window.innerWidth < 560 &&
    !(window.innerHeight < 520 && window.innerWidth > window.innerHeight)
      ? PORTRAIT_DIMS
      : DESKTOP_DIMS
  );
  const [playerName, setPlayerName] = useState<string>(() => {
    try {
      return localStorage.getItem(LAST_PLAYER_KEY) || '';
    } catch {
      return '';
    }
  });
  const [nameError, setNameError] = useState<string | null>(null);
  const [displayScore, setDisplayScore] = useState(0);
  const [displayCoins, setDisplayCoins] = useState(0);
  const [displaySpeed, setDisplaySpeed] = useState(1.0);
  const [outcomeNote, setOutcomeNote] = useState<string>('');
  const [isNewBest, setIsNewBest] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState>('TITLE_MENU');
  const soundRef = useRef(soundEnabled);
  const nameRef = useRef(playerName);
  const dimsRef = useRef<CanvasDims>(dims);

  soundRef.current = soundEnabled;
  nameRef.current = playerName;
  stateRef.current = gameState;
  dimsRef.current = dims;

  const gameDataRef = useRef({
    y: dims.groundY - PLAYER_H,
    vy: 0,
    grounded: true,
    ducking: false,
    score: 0,
    coins: 0,
    speed: 330,
    elapsed: 0,
    groundOffset: 0,
    spawnTimer: 1.15,
    coinTimer: 1.6,
    obstacles: [] as Obstacle[],
    coinItems: [] as CoinItem[],
    popTexts: [] as PopText[],
    clouds: [
      { x: 90, y: 40, scale: 1.0 },
      { x: 320, y: 74, scale: 0.85 },
      { x: 640, y: 36, scale: 1.15 },
    ] as CloudBg[],
    hills: [
      { x: 30, w: 190, h: 72 },
      { x: 300, w: 150, h: 52 },
      { x: 620, w: 230, h: 82 },
    ] as HillBg[],
  });

  const bestScore = leaderboard.length > 0 ? leaderboard[0].score : 0;

  // Adapt canvas logical dimensions cleanly to portrait vs landscape containers
  useEffect(() => {
    const updateDims = () => {
      const containerW = containerRef.current?.clientWidth || window.innerWidth;
      const shortLandscape = window.innerHeight < 520 && window.innerWidth > window.innerHeight;
      setIsShortLandscape(shortLandscape);
      const next = !shortLandscape && containerW < 560 ? PORTRAIT_DIMS : DESKTOP_DIMS;

      setDims((prev) => {
        if (prev.w === next.w && prev.h === next.h) return prev;
        // Keep player grounded cleanly when rotating mid-session
        const g = gameDataRef.current;
        if (g.grounded) {
          g.y = next.groundY - PLAYER_H;
        } else {
          g.y = Math.min(g.y, next.groundY - PLAYER_H);
        }
        return next;
      });
    };

    updateDims();
    const ro = new ResizeObserver(updateDims);
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener('orientationchange', updateDims);
    window.addEventListener('resize', updateDims);
    return () => {
      ro.disconnect();
      window.removeEventListener('orientationchange', updateDims);
      window.removeEventListener('resize', updateDims);
    };
  }, [isFullscreen]);

  // Lock body scroll in fullscreen play mode
  useEffect(() => {
    if (!isFullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onEsc);
    };
  }, [isFullscreen]);

  useEffect(() => {
    onActivePlayChange?.(gameState === 'PLAYING');
    return () => onActivePlayChange?.(false);
  }, [gameState, onActivePlayChange]);

  const resetRound = useCallback(() => {
    const d = dimsRef.current;
    gameDataRef.current = {
      y: d.groundY - PLAYER_H,
      vy: 0,
      grounded: true,
      ducking: false,
      score: 0,
      coins: 0,
      speed: d.isPortrait ? 280 : 330,
      elapsed: 0,
      groundOffset: 0,
      spawnTimer: 1.0,
      coinTimer: 1.4,
      obstacles: [],
      coinItems: [],
      popTexts: [],
      clouds: [
        { x: 90, y: 40, scale: 1.0 },
        { x: 320, y: 74, scale: 0.85 },
        { x: 640, y: 36, scale: 1.15 },
      ],
      hills: [
        { x: 30, w: 190, h: 72 },
        { x: 300, w: 150, h: 52 },
        { x: 620, w: 230, h: 82 },
      ],
    };
    setDisplayScore(0);
    setDisplayCoins(0);
    setDisplaySpeed(1.0);
    setIsNewBest(false);
  }, []);

  const triggerJump = useCallback(() => {
    if (stateRef.current !== 'PLAYING') return;
    const g = gameDataRef.current;
    if (g.grounded) {
      g.vy = JUMP_VELOCITY;
      g.grounded = false;
      playJumpSound(soundRef.current);
    }
  }, []);

  const startDuck = useCallback(() => {
    if (stateRef.current !== 'PLAYING') return;
    const g = gameDataRef.current;
    g.ducking = true;
    if (!g.grounded) {
      g.vy = Math.max(g.vy, 640);
    }
  }, []);

  const endDuck = useCallback(() => {
    gameDataRef.current.ducking = false;
  }, []);

  const finalizeGameOver = useCallback(
    (finalScore: number, finalCoins: number) => {
      const cleanName = (nameRef.current || 'Player').trim().slice(0, 18) || 'Player';
      const overallBestBefore = loadLeaderboard()[0]?.score ?? 0;
      const result = upsertPlayerScore(cleanName, finalScore, finalCoins);

      setLeaderboard(result.entries);
      onLeaderboardChange?.(result.entries);
      setDisplayScore(finalScore);
      setDisplayCoins(finalCoins);

      if (result.status === 'new_best') {
        setOutcomeNote(`New personal best for ${cleanName}! Beat previous ${result.previousBest}.`);
      } else if (result.status === 'kept_best') {
        setOutcomeNote(`Kept ${cleanName}'s higher score of ${result.activeBest}.`);
      } else {
        setOutcomeNote(`${cleanName}'s score is saved to the leaderboard.`);
      }

      const beatAll = finalScore > overallBestBefore && finalScore > 0;
      setIsNewBest(beatAll || result.status === 'new_best');
      setGameState('GAME_OVER');
      if (beatAll) {
        playFlagpoleSound(soundRef.current);
      } else {
        playPipeSound(soundRef.current);
      }
    },
    [onLeaderboardChange]
  );

  const handleStartGame = () => {
    const trimmed = playerName.trim();
    if (!trimmed) {
      setNameError('Enter your name to start playing and save your score.');
      return;
    }
    setNameError(null);
    try {
      localStorage.setItem(LAST_PLAYER_KEY, trimmed);
    } catch {
      // ignore
    }
    resetRound();
    setGameState('PLAYING');
    playCoinSound(soundEnabled);
  };

  const handlePlayAgain = () => {
    resetRound();
    setGameState('PLAYING');
    playJumpSound(soundEnabled);
  };

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (stateRef.current === 'PLAYING') {
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          triggerJump();
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          e.preventDefault();
          startDuck();
        } else if (e.code === 'KeyP') {
          e.preventDefault();
          setGameState('PAUSED');
        }
      } else if (stateRef.current === 'PAUSED' && (e.code === 'KeyP' || e.code === 'Space')) {
        e.preventDefault();
        setGameState('PLAYING');
      } else if (stateRef.current === 'GAME_OVER' && e.code === 'Space') {
        e.preventDefault();
        handlePlayAgain();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        endDuck();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [triggerJump, startDuck, endDuck]);

  // 60fps requestAnimationFrame loop adapting seamlessly to portrait & landscape dims
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let hudTick = 0;

    const drawScene = (nowTime: number) => {
      const dt = Math.min(0.05, (nowTime - lastTime) / 1000);
      lastTime = nowTime;

      const d = dimsRef.current;
      const g = gameDataRef.current;

      if (stateRef.current === 'PLAYING') {
        const baseSpeed = d.isPortrait ? 280 : 330;
        const maxSpeed = d.isPortrait ? 580 : 720;
        g.elapsed += dt;
        g.speed = Math.min(maxSpeed, baseSpeed + g.elapsed * 13);
        g.groundOffset = (g.groundOffset + g.speed * dt) % 32;
        g.score += dt * (g.speed / 28);

        g.vy += GRAVITY * dt;
        g.y += g.vy * dt;
        if (g.y >= d.groundY - PLAYER_H) {
          g.y = d.groundY - PLAYER_H;
          g.vy = 0;
          g.grounded = true;
        }

        g.clouds.forEach((c) => {
          c.x -= g.speed * 0.14 * dt;
          if (c.x < -120) {
            c.x = d.w + 40 + Math.random() * 110;
            c.y = 26 + Math.random() * 72;
          }
        });
        g.hills.forEach((h) => {
          h.x -= g.speed * 0.25 * dt;
          if (h.x + h.w < -40) {
            h.x = d.w + 30 + Math.random() * 100;
            h.w = 140 + Math.random() * 110;
            h.h = 46 + Math.random() * 44;
          }
        });

        g.spawnTimer -= dt;
        if (g.spawnTimer <= 0) {
          const isGoomba = g.elapsed > 3 && Math.random() < 0.44;
          if (isGoomba) {
            g.obstacles.push({
              kind: 'goomba',
              x: d.w + 16,
              y: d.groundY - 32,
              w: 32,
              h: 32,
            });
          } else {
            const pipeH = 40 + Math.floor(Math.random() * 3) * 16;
            g.obstacles.push({
              kind: 'pipe',
              x: d.w + 16,
              y: d.groundY - pipeH,
              w: 42,
              h: pipeH,
            });
          }
          const minGap = d.isPortrait
            ? Math.max(0.88, 1.48 - g.elapsed * 0.015)
            : Math.max(0.72, 1.38 - g.elapsed * 0.016);
          g.spawnTimer = minGap + Math.random() * 0.68;
        }

        g.coinTimer -= dt;
        if (g.coinTimer <= 0) {
          const baseY = Math.random() < 0.5 ? d.groundY - 94 : d.groundY - 132;
          const count = 1 + Math.floor(Math.random() * 3);
          for (let i = 0; i < count; i += 1) {
            g.coinItems.push({
              x: d.w + 20 + i * 30,
              y: baseY,
              r: 10,
              collected: false,
            });
          }
          g.coinTimer = 1.9 + Math.random() * 1.4;
        }

        g.coinItems.forEach((coin) => {
          coin.x -= g.speed * dt;
          if (!coin.collected) {
            const dx = coin.x - (d.playerX + PLAYER_W / 2);
            const dy = coin.y - (g.y + PLAYER_H / 2);
            if (Math.hypot(dx, dy) < 26) {
              coin.collected = true;
              g.coins += 1;
              g.score += 50;
              g.popTexts.push({
                x: coin.x,
                y: coin.y - 10,
                text: '+50',
                color: '#FBD000',
                life: 0.65,
              });
              playCoinSound(soundRef.current);
            }
          }
        });
        g.coinItems = g.coinItems.filter((c) => c.x > -30 && !c.collected);

        const pLeft = d.playerX + 5;
        const pRight = d.playerX + PLAYER_W - 5;
        const pTop = g.y + (g.ducking && g.grounded ? 12 : 4);
        const pBottom = g.y + PLAYER_H - 2;

        for (const obs of g.obstacles) {
          const moveSpeed = obs.kind === 'goomba' && !obs.stomped ? g.speed * 1.1 : g.speed;
          obs.x -= moveSpeed * dt;
          if (obs.stomped) {
            obs.stompedTimer = (obs.stompedTimer || 0) + dt;
            continue;
          }

          const oLeft = obs.x + 4;
          const oRight = obs.x + obs.w - 4;
          const oTop = obs.y + 4;
          const oBottom = obs.y + obs.h;

          if (pRight > oLeft && pLeft < oRight && pBottom > oTop && pTop < oBottom) {
            if (obs.kind === 'goomba' && g.vy > 0 && pBottom - obs.y < 18) {
              obs.stomped = true;
              obs.stompedTimer = 0;
              g.vy = -510;
              g.score += 100;
              g.popTexts.push({
                x: obs.x,
                y: obs.y - 8,
                text: '+100',
                color: '#86EFAC',
                life: 0.7,
              });
              playCoinSound(soundRef.current);
            } else {
              finalizeGameOver(Math.floor(g.score), g.coins);
              break;
            }
          }
        }
        g.obstacles = g.obstacles.filter(
          (obs) => obs.x + obs.w > -40 && (!obs.stomped || (obs.stompedTimer || 0) < 0.35)
        );

        g.popTexts.forEach((pt) => {
          pt.y -= 42 * dt;
          pt.life -= dt;
        });
        g.popTexts = g.popTexts.filter((pt) => pt.life > 0);

        hudTick += dt;
        if (hudTick > 0.08) {
          hudTick = 0;
          setDisplayScore(Math.floor(g.score));
          setDisplayCoins(g.coins);
          setDisplaySpeed(Math.round((g.speed / baseSpeed) * 10) / 10);
        }
      }

      // --- Render Frame ---
      const sky = ctx.createLinearGradient(0, 0, 0, d.groundY);
      sky.addColorStop(0, '#3C7EF6');
      sky.addColorStop(1, '#79B1FF');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, d.w, d.groundY);

      g.clouds.forEach((c) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(c.x + 12 * c.scale, c.y, 44 * c.scale, 16 * c.scale);
        ctx.fillRect(c.x, c.y + 8 * c.scale, 68 * c.scale, 16 * c.scale);
        ctx.fillStyle = '#DBEAFE';
        ctx.fillRect(c.x + 4 * c.scale, c.y + 20 * c.scale, 60 * c.scale, 4 * c.scale);
      });

      g.hills.forEach((h) => {
        ctx.fillStyle = '#2E8B57';
        ctx.beginPath();
        ctx.moveTo(h.x, d.groundY);
        ctx.quadraticCurveTo(h.x + h.w / 2, d.groundY - h.h * 1.45, h.x + h.w, d.groundY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      ctx.fillStyle = '#43B047';
      ctx.fillRect(0, d.groundY, d.w, 12);
      ctx.fillStyle = '#166534';
      ctx.fillRect(0, d.groundY + 12, d.w, 3);
      ctx.fillStyle = '#C84C0C';
      ctx.fillRect(0, d.groundY + 15, d.w, d.h - d.groundY - 15);

      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, d.groundY);
      ctx.lineTo(d.w, d.groundY);
      ctx.stroke();

      for (let bx = -g.groundOffset; bx < d.w + 32; bx += 32) {
        ctx.strokeRect(bx, d.groundY + 15, 32, 18);
        ctx.strokeRect(bx - 16, d.groundY + 33, 32, 22);
      }

      const pulse = Math.abs(Math.sin(g.elapsed * 6));
      g.coinItems.forEach((c) => {
        const w = Math.max(5, 16 * (0.45 + 0.55 * pulse));
        ctx.fillStyle = '#92400E';
        ctx.fillRect(c.x - w / 2 - 1, c.y - 10, w + 2, 20);
        ctx.fillStyle = '#FBD000';
        ctx.fillRect(c.x - w / 2 + 1, c.y - 8, Math.max(2, w - 2), 16);
        ctx.fillStyle = '#FFF7B2';
        ctx.fillRect(c.x - w / 2 + 2, c.y - 6, Math.max(1, w / 3), 10);
      });

      g.obstacles.forEach((obs) => {
        if (obs.kind === 'pipe') drawPipeObstacle(ctx, obs);
        else drawGoombaObstacle(ctx, obs, g.elapsed);
      });

      const runFrame = stateRef.current === 'PLAYING' ? Math.floor(g.elapsed * 12) % 2 : 0;
      drawPixelHero(ctx, d.playerX, g.y, PLAYER_W, PLAYER_H, runFrame, g.grounded, g.ducking);

      ctx.font = 'bold 11px "Press Start 2P", monospace';
      g.popTexts.forEach((pt) => {
        ctx.fillStyle = '#0F172A';
        ctx.fillText(pt.text, pt.x + 1, pt.y + 1);
        ctx.fillStyle = pt.color;
        ctx.fillText(pt.text, pt.x, pt.y);
      });

      rafId = requestAnimationFrame(drawScene);
    };

    rafId = requestAnimationFrame(drawScene);
    return () => cancelAnimationFrame(rafId);
  }, [finalizeGameOver]);

  const wrapperClasses = isFullscreen
    ? `fixed inset-0 z-50 h-[100dvh] bg-[#0F172A] flex flex-col overflow-hidden ${
        isShortLandscape ? 'p-2 gap-2' : 'p-3 sm:p-4 gap-3'
      }`
    : isShortLandscape
      ? 'space-y-2.5'
      : 'space-y-4 sm:space-y-5';

  const hasOverlay = gameState !== 'PLAYING';

  return (
    <div ref={containerRef} className={wrapperClasses}>
      {/* Compact Responsive HUD Strip */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 sm:gap-4 shrink-0 border-b ${
          isShortLandscape ? 'pb-1.5' : 'pb-2.5 sm:pb-3'
        } ${
          isFullscreen ? 'border-white/15 text-white' : 'border-[#E2E8F0] text-[#0F172A]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-3.5 sm:gap-x-5 gap-y-1 text-xs">
          <div className="truncate max-w-[120px]">
            <span className={isFullscreen ? 'text-[#94A3B8]' : 'text-[#64748B]'}>Player </span>
            <span className="font-semibold">{playerName.trim() || 'Guest'}</span>
          </div>
          <div>
            <span className={isFullscreen ? 'text-[#94A3B8]' : 'text-[#64748B]'}>Score </span>
            <span className="font-mono tabular-nums font-bold">
              {String(displayScore).padStart(5, '0')}
            </span>
          </div>
          <div>
            <span className={isFullscreen ? 'text-[#94A3B8]' : 'text-[#64748B]'}>Coins </span>
            <span className="font-mono tabular-nums font-bold text-[#D97706]">
              x{displayCoins}
            </span>
          </div>
          <div className="hidden sm:block">
            <span className={isFullscreen ? 'text-[#94A3B8]' : 'text-[#64748B]'}>Best </span>
            <span className="font-mono tabular-nums font-bold text-[#10B981]">
              {String(bestScore).padStart(5, '0')}
            </span>
          </div>
          <div className="hidden md:block">
            <span className={isFullscreen ? 'text-[#94A3B8]' : 'text-[#64748B]'}>Speed </span>
            <span className="font-mono tabular-nums font-semibold text-[#38BDF8]">
              {displaySpeed.toFixed(1)}x
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {gameState === 'PLAYING' && (
            <button
              type="button"
              onClick={() => setGameState('PAUSED')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
            >
              <Pause className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Pause</span>
            </button>
          )}
          {gameState === 'PAUSED' && (
            <button
              type="button"
              onClick={() => setGameState('PLAYING')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-[#047857] text-white hover:bg-[#065F46] whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              Resume
            </button>
          )}
          {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
            <button
              type="button"
              onClick={handlePlayAgain}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
              aria-label="Restart game"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Restart</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen mode'}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen mode'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Expand'}</span>
          </button>
        </div>
      </div>

      {/* Responsive Game Arena — Supports Both Vertical & Horizontal Mobile */}
      <div
        className={`relative w-full rounded-xl border-2 border-[#0F172A] overflow-hidden bg-[#3C7EF6] shadow-[4px_4px_0_#0F172A] flex items-center justify-center ${
          isFullscreen
            ? 'flex-1 min-h-0'
            : hasOverlay
              ? isShortLandscape
                ? 'min-h-[245px]'
                : 'min-h-[340px] sm:min-h-[310px]'
              : ''
        }`}
      >
        <canvas
          ref={canvasRef}
          width={dims.w}
          height={dims.h}
          onPointerDown={(e) => {
            if (stateRef.current === 'PLAYING') {
              e.preventDefault();
              triggerJump();
            }
          }}
          className={`block cursor-pointer touch-none select-none ${
            isFullscreen
              ? 'w-full h-full object-contain'
              : isShortLandscape
                ? 'w-full h-auto max-h-[58dvh] object-contain'
                : 'w-full h-auto max-h-[62svh] object-contain'
          }`}
          aria-label="Endless Mario runner game canvas"
        />

        {/* TITLE_MENU Overlay — Never Clips on Vertical or Horizontal Mobile */}
        {gameState === 'TITLE_MENU' && (
          <div className="absolute inset-0 bg-[#0F172A]/65 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
            <div
              className={`w-full max-w-sm sm:max-w-md rounded-xl bg-white border-2 border-[#0F172A] shadow-[4px_4px_0_#0F172A] text-center my-auto ${
                isShortLandscape ? 'p-3 space-y-2' : 'p-4 sm:p-6 space-y-3 sm:space-y-4'
              }`}
            >
              <div className="space-y-0.5 sm:space-y-1">
                <div className="font-pixel text-[10px] sm:text-[11px] text-[#E52521]">
                  SUPER MARIO RUNNER
                </div>
                <h4 className="font-display text-lg sm:text-xl font-bold text-[#0F172A]">
                  Enter your name to play
                </h4>
                <p className="text-[11px] sm:text-xs text-[#475569]">
                  Jump pipes, stomp critters (+100), collect coins (+50), and save your best score.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleStartGame();
                }}
                className="space-y-2.5 sm:space-y-3"
              >
                <div className="relative">
                  <User className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    maxLength={18}
                    value={playerName}
                    onChange={(e) => {
                      setPlayerName(e.target.value);
                      if (nameError) setNameError(null);
                    }}
                    placeholder="Your name (e.g. Sarhan)"
                    className="w-full rounded-lg border-2 border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:border-[#E52521]"
                  />
                </div>
                {nameError && (
                  <p className="text-xs text-[#DC2626] font-medium">{nameError}</p>
                )}
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold rounded-lg bg-[#E52521] text-white border-2 border-[#0F172A] shadow-[0_3px_0_#0F172A] hover:bg-[#C81E1E] transition-colors"
                >
                  <Play className="w-4 h-4" />
                  Start Game
                </button>
              </form>

              <div className="text-[10px] sm:text-[11px] text-[#64748B]">
                Works in portrait &amp; landscape · Tap Jump / Space / ↑
              </div>
            </div>
          </div>
        )}

        {/* PAUSED Overlay */}
        {gameState === 'PAUSED' && (
          <div className="absolute inset-0 bg-[#0F172A]/60 flex items-center justify-center p-4">
            <div className="rounded-xl bg-white border-2 border-[#0F172A] px-6 py-5 text-center shadow-[4px_4px_0_#0F172A] space-y-3">
              <div className="font-pixel text-xs text-[#1D4ED8]">PAUSED</div>
              <button
                type="button"
                onClick={() => setGameState('PLAYING')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg bg-[#047857] text-white border-2 border-[#0F172A]"
              >
                <Play className="w-3.5 h-3.5" />
                Resume Run
              </button>
            </div>
          </div>
        )}

        {/* GAME_OVER Overlay */}
        {gameState === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-[#0F172A]/72 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
            <div
              className={`w-full max-w-sm sm:max-w-md rounded-xl bg-white border-2 border-[#0F172A] shadow-[4px_4px_0_#0F172A] text-center my-auto ${
                isShortLandscape ? 'p-3 space-y-2' : 'p-4 sm:p-6 space-y-3 sm:space-y-4'
              }`}
            >
              <div className="space-y-1">
                <div className="font-pixel text-[11px] text-[#E52521]">
                  {isNewBest ? 'NEW HIGH SCORE!' : 'GAME OVER'}
                </div>
                <div className="text-sm font-semibold text-[#0F172A]">
                  {playerName.trim() || 'Player'}
                </div>
                {outcomeNote && (
                  <div className="text-xs text-[#475569]">{outcomeNote}</div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-3 border-y border-[#E2E8F0] py-2.5 sm:py-3">
                <div>
                  <div className="text-[11px] text-[#64748B]">This Run</div>
                  <div className="font-mono tabular-nums text-base sm:text-lg font-bold text-[#0F172A]">
                    {displayScore}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#64748B]">Coins</div>
                  <div className="font-mono tabular-nums text-base sm:text-lg font-bold text-[#B45309]">
                    {displayCoins}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#64748B]">Top Best</div>
                  <div className="font-mono tabular-nums text-base sm:text-lg font-bold text-[#047857]">
                    {bestScore}
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handlePlayAgain}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold rounded-lg bg-[#E52521] text-white border-2 border-[#0F172A] shadow-[0_3px_0_#0F172A] hover:bg-[#C81E1E]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={() => setGameState('TITLE_MENU')}
                  className="flex-1 px-3 py-2.5 text-xs font-bold rounded-lg border-2 border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  Change Name
                </button>
              </div>

              {onOpenLeaderboard && (
                <button
                  type="button"
                  onClick={() => {
                    setIsFullscreen(false);
                    onOpenLeaderboard();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:underline"
                >
                  Open full Leaderboard
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Ergonomic Mobile Touch Controls (shown cleanly on smaller/touch screens when playing) */}
      {gameState === 'PLAYING' && (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 shrink-0 lg:hidden">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              startDuck();
            }}
            onPointerUp={endDuck}
            onPointerLeave={endDuck}
            onPointerCancel={endDuck}
            className={`${
              isShortLandscape ? 'h-10' : 'h-12 sm:h-14'
            } rounded-xl border-2 border-[#0F172A] bg-[#FBD000] active:bg-[#F59E0B] text-[#0F172A] font-bold text-sm inline-flex items-center justify-center gap-2 shadow-[0_3px_0_#0F172A] select-none touch-none`}
          >
            <ArrowDown className="w-4 h-4" />
            Drop
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              triggerJump();
            }}
            className={`${
              isShortLandscape ? 'h-10' : 'h-12 sm:h-14'
            } rounded-xl border-2 border-[#0F172A] bg-[#E52521] active:bg-[#C81E1E] text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-[0_3px_0_#0F172A] select-none touch-none`}
          >
            <ArrowUp className="w-4 h-4" />
            Jump
          </button>
        </div>
      )}

      {/* Local Leaderboard & Controls (hidden in fullscreen play mode for maximum canvas room) */}
      {!isFullscreen && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start pt-1">
          <div className="md:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="inline-flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                <Trophy className="w-4 h-4 text-[#D97706]" />
                Best Scores (1 per player)
              </h4>
              <div className="flex items-center gap-3">
                {onOpenLeaderboard && (
                  <button
                    type="button"
                    onClick={onOpenLeaderboard}
                    className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                  >
                    View full page
                  </button>
                )}
                {leaderboard.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      clearLeaderboard();
                      setLeaderboard([]);
                      onLeaderboardChange?.([]);
                    }}
                    className="text-xs text-[#64748B] hover:text-[#DC2626]"
                  >
                    Clear scores
                  </button>
                )}
              </div>
            </div>
            {leaderboard.length === 0 ? (
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-5 text-xs text-[#64748B]">
                Finish a run to record your name and score here.
              </div>
            ) : (
              <div className="rounded-lg border border-[#E2E8F0] overflow-hidden divide-y divide-[#E2E8F0]">
                {leaderboard.map((entry, idx) => (
                  <div
                    key={`${entry.name}-${entry.score}-${idx}`}
                    className="px-4 py-2.5 bg-white flex items-center justify-between gap-4 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono tabular-nums text-[#64748B] w-4">
                        {idx + 1}.
                      </span>
                      <span className="font-semibold text-[#0F172A] truncate">
                        {entry.name}
                      </span>
                      <span className="text-[#94A3B8] hidden sm:inline">{entry.date}</span>
                    </div>
                    <div className="flex items-center gap-4 shrink-0 font-mono tabular-nums">
                      <span className="text-[#B45309]">{entry.coins}c</span>
                      <span className="font-bold text-[#0F172A]">{entry.score}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-5 rounded-lg border border-[#E2E8F0] bg-[#FFFBEB] p-4 space-y-2 text-xs text-[#475569]">
            <div className="font-bold text-[#0F172A]">How to Play</div>
            <p>
              Tap <span className="font-semibold text-[#0F172A]">Jump</span>, tap the sky, or press{' '}
              <span className="font-mono font-semibold text-[#0F172A]">Space / ↑</span> to leap over Warp Pipes.
            </p>
            <p>
              Hold <span className="font-semibold text-[#0F172A]">Drop</span> (or{' '}
              <span className="font-mono font-semibold text-[#0F172A]">↓</span>) in mid-air to drop fast onto critters for{' '}
              <span className="font-semibold text-[#047857]">+100 pts</span>.
            </p>
            <p>
              Works in both <span className="font-semibold text-[#0F172A]">vertical &amp; horizontal</span> screen orientations—tap{' '}
              <span className="font-semibold text-[#0F172A]">Expand</span> for fullscreen play.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
