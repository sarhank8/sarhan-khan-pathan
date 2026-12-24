let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return null;
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freqStart: number,
  freqEnd: number,
  duration: number,
  type: OscillatorType = 'square',
  gainPeak = 0.05,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playCoinSound(enabled: boolean) {
  if (!enabled) return;
  playTone(987.77, 987.77, 0.08, 'square', 0.045, 0);
  playTone(1318.51, 1318.51, 0.22, 'square', 0.04, 0.075);
}

export function playJumpSound(enabled: boolean) {
  if (!enabled) return;
  playTone(220, 620, 0.14, 'square', 0.035, 0);
}

export function playPipeSound(enabled: boolean) {
  if (!enabled) return;
  playTone(340, 140, 0.11, 'sawtooth', 0.03, 0);
  playTone(290, 120, 0.11, 'sawtooth', 0.03, 0.09);
  playTone(240, 100, 0.12, 'sawtooth', 0.03, 0.18);
}

export function playFlagpoleSound(enabled: boolean) {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    playTone(n, n, 0.11, 'triangle', 0.055, idx * 0.075);
  });
}
