// Crop definitions for Sunpetal Farm: every crop has its own growth time,
// seed price, sell value, favourite season and a distinct look at each stage.
// Growth is measured in days; a crop is harvest-ready when growth reaches 1.
export const CROPS = [
  {
    id: 'radish',
    name: 'Radish',
    days: 2,
    seedPrice: 3,
    sellPrice: 7,
    season: 'spring',
    blurb: 'Fast and cheap — ready in 2 days.',
    colors: { sprout: '#7ec850', leaf: '#3f9e3a', fruit: '#e2492f' },
  },
  {
    id: 'lettuce',
    name: 'Lettuce',
    days: 3,
    seedPrice: 4,
    sellPrice: 10,
    season: 'spring',
    blurb: 'Leafy and reliable in spring.',
    colors: { sprout: '#8fd35f', leaf: '#57b24a', fruit: '#a8d94a' },
  },
  {
    id: 'carrot',
    name: 'Carrot',
    days: 4,
    seedPrice: 6,
    sellPrice: 15,
    season: 'autumn',
    blurb: 'Sweet roots, happiest in autumn.',
    colors: { sprout: '#86c95a', leaf: '#2f8f3e', fruit: '#f07f1f' },
  },
  {
    id: 'tomato',
    name: 'Tomato',
    days: 5,
    seedPrice: 8,
    sellPrice: 20,
    season: 'summer',
    blurb: 'Sun-loving vines, heavy bunches.',
    colors: { sprout: '#7cc24f', leaf: '#2e7d32', fruit: '#e63946' },
  },
  {
    id: 'sunpetal',
    name: 'Sunpetal',
    days: 6,
    seedPrice: 12,
    sellPrice: 32,
    season: 'summer',
    blurb: 'The season-reward flower — plant it in summer.',
    colors: { sprout: '#9ad65e', leaf: '#3d9e4d', fruit: '#ffc93c' },
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    days: 7,
    seedPrice: 10,
    sellPrice: 28,
    season: 'autumn',
    blurb: 'Slow giant — the autumn jackpot.',
    colors: { sprout: '#8ccb58', leaf: '#2f7d33', fruit: '#f08c1a' },
  },
];

/** Look a crop up by id; returns undefined for an unknown id. */
export function cropById(id) {
  return CROPS.find((crop) => crop.id === id);
}

/** The five visible growth stages, from a seed in the soil to a harvest. */
export const STAGES = ['seed', 'sprout', 'growing', 'flowering', 'mature'];

/**
 * Stage name for a growth value in [0, 1]. The stages are visibly different
 * shapes and colours in the renderer, never just a bigger sprout.
 */
export function stageOf(growth) {
  if (growth >= 1) return 'mature';
  if (growth >= 0.72) return 'flowering';
  if (growth >= 0.42) return 'growing';
  if (growth >= 0.12) return 'sprout';
  return 'seed';
}

/** Yield of one harvested plant: favourite-season crops give a bonus fruit. */
export function harvestYield(crop, seasonId) {
  return crop.season === seasonId ? 2 : 1;
}
