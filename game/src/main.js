// Season's Bounty — main.js
// Boots the game: state, the day loop, every player action, the screenshot
// scenes (?scene=cover|planting|growth|harvest), the scripted self-test
// (?selftest=1) that plays the game end to end, and the economy autosim
// (?autosim=1) that plays greedy, steady and lazy 28-day years with the same
// actions a player uses, to check the goal is hard but reachable.

import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { createPlot, tillPlot, clearPlot, plantInPlot, waterPlot, fertilizePlot, advancePlot, isMature } from './soil.js';
import { CROPS, CROP_ORDER, effectiveDays, harvestValue, stageOf } from './crops.js';
import { seasonOfDay, TOTAL_DAYS } from './seasons.js';
import { createInventory, buySeed, buyFertilizer, addHarvest, sellAll, harvestTotalCount, harvestTotalValue, FERTILIZER_PRICE } from './inventory.js';
import { Sfx } from './audio.js';
import { plotRect } from './layout.js';

const GOAL_COINS = 900;

export function createState() {
  return {
    screen: 'title', // title | play | summary | end
    day: 1,
    goal: GOAL_COINS,
    tool: 'hoe',
    selectedSeed: 'radish',
    plots: Array.from({ length: 12 }, () => createPlot()),
    inv: createInventory(),
    stats: { day: 0, grew: 0, matured: 0, wilted: 0, earnedToday: 0, basketCount: 0, totalHarvested: 0, totalEarned: 0 },
    particles: [],
    floats: [],
    message: 'Hoe a wild bed, then plant something!',
    mouseX: 0,
    mouseY: 0,
    hoverPlot: null,
    hoverText: '',
    won: false,
    sfx: new Sfx(),
  };
}

function addFloat(state, x, y, text, color) {
  state.floats.push({ x, y, text, color: color || '#ffffff', life: 1.4, maxLife: 1.4 });
}

function burst(state, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x: x + (Math.random() - 0.5) * 70,
      y: y + (Math.random() - 0.5) * 30,
      vx: (Math.random() - 0.5) * 30,
      vy: -20 - Math.random() * 30,
      r: 2 + Math.random() * 3,
      color,
      life: 0.7,
      maxLife: 0.7,
    });
  }
}

function setMessage(state, msg) {
  state.message = msg;
}

function makeActions(state) {
  function plotCenter(i) {
    const r = plotRect(i % 4, Math.floor(i / 4));
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }

  return {
    wakeAudio() { state.sfx.ensure(); },

    startGame() {
      state.screen = 'play';
      state.sfx.click();
      setMessage(state, 'Hoe a wild bed, then plant something!');
    },

    nextDay() {
      if (state.day > TOTAL_DAYS) {
        state.screen = 'end';
        return;
      }
      state.screen = 'play';
      state.stats.earnedToday = 0;
      state.stats.grew = 0;
      state.stats.matured = 0;
      state.stats.wilted = 0;
      state.sfx.click();
      setMessage(state, 'Day ' + state.day + ' — ' + seasonOfDay(state.day).name + '. Water what you planted!');
    },

    restart() {
      const fresh = createState();
      fresh.screen = 'play';
      Object.assign(state, fresh);
      state.sfx.day();
      setMessage(state, 'A fresh year! Hoe a wild bed, then plant something!');
    },

    selectTool(tool) {
      state.tool = tool;
      state.sfx.click();
      const hints = {
        hoe: 'Hoe: till wild beds, clear wilted crops.',
        plant: 'Plant: click a tilled bed to sow ' + CROPS[state.selectedSeed].name + '.',
        water: 'Water: click a bed to soak its soil.',
        harvest: 'Harvest: click a READY crop to pick it.',
        fertilizer: 'Feed: click a bed to feed it for 3 days. (BUY a bag on the right of this row, ' + FERTILIZER_PRICE + ' coins.)',
      };
      setMessage(state, hints[tool]);
      if (tool === 'fertilizer' && state._feedBuyArmed) {
        // Second click on the Feed tool buys a bag.
        if (buyFertilizer(state.inv)) {
          state.sfx.coin();
          setMessage(state, 'Bought a bag of fertilizer (' + FERTILIZER_PRICE + ' coins).');
        } else {
          state.sfx.error();
          setMessage(state, 'Not enough coins for fertilizer (' + FERTILIZER_PRICE + ' coins).');
        }
        state._feedBuyArmed = false;
      } else if (tool === 'fertilizer') {
        state._feedBuyArmed = true;
      } else {
        state._feedBuyArmed = false;
      }
    },

    selectSeed(i) {
      const cropId = CROP_ORDER[i];
      state.selectedSeed = cropId;
      state.tool = 'plant';
      state.sfx.click();
      setMessage(state, CROPS[cropId].name + ' selected — ' + CROPS[cropId].blurb + ', ' + CROPS[cropId].days + ' days, sells for ' + CROPS[cropId].sell + ' coins.');
    },

    buySeed(i) {
      const cropId = CROP_ORDER[i];
      if (buySeed(state.inv, cropId)) {
        state.sfx.coin();
        state.selectedSeed = cropId;
        state.tool = 'plant';
        setMessage(state, 'Bought a ' + CROPS[cropId].name + ' seed (' + CROPS[cropId].price + ' coins).');
      } else {
        state.sfx.error();
        setMessage(state, 'Not enough coins for a ' + CROPS[cropId].name + ' seed (' + CROPS[cropId].price + ' coins).');
      }
    },

    buyFertilizer() {
      if (buyFertilizer(state.inv)) {
        state.sfx.coin();
        setMessage(state, 'Bought a bag of fertilizer (' + FERTILIZER_PRICE + ' coins). Feed a bed to use it!');
      } else {
        state.sfx.error();
        setMessage(state, 'Not enough coins for fertilizer (' + FERTILIZER_PRICE + ' coins).');
      }
    },

    sellAll() {
      const earned = sellAll(state.inv);
      if (earned > 0) {
        state.stats.earnedToday += earned;
        state.stats.totalEarned += earned;
        state.sfx.coin();
        setMessage(state, 'Sold the basket for ' + earned + ' coins!');
      } else {
        state.sfx.error();
        setMessage(state, 'The basket is empty — harvest something first!');
      }
    },

    useToolOnPlot(i) {
      const plot = state.plots[i];
      const c = plotCenter(i);
      const season = seasonOfDay(state.day);

      if (state.tool === 'hoe') {
        if (plot.wilted) {
          clearPlot(plot);
          state.sfx.click();
          burst(state, c.x, c.y, '#8a7a4a', 8);
          setMessage(state, 'Cleared the wilted crop. The bed is ready again.');
        } else if (!plot.tilled) {
          tillPlot(plot);
          state.sfx.click();
          burst(state, c.x, c.y, '#8a5a33', 10);
          setMessage(state, 'Tilled! Now plant a seed here.');
        } else if (plot.crop) {
          state.sfx.error();
          setMessage(state, 'Something is growing here — leave it be!');
        } else {
          setMessage(state, 'Already tilled. Plant a seed here!');
        }
        return;
      }

      if (state.tool === 'plant') {
        if (!plot.tilled) {
          state.sfx.error();
          setMessage(state, 'Hoe this bed first!');
          return;
        }
        if (plot.crop) {
          state.sfx.error();
          setMessage(state, 'Something already grows here.');
          return;
        }
        const cropId = state.selectedSeed;
        if (state.inv.seeds[cropId] <= 0) {
          state.sfx.error();
          setMessage(state, 'No ' + CROPS[cropId].name + ' seeds left — BUY one in the seed list!');
          return;
        }
        state.inv.seeds[cropId] -= 1;
        plantInPlot(plot, cropId);
        state.sfx.plant();
        burst(state, c.x, c.y, CROPS[cropId].leaf, 10);
        setMessage(state, 'Planted ' + CROPS[cropId].name + ' — water it so it grows!');
        return;
      }

      if (state.tool === 'water') {
        if (!plot.tilled) {
          state.sfx.error();
          setMessage(state, 'Nothing to water here — hoe it first!');
          return;
        }
        waterPlot(plot);
        state.sfx.water();
        burst(state, c.x, c.y - 10, '#5aa9e6', 14);
        setMessage(state, plot.crop ? 'Watered the ' + CROPS[plot.crop.type].name + '. It will grow tonight.' : 'Soil soaked. Plant a seed to use it!');
        return;
      }

      if (state.tool === 'harvest') {
        if (!plot.crop) {
          state.sfx.error();
          setMessage(state, 'Nothing growing here.');
          return;
        }
        if (plot.wilted) {
          state.sfx.error();
          setMessage(state, 'It wilted! Hoe the bed to clear it.');
          return;
        }
        if (!isMature(plot, season.id)) {
          state.sfx.error();
          setMessage(state, CROPS[plot.crop.type].name + ' is not ready yet — ' + plot.crop.growth + '/' + effectiveDays(plot.crop.type, season.id) + ' days.');
          return;
        }
        const cropId = plot.crop.type;
        const value = harvestValue(cropId, season.id);
        const name = CROPS[cropId].name;
        const bonus = value > CROPS[cropId].sell ? ' (season bonus x2!)' : '';
        addHarvest(state.inv, cropId, value);
        state.stats.totalHarvested += 1;
        clearPlot(plot);
        plot.tilled = true;
        state.sfx.harvest();
        burst(state, c.x, c.y, CROPS[cropId].color, 14);
        addFloat(state, c.x, c.y - 40, '+' + value + 'c', '#ffd94d');
        setMessage(state, 'Picked a ' + name + ' worth ' + value + ' coins' + bonus + '. Sell it in the basket!');
        return;
      }

      if (state.tool === 'fertilizer') {
        if (!plot.tilled) {
          state.sfx.error();
          setMessage(state, 'Hoe this bed first!');
          return;
        }
        if (state.inv.fertilizer <= 0) {
          state.sfx.error();
          setMessage(state, 'Out of fertilizer — click the Feed tool again to buy a bag (' + FERTILIZER_PRICE + ' coins).');
          return;
        }
        state.inv.fertilizer -= 1;
        fertilizePlot(plot);
        state.sfx.plant();
        burst(state, c.x, c.y, '#ffd94d', 12);
        setMessage(state, 'Fed the soil — crops here grow twice as fast for 3 days!');
      }
    },

    endDay() {
      if (state.screen !== 'play') return;
      const season = seasonOfDay(state.day);
      let grew = 0;
      let matured = 0;
      let wilted = 0;
      for (const plot of state.plots) {
        const ev = advancePlot(plot, season.id);
        if (ev.grew) grew += 1;
        if (ev.matured) matured += 1;
        if (ev.wilted) wilted += 1;
      }
      state.stats.day = state.day;
      state.stats.grew = grew;
      state.stats.matured = matured;
      state.stats.wilted = wilted;
      state.stats.basketCount = harvestTotalCount(state.inv);
      state.day += 1;
      state.sfx.day();
      if (state.day > TOTAL_DAYS) {
        state.won = state.inv.coins >= state.goal;
        state.screen = 'end';
      } else {
        state.screen = 'summary';
      }
    },

    toggleMute() {
      state.sfx.muted = !state.sfx.muted;
      setMessage(state, state.sfx.muted ? 'Sound off.' : 'Sound on.');
    },

    hoverText(i) {
      const plot = state.plots[i];
      if (!plot.tilled) return 'Wild bed — hoe it to till the soil.';
      if (!plot.crop) {
        return 'Tilled bed, ' + (plot.moisture > 0 ? 'wet' : 'dry') + (plot.fertilizer > 0 ? ', fed' : '') + ' — ready to plant.';
      }
      const season = seasonOfDay(state.day);
      const days = effectiveDays(plot.crop.type, season.id);
      if (plot.wilted) return CROPS[plot.crop.type].name + ' wilted — hoe to clear.';
      if (isMature(plot, season.id)) return CROPS[plot.crop.type].name + ' is READY — harvest it!';
      return CROPS[plot.crop.type].name + ' growing ' + Math.min(plot.crop.growth, days) + '/' + days + ' days, ' + (plot.moisture > 0 ? 'wet' : 'dry — water it!');
    },
  };
}

function presetPlot(state, i, spec) {
  const plot = state.plots[i];
  plot.tilled = spec.tilled !== false;
  plot.moisture = spec.moisture || 0;
  plot.fertilizer = spec.fertilizer || 0;
  if (spec.crop) {
    plot.crop = { type: spec.crop, growth: spec.growth || 0 };
    plot.wilted = !!spec.wilted;
  }
}

// Deterministic staged gardens for real screenshots.
function applyScene(state, name) {
  state.screen = 'play';
  state.tool = 'water';
  if (name === 'planting') {
    state.day = 1;
    state.inv.coins = 30;
    state.inv.seeds = { radish: 5, lettuce: 3, strawberry: 2, tomato: 1, pumpkin: 0, cabbage: 1 };
    state.tool = 'hoe';
    state.selectedSeed = 'radish';
    presetPlot(state, 0, { moisture: 1, crop: 'radish', growth: 0 });
    presetPlot(state, 1, { moisture: 1, crop: 'lettuce', growth: 0 });
    presetPlot(state, 2, { moisture: 0 });
    presetPlot(state, 3, { moisture: 0 });
    presetPlot(state, 4, { moisture: 1 });
    presetPlot(state, 5, { moisture: 0 });
    setMessage(state, 'Day 1 — hoe the wild beds, then plant!');
  } else if (name === 'growth') {
    state.day = 12;
    state.inv.coins = 183;
    state.inv.seeds = { radish: 2, lettuce: 2, strawberry: 3, tomato: 4, pumpkin: 1, cabbage: 2 };
    state.inv.harvest = { tomato: { count: 2, value: 60 }, strawberry: { count: 1, value: 11 } };
    state.selectedSeed = 'tomato';
    presetPlot(state, 0, { moisture: 2, crop: 'tomato', growth: 3 });
    presetPlot(state, 1, { moisture: 2, crop: 'strawberry', growth: 2 });
    presetPlot(state, 2, { moisture: 1, crop: 'lettuce', growth: 2 });
    presetPlot(state, 3, { moisture: 2, crop: 'pumpkin', growth: 3 });
    presetPlot(state, 4, { moisture: 0, crop: 'radish', growth: 1 });
    presetPlot(state, 5, { moisture: 2, crop: 'tomato', growth: 4 });
    presetPlot(state, 6, { moisture: 1, crop: 'cabbage', growth: 2 });
    presetPlot(state, 7, { moisture: 2, crop: 'strawberry', growth: 3 });
    presetPlot(state, 8, { moisture: 1 });
    presetPlot(state, 9, { moisture: 2, crop: 'lettuce', growth: 1 });
    setMessage(state, 'Day 12 — everything is growing! Keep watering.');
  } else if (name === 'harvest') {
    state.day = 20;
    state.inv.coins = 498;
    state.inv.seeds = { radish: 1, lettuce: 1, strawberry: 2, tomato: 2, pumpkin: 3, cabbage: 2 };
    state.inv.harvest = {
      pumpkin: { count: 3, value: 126 },
      tomato: { count: 2, value: 30 },
      radish: { count: 4, value: 20 },
    };
    state.tool = 'harvest';
    state.selectedSeed = 'pumpkin';
    presetPlot(state, 0, { moisture: 1, crop: 'pumpkin', growth: 7 });
    presetPlot(state, 1, { moisture: 1, crop: 'tomato', growth: 5 });
    presetPlot(state, 2, { moisture: 0, crop: 'pumpkin', growth: 7 });
    presetPlot(state, 3, { moisture: 2, crop: 'strawberry', growth: 4 });
    presetPlot(state, 4, { moisture: 1, crop: 'cabbage', growth: 4 });
    presetPlot(state, 5, { moisture: 1, crop: 'tomato', growth: 5 });
    presetPlot(state, 6, { moisture: 0, crop: 'lettuce', growth: 3 });
    presetPlot(state, 7, { moisture: 2, crop: 'pumpkin', growth: 6 });
    presetPlot(state, 8, { moisture: 1, crop: 'cabbage', growth: 3 });
    presetPlot(state, 9, { moisture: 2, crop: 'radish', growth: 1 });
    presetPlot(state, 10, { moisture: 1, crop: 'lettuce', growth: 2 });
    presetPlot(state, 11, { moisture: 2, crop: 'pumpkin', growth: 4 });
    setMessage(state, 'Day 20 — pumpkins are ripe! Harvest, then sell.');
  } else {
    // cover: Summer, beds at every stage, full panels.
    state.day = 10;
    state.inv.coins = 128;
    state.inv.seeds = { radish: 4, lettuce: 3, strawberry: 2, tomato: 5, pumpkin: 1, cabbage: 2 };
    state.inv.harvest = {
      tomato: { count: 2, value: 60 },
    };
    state.selectedSeed = 'strawberry';
    presetPlot(state, 0, { moisture: 2, crop: 'radish', growth: 0 });
    presetPlot(state, 1, { moisture: 2, crop: 'lettuce', growth: 1 });
    presetPlot(state, 2, { moisture: 1, crop: 'strawberry', growth: 2 });
    presetPlot(state, 3, { moisture: 2, crop: 'tomato', growth: 4 });
    presetPlot(state, 4, { moisture: 1, crop: 'pumpkin', growth: 3 });
    presetPlot(state, 5, { moisture: 2, crop: 'tomato', growth: 5 });
    presetPlot(state, 6, { moisture: 0, crop: 'cabbage', growth: 2 });
    presetPlot(state, 7, { moisture: 2, crop: 'strawberry', growth: 4 });
    presetPlot(state, 8, { moisture: 1, crop: 'lettuce', growth: 3 });
    presetPlot(state, 9, { moisture: 2, fertilizer: 2, crop: 'radish', growth: 2 });
    presetPlot(state, 10, { moisture: 1 });
    presetPlot(state, 11, { moisture: 2, crop: 'pumpkin', growth: 6 });
    setMessage(state, 'Day 10 — Summer! Tomatoes pay double today.');
  }
}

// Economy autosim: two scripted 28-day years using the same player actions.
// Greedy: hoe everything, plant the best coins-per-day crop (counting the
// season bonus at harvest time), water daily, feed slow crops, sell daily.
// Lazy: hoe once, plant only the starting seeds, water every third day,
// never buy, never feed. The goal is fair when greedy wins late and lazy
// loses by a lot.
function profitRatePerDay(cropId, day) {
  const season = seasonOfDay(day);
  const days = effectiveDays(cropId, season.id);
  const harvestDay = day + days;
  const value = harvestValue(cropId, seasonOfDay(harvestDay).id);
  return (value - CROPS[cropId].price) / days;
}

function greedyDay(state, actions, useFeed) {
  const season = seasonOfDay(state.day);
  actions.selectTool('harvest');
  for (let i = 0; i < 12; i++) {
    if (isMature(state.plots[i], season.id)) actions.useToolOnPlot(i);
  }
  actions.sellAll();
  actions.selectTool('hoe');
  for (let i = 0; i < 12; i++) {
    const p = state.plots[i];
    if (p.wilted || !p.tilled) actions.useToolOnPlot(i);
  }
  const ranked = [...CROP_ORDER].sort((a, b) => profitRatePerDay(b, state.day) - profitRatePerDay(a, state.day));
  for (let i = 0; i < 12; i++) {
    const p = state.plots[i];
    if (!p.tilled || p.crop || p.wilted) continue;
    for (const id of ranked) {
      if (state.inv.seeds[id] <= 0) {
        if (state.inv.coins >= CROPS[id].price) actions.buySeed(CROP_ORDER.indexOf(id));
        else continue;
      }
      if (state.inv.seeds[id] > 0) {
        actions.selectSeed(CROP_ORDER.indexOf(id));
        actions.selectTool('plant');
        actions.useToolOnPlot(i);
        break;
      }
    }
  }
  if (useFeed) {
    if (state.inv.fertilizer <= 0 && state.inv.coins >= 40) actions.buyFertilizer();
    actions.selectTool('fertilizer');
    for (let i = 0; i < 12; i++) {
      const p = state.plots[i];
      if (p.crop && p.fertilizer === 0 && CROPS[p.crop.type].days >= 5 && state.inv.fertilizer > 0) actions.useToolOnPlot(i);
    }
    state._feedBuyArmed = false; // test hook only: selecting Feed daily must not buy bags by itself
  }
  actions.selectTool('water');
  for (let i = 0; i < 12; i++) {
    if (state.plots[i].tilled) actions.useToolOnPlot(i);
  }
  actions.sellAll();
}

function lazyDay(state, actions) {
  const season = seasonOfDay(state.day);
  if (state.day === 1) {
    actions.selectTool('hoe');
    for (let i = 0; i < 12; i++) actions.useToolOnPlot(i);
    const plan = ['radish', 'radish', 'radish', 'lettuce', 'lettuce'];
    plan.forEach((id, k) => {
      actions.selectSeed(CROP_ORDER.indexOf(id));
      actions.selectTool('plant');
      actions.useToolOnPlot(k);
    });
  }
  if (state.day % 3 === 1) {
    actions.selectTool('water');
    for (let i = 0; i < 12; i++) {
      if (state.plots[i].tilled) actions.useToolOnPlot(i);
    }
  }
  actions.selectTool('harvest');
  for (let i = 0; i < 12; i++) {
    if (isMature(state.plots[i], season.id)) actions.useToolOnPlot(i);
  }
  actions.sellAll();
}

function runAutoSim(state, actions) {
  const checkpoints = [1, 7, 10, 12, 14, 20, 21, 25, 28];
  const out = { goal: state.goal };
  try {
    actions.startGame();
    const greedy = { coinsByDay: {}, goalDay: null };
    for (let d = 1; d <= TOTAL_DAYS; d++) {
      greedyDay(state, actions, true);
      const wealth = state.inv.coins + harvestTotalValue(state.inv);
      if (checkpoints.includes(state.day)) greedy.coinsByDay[state.day] = wealth;
      if (greedy.goalDay === null && wealth >= state.goal) greedy.goalDay = state.day;
      actions.endDay();
      if (state.screen === 'summary') actions.nextDay();
      if (state.screen === 'end') break;
    }
    greedy.finalCoins = state.inv.coins + harvestTotalValue(state.inv);
    greedy.won = state.won;
    out.greedy = greedy;

    // Steady: same as greedy but never fertilizes — a good casual player.
    actions.restart();
    const steady = { coinsByDay: {}, goalDay: null };
    for (let d = 1; d <= TOTAL_DAYS; d++) {
      greedyDay(state, actions, false);
      const wealth = state.inv.coins + harvestTotalValue(state.inv);
      if (checkpoints.includes(state.day)) steady.coinsByDay[state.day] = wealth;
      if (steady.goalDay === null && wealth >= state.goal) steady.goalDay = state.day;
      actions.endDay();
      if (state.screen === 'summary') actions.nextDay();
      if (state.screen === 'end') break;
    }
    steady.finalCoins = state.inv.coins + harvestTotalValue(state.inv);
    steady.won = state.won;
    out.steady = steady;

    actions.restart();
    const lazy = { coinsByDay: {}, goalDay: null };
    for (let d = 1; d <= TOTAL_DAYS; d++) {
      lazyDay(state, actions);
      const wealth = state.inv.coins + harvestTotalValue(state.inv);
      if (checkpoints.includes(state.day)) lazy.coinsByDay[state.day] = wealth;
      if (lazy.goalDay === null && wealth >= state.goal) lazy.goalDay = state.day;
      actions.endDay();
      if (state.screen === 'summary') actions.nextDay();
      if (state.screen === 'end') break;
    }
    lazy.finalCoins = state.inv.coins + harvestTotalValue(state.inv);
    lazy.won = state.won;
    out.lazy = lazy;
  } catch (err) {
    out.error = String(err && err.message ? err.message : err);
  }
  const pre = document.getElementById('autosim');
  if (pre) {
    pre.hidden = false;
    pre.textContent = JSON.stringify(out);
  }
  document.title = 'AUTOSIM greedy=' + (out.greedy ? out.greedy.finalCoins : '?') + ' steady=' + (out.steady ? out.steady.finalCoins : '?') + ' lazy=' + (out.lazy ? out.lazy.finalCoins : '?');
  window.__autosim = out;
}

// Scripted end-to-end playthrough in a real browser, for verification.
function runSelfTest(state, actions) {
  const results = [];
  function check(name, ok, detail) {
    results.push({ name, ok: !!ok, detail: detail || '' });
  }
  try {
    actions.startGame();
    check('start game', state.screen === 'play', 'screen=' + state.screen);

    actions.selectTool('hoe');
    actions.useToolOnPlot(0);
    check('hoe tills bed', state.plots[0].tilled === true, 'tilled=' + state.plots[0].tilled);

    actions.selectSeed(0); // radish
    const seedsBefore = state.inv.seeds.radish;
    actions.useToolOnPlot(0);
    check('plant radish', state.plots[0].crop && state.plots[0].crop.type === 'radish' && state.inv.seeds.radish === seedsBefore - 1, 'seeds ' + seedsBefore + '->' + state.inv.seeds.radish);

    actions.selectTool('water');
    actions.useToolOnPlot(0);
    check('water bed', state.plots[0].moisture === 2, 'moisture=' + state.plots[0].moisture);

    actions.endDay();
    actions.nextDay();
    actions.selectTool('water');
    actions.useToolOnPlot(0);
    actions.endDay();
    actions.nextDay();
    check('radish mature after 2 watered days', state.plots[0].crop && state.plots[0].crop.growth >= 2, 'growth=' + (state.plots[0].crop ? state.plots[0].crop.growth : 'none') + ' day=' + state.day);

    actions.selectTool('harvest');
    actions.useToolOnPlot(0);
    check('harvest radish', (state.inv.harvest.radish || { count: 0 }).count === 1, 'basket=' + JSON.stringify(state.inv.harvest.radish || null));

    const coinsBefore = state.inv.coins;
    actions.sellAll();
    check('sell basket pays 5', state.inv.coins === coinsBefore + 5, 'coins ' + coinsBefore + '->' + state.inv.coins);

    const coinsBeforeBuy = state.inv.coins;
    actions.buySeed(3); // tomato, 8 coins
    check('buy tomato seed', state.inv.seeds.tomato === 1 && state.inv.coins === coinsBeforeBuy - 8, 'coins=' + state.inv.coins);

    check('spring strawberry bonus x2', harvestValue('strawberry', 'spring') === 22, 'value=' + harvestValue('strawberry', 'spring'));
    check('winter tomato needs +1 day', effectiveDays('tomato', 'winter') === 6, 'days=' + effectiveDays('tomato', 'winter'));
    check('cabbage unaffected by winter', effectiveDays('cabbage', 'winter') === 4, 'days=' + effectiveDays('cabbage', 'winter'));
    check('growth stages', stageOf(0, 5) === 0 && stageOf(1, 5) === 1 && stageOf(3, 5) === 2 && stageOf(5, 5) === 3, 'stages ok');

    actions.restart();
    check('restart resets', state.day === 1 && state.inv.coins === 30 && state.screen === 'play', 'day=' + state.day + ' coins=' + state.inv.coins);

    // Run the year to the end screen.
    for (let d = 0; d < 28; d++) {
      actions.endDay();
      if (state.screen === 'summary') actions.nextDay();
    }
    check('year ends at end screen', state.screen === 'end', 'screen=' + state.screen + ' day=' + state.day);
    check('lose screen below goal', state.won === false, 'won=' + state.won + ' coins=' + state.inv.coins);
  } catch (err) {
    results.push({ name: 'exception', ok: false, detail: String(err && err.message ? err.message : err) });
  }
  const passed = results.filter((r) => r.ok).length;
  const payload = { passed, total: results.length, results };
  const pre = document.getElementById('selftest');
  if (pre) {
    pre.hidden = false;
    pre.textContent = JSON.stringify(payload);
  }
  document.title = 'SELFTEST ' + passed + '/' + results.length;
  window.__selftest = payload;
}

function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const state = createState();
  const actions = makeActions(state);
  window.__game = state;
  window.__actions = actions;

  const scene = params.get('scene');
  if (scene) applyScene(state, scene);

  // Debug views for screenshots / QA only: ?screen=summary|end.
  const debugScreen = params.get('screen');
  if (debugScreen === 'summary') {
    state.screen = 'summary';
    state.stats = { day: 12, grew: 5, matured: 2, wilted: 1, earnedToday: 32, basketCount: 4, totalHarvested: 14, totalEarned: 240 };
  } else if (debugScreen === 'end') {
    state.screen = 'end';
    state.won = true;
    state.inv.coins = 940;
    state.stats.totalHarvested = 41;
    state.stats.totalEarned = 1080;
  }

  attachInput(canvas, state, actions);

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const p of state.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 60 * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const f of state.floats) {
      f.life -= dt;
      f.y -= 30 * dt;
    }
    state.floats = state.floats.filter((f) => f.life > 0);
    drawGame(ctx, state, now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  if (params.get('selftest') === '1') {
    setTimeout(() => runSelfTest(state, actions), 300);
  }

  if (params.get('autosim') === '1') {
    setTimeout(() => runAutoSim(state, actions), 300);
  }
}

boot();
