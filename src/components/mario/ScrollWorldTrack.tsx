import React, { useEffect, useRef, useState } from 'react';
import { CoinSprite, FlagpoleSprite, HeroPose, HeroSprite, WarpPipeSprite } from './PixelSprites';
import { playCoinSound, playFlagpoleSound, playJumpSound, playPipeSound } from '../../lib/retroAudio';

export interface WorldStop {
  id: string;
  label: string;
  world: string;
  progress: number; // 0 to 1
  color: 'green' | 'blue' | 'rose' | 'gold';
}

export const WORLD_STOPS: WorldStop[] = [
  { id: 'projects', label: 'Projects', world: '1-2', progress: 0.30, color: 'green' },
  { id: 'open-source', label: 'PRs', world: '1-3', progress: 0.58, color: 'blue' },
  { id: 'skills', label: 'Skills', world: '1-4', progress: 0.80, color: 'gold' },
];

interface ScrollWorldTrackProps {
  soundEnabled: boolean;
  gamePlaying?: boolean;
  onCoinCollected: (id: string) => void;
  collectedCoins: Set<string>;
  onReachFinish: () => void;
}

export default function ScrollWorldTrack({
  soundEnabled,
  gamePlaying = false,
  onCoinCollected,
  collectedCoins,
  onReachFinish,
}: ScrollWorldTrackProps) {
  const [progress, setProgress] = useState(0);
  const [facing, setFacing] = useState<'right' | 'left'>('right');
  const [pose, setPose] = useState<HeroPose>('idle');
  const [manualJump, setManualJump] = useState(false);
  const [popId, setPopId] = useState<string | null>(null);

  const prevScrollRef = useRef(0);
  const idleTimerRef = useRef<number | null>(null);
  const finishTriggeredRef = useRef(false);
  const soundRef = useRef(soundEnabled);
  const collectedRef = useRef(collectedCoins);
  const gamePlayingRef = useRef(gamePlaying);

  soundRef.current = soundEnabled;
  collectedRef.current = collectedCoins;
  gamePlayingRef.current = gamePlaying;

  useEffect(() => {
    let raf = 0;

    const updateFromScroll = () => {
      const y = window.scrollY;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const nextProgress = Math.max(0, Math.min(1, y / maxScroll));
      const delta = y - prevScrollRef.current;

      if (Math.abs(delta) > 0.5) {
        setFacing(delta > 0 ? 'right' : 'left');
        const step = Math.floor(y / 26) % 2;
        setPose(step === 0 ? 'run1' : 'run2');

        if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = window.setTimeout(() => {
          setPose('idle');
        }, 160);
      }

      prevScrollRef.current = y;
      setProgress(nextProgress);

      // Collect coins when hero passes milestone pipes
      WORLD_STOPS.forEach((stop) => {
        if (Math.abs(nextProgress - stop.progress) < 0.045 && !collectedRef.current.has(stop.id)) {
          onCoinCollected(stop.id);
          playCoinSound(soundRef.current);
          setPopId(stop.id);
          window.setTimeout(() => setPopId((curr) => (curr === stop.id ? null : curr)), 650);
        }
      });

      // Trigger flagpole finish chime once when reaching bottom
      if (nextProgress >= 0.96 && !finishTriggeredRef.current) {
        finishTriggeredRef.current = true;
        onReachFinish();
        playFlagpoleSound(soundRef.current);
      } else if (nextProgress < 0.85) {
        finishTriggeredRef.current = false;
      }
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(updateFromScroll);
    };

    updateFromScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    };
  }, [onCoinCollected, onReachFinish]);

  // Allow pressing Space (when not typing in an input) to make the hero jump!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || gamePlayingRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      e.preventDefault();
      setManualJump(true);
      playJumpSound(soundRef.current);
      window.setTimeout(() => setManualJump(false), 380);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Compute hero auto-hop arc whenever passing directly over a Warp Pipe
  let pipeHopPx = 0;
  WORLD_STOPS.forEach((stop) => {
    const dist = Math.abs(progress - stop.progress);
    if (dist < 0.05) {
      const normalized = 1 - dist / 0.05;
      pipeHopPx = Math.max(pipeHopPx, Math.sin(normalized * (Math.PI / 2)) * 42);
    }
  });

  const isAirborne = manualJump || pipeHopPx > 8;
  const effectivePose: HeroPose = isAirborne ? 'jump' : pose;
  const totalJumpY = pipeHopPx + (manualJump ? 42 : 0);

  // Biome shifts smoothly with scroll progress so the track matches the world you're in!
  const isUnderground = progress >= 0.36 && progress < 0.64;
  const isCastle = progress >= 0.80;

  const groundClass = isUnderground
    ? 'mario-brick-underground'
    : isCastle
      ? 'mario-brick-castle'
      : 'mario-brick-overworld';

  const heroLeftPercent = 3 + progress * 90;

  const jumpToSection = (stop: WorldStop) => {
    playPipeSound(soundEnabled);
    const el = document.getElementById(stop.id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const triggerTapJump = () => {
    setManualJump(true);
    playJumpSound(soundEnabled);
    window.setTimeout(() => setManualJump(false), 380);
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 pointer-events-none select-none"
      aria-label="Interactive scroll-driven game track"
    >
      {/* Subtle transparent horizon gradient so page content never collides harshly */}
      <div className="max-w-7xl mx-auto relative h-[64px] sm:h-[78px] px-3">
        {/* Progress rail hint along top of ground */}
        <div
          className="absolute left-0 right-0 bottom-0 h-[3px] bg-black/15"
          aria-hidden="true"
        >
          <div
            className="h-full bg-[#FBD000] transition-all duration-100"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>

        {/* Warp Pipe Milestone Markers */}
        {WORLD_STOPS.map((stop) => {
          const leftPct = 3 + stop.progress * 90;
          const gotCoin = collectedCoins.has(stop.id);
          return (
            <div
              key={stop.id}
              className="absolute bottom-0 -translate-x-1/2 flex flex-col items-center pointer-events-auto"
              style={{ left: `${leftPct}%` }}
            >
              {/* Floating Coin above pipe until collected */}
              {!gotCoin && (
                <div className="mb-1 animate-bounce">
                  <CoinSprite className="w-3.5 h-4 sm:w-4 sm:h-5" />
                </div>
              )}
              {popId === stop.id && (
                <div className="font-pixel text-[10px] text-[#FBD000] drop-shadow-[0_1px_0_#0F172A] mb-1">
                  +100
                </div>
              )}
              <button
                type="button"
                onClick={() => jumpToSection(stop)}
                className="group flex flex-col items-center focus:outline-none"
                title={`Jump to ${stop.label}`}
              >
                <span className="hidden sm:block mb-0.5 px-1.5 py-0.5 rounded bg-[#0F172A]/90 text-[9px] font-pixel text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                  {stop.label}
                </span>
                <WarpPipeSprite
                  color={stop.color}
                  className="w-7 h-8 sm:w-8 sm:h-9 transition-transform group-hover:-translate-y-0.5"
                />
              </button>
            </div>
          );
        })}

        {/* Goal Flagpole at the end of the portfolio */}
        <div
          className="absolute bottom-0 -translate-x-1/2 pointer-events-auto"
          style={{ left: '95.5%' }}
        >
          <button
            type="button"
            onClick={() => {
              playFlagpoleSound(soundEnabled);
              document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
            }}
            title="Jump to Finish / Contact"
            className="focus:outline-none"
          >
            <FlagpoleSprite className="w-8 h-16 sm:w-10 sm:h-20" />
          </button>
        </div>

        {/* Scroll-Driven Hero Character */}
        <button
          type="button"
          onClick={triggerTapJump}
          title="Click or press Space to jump"
          className="absolute bottom-0 -translate-x-1/2 pointer-events-auto focus:outline-none cursor-pointer"
          style={{
            left: `${heroLeftPercent}%`,
            transform: `translate(-50%, ${-totalJumpY}px)`,
            transition: manualJump
              ? 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)'
              : 'transform 70ms linear',
          }}
        >
          <HeroSprite
            pose={effectivePose}
            facing={facing}
            className="w-9 h-12 sm:w-11 sm:h-14 drop-shadow-[0_2px_0_rgba(15,23,42,0.5)]"
          />
        </button>
      </div>

      {/* Classic Grass & Brick Ground Floor */}
      <div className={`w-full h-[22px] sm:h-[26px] border-t-2 border-[#0F172A] ${groundClass}`} />
    </div>
  );
}
