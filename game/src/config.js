// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds in one in-game day before it advances on its own (the player can end it early). */
export const DAY_LENGTH = 45;

/** Days in each season; a full game is 4 seasons. */
export const DAYS_PER_SEASON = 10;

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', skyTop: '#aee3f5', skyBottom: '#e8f7d9', goal: 40 },
  { id: 'summer', name: 'Summer', color: '#f2b705', skyTop: '#7ecbf2', skyBottom: '#fdf3c4', goal: 70 },
  { id: 'autumn', name: 'Autumn', color: '#e07840', skyTop: '#f2c48d', skyBottom: '#f7e3c2', goal: 90 },
  { id: 'winter', name: 'Winter', color: '#7fb3d5', skyTop: '#b9cfe0', skyBottom: '#eef4f7', goal: 60 },
];

export const WEATHER = {
  sunny: { label: 'Sunny', chance: 0.6 },
  cloudy: { label: 'Cloudy', chance: 0.25 },
  rainy: { label: 'Rainy', chance: 0.15 },
};

/**
 * Crops. `seasons` lists the seasons a crop grows at full speed in; outside them it grows
 * at half speed. `days` is how many watered days it takes to ripen.
 */
export const CROPS = [
  { id: 'strawberry', name: 'Strawberry', seasons: [0], days: 2, value: 7, seedCost: 3, color: '#e63946', leaf: '#2f9e44' },
  { id: 'carrot', name: 'Carrot', seasons: [0, 2, 3], days: 2, value: 5, seedCost: 2, color: '#f08c1e', leaf: '#40a33c' },
  { id: 'tomato', name: 'Tomato', seasons: [0, 1], days: 3, value: 9, seedCost: 3, color: '#d62828', leaf: '#2b7a3d' },
  { id: 'sunflower', name: 'Sunflower', seasons: [1], days: 3, value: 10, seedCost: 4, color: '#f4b400', leaf: '#3d8b37' },
  { id: 'corn', name: 'Corn', seasons: [1, 2], days: 4, value: 13, seedCost: 5, color: '#ffd60a', leaf: '#4c9a2a' },
  { id: 'pumpkin', name: 'Pumpkin', seasons: [2, 3], days: 4, value: 15, seedCost: 5, color: '#ef7d1a', leaf: '#2f7d32' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

/** 4 beds x 4 plots. */
export const BEDS = 4;
export const PLOTS_PER_BED = 4;
export const PLOT_COUNT = BEDS * PLOTS_PER_BED;

/** Plot geometry (logical coordinates). */
export const GARDEN = { x: 24, y: 96, bedGap: 12, plotW: 178, plotH: 104, plotGapX: 14, plotGapY: 0 };
export const PANEL = { x: 872, y: 96, w: 384 };

export const TOOLS = [
  { id: 'hand', name: 'Hand', key: '1', hint: 'Harvest ripe crops, pull weeds' },
  { id: 'plant', name: 'Trowel', key: '2', hint: 'Plant the selected seed' },
  { id: 'water', name: 'Watering Can', key: '3', hint: 'Water a plot (moisture +2)' },
  { id: 'shovel', name: 'Shovel', key: '4', hint: 'Clear a plot' },
];

export const PALETTE = {
  soil: '#6b4a2f',
  soilDark: '#54371f',
  soilLight: '#7d5a38',
  bed: '#4a3220',
  grass: '#5da24a',
  panel: '#fbf7ec',
  panelEdge: '#d8cdb4',
  text: '#2e2a22',
  muted: '#7a7264',
  accent: '#2f7d32',
  gold: '#b8860b',
  water: '#3a9bdc',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'verdant-seasons.best';
