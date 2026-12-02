// Mouse + keyboard input for Sunpetal Farm. Clicks are hit-tested against the
// seed rows, BUY buttons, beds, the SELL and END DAY buttons, and the title /
// end overlays. Hover state drives the bed highlight and button hover.
import { bedAtPoint } from './render.js';
import { CROPS } from './crops.js';
import { bedIsMature } from './beds.js';
import { resumeAudio } from './audio.js';

/** Seed-row hit boxes, matching the left panel layout in render.js. */
function seedRows() {
  const rows = [];
  let y = 64 + 48;
  for (let i = 0; i < CROPS.length; i += 1) {
    rows.push({ crop: CROPS[i], x: 8, y, w: 236, h: 50 });
    y += 56;
  }
  return rows;
}

/** BUY button hit box for one crop row. */
function buyBox(row) {
  return { x: 252 - 60, y: row.y + 8, w: 48, h: 24 };
}

/** Convert a pointer event to stage coordinates (canvas is 1280x720). */
function toStage(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 720,
  };
}

/** Wire the canvas and keyboard to the game's actions object. */
export function attachInput(canvas, state, actions) {
  canvas.addEventListener('pointermove', (event) => {
    const point = toStage(canvas, event);
    state.mouseX = point.x;
    state.mouseY = point.y;
    state.mouseInGarden = point.x >= 252 && point.y >= 64;
    state.hoverBed = bedAtPoint(point.x, point.y);
    const end = state.ui.endDayButton;
    state.hoverButton = point.x >= end.x && point.x < end.x + end.w && point.y >= end.y && point.y < end.y + end.h
      ? 'endDay'
      : null;
  });

  canvas.addEventListener('pointerdown', (event) => {
    resumeAudio();
    const point = toStage(canvas, event);
    state.mouseX = point.x;
    state.mouseY = point.y;
    if (state.screen === 'title') {
      actions.startGame();
      return;
    }
    if (state.screen === 'over' || state.screen === 'win') {
      actions.restart();
      return;
    }
    const end = state.ui.endDayButton;
    if (point.x >= end.x && point.x < end.x + end.w && point.y >= end.y && point.y < end.y + end.h) {
      actions.endDay();
      return;
    }
    const sell = state.ui.sellButton;
    if (sell && point.x >= sell.x && point.x < sell.x + sell.w && point.y >= sell.y && point.y < sell.y + sell.h) {
      actions.sellAll();
      return;
    }
    for (const row of seedRows()) {
      const buy = buyBox(row);
      if (point.x >= buy.x && point.x < buy.x + buy.w && point.y >= buy.y && point.y < buy.y + buy.h) {
        actions.buySeed(row.crop.id);
        return;
      }
      if (point.x >= row.x && point.x < row.x + row.w && point.y >= row.y && point.y < row.y + row.h) {
        actions.selectCrop(row.crop.id);
        return;
      }
    }
    const bedIndex = bedAtPoint(point.x, point.y);
    if (bedIndex >= 0) {
      const bed = state.beds[bedIndex];
      if (bed.weed) {
        actions.weedBed(bedIndex);
        return;
      }
      if (bed.cropId === null) {
        actions.plantAt(bedIndex);
      } else if (bedIsMature(bed)) {
        actions.harvestAt(bedIndex);
      } else {
        actions.waterAt(bedIndex);
      }
    }
  });

  window.addEventListener('keydown', (event) => {
    if (state.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
      actions.startGame();
      return;
    }
    if ((state.screen === 'over' || state.screen === 'win') && (event.key === 'r' || event.key === 'R' || event.key === 'Enter')) {
      actions.restart();
      return;
    }
    if (state.screen !== 'play') return;
    if (event.key === ' ' || event.key === 'Enter') {
      actions.endDay();
      return;
    }
    if (event.key === 'w' || event.key === 'W') {
      actions.selectTool('can');
      return;
    }
    const digit = Number.parseInt(event.key, 10);
    if (digit >= 1 && digit <= CROPS.length) {
      actions.selectCrop(CROPS[digit - 1].id);
    }
  });
}
