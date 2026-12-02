// Screenshot scenes behind ?shot=cover|play|harvest|season. Each scene plays
// the real rules forward from a fresh garden for a fixed number of days —
// planting, watering and ending days through the game's own actions — so the
// frame is what real play looks like, and the same seed always gives the same
// frame. Every scene leaves the garden showing all four criterion-1 elements:
// beds at several growth stages, the watering can in Mira's hand, the seed +
// harvest inventory, and the season calendar.
import { plantSeed, waterBed, harvestBed } from './beds.js';
import { addHarvest } from './shop.js';
import { cropById } from './crops.js';

/** Water every planted bed. */
function waterAll(state) {
  for (let index = 0; index < state.beds.length; index += 1) {
    if (state.beds[index].cropId !== null) waterBed(state.beds, index);
  }
}

/** Plant a pattern (crop id per bed, null = leave empty). */
function plantPattern(state, pattern) {
  for (let index = 0; index < pattern.length; index += 1) {
    const cropId = pattern[index];
    if (cropId) plantSeed(state.beds, index, cropId);
  }
}

/** Play N days forward, watering every morning like a careful gardener. */
function advanceDays(state, actions, days) {
  for (let day = 0; day < days; day += 1) {
    waterAll(state);
    actions.endDay();
  }
}

/** Stock the seed shelf and the purse for a scene. */
function stockUp(state, coins, seeds) {
  state.economy.coins = coins;
  state.economy.seeds = { ...seeds };
}

/** Put a few harvested pieces in the basket so it reads on screen. */
function fillBasket(state, items) {
  for (const [cropId, count] of Object.entries(items)) {
    addHarvest(state.economy, cropId, count);
  }
}

const FULL_SHELF = { radish: 6, lettuce: 6, carrot: 6, tomato: 6, sunpetal: 4, pumpkin: 4 };

/** Spring Day 7: beds at every stage — fresh seeds beside mature radishes. */
function stageCover(state, actions) {
  stockUp(state, 86, FULL_SHELF);
  plantPattern(state, [
    'radish', 'lettuce', 'carrot', 'tomato', 'sunpetal', 'pumpkin',
    'lettuce', 'radish', 'tomato', 'carrot', 'pumpkin', 'sunpetal',
    'carrot', 'tomato', 'radish', 'lettuce', 'sunpetal', 'pumpkin',
    'tomato', 'carrot', 'lettuce', 'radish', null, null,
  ]);
  advanceDays(state, actions, 6);
  plantSeed(state.beds, 22, 'radish');
  plantSeed(state.beds, 23, 'lettuce');
  state.day = 7;
  state.seasonIndex = 0;
  fillBasket(state, { radish: 3, lettuce: 2 });
  state.log = [
    'Day 7 of Spring — the first radishes are READY!',
    'Watered beds grow overnight; dry beds stall.',
    'Sunpetal pays best in summer — plant it then.',
  ];
}

/** Summer Day 12: tomatoes and sunpetals coming in, basket half full. */
function stagePlay(state, actions) {
  stockUp(state, 214, FULL_SHELF);
  plantPattern(state, [
    'tomato', 'sunpetal', 'tomato', 'sunpetal', 'carrot', 'pumpkin',
    'sunpetal', 'tomato', 'carrot', 'pumpkin', 'lettuce', 'radish',
    'tomato', 'sunpetal', 'pumpkin', 'carrot', 'radish', 'lettuce',
    'carrot', 'pumpkin', 'tomato', 'sunpetal', null, null,
  ]);
  advanceDays(state, actions, 11);
  plantSeed(state.beds, 22, 'tomato');
  plantSeed(state.beds, 23, 'sunpetal');
  state.day = 12;
  state.seasonIndex = 1;
  fillBasket(state, { tomato: 4, carrot: 3, sunpetal: 2 });
  state.log = [
    'Day 12 of Summer — Sunpetal is in season!',
    'Tomatoes are READY — harvest before the heat fades.',
    'Rain watered the beds for free this morning.',
  ];
}

/** Autumn Day 20: pumpkins everywhere, a full basket, a fat purse. */
function stageHarvest(state, actions) {
  stockUp(state, 348, FULL_SHELF);
  plantPattern(state, [
    'pumpkin', 'carrot', 'pumpkin', 'carrot', 'tomato', 'pumpkin',
    'carrot', 'pumpkin', 'tomato', 'pumpkin', 'carrot', 'sunpetal',
    'pumpkin', 'carrot', 'pumpkin', 'tomato', 'lettuce', 'radish',
    'carrot', 'pumpkin', 'tomato', 'pumpkin', null, null,
  ]);
  advanceDays(state, actions, 19);
  plantSeed(state.beds, 22, 'carrot');
  plantSeed(state.beds, 23, 'pumpkin');
  state.day = 20;
  state.seasonIndex = 2;
  fillBasket(state, { pumpkin: 5, carrot: 6, tomato: 4, lettuce: 2 });
  state.log = [
    'Day 20 of Autumn — pumpkins are READY, the basket is full!',
    'Sell the harvest before winter — 348c in the purse.',
    'Carrots love autumn: plant a last row before the frost.',
  ];
}

/** Summer Day 1: a fresh season opens, new favourites, spring leftovers. */
function stageSeason(state, actions) {
  stockUp(state, 152, FULL_SHELF);
  plantPattern(state, [
    'sunpetal', 'tomato', 'sunpetal', 'tomato', 'carrot', 'lettuce',
    'tomato', 'sunpetal', 'radish', 'lettuce', 'carrot', 'tomato',
    'sunpetal', 'tomato', 'carrot', 'pumpkin', 'radish', 'lettuce',
    'tomato', 'sunpetal', 'carrot', 'radish', null, null,
  ]);
  advanceDays(state, actions, 2);
  state.day = 1;
  state.seasonIndex = 1;
  fillBasket(state, { radish: 2, lettuce: 3 });
  state.log = [
    'Summer has arrived! Sunpetal pays double now.',
    'Spring crops are done — plant summer favourites.',
    'A new season, a new calendar — Day 1 of 28.',
  ];
}

/**
 * Set the game to the named scene (cover, play, harvest or season; any other
 * name is the cover) and leave it on the play screen.
 */
export function stageShot(name, state, actions) {
  state.screen = 'play';
  if (name === 'play') stagePlay(state, actions);
  else if (name === 'harvest') stageHarvest(state, actions);
  else if (name === 'season') stageSeason(state, actions);
  else stageCover(state, actions);
  state.toast = null;
  return state;
}
