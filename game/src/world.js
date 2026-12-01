// The garden's rules: plots, crops, moisture, seasons, weather, weeds, goals and score.
// Pure state plus small step functions; rendering lives in render.js.

import {
  BEDS, CROPS, CROP_BY_ID, DAYS_PER_SEASON, DAY_LENGTH, PLOTS_PER_BED, PLOT_COUNT,
  SEASONS, WEATHER,
} from './config.js';
import { createRandom, pickWeighted } from './random.js';

export const EVENT_HARVEST = 1 << 0;
export const EVENT_SEASON = 1 << 1;
export const EVENT_OVER = 1 << 2;
export const EVENT_RAIN = 1 << 3;

/** Growth stage of a crop from its progress (0..1): 0 seed, 1 sprout, 2 growing, 3 ripe. */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const p = plot.progress;
  if (p >= 1) return 3;
  if (p >= 0.55) return 2;
  if (p >= 0.22) return 1;
  return 0;
}

export function createWorld(rng) {
  const state = freshState();

  function freshState() {
    return {
      season: 0,
      day: 1,
      coins: 20,
      earned: 0, // coins earned from harvests over the whole game
      earnedThisSeason: 0,
      harvested: 0,
      planted: 0,
      watered: 0,
      stars: 0,
      seeds: { strawberry: 3, carrot: 4, tomato: 3, sunflower: 2, corn: 2, pumpkin: 2 },
      basket: {}, // crop id -> harvested count
      plots: Array.from({ length: PLOT_COUNT }, () => ({
        crop: null, progress: 0, moisture: 1, weed: false, dryDays: 0, wilted: false,
      })),
      selectedSeed: 'tomato',
      tool: 'water',
      weather: 'sunny',
      dayTimer: 0,
      over: false,
      seasonResults: [], // {season, earned, goal, star}
      message: '',
      messageT: 0,
      cursorPlot: 7,
      justWatered: -1,
      justWateredT: 0,
      lastRain: false,
    };
  }

  function reset() {
    Object.assign(state, freshState());
    state.weather = drawWeather();
  }

  function drawWeather() {
    const table = {};
    for (const [key, w] of Object.entries(WEATHER)) table[key] = w.chance;
    return pickWeighted(rng, table);
  }

  function seasonGoal() { return SEASONS[state.season].goal; }

  function inSeason(crop) { return crop.seasons.includes(state.season); }

  /** Coins the player would bank by harvesting this plot right now. */
  function plotValue(plot) {
    if (!plot.crop || stageOf(plot) !== 3) return 0;
    return CROP_BY_ID[plot.crop].value;
  }

  function say(text) {
    state.message = text;
    state.messageT = 3;
  }

  /** Apply the selected tool to a plot. Returns a short result string for the announcer. */
  function actOnPlot(index) {
    const plot = state.plots[index];
    if (!plot) return null;
    if (state.over) return null;
    if (state.tool === 'hand') {
      if (plot.weed) {
        plot.weed = false;
        return 'weed';
      }
      if (plot.crop && stageOf(plot) === 3) {
        const crop = CROP_BY_ID[plot.crop];
        state.basket[plot.crop] = (state.basket[plot.crop] ?? 0) + 1;
        state.coins += crop.value;
        state.earned += crop.value;
        state.earnedThisSeason += crop.value;
        state.harvested += 1;
        plot.crop = null;
        plot.progress = 0;
        plot.wilted = false;
        plot.dryDays = 0;
        say(`Harvested ${crop.name} (+${crop.value} coins)`);
        return 'harvest';
      }
      if (plot.crop && plot.wilted) {
        say('Wilted! Water it to revive, or clear it with the shovel.');
        return 'error';
      }
      if (plot.crop) {
        say('Not ripe yet — keep it watered and wait for the sun.');
        return 'error';
      }
      return null;
    }
    if (state.tool === 'plant') {
      if (plot.crop) { say('Something already grows here.'); return 'error'; }
      if (plot.weed) { say('Pull the weed first (hand tool).'); return 'error'; }
      const crop = CROP_BY_ID[state.selectedSeed];
      if ((state.seeds[crop.id] ?? 0) <= 0) {
        say(`Out of ${crop.name} seeds — buy more in the seed shop.`);
        return 'error';
      }
      state.seeds[crop.id] -= 1;
      plot.crop = crop.id;
      plot.progress = 0;
      plot.moisture = 1;
      plot.wilted = false;
      plot.dryDays = 0;
      state.planted += 1;
      say(`Planted ${crop.name}${inSeason(crop) ? '' : ' (out of season — grows slowly)'}`);
      return 'plant';
    }
    if (state.tool === 'water') {
      if (plot.moisture >= 3 && !plot.wilted) { say('This soil is already soaked.'); return 'error'; }
      plot.moisture = Math.min(3, plot.moisture + 2);
      plot.wilted = false;
      plot.dryDays = 0;
      state.watered += 1;
      state.justWatered = index;
      state.justWateredT = 0.9;
      return 'water';
    }
    if (state.tool === 'shovel') {
      if (!plot.crop && !plot.weed) return null;
      plot.crop = null;
      plot.progress = 0;
      plot.weed = false;
      plot.wilted = false;
      plot.dryDays = 0;
      say('Plot cleared.');
      return 'weed';
    }
    return null;
  }

  /** Buy one seed of `cropId` if the player can afford it. */
  function buySeed(cropId) {
    const crop = CROP_BY_ID[cropId];
    if (state.coins < crop.seedCost) {
      say(`Not enough coins for ${crop.name} seeds (${crop.seedCost} coins each).`);
      return 'error';
    }
    state.coins -= crop.seedCost;
    state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
    state.selectedSeed = cropId;
    return 'coin';
  }

  /** Advance one in-game day: growth, drying, weather, weeds, season changes. */
  function endDay() {
    if (state.over) return 0;
    let events = 0;
    const rain = state.weather === 'rainy';
    for (const plot of state.plots) {
      if (!plot.crop) continue;
      if (plot.weed) continue; // weeds choke growth
      const crop = CROP_BY_ID[plot.crop];
      if (rain) plot.moisture = 3;
      if (plot.moisture > 0) {
        const rate = inSeason(crop) ? 1 : 0.5;
        plot.progress = Math.min(1.2, plot.progress + rate / crop.days);
        plot.moisture = Math.max(0, plot.moisture - 1);
        plot.dryDays = 0;
        if (plot.wilted && plot.moisture > 0) plot.wilted = false;
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= 2) plot.wilted = true;
      }
    }
    // Weeds creep in overnight.
    const planted = state.plots.map((p, i) => (p.crop && !p.weed ? i : -1)).filter((i) => i >= 0);
    if (planted.length > 0 && rng() < 0.35) {
      const target = planted[Math.floor(rng() * planted.length)];
      state.plots[target].weed = true;
    }
    // Next day / season.
    state.day += 1;
    state.dayTimer = 0;
    if (state.day > DAYS_PER_SEASON) {
      const goal = seasonGoal();
      const star = state.earnedThisSeason >= goal;
      if (star) {
        state.stars += 1;
        state.coins += 25;
        state.earned += 25;
      }
      state.seasonResults.push({ season: state.season, earned: state.earnedThisSeason, goal, star });
      events |= EVENT_SEASON;
      state.earnedThisSeason = 0;
      state.day = 1;
      state.season += 1;
      if (state.season >= SEASONS.length) {
        state.over = true;
        events |= EVENT_OVER;
        return events;
      }
    }
    state.weather = drawWeather();
    if (state.weather === 'rainy') {
      events |= EVENT_RAIN;
      for (const plot of state.plots) plot.moisture = 3;
      say('Rain overnight — every bed is soaked!');
    }
    return events;
  }

  /** Real-time step: the day timer and message/particle timers. */
  function step(dt) {
    if (state.over) return 0;
    state.dayTimer += dt;
    if (state.messageT > 0) state.messageT -= dt;
    if (state.justWateredT > 0) state.justWateredT -= dt;
    if (state.dayTimer >= DAY_LENGTH) return endDay();
    return 0;
  }

  function finalScore() {
    return state.earned + state.harvested * 5 + state.stars * 100;
  }

  return { state, reset, actOnPlot, buySeed, endDay, step, stageOf, plotValue, seasonGoal, inSeason, finalScore, say };
}

export { BEDS, CROPS, CROP_BY_ID, PLOTS_PER_BED, PLOT_COUNT, SEASONS, DAYS_PER_SEASON, DAY_LENGTH };
