// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the weather and weed pattern. ?shot=start|play|autumn|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, CROPS, FIELD, STEP, TOOLS } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_OVER, EVENT_RAIN, EVENT_SEASON } from './world.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_HELP, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, getLayout, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { isMuted, setMuted, sfx } from './audio.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function fitCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, { best: scene.best, muted: isMuted(), showHelp: false }, 1 / 60);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const layout = getLayout();
  let screen = SCREEN_TITLE;
  let best = readBest();
  let showHelp = false;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each harvest.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    showHelp = false;
    announce('Playing. Plant seeds, water them, harvest when ripe.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    const score = world.finalScore();
    if (score > best) {
      best = score;
      saveBest(best);
    }
    sfx.gameover();
    announce(`The year is over. Final score ${score}. Best ${best}.`);
  }

  function handleDayEvents(events) {
    if (events & EVENT_SEASON) {
      const lastResult = world.state.seasonResults[world.state.seasonResults.length - 1];
      sfx.season();
      announce(lastResult.star
        ? `Season goal met — a star! Bonus 25 coins.`
        : `Season over — goal missed this time.`);
    }
    if (events & EVENT_RAIN) sfx.rain();
    if (events & EVENT_OVER) endGame();
  }

  function actAtPlot(index) {
    const result = world.actOnPlot(index);
    if (result === 'harvest') { sfx.harvest(); sfx.coin(); }
    else if (result === 'plant') sfx.plant();
    else if (result === 'water') sfx.water();
    else if (result === 'weed') sfx.weed();
    else if (result === 'coin') sfx.coin();
    else if (result === 'error') sfx.error();
    if (result) announce(world.state.message || '');
  }

  function handleClick(click) {
    if (!click) return;
    if (screen === SCREEN_TITLE) {
      if (renderer.inRect(click, layout.start)) { sfx.click(); startGame(); }
      return;
    }
    if (screen === SCREEN_OVER) {
      if (renderer.inRect(click, layout.restart)) { sfx.click(); startGame(); }
      return;
    }
    if (showHelp) {
      showHelp = false;
      sfx.click();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    // Top bar.
    if (renderer.inRect(click, layout.endDay)) {
      sfx.click();
      handleDayEvents(world.endDay());
      announce(`Day ${world.state.day} of ${world.state.season + 1 === 4 ? 'Winter' : ''}.`);
      return;
    }
    if (renderer.inRect(click, layout.pause)) { sfx.click(); screen = SCREEN_PAUSED; announce('Paused.'); return; }
    if (renderer.inRect(click, layout.mute)) { setMuted(!isMuted()); sfx.click(); return; }
    if (renderer.inRect(click, layout.help)) { showHelp = true; sfx.click(); return; }
    // Tools.
    for (const t of layout.tools) {
      if (renderer.inRect(click, t)) {
        world.state.tool = t.id;
        sfx.click();
        announce(`${TOOLS.find((x) => x.id === t.id).name} selected.`);
        return;
      }
    }
    // Seed rows and buy buttons.
    for (const s of layout.seeds) {
      if (renderer.inRect(click, s.buy)) {
        const result = world.buySeed(s.id);
        if (result === 'coin') sfx.coin();
        else if (result === 'error') sfx.error();
        announce(world.state.message || '');
        return;
      }
      if (renderer.inRect(click, s.row)) {
        world.state.selectedSeed = s.id;
        world.state.tool = 'plant';
        sfx.click();
        announce(`${CROPS.find((c) => c.id === s.id).name} seeds selected. Trowel ready.`);
        return;
      }
    }
    // Plots.
    for (let i = 0; i < layout.plots.length; i += 1) {
      if (renderer.inRect(click, layout.plots[i])) {
        world.state.cursorPlot = i;
        actAtPlot(i);
        return;
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) setMuted(!isMuted());
    if (actions & ACTION_HELP && screen === SCREEN_PLAY) showHelp = !showHelp;
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
    }
    if (actions & ACTION_END_DAY && screen === SCREEN_PLAY && !showHelp) {
      handleDayEvents(world.endDay());
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      else if (screen === SCREEN_PLAY && !showHelp) actAtPlot(world.state.cursorPlot);
    }
    const toolKey = input.takeToolKey();
    if (toolKey && screen === SCREEN_PLAY) {
      const tool = TOOLS[Number(toolKey) - 1];
      if (tool) { world.state.tool = tool.id; sfx.click(); announce(`${tool.name} selected.`); }
    }
    const seedKey = input.takeSeedKey();
    if (seedKey && screen === SCREEN_PLAY) {
      const crop = CROPS['qwerty'.indexOf(seedKey)];
      if (crop) {
        world.state.selectedSeed = crop.id;
        world.state.tool = 'plant';
        sfx.click();
        announce(`${crop.name} seeds selected. Trowel ready.`);
      }
    }
    const arrow = input.takeArrow();
    if (arrow && screen === SCREEN_PLAY) {
      world.state.cursorPlot = Math.max(0, Math.min(15, world.state.cursorPlot + arrow));
      sfx.click();
    }
  }

  function step() {
    if (screen === SCREEN_TITLE || screen === SCREEN_PAUSED || screen === SCREEN_OVER) return;
    // Hover: the plot under the mouse is the cursor plot.
    const m = input.state.mouse;
    if (m.inside) {
      for (let i = 0; i < layout.plots.length; i += 1) {
        if (renderer.inRect(m, layout.plots[i])) { world.state.cursorPlot = i; break; }
      }
    }
    world.state.mouse = m;
    const events = world.step(STEP);
    handleDayEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClick(input.takeClick());
    handleActions();
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    renderer.draw(world.state, screen, { best, muted: isMuted(), showHelp }, STEP);
  }

  // Leaving the tab pauses a running game rather than letting the day run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  world.state.mouse = input.state.mouse;
  announce('Verdant Seasons. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
