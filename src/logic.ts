export const WORLD_H = 640;

export const TUNING = {
  gravity: 1400,
  flapVelocity: -430,
  maxFall: 680,
  scroll: 168,
  pipeWidth: 78,
  pipeSpacing: 300,
  gap: 220,
  ground: 108,
  birdWidth: 48,
  birdHeight: 34,
  birdXRatio: 0.28,
  hitInset: 7,
} as const;

export type Phase = "ready" | "playing" | "dead";

export type Pipe = {
  x: number;
  gapY: number;
  scored: boolean;
};

export type Game = {
  phase: Phase;
  baseY: number;
  birdY: number;
  birdV: number;
  worldW: number;
  pipes: Pipe[];
  score: number;
  best: number;
  distance: number;
  elapsed: number;
};

export type StepEvent = "flap" | "score" | "hit";

export type Rect = { x: number; y: number; w: number; h: number };

export function createGame(worldW: number, best = 0): Game {
  const baseY = (WORLD_H - TUNING.ground) / 2;
  return {
    phase: "ready",
    baseY,
    birdY: baseY,
    birdV: 0,
    worldW,
    pipes: [],
    score: 0,
    best,
    distance: 0,
    elapsed: 0,
  };
}

export function birdX(game: Game): number {
  return game.worldW * TUNING.birdXRatio;
}

export function birdBox(game: Game): Rect {
  const inset = TUNING.hitInset;
  return {
    x: birdX(game) - TUNING.birdWidth / 2 + inset,
    y: game.birdY - TUNING.birdHeight / 2 + inset,
    w: TUNING.birdWidth - inset * 2,
    h: TUNING.birdHeight - inset * 2,
  };
}

export function pipeRects(pipe: Pipe): Rect[] {
  const halfGap = TUNING.gap / 2;
  const topHeight = pipe.gapY - halfGap;
  const bottomY = pipe.gapY + halfGap;
  const bottomHeight = WORLD_H - TUNING.ground - bottomY;
  return [
    { x: pipe.x, y: 0, w: TUNING.pipeWidth, h: Math.max(0, topHeight) },
    { x: pipe.x, y: bottomY, w: TUNING.pipeWidth, h: Math.max(0, bottomHeight) },
  ];
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function birdHits(game: Game): boolean {
  if (game.birdY + TUNING.birdHeight / 2 >= WORLD_H - TUNING.ground) return true;
  const box = birdBox(game);
  for (const pipe of game.pipes) {
    for (const rect of pipeRects(pipe)) {
      if (rect.h > 0 && rectsOverlap(box, rect)) return true;
    }
  }
  return false;
}

function spawnPipe(rng: () => number, x: number): Pipe {
  const halfGap = TUNING.gap / 2;
  const min = halfGap + 56;
  const max = WORLD_H - TUNING.ground - halfGap - 56;
  return {
    x,
    gapY: min + rng() * (max - min),
    scored: false,
  };
}

export function step(game: Game, dt: number, flap: boolean, rng: () => number = Math.random): StepEvent[] {
  const events: StepEvent[] = [];
  const frame = Math.min(Math.max(dt, 0), 0.034);
  game.elapsed += frame;

  if (game.phase === "dead") {
    game.birdV = Math.min(TUNING.maxFall, game.birdV + TUNING.gravity * frame);
    game.birdY += game.birdV * frame;
    const floor = WORLD_H - TUNING.ground - TUNING.birdHeight / 2;
    if (game.birdY > floor) {
      game.birdY = floor;
      game.birdV = 0;
    }
    return events;
  }

  if (flap) {
    game.phase = "playing";
    game.birdV = TUNING.flapVelocity;
    events.push("flap");
  }

  if (game.phase === "ready") {
    game.birdY = game.baseY + Math.sin(game.elapsed * 2.6) * 8;
    game.birdV = 0;
    return events;
  }

  game.birdV = Math.min(TUNING.maxFall, game.birdV + TUNING.gravity * frame);
  game.birdY += game.birdV * frame;
  const ceiling = TUNING.birdHeight / 2 + 4;
  if (game.birdY < ceiling) {
    game.birdY = ceiling;
    if (game.birdV < 0) game.birdV = 0;
  }

  const dx = TUNING.scroll * frame;
  game.distance += dx;
  const passedAt = birdX(game) - TUNING.birdWidth / 2;
  for (const pipe of game.pipes) {
    pipe.x -= dx;
    if (!pipe.scored && pipe.x + TUNING.pipeWidth < passedAt) {
      pipe.scored = true;
      game.score += 1;
      if (game.score > game.best) game.best = game.score;
      events.push("score");
    }
  }
  game.pipes = game.pipes.filter((pipe) => pipe.x + TUNING.pipeWidth > -24);

  const last = game.pipes[game.pipes.length - 1];
  if (!last || last.x < game.worldW - TUNING.pipeSpacing) {
    const x = last ? last.x + TUNING.pipeSpacing : game.worldW + 180;
    game.pipes.push(spawnPipe(rng, x));
  }

  if (birdHits(game)) {
    game.phase = "dead";
    events.push("hit");
  }

  return events;
}
