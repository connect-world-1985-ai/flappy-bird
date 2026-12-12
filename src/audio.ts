const MUTE_KEY = "flappy-bird-muted";

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch {
    // Private browsing can block storage; sound still toggles for this visit.
  }
}

export type GameAudio = {
  muted: () => boolean;
  toggle: () => boolean;
  resume: () => void;
  flap: () => void;
  score: () => void;
  hit: () => void;
};

export function createAudio(): GameAudio {
  let muted = readMuted();
  let context: AudioContext | null = null;

  function ensure(): AudioContext | null {
    if (muted) return null;
    const AudioCtx = window.AudioContext;
    if (!context) context = new AudioCtx();
    if (context.state === "suspended") void context.resume();
    return context;
  }

  function tone(frequency: number, duration: number, type: OscillatorType, volume: number): void {
    const audio = ensure();
    if (!audio) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + duration);
  }

  return {
    muted: () => muted,
    toggle: () => {
      muted = !muted;
      writeMuted(muted);
      return muted;
    },
    resume: () => {
      ensure();
    },
    flap: () => tone(620, 0.09, "square", 0.045),
    score: () => tone(880, 0.12, "triangle", 0.06),
    hit: () => tone(110, 0.28, "sawtooth", 0.05),
  };
}
