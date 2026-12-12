import assert from "node:assert/strict";
import { test } from "node:test";
import { TUNING, birdHits, createGame, step, type Game } from "../src/logic.ts";

const centered = () => 0.5;

function start(worldW = 420): Game {
  const game = createGame(worldW, 3);
  step(game, 1 / 60, true, centered);
  return game;
}

test("a flap leaves the title bob and sends the bird upward", () => {
  const game = createGame(420, 0);
  const idle = step(game, 1 / 60, false, centered);
  assert.deepEqual(idle, []);
  assert.equal(game.phase, "ready");

  const events = step(game, 1 / 60, true, centered);
  assert.deepEqual(events, ["flap"]);
  assert.equal(game.phase, "playing");
  assert.ok(game.birdV < -300);
});

test("never flapping after the start hits the ground", () => {
  const game = start();
  let time = 0;
  while (game.phase === "playing" && time < 4) {
    step(game, 1 / 60, false, centered);
    time += 1 / 60;
  }
  assert.equal(game.phase, "dead");
  assert.ok(birdHits(game));
});

test("passing a pipe scores once and raises the best", () => {
  const game = createGame(360, 0);
  game.phase = "playing";
  game.birdY = 260;
  game.birdV = 0;
  game.pipes = [{ x: 0, gapY: 260, scored: false }];
  const events = step(game, 1 / 60, false, centered);
  assert.ok(events.includes("score"));
  assert.equal(game.score, 1);
  assert.equal(game.best, 1);
  assert.equal(game.pipes[0]?.scored, true);

  step(game, 1 / 60, true, centered);
  assert.equal(game.score, 1);
});

test("a pipe through the bird ends the run", () => {
  const game = createGame(360, 4);
  game.phase = "playing";
  game.birdY = 120;
  game.birdV = 0;
  game.pipes = [{ x: game.worldW * TUNING.birdXRatio - 20, gapY: 420, scored: false }];
  const events = step(game, 1 / 120, false, centered);
  assert.ok(events.includes("hit"));
  assert.equal(game.phase, "dead");
  assert.equal(game.best, 4);
});

test("a steady pilot clears several centered gaps", () => {
  const game = start(480);
  let time = 0;
  let cooldown = 0;
  while (game.phase === "playing" && time < 22) {
    const upcoming = game.pipes.find((pipe) => pipe.x + TUNING.pipeWidth > game.worldW * TUNING.birdXRatio);
    const target = upcoming ? upcoming.gapY : game.baseY;
    const flap = cooldown <= 0 && game.birdY > target + 28;
    if (flap) cooldown = 0.22;
    step(game, 1 / 60, flap, centered);
    cooldown -= 1 / 60;
    time += 1 / 60;
  }
  assert.equal(game.phase, "playing");
  assert.ok(game.score >= 5, `expected at least 5 pipes, cleared ${game.score}`);
});
