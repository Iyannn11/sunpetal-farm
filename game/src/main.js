// Sunpetal Farm — game state, rules wiring and the render loop. The garden is
// a 2D canvas game: plant seeds, water beds, harvest crops, sell the basket,
// end the day and watch the seasons turn. Goal: earn 500 coins by the end of
// Spring. Run out of seeds, coins and crops and the season is over.
import { CROPS, cropById } from './crops.js';
import { seasonAt, rollWeather } from './seasons.js';
import { mulberry32 } from './random.js';
import { freshBeds, plantSeed, waterBed, weedBed, harvestBed, overnightBeds, bedSummary, bedIsMature } from './beds.js';
import { freshEconomy, buySeed, spendSeed, addHarvest, sellHarvest, isBankrupt } from './shop.js';
import { STAGE_W, STAGE_H, drawGame } from './render.js';
import { attachInput } from './input.js';
import { playPlant, playWater, playHarvest, playCoins, playDay, playGameOver } from './audio.js';
import { stageShot } from './shots.js';

export const GOAL_COINS = 500;

/** A brand-new game state for a seed. */
export function createGame(seed) {
  return {
    seed,
    random: mulberry32(seed),
    screen: 'title',
    day: 1,
    seasonIndex: 0,
    weather: 'sunny',
    economy: freshEconomy(),
    beds: freshBeds(),
    selectedCrop: 'radish',
    tool: 'can',
    log: [
      'Welcome to Sunpetal Farm!',
      'Pick a seed on the left, then click a bed to plant it.',
      'Watered beds grow overnight — dry beds stall.',
    ],
    toast: null,
    toastUntil: 0,
    hoverBed: -1,
    hoverButton: null,
    mouseX: 0,
    mouseY: 0,
    mouseInGarden: false,
    ui: {
      endDayButton: { x: 1140, y: 12, w: 124, h: 40 },
      sellButton: null,
    },
  };
}

/** Push a line to the gardener's notes (keeps the last 6). */
function say(state, line) {
  state.log.push(line);
  if (state.log.length > 6) state.log.splice(0, state.log.length - 6);
}

/** Show a centre-screen toast for a few seconds. */
function toast(state, title, body, seconds = 4) {
  state.toast = { title, body };
  state.toastUntil = performance.now() + seconds * 1000;
}

/** The actions the input layer calls; each one answers at once. */
export function createActions(state) {
  return {
    startGame() {
      state.screen = 'play';
      playDay();
      say(state, 'Day 1 of Spring — plant something!');
    },
    restart() {
      const fresh = createGame(state.seed + 1);
      Object.assign(state, fresh, { screen: 'play' });
      say(state, 'A fresh season begins — good luck!');
    },
    selectCrop(cropId) {
      state.selectedCrop = cropId;
      state.tool = cropId;
      const crop = cropById(cropId);
      say(state, `${crop.name} selected — ${crop.blurb}`);
    },
    selectTool(tool) {
      state.tool = tool;
    },
    buySeed(cropId) {
      if (buySeed(state.economy, cropId)) {
        const crop = cropById(cropId);
        playPlant();
        say(state, `Bought 1 ${crop.name} seed for ${crop.seedPrice}c.`);
      } else {
        say(state, 'Not enough coins for that seed yet.');
      }
    },
    plantAt(index) {
      const cropId = state.selectedCrop;
      if (!spendSeed(state.economy, cropId)) {
        say(state, `No ${cropById(cropId).name} seeds left — buy more first.`);
        return;
      }
      if (plantSeed(state.beds, index, cropId)) {
        playPlant();
        say(state, `Planted ${cropById(cropId).name}. Water it to help it grow!`);
      } else {
        state.economy.seeds[cropId] += 1;
        say(state, 'That bed is already planted.');
      }
    },
    waterAt(index) {
      if (waterBed(state.beds, index)) {
        playWater();
        say(state, 'Watered — the soil will stay moist into tomorrow.');
      }
    },
    weedBed(index) {
      if (weedBed(state.beds, index)) {
        playPlant();
        say(state, 'Weed pulled — that bed grows at full speed again.');
      }
    },
    harvestAt(index) {
      const result = harvestBed(state.beds, index, seasonAt(state.seasonIndex).id);
      if (!result) return;
      addHarvest(state.economy, result.cropId, result.yield);
      playHarvest();
      const crop = cropById(result.cropId);
      say(state, `Harvested ${result.yield}× ${crop.name} — sell it from the basket!`);
    },
    sellAll() {
      const gained = sellHarvest(state.economy);
      if (gained > 0) {
        playCoins();
        say(state, `Sold the basket for ${gained}c. Total earned: ${state.economy.earned}c.`);
        if (state.economy.earned >= GOAL_COINS && state.screen === 'play') {
          state.screen = 'win';
          playDay();
        }
      } else {
        say(state, 'The basket is empty — harvest something first.');
      }
    },
    endDay() {
      const season = seasonAt(state.seasonIndex);
      const report = overnightBeds(state.beds, season.id, state.weather, state.random);
      state.day += 1;
      if (state.day > season.days) {
        state.day = 1;
        state.seasonIndex += 1;
        toast(state, `${seasonAt(state.seasonIndex).name} has arrived!`, 'New season, new favourites — check what pays best now.');
      }
      state.weather = rollWeather(state.random);
      const summary = bedSummary(state.beds);
      playDay();
      say(state, `Day ${state.day} of ${seasonAt(state.seasonIndex).name}: ${report.grew} growing, ${summary.mature} ready, ${report.weeds} new weeds.`);
      if (state.weather === 'rainy') say(state, 'Rain today — every bed is watered for free!');
      if (isBankrupt(state.economy, state.beds)) {
        state.screen = 'over';
        playGameOver();
      }
    },
  };
}

/** Boot the game on a canvas; returns the state for tests and screenshots. */
export function boot(canvas) {
  const params = new URLSearchParams(window.location.search);
  const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;
  const state = createGame(seed);
  const actions = createActions(state);
  attachInput(canvas, state, actions);
  const shot = params.get('shot');
  if (shot) {
    stageShot(shot, state, actions);
    state.screen = 'play';
  }
  const ctx = canvas.getContext('2d');
  canvas.width = STAGE_W;
  canvas.height = STAGE_H;
  function frame(now) {
    if (state.toast && now > state.toastUntil) state.toast = null;
    drawGame(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { state, actions };
}

const canvas = document.getElementById('game');
const game = boot(canvas);
// Debug handle for play-testing and screenshot staging from the console.
window.__farm = game;
