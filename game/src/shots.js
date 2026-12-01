// The screenshot scenes behind ?shot=start|play|autumn|end. Each one sets the garden to a
// fixed, hand-tended state — real plots, real rules, no invented pixels — so the frame is
// what a genuine game looks like at that moment, and the same seed always gives the same frame.
import { CROP_BY_ID } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function setPlot(state, index, cropId, progress, moisture, weed = false) {
  const plot = state.plots[index];
  plot.crop = cropId;
  plot.progress = progress;
  plot.moisture = moisture;
  plot.weed = weed;
  plot.wilted = false;
  plot.dryDays = 0;
}

function plotCenter(index) {
  const bed = Math.floor(index / 4);
  const col = index % 4;
  return { x: 34 + col * 192 + 89, y: 96 + bed * 136 + 52 };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best score.
 * The scenes all show the four required elements: beds with crops at several growth stages,
 * a watering can in the gardener's hand, the seed and harvest inventory, and the season calendar.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  state.tool = 'water'; // the watering can is in hand in every scene
  state.mouse = { x: 806, y: 612, inside: true };

  if (name === 'play') {
    // A summer afternoon mid-game: every growth stage on show, ripe tomatoes waiting.
    state.season = 1;
    state.day = 4;
    state.weather = 'sunny';
    state.coins = 47;
    state.earned = 35;
    state.earnedThisSeason = 35;
    state.harvested = 6;
    state.planted = 14;
    state.watered = 22;
    state.seeds = { strawberry: 2, carrot: 5, tomato: 4, sunflower: 3, corn: 2, pumpkin: 1 };
    state.basket = { strawberry: 3, carrot: 2, tomato: 1 };
    setPlot(state, 0, 'tomato', 1.0, 2); // ripe
    setPlot(state, 1, 'tomato', 0.7, 3);
    setPlot(state, 2, 'tomato', 0.3, 2);
    setPlot(state, 3, 'tomato', 0.05, 1);
    setPlot(state, 4, 'sunflower', 1.0, 2); // ripe
    setPlot(state, 5, 'sunflower', 0.6, 3);
    setPlot(state, 6, 'corn', 0.45, 3); // being watered right now
    setPlot(state, 7, 'corn', 0.15, 1);
    setPlot(state, 8, 'carrot', 0.8, 2);
    setPlot(state, 9, 'carrot', 0.4, 0, true); // weed choking a carrot
    setPlot(state, 10, 'strawberry', 0.0, 1);
    setPlot(state, 11, 'strawberry', 0.25, 2);
    setPlot(state, 13, 'tomato', 0.0, 1);
    state.cursorPlot = 6;
    state.justWatered = 6;
    state.justWateredT = 0.9;
    const c = plotCenter(6);
    state.mouse = { x: c.x + 40, y: c.y + 30, inside: true };
    state.message = 'Watered the corn — soil soaked!';
    state.messageT = 3;
    return { screen: SCREEN_PLAY, best: 120 };
  }

  if (name === 'autumn') {
    // Autumn harvest: pumpkins and corn ripe, the goal nearly met.
    state.season = 2;
    state.day = 6;
    state.weather = 'cloudy';
    state.coins = 83;
    state.earned = 148;
    state.earnedThisSeason = 82;
    state.harvested = 19;
    state.planted = 30;
    state.watered = 41;
    state.seeds = { strawberry: 1, carrot: 6, tomato: 2, sunflower: 1, corn: 3, pumpkin: 4 };
    state.basket = { strawberry: 5, carrot: 4, tomato: 6, sunflower: 2, corn: 2 };
    state.seasonResults = [
      { season: 0, earned: 52, goal: 40, star: true },
      { season: 1, earned: 96, goal: 70, star: true },
    ];
    state.stars = 2;
    setPlot(state, 0, 'pumpkin', 1.0, 2);
    setPlot(state, 1, 'pumpkin', 1.0, 3);
    setPlot(state, 2, 'pumpkin', 0.6, 2);
    setPlot(state, 3, 'pumpkin', 0.2, 1);
    setPlot(state, 4, 'corn', 1.0, 2);
    setPlot(state, 5, 'corn', 0.75, 3);
    setPlot(state, 6, 'carrot', 1.0, 2);
    setPlot(state, 7, 'carrot', 0.5, 0);
    setPlot(state, 8, 'corn', 0.3, 2);
    setPlot(state, 9, 'pumpkin', 0.0, 1, true);
    setPlot(state, 12, 'carrot', 0.9, 3);
    setPlot(state, 13, 'carrot', 0.1, 1);
    state.cursorPlot = 1;
    state.justWatered = 1;
    state.justWateredT = 0.9;
    const c = plotCenter(1);
    state.mouse = { x: c.x + 40, y: c.y + 30, inside: true };
    state.message = 'Pumpkins are ripe — harvest them with the hand!';
    state.messageT = 3;
    return { screen: SCREEN_PLAY, best: 340 };
  }

  if (name === 'end') {
    // The year is done: the final screen over a snowy winter garden.
    state.season = 3;
    state.day = 10;
    state.weather = 'sunny';
    state.coins = 96;
    state.earned = 212;
    state.earnedThisSeason = 64;
    state.harvested = 31;
    state.planted = 48;
    state.watered = 63;
    state.stars = 3;
    state.seeds = { strawberry: 2, carrot: 3, tomato: 1, sunflower: 0, corn: 1, pumpkin: 2 };
    state.basket = { strawberry: 7, carrot: 8, tomato: 6, sunflower: 3, corn: 4, pumpkin: 3 };
    state.seasonResults = [
      { season: 0, earned: 52, goal: 40, star: true },
      { season: 1, earned: 96, goal: 70, star: true },
      { season: 2, earned: 64, goal: 90, star: false },
      { season: 3, earned: 64, goal: 60, star: true },
    ];
    setPlot(state, 0, 'carrot', 0.6, 2);
    setPlot(state, 1, 'pumpkin', 0.8, 3);
    setPlot(state, 4, 'carrot', 0.3, 1);
    setPlot(state, 5, 'carrot', 1.0, 2);
    state.over = true;
    const best = 212 + 31 * 5 + 3 * 100;
    return { screen: SCREEN_OVER, best };
  }

  // start (default): a spring morning, beds already sprouting at several stages.
  state.season = 0;
  state.day = 3;
  state.weather = 'sunny';
  state.coins = 26;
  state.earned = 12;
  state.earnedThisSeason = 12;
  state.harvested = 2;
  state.planted = 8;
  state.watered = 11;
  state.seeds = { strawberry: 3, carrot: 4, tomato: 3, sunflower: 2, corn: 2, pumpkin: 2 };
  state.basket = { strawberry: 2 };
  setPlot(state, 0, 'tomato', 0.6, 2);
  setPlot(state, 1, 'tomato', 0.25, 3);
  setPlot(state, 2, 'strawberry', 0.8, 2);
  setPlot(state, 3, 'strawberry', 0.1, 1);
  setPlot(state, 4, 'carrot', 0.45, 2);
  setPlot(state, 5, 'carrot', 1.0, 2);
  setPlot(state, 8, 'tomato', 0.0, 1);
  setPlot(state, 9, 'carrot', 0.35, 2);
  return { screen: SCREEN_TITLE, best: 0 };
}

export { CROP_BY_ID };
