import { createAudio } from "./audio.ts";
import { drawGame } from "./draw.ts";
import { WORLD_H, createGame, step, type Game } from "./logic.ts";
import "./style.css";

const BEST_KEY = "flappy-bird-best";

function required<T extends Element>(element: T | null, name: string): T {
  if (!element) throw new Error(`Game markup is missing ${name}.`);
  return element;
}

const canvas = required(document.querySelector<HTMLCanvasElement>("#game"), "canvas");
const overlay = required(document.querySelector<HTMLElement>("#overlay"), "overlay");
const title = required(document.querySelector<HTMLElement>("#title"), "title");
const blurb = required(document.querySelector<HTMLElement>("#blurb"), "blurb");
const result = required(document.querySelector<HTMLElement>("#result"), "result");
const playButton = required(document.querySelector<HTMLButtonElement>("#play"), "play button");
const scoreboard = required(document.querySelector<HTMLElement>("#scoreboard"), "scoreboard");
const muteButton = required(document.querySelector<HTMLButtonElement>("#mute"), "mute button");

const context = canvas.getContext("2d");
if (!context) {
  title.textContent = "Can't start";
  blurb.textContent = "This browser can't draw the game canvas.";
  playButton.hidden = true;
  throw new Error("Canvas 2D is unavailable.");
}

const ctx: CanvasRenderingContext2D = context;
const audio = createAudio();

function readBest(): number {
  try {
    const value = Number(localStorage.getItem(BEST_KEY));
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}

function writeBest(best: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // Ignore storage failures; the in-memory best still shows this visit.
  }
}

let game: Game = createGame(360, readBest());
let queuedFlap = false;
let flash = 0;
let lastTime = 0;
let savedBest = game.best;

function medal(score: number): string {
  if (score >= 20) return "Gold crest";
  if (score >= 10) return "Silver crest";
  if (score >= 5) return "Bronze crest";
  return "";
}

function syncMute(): void {
  const muted = audio.muted();
  muteButton.setAttribute("aria-pressed", muted ? "true" : "false");
  muteButton.setAttribute("aria-label", muted ? "Unmute sound" : "Mute sound");
  muteButton.textContent = muted ? "Sound off" : "Sound on";
}

function syncHud(): void {
  scoreboard.hidden = game.phase !== "playing";
  scoreboard.textContent = String(game.score);
  overlay.hidden = game.phase === "playing";

  if (game.phase === "ready") {
    title.textContent = "Flappy Bird";
    blurb.textContent = "Tap, click, or press space. Slip through the gaps.";
    result.hidden = game.best <= 0;
    result.textContent = game.best > 0 ? `Best ${game.best}` : "";
    playButton.textContent = "Start flying";
  } else if (game.phase === "dead") {
    const gates = game.score === 1 ? "1 pipe" : `${game.score} pipes`;
    const crest = medal(game.score);
    title.textContent = "Down you go";
    blurb.textContent = crest ? `${crest}. You cleared ${gates}.` : `You cleared ${gates}.`;
    result.hidden = game.best <= 0;
    result.textContent = game.best > 0 ? `Best ${game.best}` : "";
    playButton.textContent = "Fly again";
  }
}

function resize(): void {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(rect.width * dpr));
  const height = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  game.worldW = (width / height) * WORLD_H;
}

function requestFlap(): void {
  if (game.phase === "dead") {
    game = createGame(game.worldW, game.best);
    syncHud();
  }
  queuedFlap = true;
  audio.resume();
}

function frame(now: number): void {
  if (!lastTime) lastTime = now;
  const dt = (now - lastTime) / 1000;
  lastTime = now;
  resize();
  const flap = queuedFlap;
  queuedFlap = false;
  const events = step(game, dt, flap);
  for (const event of events) {
    if (event === "flap") audio.flap();
    if (event === "score") {
      audio.score();
      flash = 1;
      if (game.best > savedBest) {
        savedBest = game.best;
        writeBest(game.best);
      }
    }
    if (event === "hit") audio.hit();
  }
  flash = Math.max(0, flash - dt * 3.2);
  const scale = canvas.height / WORLD_H;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  drawGame(ctx, game, flash);
  syncHud();
  requestAnimationFrame(frame);
}

playButton.addEventListener("click", (event) => {
  event.stopPropagation();
  requestFlap();
});

muteButton.addEventListener("click", (event) => {
  event.stopPropagation();
  audio.toggle();
  syncMute();
});

window.addEventListener("pointerdown", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (target.closest("button")) return;
  if (!target.closest("#stage")) return;
  event.preventDefault();
  requestFlap();
});

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  if (event.code !== "Space" && event.code !== "ArrowUp") return;
  event.preventDefault();
  requestFlap();
});

syncMute();
syncHud();
resize();
requestAnimationFrame(frame);
