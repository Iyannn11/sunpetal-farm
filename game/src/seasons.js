// Season calendar and weather for Sunpetal Farm. Four seasons of 28 days each;
// the calendar is always on screen because it decides what pays.
export const SEASONS = [
  { id: 'spring', name: 'Spring', days: 28, sky: '#aee3ff', grass: '#8fd35f', icon: '🌱' },
  { id: 'summer', name: 'Summer', days: 28, sky: '#ffe9a8', grass: '#6fbf3f', icon: '☀️' },
  { id: 'autumn', name: 'Autumn', days: 28, sky: '#ffd9a0', grass: '#c9a13b', icon: '🍂' },
  { id: 'winter', name: 'Winter', days: 28, sky: '#dfe9f5', grass: '#9db98a', icon: '❄️' },
];

/** Season object for an index that wraps around the year. */
export function seasonAt(index) {
  return SEASONS[((index % SEASONS.length) + SEASONS.length) % SEASONS.length];
}

/**
 * Growth multiplier for a crop in a season: favourite season grows fast and
 * pays double on harvest, the opposite season grows slowly, the rest are even.
 * The opposite of spring is autumn, of summer is winter, and vice versa.
 */
export function seasonFactor(crop, seasonId) {
  if (crop.season === seasonId) return 1.25;
  const opposite = { spring: 'autumn', autumn: 'spring', summer: 'winter', winter: 'summer' };
  if (opposite[crop.season] === seasonId) return 0.6;
  return 1;
}

/** One-line label for the calendar, e.g. "Spring — Day 7 / 28". */
export function calendarLabel(seasonIndex, day) {
  const season = seasonAt(seasonIndex);
  return `${season.name} — Day ${day} / ${season.days}`;
}

/** Weather for a day: rain waters every bed for free, sun is the default. */
export const WEATHERS = ['sunny', 'cloudy', 'rainy'];

/** Roll the next day's weather from the seeded random source. */
export function rollWeather(random) {
  const roll = random();
  if (roll < 0.22) return 'rainy';
  if (roll < 0.45) return 'cloudy';
  return 'sunny';
}

/** Icon for the weather shown in the top bar. */
export function weatherIcon(weather) {
  if (weather === 'rainy') return '🌧️';
  if (weather === 'cloudy') return '⛅';
  return '☀️';
}
