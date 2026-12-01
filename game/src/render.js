// All drawing: sky and seasons, beds and crops, the gardener, the HUD (calendar, seed and
// harvest inventory, tools, goal), and the title / pause / help / game-over screens.
// The canvas is a fixed 1280x720 logical area scaled to the window.

import {
  BEDS, CROPS, CROP_BY_ID, DAYS_PER_SEASON, DAY_LENGTH, FIELD, FONT, GARDEN, PALETTE,
  PANEL, PLOTS_PER_BED, SEASONS, TOOLS,
} from './config.js';
import { stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const BED_H = GARDEN.plotH + 20;
const BED_W = PLOTS_PER_BED * GARDEN.plotW + (PLOTS_PER_BED - 1) * GARDEN.plotGapX + 20;

function plotRect(index) {
  const bed = Math.floor(index / PLOTS_PER_BED);
  const col = index % PLOTS_PER_BED;
  return {
    x: GARDEN.x + 10 + col * (GARDEN.plotW + GARDEN.plotGapX),
    y: GARDEN.y + bed * (BED_H + GARDEN.bedGap),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}

function bedRect(bed) {
  return { x: GARDEN.x, y: GARDEN.y + bed * (BED_H + GARDEN.bedGap), w: BED_W, h: BED_H };
}

/** Every clickable rectangle, in logical coordinates, for main.js hit-testing. */
export function getLayout() {
  const plots = Array.from({ length: BEDS * PLOTS_PER_BED }, (_, i) => plotRect(i));
  const tools = TOOLS.map((t, i) => ({ id: t.id, x: PANEL.x + i * 96, y: 494, w: 88, h: 52 }));
  const seeds = CROPS.map((c, i) => ({
    id: c.id,
    row: { x: PANEL.x, y: 272 + i * 30, w: 300, h: 28 },
    buy: { x: PANEL.x + 306, y: 272 + i * 30, w: 78, h: 28 },
  }));
  return {
    plots,
    tools,
    seeds,
    endDay: { x: 980, y: 14, w: 118, h: 44 },
    pause: { x: 1106, y: 14, w: 42, h: 44 },
    mute: { x: 1154, y: 14, w: 42, h: 44 },
    help: { x: 1202, y: 14, w: 42, h: 44 },
    start: { x: 490, y: 520, w: 300, h: 56 },
    restart: { x: 490, y: 560, w: 300, h: 56 },
  };
}

function inRect(p, r) {
  return p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  // Ambient particles (petals / butterflies / leaves / snow), one per season.
  const motes = Array.from({ length: 36 }, (_, i) => ({
    x: (i * 137.5) % FIELD.width,
    y: (i * 89.3) % FIELD.height,
    s: 2 + (i % 4),
    v: 12 + (i % 5) * 8,
    ph: i * 0.7,
  }));
  // The gardener eases toward the mouse so the can visibly swings along.
  const gardener = { x: 640, y: 360 };

  function drawCrop(crop, stage, cx, cy, s, wilted) {
    const tint = wilted ? '#8a7a5a' : null;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    if (wilted) ctx.globalAlpha = 0.75;
    const leaf = tint ?? crop.leaf;
    const fruit = tint ?? crop.color;
    ctx.lineCap = 'round';
    if (stage === 0) {
      // A freshly planted seed: a little mound and two first leaves.
      ctx.fillStyle = '#4a3220';
      ctx.beginPath(); ctx.ellipse(0, 6, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = leaf; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(-6, -4, -11, -6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(6, -4, 11, -6); ctx.stroke();
    } else if (stage === 1) {
      ctx.strokeStyle = leaf; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(2, -6, 0, -14); ctx.stroke();
      ctx.fillStyle = leaf;
      for (const d of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(d * 9, -8, 9, 4.5, d * 0.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (stage === 2) {
      ctx.strokeStyle = leaf; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 10); ctx.quadraticCurveTo(3, -12, 0, -26); ctx.stroke();
      ctx.fillStyle = leaf;
      for (const [dx, dy, r] of [[-13, -12, 11], [13, -14, 11], [-7, -22, 9], [8, -24, 9]]) {
        ctx.beginPath(); ctx.ellipse(dx, dy, r, r * 0.45, dx * 0.04, 0, Math.PI * 2); ctx.fill();
      }
      // Buds: the promise of fruit.
      ctx.fillStyle = fruit;
      ctx.beginPath(); ctx.arc(-6, -28, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(7, -30, 3.5, 0, Math.PI * 2); ctx.fill();
    } else {
      // Ripe: each crop fruits in its own way.
      if (crop.id === 'sunflower' || crop.id === 'corn') {
        ctx.strokeStyle = leaf; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(4, -16, 0, -34); ctx.stroke();
        ctx.fillStyle = leaf;
        for (const [dx, dy] of [[-12, -8], [12, -12]]) {
          ctx.beginPath(); ctx.ellipse(dx, dy, 11, 5, dx * 0.04, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        ctx.fillStyle = leaf;
        for (const [dx, dy, r] of [[-14, -4, 13], [14, -6, 13], [0, -14, 14]]) {
          ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (crop.id === 'strawberry') {
        ctx.fillStyle = fruit;
        for (const [dx, dy] of [[-12, 2], [0, -6], [12, 2], [-5, -16], [7, -14]]) {
          ctx.beginPath(); ctx.arc(dx, dy, 5, 0, Math.PI * 2); ctx.fill();
        }
      } else if (crop.id === 'carrot') {
        ctx.fillStyle = fruit;
        for (const dx of [-10, 0, 10]) {
          ctx.beginPath(); ctx.moveTo(dx - 5, 4); ctx.lineTo(dx + 5, 4); ctx.lineTo(dx, 14); ctx.closePath(); ctx.fill();
        }
      } else if (crop.id === 'tomato') {
        ctx.fillStyle = fruit;
        for (const [dx, dy] of [[-11, -2], [10, -4], [0, -12], [-4, -20]]) {
          ctx.beginPath(); ctx.arc(dx, dy, 6.5, 0, Math.PI * 2); ctx.fill();
        }
      } else if (crop.id === 'sunflower') {
        ctx.fillStyle = '#f4b400';
        for (let i = 0; i < 12; i += 1) {
          const a = (i / 12) * Math.PI * 2;
          ctx.beginPath(); ctx.ellipse(Math.cos(a) * 14, -36 + Math.sin(a) * 14, 8, 4, a, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#6b4423';
        ctx.beginPath(); ctx.arc(0, -36, 10, 0, Math.PI * 2); ctx.fill();
      } else if (crop.id === 'corn') {
        ctx.fillStyle = fruit;
        for (const [dx, dy] of [[-12, -18], [11, -24]]) {
          ctx.save(); ctx.translate(dx, dy); ctx.rotate(dx > 0 ? 0.35 : -0.35);
          roundRect(ctx, -5, -14, 10, 28, 5); ctx.fill(); ctx.restore();
        }
      } else if (crop.id === 'pumpkin') {
        ctx.fillStyle = fruit;
        ctx.beginPath(); ctx.arc(-10, 0, 12, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(11, 2, 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c85f0e'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-10, -12); ctx.lineTo(-10, 12); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(11, -8); ctx.lineTo(11, 12); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawWateringCan(x, y, scale, tilt, pouring) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.rotate(tilt);
    // Body, spout, handle.
    ctx.fillStyle = '#7d8a96';
    roundRect(ctx, -16, -12, 32, 24, 6); ctx.fill();
    ctx.fillStyle = '#5d6a76';
    ctx.beginPath(); ctx.moveTo(14, -6); ctx.lineTo(30, 2); ctx.lineTo(14, 6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(30, 3, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5d6a76'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(-18, 0, 9, Math.PI * 0.6, Math.PI * 1.5); ctx.stroke();
    ctx.fillStyle = '#3a9bdc';
    ctx.beginPath(); ctx.arc(-4, -14, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (pouring) {
      ctx.fillStyle = '#3a9bdc';
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.arc(x + 34 + i * 3, y + 14 + i * 9, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawGardener(state, now) {
    const target = state.mouse.inside
      ? { x: state.mouse.x, y: state.mouse.y }
      : { x: 806, y: 612 };
    gardener.x += (target.x - gardener.x) * 0.12;
    gardener.y += (target.y - gardener.y) * 0.12;
    const gx = gardener.x + 26;
    const gy = gardener.y + 30;
    const bob = Math.sin(now / 300) * 1.5;
    ctx.save();
    ctx.translate(gx, gy + bob);
    // Body: green overalls, straw hat, face.
    ctx.fillStyle = '#3e7d32';
    roundRect(ctx, -13, -6, 26, 30, 8); ctx.fill();
    ctx.fillStyle = '#f2c48d';
    ctx.beginPath(); ctx.arc(0, -16, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath(); ctx.ellipse(0, -24, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -26, 9, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#2e2a22';
    ctx.beginPath(); ctx.arc(-4, -17, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4, -17, 1.5, 0, Math.PI * 2); ctx.fill();
    // Arm + the tool in hand.
    ctx.strokeStyle = '#f2c48d'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(24, 8); ctx.stroke();
    const pouring = state.justWateredT > 0 && state.tool === 'water';
    if (state.tool === 'water') drawWateringCan(30, 12, 0.9, 0.5, pouring);
    else if (state.tool === 'plant') {
      ctx.strokeStyle = '#8d9aa5'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(24, 8); ctx.lineTo(36, 22); ctx.stroke();
      ctx.fillStyle = '#8d9aa5';
      ctx.beginPath(); ctx.moveTo(36, 22); ctx.lineTo(44, 30); ctx.lineTo(40, 34); ctx.lineTo(32, 28); ctx.closePath(); ctx.fill();
    } else if (state.tool === 'shovel') {
      ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(24, 8); ctx.lineTo(38, 26); ctx.stroke();
      ctx.fillStyle = '#9aa5ad';
      ctx.beginPath(); ctx.moveTo(38, 26); ctx.lineTo(48, 34); ctx.lineTo(42, 40); ctx.lineTo(34, 32); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = '#f2c48d';
      ctx.beginPath(); ctx.arc(26, 10, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawSky(state, dt) {
    const season = SEASONS[state.season];
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, season.skyTop);
    grad.addColorStop(1, season.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun.
    ctx.fillStyle = '#ffd93b';
    ctx.beginPath(); ctx.arc(1180, 52, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 217, 59, 0.35)';
    ctx.beginPath(); ctx.arc(1180, 52, 38, 0, Math.PI * 2); ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const t = performance.now() / 1000;
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 420 + t * 6) % (FIELD.width + 240)) - 120;
      const cy = 46 + i * 26;
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.arc(cx + 20, cy - 6, 14, 0, Math.PI * 2);
      ctx.arc(cx + 40, cy, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    // Seasonal motes: petals, butterflies, leaves, snow.
    for (const m of motes) {
      m.y += m.v * dt;
      m.x += Math.sin((m.y + m.ph * 100) / 40) * 0.4;
      if (m.y > FIELD.height + 8) { m.y = -8; m.x = (m.x + 211) % FIELD.width; }
      if (state.season === 0) {
        ctx.fillStyle = 'rgba(244, 143, 177, 0.8)';
        ctx.beginPath(); ctx.ellipse(m.x, m.y, m.s, m.s * 0.6, m.ph, 0, Math.PI * 2); ctx.fill();
      } else if (state.season === 1) {
        ctx.fillStyle = ['#ffd93b', '#ff8fab', '#ffffff'][Math.floor(m.ph) % 3];
        ctx.beginPath(); ctx.ellipse(m.x - 3, m.y, 4, 2.5, -0.4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(m.x + 3, m.y, 4, 2.5, 0.4, 0, Math.PI * 2); ctx.fill();
      } else if (state.season === 2) {
        ctx.fillStyle = 'rgba(224, 120, 64, 0.85)';
        ctx.beginPath(); ctx.ellipse(m.x, m.y, m.s, m.s * 0.6, m.ph + m.y / 30, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath(); ctx.arc(m.x, m.y, m.s * 0.8, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Grass strip the beds sit on.
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, GARDEN.y - 14, FIELD.width, FIELD.height - GARDEN.y + 14);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let x = 0; x < FIELD.width; x += 46) {
      ctx.fillRect(x, GARDEN.y - 14, 3, 6);
    }
  }

  function drawTopBar(state, ui) {
    ctx.fillStyle = 'rgba(251, 247, 236, 0.96)';
    ctx.fillRect(0, 0, FIELD.width, 72);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 72, FIELD.width, 2);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('🌱 Verdant Seasons', 24, 30);
    ctx.font = `13px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Plant · Water · Harvest', 24, 56);
    const season = SEASONS[state.season];
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = season.color;
    ctx.fillText(`${season.name} · Day ${state.day} / ${DAYS_PER_SEASON}`, 330, 30);
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    const weatherLabel = { sunny: '☀ Sunny', cloudy: '☁ Cloudy', rainy: '🌧 Rainy' }[state.weather];
    ctx.fillText(weatherLabel, 330, 56);
    // Day timer.
    ctx.fillStyle = '#e3dcc8';
    roundRect(ctx, 560, 22, 170, 12, 6); ctx.fill();
    ctx.fillStyle = season.color;
    roundRect(ctx, 560, 22, 170 * (1 - state.dayTimer / DAY_LENGTH), 12, 6); ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText('day ends soon →', 560, 50);
    // Coins and score.
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = '#b8860b';
    ctx.fillText(`🪙 ${state.coins}`, 760, 30);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`Score ${state.earned + state.harvested * 5 + state.stars * 100}`, 760, 56);
    // Buttons.
    const L = getLayout();
    const btn = (r, label, active = false) => {
      ctx.fillStyle = active ? '#2f7d32' : '#efe8d3';
      roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = active ? '#fff' : PALETTE.text;
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
      ctx.textAlign = 'left';
    };
    btn(L.endDay, 'End Day ⏭ (N)');
    btn(L.pause, '❚❚');
    btn(L.mute, ui.muted ? '🔇' : '🔊');
    btn(L.help, '?');
  }

  function drawGarden(state, screen) {
    const L = getLayout();
    for (let bed = 0; bed < BEDS; bed += 1) {
      const b = bedRect(bed);
      ctx.fillStyle = PALETTE.bed;
      roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.font = `bold 11px ${FONT}`;
      ctx.fillText(`BED ${bed + 1}`, b.x + 12, b.y + BED_H - 6);
    }
    state.plots.forEach((plot, i) => {
      const r = L.plots[i];
      const hover = screen === SCREEN_PLAY && state.cursorPlot === i;
      ctx.fillStyle = plot.moisture === 0 ? '#8a6a45' : PALETTE.soil;
      roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      roundRect(ctx, r.x, r.y + r.h - 14, r.w, 14, 7); ctx.fill();
      // Dry soil cracks.
      if (plot.moisture === 0 && !plot.crop) {
        ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(r.x + 30, r.y + 30); ctx.lineTo(r.x + 70, r.y + 55); ctx.lineTo(r.x + 110, r.y + 40); ctx.stroke();
      }
      if (plot.crop) {
        const crop = CROP_BY_ID[plot.crop];
        const stage = stageOf(plot);
        drawCrop(crop, stage, r.x + r.w / 2, r.y + r.h - 26, 1.05, plot.wilted);
        if (stage === 3) {
          ctx.fillStyle = '#2f7d32';
          roundRect(ctx, r.x + r.w - 62, r.y + 6, 54, 18, 9); ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.font = `bold 11px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.fillText('RIPE!', r.x + r.w - 35, r.y + 15);
          ctx.textAlign = 'left';
        }
        if (plot.wilted) {
          ctx.fillStyle = '#b3541e';
          ctx.font = `bold 12px ${FONT}`;
          ctx.fillText('WILTED — water me!', r.x + 10, r.y + 18);
        }
      }
      if (plot.weed) {
        ctx.strokeStyle = '#1e5c1e'; ctx.lineWidth = 3;
        for (const dx of [-14, 0, 14]) {
          ctx.beginPath(); ctx.moveTo(r.x + r.w / 2 + dx, r.y + r.h - 20);
          ctx.quadraticCurveTo(r.x + r.w / 2 + dx - 6, r.y + r.h - 52, r.x + r.w / 2 + dx - 12, r.y + r.h - 58);
          ctx.stroke();
        }
      }
      // Moisture droplets (3 = soaked).
      for (let d = 0; d < 3; d += 1) {
        ctx.fillStyle = d < plot.moisture ? '#3a9bdc' : 'rgba(255,255,255,0.25)';
        ctx.beginPath(); ctx.arc(r.x + 16 + d * 16, r.y + r.h - 8, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      if (hover) {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
        roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12); ctx.stroke();
        ctx.strokeStyle = 'rgba(47,125,50,0.9)'; ctx.lineWidth = 2;
        roundRect(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 14); ctx.stroke();
      }
    });
  }

  function drawPanel(state, ui) {
    const L = getLayout();
    ctx.fillStyle = 'rgba(251, 247, 236, 0.97)';
    roundRect(ctx, PANEL.x - 12, PANEL.y - 10, PANEL.w + 24, 606, 14); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
    let y = PANEL.y + 6;

    // --- Season calendar ---
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText("📅 Season Calendar", PANEL.x, y + 8);
    y += 28;
    SEASONS.forEach((s, si) => {
      ctx.font = `13px ${FONT}`;
      ctx.fillStyle = s.color;
      ctx.fillText(s.name, PANEL.x, y + 9);
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const cx = PANEL.x + 74 + d * 27;
        const isCurrent = si === state.season && d + 1 === state.day;
        const isPast = si < state.season || (si === state.season && d + 1 < state.day);
        ctx.fillStyle = isCurrent ? s.color : isPast ? '#c9c0aa' : '#efe8d3';
        roundRect(ctx, cx, y, 23, 18, 4); ctx.fill();
        if (isCurrent) {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        }
        ctx.fillStyle = isCurrent ? '#fff' : PALETTE.text;
        ctx.font = `11px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(String(d + 1), cx + 11.5, y + 9);
        ctx.textAlign = 'left';
      }
      const res = state.seasonResults.find((r) => r.season === si);
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillStyle = res ? (res.star ? '#e8a100' : '#999') : PALETTE.muted;
      ctx.fillText(res ? (res.star ? '★' : '·') : '', PANEL.x + 354, y + 10);
      y += 24;
    });
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText(`Goal this season: earn ${SEASONS[state.season].goal} coins — ${state.earnedThisSeason}/${SEASONS[state.season].goal} so far`, PANEL.x, y + 8);
    y = 250;

    // --- Seed & harvest inventory + shop ---
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText('🌱 Seeds & Harvest', PANEL.x, y + 8);
    CROPS.forEach((crop, i) => {
      const row = L.seeds[i].row;
      const buy = L.seeds[i].buy;
      const selected = state.selectedSeed === crop.id;
      if (selected) {
        ctx.fillStyle = '#e6f2e6';
        roundRect(ctx, row.x - 4, row.y - 3, row.w + 8, row.h + 6, 6); ctx.fill();
      }
      drawCrop(crop, 3, row.x + 14, row.y + 24, 0.42, false);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillText(crop.name, row.x + 30, row.y + 10);
      ctx.font = `12px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      const inSeason = crop.seasons.includes(state.season);
      ctx.fillText(`${inSeason ? '● in season' : '○ slow now'} · ${crop.days}d · sells ${crop.value}c`, row.x + 30, row.y + 22);
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillStyle = PALETTE.text;
      ctx.textAlign = 'right';
      ctx.fillText(`🌰 ${state.seeds[crop.id] ?? 0}   🧺 ${state.basket[crop.id] ?? 0}`, row.x + row.w - 4, row.y + 10);
      ctx.textAlign = 'left';
      // Buy button.
      const afford = state.coins >= crop.seedCost;
      ctx.fillStyle = afford ? '#2f7d32' : '#c9c0aa';
      roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 6); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `bold 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`+1 seed ${crop.seedCost}c`, buy.x + buy.w / 2, buy.y + 14);
      ctx.textAlign = 'left';
    });
    y = 272 + CROPS.length * 30 + 6;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText('Click a row to pick that seed · Q W E R T Y also work', PANEL.x, y);

    // --- Tools ---
    y = 494;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText('🧰 Tools  (keys 1–4)', PANEL.x, y - 10);
    TOOLS.forEach((tool, i) => {
      const r = L.tools[i];
      const selected = state.tool === tool.id;
      ctx.fillStyle = selected ? '#2f7d32' : '#efe8d3';
      roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
      ctx.strokeStyle = selected ? '#1e5c1e' : PALETTE.panelEdge; ctx.lineWidth = selected ? 2.5 : 1.5; ctx.stroke();
      ctx.fillStyle = selected ? '#fff' : PALETTE.text;
      ctx.font = `bold 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(tool.name, r.x + r.w / 2, r.y + 20);
      ctx.font = `11px ${FONT}`;
      ctx.fillStyle = selected ? '#d6ecd6' : PALETTE.muted;
      ctx.fillText(`[${tool.key}]`, r.x + r.w / 2, r.y + 38);
      ctx.textAlign = 'left';
    });
    // --- Goal progress ---
    y = 566;
    const goal = SEASONS[state.season].goal;
    const frac = Math.min(1, state.earnedThisSeason / goal);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText(`Season goal: ${state.earnedThisSeason} / ${goal} coins ${frac >= 1 ? '★ done!' : ''}`, PANEL.x, y);
    ctx.fillStyle = '#e3dcc8';
    roundRect(ctx, PANEL.x, y + 10, 360, 12, 6); ctx.fill();
    ctx.fillStyle = frac >= 1 ? '#e8a100' : '#2f7d32';
    roundRect(ctx, PANEL.x, y + 10, 360 * frac, 12, 6); ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText(`Harvested ${state.harvested} crops · Stars ★ ${state.stars} · Best ${ui.best}`, PANEL.x, y + 42);
  }

  function drawBottomBar(state) {
    ctx.fillStyle = 'rgba(32, 41, 31, 0.85)';
    roundRect(ctx, 24, 652, 800, 48, 10); ctx.fill();
    ctx.fillStyle = '#eef1e4';
    ctx.font = `15px ${FONT}`;
    const tool = TOOLS.find((t) => t.id === state.tool);
    const hint = state.messageT > 0 ? state.message : `${tool.name}: ${tool.hint} — click a plot · N end day · P pause · H help`;
    ctx.fillText(hint.slice(0, 95), 40, 678);
  }

  function overlayPanel(title, lines, buttonLabel, buttonRect, best) {
    ctx.fillStyle = 'rgba(20, 28, 20, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#fbf7ec';
    roundRect(ctx, 340, 110, 600, 500, 18); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.font = `bold 40px ${FONT}`;
    ctx.fillText(title, 640, 180);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    let y = 220;
    for (const line of lines) {
      ctx.fillText(line, 640, y);
      y += 28;
    }
    if (best > 0) {
      ctx.fillStyle = '#b8860b';
      ctx.font = `bold 16px ${FONT}`;
      ctx.fillText(`Best score: ${best}`, 640, y + 6);
      y += 28;
    }
    if (buttonLabel && buttonRect) {
      ctx.fillStyle = '#2f7d32';
      roundRect(ctx, buttonRect.x, buttonRect.y, buttonRect.w, buttonRect.h, 12); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `bold 20px ${FONT}`;
      ctx.fillText(buttonLabel, 640, buttonRect.y + buttonRect.h / 2 + 7);
    }
    ctx.textAlign = 'left';
  }

  function draw(state, screen, ui, dt) {
    const now = performance.now();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    drawSky(state, dt);
    drawTopBar(state, ui);
    drawGarden(state, screen);
    drawPanel(state, ui);
    drawBottomBar(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawGardener({ ...state, mouse: state.mouse.inside ? { x: state.mouse.x, y: state.mouse.y, inside: true } : { x: -1, y: -1, inside: false } }, now);
    }
    if (screen === SCREEN_TITLE) {
      overlayPanel('🌱 Verdant Seasons', [
        'Grow a garden through Spring, Summer, Autumn and Winter.',
        'Plant seeds with the trowel, keep the soil watered with the can,',
        'and harvest ripe crops with your hand. Rain waters everything!',
        'Hit each season\'s coin goal to earn a star. Weeds choke growth — pull them.',
        '',
        'Mouse: click plots, tools and seeds · Keys: 1–4 tools, Q–Y seeds,',
        'Arrows move between beds · N end day · P pause · M mute',
      ], '▶  Start gardening', getLayout().start, ui.best);
      // A watering can rests by the title so the first frame shows it.
      drawWateringCan(640, 480, 1.1, 0.35, false);
    } else if (screen === SCREEN_PAUSED) {
      overlayPanel('Paused', ['Take a breath. The garden waits.', 'Press P or click to keep gardening.'], null, null, 0);
    } else if (screen === SCREEN_OVER) {
      const lines = [
        `Final score: ${state.earned + state.harvested * 5 + state.stars * 100}  ·  Coins earned: ${state.earned}`,
        `Crops harvested: ${state.harvested}  ·  Stars earned: ${'★'.repeat(state.stars)}${'☆'.repeat(4 - state.stars)}`,
        '',
        ...state.seasonResults.map((r) => `${SEASONS[r.season].name}: earned ${r.earned} / goal ${r.goal} ${r.star ? '★' : ''}`),
        '',
        'Thanks for tending the garden!',
      ];
      overlayPanel('🍂 The Year in the Garden', lines, '↻  Play again', getLayout().restart, ui.best);
    }
    if (ui.showHelp && screen === SCREEN_PLAY) {
      overlayPanel('How to play', [
        'Plant: pick a seed, choose the Trowel (2), click an empty plot.',
        'Water: choose the Watering Can (3), click a plot — moisture +2.',
        'Harvest: choose the Hand (1), click a RIPE crop. Ripe crops pay coins.',
        'Dry soil stalls growth; two dry days wilt a plant — water revives it.',
        'Rain soaks every bed. Weeds choke growth — pull them with the Hand.',
        'End the day (N) to grow crops and roll new weather.',
        'Each season has a coin goal; meet it for a star and a 25-coin bonus.',
        'Crops grow fastest in their own seasons — check the calendar.',
      ], 'Got it — back to the garden', { x: 490, y: 560, w: 300, h: 56 }, 0);
    }
  }

  return { draw, inRect };
}
