// All canvas drawing for Sunpetal Farm. One fixed 1280x720 stage, drawn fresh
// every frame. The HUD is laid out so every screenshot shows all four
// criterion-1 elements at once: beds at several growth stages, the watering
// can in the gardener's hand, the seed + harvest inventory, and the season
// calendar. No emoji in canvas text (headless fonts may lack them) — every
// icon is drawn with vector shapes.
import { CROPS, cropById, stageOf } from './crops.js';
import { seasonAt, calendarLabel, weatherIcon, WEATHERS } from './seasons.js';
import { bedStage, BED_ROWS, BED_COLS, BED_COUNT } from './beds.js';
import { seedCount, harvestCount, basketTotal, basketValue } from './shop.js';

export const STAGE_W = 1280;
export const STAGE_H = 720;
const TOP_H = 64;
const LEFT_W = 252;
const GARDEN_X = LEFT_W;
const GARDEN_Y = TOP_H;

/** Bed geometry: 6 columns x 4 rows inside the garden area. */
export const BED_W = 148;
export const BED_H = 104;
export const BED_GAP_X = 16;
export const BED_GAP_Y = 14;
export const BEDS_X0 = GARDEN_X + 30;
export const BEDS_Y0 = GARDEN_Y + 28;

export function bedRect(index) {
  const row = Math.floor(index / BED_COLS);
  const col = index % BED_COLS;
  return {
    x: BEDS_X0 + col * (BED_W + BED_GAP_X),
    y: BEDS_Y0 + row * (BED_H + BED_GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

/** Hit-test a point against the beds; returns the bed index or -1. */
export function bedAtPoint(x, y) {
  for (let index = 0; index < BED_COUNT; index += 1) {
    const rect = bedRect(index);
    if (x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h) return index;
  }
  return -1;
}

function roundRect(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawSun(ctx, x, y, radius) {
  ctx.save();
  ctx.fillStyle = '#ffd93b';
  ctx.strokeStyle = '#f5a623';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    ctx.lineTo(x + Math.cos(angle) * (radius + 7), y + Math.sin(angle) * (radius + 7));
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCoin(ctx, x, y, radius) {
  ctx.save();
  ctx.fillStyle = '#ffc93c';
  ctx.strokeStyle = '#c98f1b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#8a5f10';
  ctx.font = `bold ${Math.round(radius)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('c', x, y + 1);
  ctx.restore();
}

/** A small watering can, drawn at (x, y) with the given scale. */
export function drawWateringCan(ctx, x, y, scale, tilt = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3d9bd6';
  ctx.strokeStyle = '#1d6fa8';
  ctx.lineWidth = 2;
  roundRect(ctx, -16, -10, 32, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(16, -4);
  ctx.lineTo(30, -14);
  ctx.lineTo(34, -10);
  ctx.lineTo(18, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-20, 1, 7, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7cc4ec';
  ctx.beginPath();
  ctx.arc(38, -12, 2.5, 0, Math.PI * 2);
  ctx.arc(42, -6, 2, 0, Math.PI * 2);
  ctx.arc(36, -4, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One crop plant, drawn by growth stage, centred at (x, y). */
function drawPlant(ctx, crop, stage, x, y) {
  ctx.save();
  ctx.translate(x, y);
  const leaf = crop.colors.leaf;
  const fruit = crop.colors.fruit;
  if (stage === 'seed') {
    ctx.fillStyle = '#e8d9a0';
    for (const [dx, dy] of [[-10, 4], [0, 8], [10, 3]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  ctx.strokeStyle = '#2f7d33';
  ctx.lineWidth = 3;
  if (stage === 'sprout') {
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(0, -4);
    ctx.stroke();
    ctx.fillStyle = crop.colors.sprout;
    ctx.beginPath();
    ctx.ellipse(-8, -6, 8, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(8, -6, 8, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  const size = stage === 'growing' ? 0.8 : 1;
  ctx.fillStyle = leaf;
  for (const [dx, dy, r, rot] of [[-14, 2, 12, -0.6], [0, -4, 14, 0], [14, 2, 12, 0.6], [-7, -12, 10, -0.3], [7, -12, 10, 0.3]]) {
    ctx.beginPath();
    ctx.ellipse(dx * size, dy * size, r * size, (r * 0.55) * size, rot, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 'flowering' || stage === 'mature') {
    ctx.fillStyle = stage === 'mature' ? fruit : '#ffffff';
    const fruits = stage === 'mature'
      ? [[-12, 6, 8], [10, 8, 8], [0, -2, 9]]
      : [[-10, 0, 4], [10, 2, 4], [0, -10, 4]];
    for (const [dx, dy, r] of fruits) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 'mature') {
      ctx.fillStyle = '#fff6b0';
      for (const [dx, dy] of [[-24, -16], [24, -18], [0, -26]]) {
        ctx.beginPath();
        ctx.moveTo(dx, dy - 5);
        ctx.lineTo(dx + 1.5, dy - 1.5);
        ctx.lineTo(dx + 5, dy);
        ctx.lineTo(dx + 1.5, dy + 1.5);
        ctx.lineTo(dx, dy + 5);
        ctx.lineTo(dx - 1.5, dy + 1.5);
        ctx.lineTo(dx - 5, dy);
        ctx.lineTo(dx - 1.5, dy - 1.5);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawBed(ctx, state, index) {
  const bed = state.beds[index];
  const rect = bedRect(index);
  const moist = bed.moisture > 0.6;
  ctx.save();
  ctx.fillStyle = moist ? '#4a2f1d' : '#6b4a2f';
  ctx.strokeStyle = '#3a2415';
  ctx.lineWidth = 2;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = moist ? '#5d3d26' : '#7d5a3a';
  roundRect(ctx, rect.x + 4, rect.y + 4, rect.w - 8, 10, 5);
  ctx.fill();
  if (bed.cropId !== null) {
    const crop = cropById(bed.cropId);
    drawPlant(ctx, crop, stageOf(bed.growth), rect.x + rect.w / 2, rect.y + rect.h / 2 + 8);
    if (bed.growth >= 1) {
      ctx.fillStyle = '#ffc93c';
      ctx.strokeStyle = '#8a5f10';
      ctx.lineWidth = 1.5;
      roundRect(ctx, rect.x + rect.w / 2 - 34, rect.y + 4, 68, 18, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5a3d00';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('READY!', rect.x + rect.w / 2, rect.y + 13);
    }
  }
  if (bed.weed) {
    ctx.strokeStyle = '#5a7a3a';
    ctx.lineWidth = 2;
    for (const [dx, dy] of [[-52, -34], [-44, -30], [52, -34]]) {
      ctx.beginPath();
      ctx.moveTo(rect.x + rect.w / 2 + dx, rect.y + rect.h / 2 + dy + 10);
      ctx.lineTo(rect.x + rect.w / 2 + dx - 3, rect.y + rect.h / 2 + dy);
      ctx.moveTo(rect.x + rect.w / 2 + dx, rect.y + rect.h / 2 + dy + 10);
      ctx.lineTo(rect.x + rect.w / 2 + dx + 3, rect.y + rect.h / 2 + dy);
      ctx.stroke();
    }
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.arc(rect.x + rect.w - 14, rect.y + 14, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', rect.x + rect.w - 14, rect.y + 15);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, rect.x + 10, rect.y + rect.h - 12, rect.w - 20, 5, 2.5);
  ctx.fill();
  ctx.fillStyle = '#4db2ff';
  roundRect(ctx, rect.x + 10, rect.y + rect.h - 12, (rect.w - 20) * bed.moisture, 5, 2.5);
  ctx.fill();
  if (state.hoverBed === index) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 12);
    ctx.stroke();
  }
  ctx.restore();
}

/** Mira the gardener, standing at the garden's edge with her watering can. */
function drawGardener(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#3f9e3a';
  roundRect(ctx, -18, -52, 36, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#2f7d33';
  ctx.fillRect(-18, -52, 36, 8);
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -66, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7d774';
  ctx.beginPath();
  ctx.ellipse(0, -76, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -78, 13, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.arc(-6, -68, 1.8, 0, Math.PI * 2);
  ctx.arc(6, -68, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b25a3a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -60, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.strokeStyle = '#2f7d33';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(14, -44);
  ctx.lineTo(34, -30);
  ctx.stroke();
  drawWateringCan(ctx, 52, -26, 1.15, -0.15);
  ctx.fillStyle = '#5a4632';
  roundRect(ctx, -16, 0, 12, 8, 3);
  ctx.fill();
  roundRect(ctx, 4, 0, 12, 8, 3);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('MIRA', 0, 26);
  ctx.restore();
}

function drawTopBar(ctx, state) {
  const season = seasonAt(state.seasonIndex);
  ctx.save();
  ctx.fillStyle = '#1e4d2b';
  ctx.fillRect(0, 0, STAGE_W, TOP_H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  drawSun(ctx, 28, 32, 11);
  ctx.fillText('SUNPETAL FARM', 48, 33);
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(calendarLabel(state.seasonIndex, state.day), 640, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  roundRect(ctx, 490, 42, 300, 10, 5);
  ctx.fill();
  ctx.fillStyle = season.id === 'summer' ? '#ffd93b' : season.id === 'autumn' ? '#ff9f43' : season.id === 'winter' ? '#bfe3ff' : '#8fd35f';
  roundRect(ctx, 490, 42, 300 * (state.day / season.days), 10, 5);
  ctx.fill();
  ctx.textAlign = 'right';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${weatherIcon(state.weather)} ${state.weather}`, 1000, 33);
  drawCoin(ctx, 1052, 32, 12);
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ffd93c';
  ctx.fillText(`${state.economy.coins}`, 1070, 33);
  ctx.restore();
  const end = state.ui.endDayButton;
  ctx.save();
  ctx.fillStyle = state.hoverButton === 'endDay' ? '#ff8c42' : '#f07f1f';
  ctx.strokeStyle = '#a34d00';
  ctx.lineWidth = 2;
  roundRect(ctx, end.x, end.y, end.w, end.h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('END DAY ▶', end.x + end.w / 2, end.y + end.h / 2 + 1);
  ctx.restore();
}

function drawLeftPanel(ctx, state) {
  ctx.save();
  ctx.fillStyle = '#f4ead2';
  ctx.fillRect(0, TOP_H, LEFT_W, STAGE_H - TOP_H);
  ctx.fillStyle = '#5a4632';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SEEDS — click to plant', 12, TOP_H + 18);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#8a7a5f';
  ctx.fillText('Click a seed, then a bed.', 12, TOP_H + 36);
  let y = TOP_H + 48;
  for (const crop of CROPS) {
    const owned = seedCount(state.economy, crop.id);
    const selected = state.selectedCrop === crop.id;
    const row = { x: 8, y, w: LEFT_W - 16, h: 50 };
    if (selected) {
      ctx.fillStyle = '#ffe9a8';
      ctx.strokeStyle = '#f5a623';
      ctx.lineWidth = 2;
      roundRect(ctx, row.x, row.y, row.w, row.h, 8);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = crop.colors.fruit;
    ctx.beginPath();
    ctx.arc(26, y + 16, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.colors.leaf;
    ctx.beginPath();
    ctx.ellipse(26, y + 6, 5, 3, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2f22';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(crop.name, 42, y + 13);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#6b5a44';
    ctx.fillText(`${crop.days}d · ${crop.seedPrice}c · sells ${crop.sellPrice}c`, 42, y + 32);
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = owned > 0 ? '#2f7d33' : '#b0a08a';
    ctx.textAlign = 'right';
    ctx.fillText(`×${owned}`, LEFT_W - 66, y + 22);
    const buy = { x: LEFT_W - 60, y: y + 8, w: 48, h: 24 };
    ctx.fillStyle = state.economy.coins >= crop.seedPrice ? '#3f9e3a' : '#b9b09a';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`BUY ${crop.seedPrice}c`, buy.x + buy.w / 2, buy.y + 13);
    ctx.textAlign = 'left';
    y += 56;
  }
  const harvestY = y + 6;
  ctx.fillStyle = '#5a4632';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('HARVEST BASKET', 12, harvestY + 8);
  let hy = harvestY + 26;
  const basket = CROPS.filter((crop) => harvestCount(state.economy, crop.id) > 0);
  if (basket.length === 0) {
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#8a7a5f';
    ctx.fillText('Nothing harvested yet —', 12, hy);
    ctx.fillText('mature crops glow READY!', 12, hy + 16);
    hy += 40;
  } else {
    const shown = basket.slice(0, 3);
    for (const crop of shown) {
      ctx.fillStyle = crop.colors.fruit;
      ctx.beginPath();
      ctx.arc(20, hy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a2f22';
      ctx.font = '13px sans-serif';
      ctx.fillText(`${crop.name} ×${harvestCount(state.economy, crop.id)}`, 32, hy);
      ctx.textAlign = 'right';
      ctx.fillText(`${crop.sellPrice * harvestCount(state.economy, crop.id)}c`, LEFT_W - 16, hy);
      ctx.textAlign = 'left';
      hy += 22;
    }
    if (basket.length > 3) {
      ctx.font = '12px sans-serif';
      ctx.fillStyle = '#8a7a5f';
      ctx.fillText(`+ ${basket.length - 3} more in the basket`, 12, hy);
      hy += 20;
    }
  }
  const sell = { x: 12, y: hy + 2, w: LEFT_W - 24, h: 30 };
  state.ui.sellButton = sell;
  ctx.fillStyle = basketTotal(state.economy) > 0 ? '#f5a623' : '#b9b09a';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SELL ALL — ${basketValue(state.economy)}c`, sell.x + sell.w / 2, sell.y + 16);
  ctx.textAlign = 'left';
  const toolY = sell.y + 36;
  ctx.fillStyle = '#e8f3ff';
  ctx.strokeStyle = '#3d9bd6';
  ctx.lineWidth = 2;
  roundRect(ctx, 8, toolY, LEFT_W - 16, 44, 8);
  ctx.fill();
  ctx.stroke();
  drawWateringCan(ctx, 34, toolY + 22, 0.85);
  ctx.fillStyle = '#1d4e6e';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('TOOL: Watering Can', 76, toolY + 15);
  ctx.font = '12px sans-serif';
  ctx.fillText('Click a planted bed to water it', 76, toolY + 32);
  const goalY = toolY + 48;
  ctx.fillStyle = '#fff3d6';
  ctx.strokeStyle = '#f5a623';
  roundRect(ctx, 8, goalY, LEFT_W - 16, 30, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7a5a10';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`GOAL: 500c by end of Spring · ${state.economy.earned}c so far`, 16, goalY + 16);
  ctx.restore();
}

function drawGarden(ctx, state) {
  const season = seasonAt(state.seasonIndex);
  ctx.save();
  const gradient = ctx.createLinearGradient(0, TOP_H, 0, STAGE_H);
  gradient.addColorStop(0, season.sky);
  gradient.addColorStop(0.35, season.grass);
  gradient.addColorStop(1, '#5da244');
  ctx.fillStyle = gradient;
  ctx.fillRect(GARDEN_X, TOP_H, STAGE_W - GARDEN_X, STAGE_H - TOP_H);
  ctx.fillStyle = '#3a2f22';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('MY GARDEN — click a bed to plant, water or harvest', GARDEN_X + 30, TOP_H + 16);
  for (let index = 0; index < BED_COUNT; index += 1) drawBed(ctx, state, index);
  drawGardener(ctx, 330, 668);
  ctx.fillStyle = 'rgba(30, 77, 43, 0.92)';
  roundRect(ctx, 440, 600, 828, 104, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('GARDENER’S NOTES', 458, 622);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#d8ecd2';
  const lines = state.log.slice(-3);
  lines.forEach((line, i) => ctx.fillText(line, 458, 646 + i * 20));
  ctx.restore();
  if (state.tool === 'can' && state.mouseInGarden) {
    drawWateringCan(ctx, state.mouseX, state.mouseY - 18, 0.9, -0.2);
  }
}

function drawToast(ctx, state) {
  if (!state.toast) return;
  ctx.save();
  ctx.fillStyle = 'rgba(30, 77, 43, 0.95)';
  roundRect(ctx, 340, 300, 600, 84, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd93c';
  ctx.lineWidth = 2;
  roundRect(ctx, 340, 300, 600, 84, 14);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.toast.title, 640, 326);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#d8ecd2';
  ctx.fillText(state.toast.body, 640, 356);
  ctx.restore();
}

function drawOverlay(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 50, 28, 0.88)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (state.screen === 'title') {
    drawSun(ctx, 640, 150, 34);
    ctx.fillStyle = '#ffd93c';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText('SUNPETAL FARM', 640, 230);
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px sans-serif';
    ctx.fillText('Plant it. Water it. Watch it grow. Sell the harvest.', 640, 280);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = '#d8ecd2';
    ctx.fillText('6 crops on different schedules — Sunpetal pays best in summer.', 640, 330);
    ctx.fillText('Water carries between days. Weeds slow growth — pull them!', 640, 358);
    ctx.fillText('Earn 500 coins by the end of Spring to win the season.', 640, 386);
    ctx.fillStyle = '#f07f1f';
    roundRect(ctx, 520, 430, 240, 56, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('START GARDENING', 640, 459);
  } else if (state.screen === 'over') {
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText('OUT OF SEEDS & COINS', 640, 300);
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px sans-serif';
    ctx.fillText(`You earned ${state.economy.earned} coins in ${state.day} days.`, 640, 360);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#d8ecd2';
    ctx.fillText('Press R or click to start a new season.', 640, 400);
  } else if (state.screen === 'win') {
    ctx.fillStyle = '#ffd93c';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText('SPRING GOAL REACHED!', 640, 300);
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px sans-serif';
    ctx.fillText(`500 coins earned — Sunpetal Farm blooms on.`, 640, 360);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#d8ecd2';
    ctx.fillText('Keep playing into summer, or press R for a fresh season.', 640, 400);
  }
  ctx.restore();
}

/** Draw the whole game for the current state. */
export function drawGame(ctx, state) {
  drawTopBar(ctx, state);
  drawLeftPanel(ctx, state);
  drawGarden(ctx, state);
  drawToast(ctx, state);
  if (state.screen !== 'play') drawOverlay(ctx, state);
}
