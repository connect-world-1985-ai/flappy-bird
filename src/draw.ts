import { TUNING, WORLD_H, type Game } from "./logic.ts";

const CLOUDS = [
  { x: 70, y: 86, s: 1 },
  { x: 310, y: 140, s: 0.72 },
  { x: 560, y: 74, s: 1.18 },
  { x: 820, y: 168, s: 0.62 },
  { x: 1040, y: 96, s: 0.9 },
];

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
  ctx.beginPath();
  ctx.ellipse(x, y, 38 * scale, 16 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 24 * scale, y + 6 * scale, 26 * scale, 14 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 26 * scale, y + 8 * scale, 22 * scale, 12 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHills(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  shift: number,
  color: string,
  amplitude: number,
  base: number,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WORLD_H);
  for (let x = 0; x <= worldW; x += 16) {
    const y =
      base +
      Math.sin((x + shift) * 0.008) * amplitude +
      Math.sin((x + shift) * 0.019) * amplitude * 0.45;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(worldW, WORLD_H);
  ctx.closePath();
  ctx.fill();
}

function drawPipeColumn(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, capAtBottom: boolean): void {
  if (height <= 2) return;
  ctx.fillStyle = "#1f5c4c";
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = "#7dbea4";
  ctx.fillRect(x + 8, y, 16, height);
  ctx.fillStyle = "#163f36";
  ctx.fillRect(x + width - 10, y, 10, height);

  const capHeight = 26;
  const capY = capAtBottom ? y + height - capHeight : y;
  ctx.fillStyle = "#17493d";
  ctx.fillRect(x - 7, capY, width + 14, capHeight);
  ctx.fillStyle = "#d7f3e8";
  ctx.fillRect(x - 7, capY, width + 14, 5);
  ctx.fillStyle = "#0e2f28";
  ctx.fillRect(x - 7, capY + capHeight - 4, width + 14, 4);
}

function drawBird(ctx: CanvasRenderingContext2D, game: Game): void {
  const x = game.worldW * TUNING.birdXRatio;
  const rising = game.birdV < -40;
  const wing = Math.sin(game.elapsed * (rising ? 26 : 7));
  const angle =
    game.phase === "ready" ? -0.08 : Math.max(-0.55, Math.min(1.15, game.birdV / 680));

  ctx.save();
  ctx.translate(x, game.birdY);
  ctx.rotate(angle);

  ctx.fillStyle = "rgba(29, 26, 22, 0.18)";
  ctx.beginPath();
  ctx.ellipse(4, 20, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#e07a5f";
  ctx.beginPath();
  ctx.moveTo(-16, -2);
  ctx.lineTo(-32, -12);
  ctx.lineTo(-28, 6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#c4553d";
  ctx.beginPath();
  ctx.ellipse(-4, 6 - wing * 12, 15, 8, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f7f1e4";
  ctx.strokeStyle = "#1d1a16";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f2cc8f";
  ctx.beginPath();
  ctx.ellipse(3, 6, 11, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fffdf8";
  ctx.beginPath();
  ctx.arc(9, -4, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#1d1a16";
  ctx.beginPath();
  ctx.arc(11, -4, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#e9c46a";
  ctx.beginPath();
  ctx.moveTo(16, -1);
  ctx.lineTo(31, 4);
  ctx.lineTo(16, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawGame(ctx: CanvasRenderingContext2D, game: Game, flash: number): void {
  const { worldW } = game;
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  sky.addColorStop(0, "#1e4d63");
  sky.addColorStop(0.42, "#e08a74");
  sky.addColorStop(0.7, "#f2cc8f");
  sky.addColorStop(1, "#f6e4c4");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, worldW, WORLD_H);

  ctx.fillStyle = "#f6e2b8";
  ctx.beginPath();
  ctx.arc(worldW * 0.74, 150, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(246, 226, 184, 0.28)";
  ctx.beginPath();
  ctx.arc(worldW * 0.74, 150, 86, 0, Math.PI * 2);
  ctx.fill();

  const cloudDrift = (game.distance * 0.22) % 1200;
  ctx.fillStyle = "rgba(255, 248, 238, 0.88)";
  for (const cloud of CLOUDS) {
    const x = cloud.x - cloudDrift;
    drawCloud(ctx, x, cloud.y, cloud.s);
    drawCloud(ctx, x + 1200, cloud.y, cloud.s);
  }

  drawHills(ctx, worldW, game.distance * 0.28, "#3f6b58", 28, 430);
  drawHills(ctx, worldW, game.distance * 0.5, "#234838", 36, 478);

  for (const pipe of game.pipes) {
    const topHeight = pipe.gapY - TUNING.gap / 2;
    const bottomY = pipe.gapY + TUNING.gap / 2;
    const bottomHeight = WORLD_H - TUNING.ground - bottomY;
    drawPipeColumn(ctx, pipe.x, 0, TUNING.pipeWidth, topHeight, true);
    drawPipeColumn(ctx, pipe.x, bottomY, TUNING.pipeWidth, bottomHeight, false);
  }

  drawBird(ctx, game);

  const groundY = WORLD_H - TUNING.ground;
  ctx.fillStyle = "#6d8f62";
  ctx.fillRect(0, groundY, worldW, 20);
  ctx.fillStyle = "#c4844a";
  ctx.fillRect(0, groundY + 20, worldW, TUNING.ground - 20);
  ctx.fillStyle = "#a56d38";
  const stride = 32;
  const offset = -(game.distance % stride);
  for (let x = offset - stride; x < worldW + stride; x += stride) {
    ctx.fillRect(x, groundY + 40, 16, 6);
    ctx.beginPath();
    ctx.moveTo(x + 4, groundY + 18);
    ctx.lineTo(x + 10, groundY + 4);
    ctx.lineTo(x + 16, groundY + 18);
    ctx.fill();
  }
  ctx.fillStyle = "#58724e";
  ctx.fillRect(0, groundY, worldW, 6);

  if (flash > 0) {
    ctx.fillStyle = `rgba(255, 248, 238, ${flash * 0.35})`;
    ctx.fillRect(0, 0, worldW, WORLD_H);
  }
}
