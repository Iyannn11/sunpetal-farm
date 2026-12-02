// Garden beds: one bed holds one crop, its growth, its soil moisture and any
// weed. Water and soil carry between days — a bed watered today stays moist
// tomorrow, a dry bed stalls, a weedy bed grows half as fast.
import { cropById, harvestYield, stageOf } from './crops.js';
import { seasonFactor } from './seasons.js';

export const BED_ROWS = 4;
export const BED_COLS = 6;
export const BED_COUNT = BED_ROWS * BED_COLS;

/** A fresh empty bed: damp soil, nothing planted. */
export function freshBed() {
  return { cropId: null, growth: 0, moisture: 0.6, weed: false };
}

/** A fresh garden: 24 empty beds. */
export function freshBeds() {
  return Array.from({ length: BED_COUNT }, () => freshBed());
}

/** True when the bed has nothing planted in it. */
export function bedIsEmpty(bed) {
  return bed.cropId === null;
}

/** True when the planted crop is ready to harvest. */
export function bedIsMature(bed) {
  return bed.cropId !== null && bed.growth >= 1;
}

/** Visible stage name of the crop in a bed ('empty' when nothing is planted). */
export function bedStage(bed) {
  if (bed.cropId === null) return 'empty';
  return stageOf(bed.growth);
}

/**
 * Plant a seed in an empty bed. Returns false when the bed is taken or the
 * seed id is unknown; the caller owns the seed count.
 */
export function plantSeed(beds, index, cropId) {
  const bed = beds[index];
  if (!bed || bed.cropId !== null) return false;
  if (!cropById(cropId)) return false;
  bed.cropId = cropId;
  bed.growth = 0;
  bed.moisture = Math.max(bed.moisture, 0.5);
  bed.weed = false;
  return true;
}

/** Water a planted bed: soil moisture jumps to full. Returns false if empty. */
export function waterBed(beds, index) {
  const bed = beds[index];
  if (!bed || bed.cropId === null) return false;
  bed.moisture = 1;
  return true;
}

/** Pull a weed out of a bed. Returns false when there is no weed. */
export function weedBed(beds, index) {
  const bed = beds[index];
  if (!bed || !bed.weed) return false;
  bed.weed = false;
  return true;
}

/**
 * Harvest a mature crop: returns { cropId, yield } and empties the bed,
 * or null when the bed is not ready.
 */
export function harvestBed(beds, index, seasonId) {
  const bed = beds[index];
  if (!bed || bed.cropId === null || bed.growth < 1) return null;
  const crop = cropById(bed.cropId);
  const result = { cropId: bed.cropId, yield: harvestYield(crop, seasonId) };
  bed.cropId = null;
  bed.growth = 0;
  bed.moisture = 0.4;
  bed.weed = false;
  return result;
}

/**
 * Overnight step for every bed: watered soil grows the crop, dry soil stalls,
 * weeds halve the growth, moisture dries out. Rain waters every bed for free.
 * Returns a small report the day summary can show.
 */
export function overnightBeds(beds, seasonId, weather, random) {
  let grew = 0;
  let stalled = 0;
  let weeds = 0;
  for (const bed of beds) {
    if (weather === 'rainy') bed.moisture = 1;
    if (bed.cropId === null) {
      bed.moisture = Math.max(0, bed.moisture - 0.15);
      continue;
    }
    const crop = cropById(bed.cropId);
    const thirsty = bed.moisture < 0.3;
    if (thirsty) {
      stalled += 1;
    } else {
      let rate = (1 / crop.days) * seasonFactor(crop, seasonId);
      if (bed.weed) rate *= 0.5;
      bed.growth = Math.min(1, bed.growth + rate);
      grew += 1;
    }
    bed.moisture = Math.max(0, bed.moisture - 0.35);
    if (!bed.weed && bed.growth < 1 && random() < 0.06) {
      bed.weed = true;
      weeds += 1;
    }
  }
  return { grew, stalled, weeds };
}

/** Count of beds in each state, for the day summary line. */
export function bedSummary(beds) {
  let planted = 0;
  let mature = 0;
  let weedy = 0;
  for (const bed of beds) {
    if (bed.cropId !== null) planted += 1;
    if (bedIsMature(bed)) mature += 1;
    if (bed.weed) weedy += 1;
  }
  return { planted, mature, weedy, empty: BED_COUNT - planted };
}
