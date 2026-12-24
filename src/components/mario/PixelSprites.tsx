import React from 'react';

export type HeroPose = 'idle' | 'run1' | 'run2' | 'jump';

interface HeroSpriteProps {
  pose: HeroPose;
  facing: 'right' | 'left';
  className?: string;
}

/**
 * Crisp 12x16 pixel-art side-scroller hero inspired by classic NES platformers.
 * Renders cleanly at any scale using shapeRendering="crispEdges".
 */
export function HeroSprite({ pose, facing, className = 'w-11 h-14' }: HeroSpriteProps) {
  const isRun1 = pose === 'run1';
  const isRun2 = pose === 'run2';
  const isJump = pose === 'jump';

  return (
    <svg
      viewBox="0 0 12 16"
      className={className}
      style={{ transform: facing === 'left' ? 'scaleX(-1)' : undefined }}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Red Cap */}
      <rect x="3" y="0" width="5" height="1" fill="#E52521" />
      <rect x="2" y="1" width="9" height="1" fill="#E52521" />
      {/* Hair & Face */}
      <rect x="2" y="2" width="3" height="1" fill="#6B3E26" />
      <rect x="5" y="2" width="2" height="1" fill="#FBD000" />
      <rect x="5" y="2" width="3" height="1" fill="#FFCC99" />
      <rect x="8" y="2" width="1" height="1" fill="#1F1F1F" />
      <rect x="9" y="2" width="1" height="1" fill="#FFCC99" />
      <rect x="1" y="3" width="1" height="2" fill="#6B3E26" />
      <rect x="2" y="3" width="1" height="1" fill="#FFCC99" />
      <rect x="3" y="3" width="1" height="1" fill="#6B3E26" />
      <rect x="4" y="3" width="4" height="1" fill="#FFCC99" />
      <rect x="8" y="3" width="1" height="1" fill="#1F1F1F" />
      <rect x="9" y="3" width="2" height="1" fill="#FFCC99" />
      {/* Mustache & Nose */}
      <rect x="2" y="4" width="1" height="1" fill="#6B3E26" />
      <rect x="3" y="4" width="1" height="1" fill="#FFCC99" />
      <rect x="4" y="4" width="2" height="1" fill="#6B3E26" />
      <rect x="6" y="4" width="3" height="1" fill="#FFCC99" />
      <rect x="9" y="4" width="3" height="1" fill="#FFCC99" />
      <rect x="2" y="5" width="2" height="1" fill="#6B3E26" />
      <rect x="4" y="5" width="3" height="1" fill="#FFCC99" />
      <rect x="7" y="5" width="4" height="1" fill="#3B2314" />
      <rect x="3" y="6" width="7" height="1" fill="#FFCC99" />

      {/* Red Shirt & Blue Overalls */}
      <rect x="2" y="7" width="2" height="1" fill="#E52521" />
      <rect x="4" y="7" width="1" height="1" fill="#049CD8" />
      <rect x="5" y="7" width="2" height="1" fill="#E52521" />
      <rect x="7" y="7" width="1" height="1" fill="#049CD8" />
      <rect x="8" y="7" width="2" height="1" fill="#E52521" />

      {/* Arms (shift on jump/run) */}
      {isJump ? (
        <>
          <rect x="0" y="7" width="2" height="2" fill="#E52521" />
          <rect x="0" y="6" width="1" height="1" fill="#FFCC99" />
          <rect x="10" y="5" width="2" height="2" fill="#E52521" />
          <rect x="11" y="4" width="1" height="1" fill="#FFCC99" />
        </>
      ) : isRun1 ? (
        <>
          <rect x="1" y="8" width="2" height="2" fill="#E52521" />
          <rect x="0" y="9" width="2" height="1" fill="#FFCC99" />
          <rect x="9" y="8" width="2" height="1" fill="#E52521" />
          <rect x="10" y="8" width="2" height="1" fill="#FFCC99" />
        </>
      ) : (
        <>
          <rect x="1" y="8" width="2" height="2" fill="#E52521" />
          <rect x="1" y="10" width="2" height="1" fill="#FFCC99" />
          <rect x="9" y="8" width="2" height="2" fill="#E52521" />
          <rect x="9" y="10" width="2" height="1" fill="#FFCC99" />
        </>
      )}

      {/* Torso Overalls + Gold Buttons */}
      <rect x="3" y="8" width="6" height="2" fill="#049CD8" />
      <rect x="4" y="8" width="1" height="1" fill="#E52521" />
      <rect x="7" y="8" width="1" height="1" fill="#E52521" />
      <rect x="4" y="9" width="1" height="1" fill="#FBD000" />
      <rect x="7" y="9" width="1" height="1" fill="#FBD000" />
      <rect x="3" y="10" width="6" height="2" fill="#049CD8" />

      {/* Legs & Brown Boots */}
      {isJump ? (
        <>
          <rect x="2" y="11" width="3" height="2" fill="#049CD8" />
          <rect x="1" y="12" width="2" height="2" fill="#6B3E26" />
          <rect x="7" y="11" width="3" height="2" fill="#049CD8" />
          <rect x="9" y="12" width="2" height="2" fill="#6B3E26" />
        </>
      ) : isRun1 ? (
        <>
          <rect x="1" y="12" width="3" height="2" fill="#049CD8" />
          <rect x="0" y="14" width="3" height="2" fill="#6B3E26" />
          <rect x="7" y="12" width="3" height="2" fill="#049CD8" />
          <rect x="8" y="14" width="4" height="2" fill="#6B3E26" />
        </>
      ) : isRun2 ? (
        <>
          <rect x="2" y="12" width="3" height="2" fill="#049CD8" />
          <rect x="2" y="14" width="3" height="2" fill="#6B3E26" />
          <rect x="6" y="12" width="3" height="2" fill="#049CD8" />
          <rect x="6" y="14" width="4" height="2" fill="#6B3E26" />
        </>
      ) : (
        <>
          <rect x="2" y="12" width="3" height="2" fill="#049CD8" />
          <rect x="1" y="14" width="4" height="2" fill="#6B3E26" />
          <rect x="7" y="12" width="3" height="2" fill="#049CD8" />
          <rect x="7" y="14" width="4" height="2" fill="#6B3E26" />
        </>
      )}
    </svg>
  );
}

export function CoinSprite({ className = 'w-5 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 14" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="0" width="6" height="1" fill="#92400E" />
      <rect x="1" y="1" width="1" height="1" fill="#92400E" />
      <rect x="8" y="1" width="1" height="1" fill="#92400E" />
      <rect x="0" y="2" width="1" height="10" fill="#92400E" />
      <rect x="9" y="2" width="1" height="10" fill="#92400E" />
      <rect x="1" y="12" width="1" height="1" fill="#92400E" />
      <rect x="8" y="12" width="1" height="1" fill="#92400E" />
      <rect x="2" y="13" width="6" height="1" fill="#92400E" />
      <rect x="2" y="1" width="6" height="12" fill="#FBD000" />
      <rect x="1" y="2" width="8" height="10" fill="#FBD000" />
      <rect x="2" y="2" width="1" height="9" fill="#FFF7B2" />
      <rect x="4" y="3" width="2" height="8" fill="#D97706" />
      <rect x="4" y="3" width="1" height="7" fill="#FEF08A" />
    </svg>
  );
}

export function WarpPipeSprite({
  color = 'green',
  className = 'w-9 h-10',
}: {
  color?: 'green' | 'blue' | 'rose' | 'gold';
  className?: string;
}) {
  const palette = {
    green: { rim: '#43B047', light: '#86EFAC', dark: '#166534' },
    blue: { rim: '#2563EB', light: '#93C5FD', dark: '#1E3A8A' },
    rose: { rim: '#E11D48', light: '#FDA4AF', dark: '#881337' },
    gold: { rim: '#F59E0B', light: '#FDE68A', dark: '#92400E' },
  }[color];

  return (
    <svg viewBox="0 0 18 18" className={className} shapeRendering="crispEdges" aria-hidden="true">
      {/* Top Rim */}
      <rect x="0" y="0" width="18" height="6" fill="#0F172A" />
      <rect x="1" y="1" width="16" height="4" fill={palette.rim} />
      <rect x="2" y="1" width="3" height="4" fill={palette.light} />
      <rect x="13" y="1" width="4" height="4" fill={palette.dark} />
      {/* Body */}
      <rect x="2" y="6" width="14" height="12" fill="#0F172A" />
      <rect x="3" y="6" width="12" height="12" fill={palette.rim} />
      <rect x="4" y="6" width="2" height="12" fill={palette.light} />
      <rect x="12" y="6" width="3" height="12" fill={palette.dark} />
    </svg>
  );
}

export function CloudSprite({ className = 'w-20 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 12" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="8" y="0" width="8" height="2" fill="#FFFFFF" />
      <rect x="4" y="2" width="16" height="2" fill="#FFFFFF" />
      <rect x="1" y="4" width="22" height="6" fill="#FFFFFF" />
      <rect x="0" y="6" width="24" height="4" fill="#FFFFFF" />
      <rect x="2" y="10" width="20" height="2" fill="#DBEAFE" />
    </svg>
  );
}

export function QuestionBlockButton({
  label,
  hit,
  onClick,
  size = 'md',
}: {
  label?: string;
  hit?: boolean;
  onClick: () => void;
  size?: 'sm' | 'md';
}) {
  const dims = size === 'sm' ? 'w-10 h-10 text-base' : 'w-12 h-12 text-xl';
  return (
    <button
      onClick={onClick}
      type="button"
      title={label || 'Hit block for coin'}
      className={`${dims} relative rounded-[4px] border-2 border-[#0F172A] font-pixel font-bold flex items-center justify-center transition-transform duration-150 select-none ${
        hit
          ? 'bg-[#B45309] text-[#FEF3C7] -translate-y-1 shadow-[0_3px_0_#0F172A]'
          : 'bg-[#FBD000] text-[#78350F] hover:-translate-y-1 active:translate-y-0 shadow-[0_4px_0_#0F172A]'
      }`}
    >
      <span className="absolute top-1 left-1 w-1 h-1 bg-[#78350F]/60" />
      <span className="absolute top-1 right-1 w-1 h-1 bg-[#78350F]/60" />
      <span className="absolute bottom-1 left-1 w-1 h-1 bg-[#78350F]/60" />
      <span className="absolute bottom-1 right-1 w-1 h-1 bg-[#78350F]/60" />
      <span className="relative leading-none">{hit ? '★' : '?'}</span>
    </button>
  );
}

export function FlagpoleSprite({ className = 'w-12 h-24' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 44" className={className} shapeRendering="crispEdges" aria-hidden="true">
      {/* Pole */}
      <rect x="11" y="4" width="2" height="36" fill="#E2E8F0" />
      <rect x="12" y="4" width="1" height="36" fill="#94A3B8" />
      {/* Gold Top Ball */}
      <rect x="9" y="1" width="6" height="4" fill="#0F172A" />
      <rect x="10" y="2" width="4" height="2" fill="#FBD000" />
      {/* Flag */}
      <rect x="2" y="6" width="9" height="8" fill="#0F172A" />
      <rect x="3" y="7" width="8" height="6" fill="#43B047" />
      <rect x="5" y="9" width="3" height="2" fill="#FFFFFF" />
      {/* Base Block */}
      <rect x="8" y="39" width="8" height="5" fill="#0F172A" />
      <rect x="9" y="40" width="6" height="3" fill="#B45309" />
      <rect x="10" y="41" width="2" height="1" fill="#F59E0B" />
    </svg>
  );
}
