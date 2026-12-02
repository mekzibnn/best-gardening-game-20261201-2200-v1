// Season's Bounty — input.js
// Mouse and keyboard. Hit-tests against the same rectangles render.js
// draws (layout.js), so a click never lands somewhere the eye did not see.

import {
  plotAt, toolButtonRect, seedRowRect, seedBuyRect, SELL_BUTTON,
  END_DAY_BUTTON, MUTE_BUTTON, TITLE_START_BUTTON, SUMMARY_NEXT_BUTTON,
  END_RESTART_BUTTON, TOOL_NAMES, inside,
} from './layout.js';

export function attachInput(canvas, state, actions) {
  function scaleEvent(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = scaleEvent(e);
    state.mouseX = p.x;
    state.mouseY = p.y;
    const hit = plotAt(p.x, p.y);
    state.hoverPlot = hit ? hit.index : null;
    state.hoverText = hit ? actions.hoverText(hit.index) : '';
  });

  canvas.addEventListener('mouseleave', () => {
    state.hoverPlot = null;
    state.hoverText = '';
  });

  canvas.addEventListener('click', (e) => {
    const p = scaleEvent(e);
    actions.wakeAudio();

    if (state.screen === 'title') {
      if (inside(TITLE_START_BUTTON, p.x, p.y)) actions.startGame();
      return;
    }
    if (state.screen === 'summary') {
      if (inside(SUMMARY_NEXT_BUTTON, p.x, p.y)) actions.nextDay();
      return;
    }
    if (state.screen === 'end') {
      if (inside(END_RESTART_BUTTON, p.x, p.y)) actions.restart();
      return;
    }

    // Playing.
    if (inside(END_DAY_BUTTON, p.x, p.y)) { actions.endDay(); return; }
    if (inside(MUTE_BUTTON, p.x, p.y)) { actions.toggleMute(); return; }

    for (let i = 0; i < TOOL_NAMES.length; i++) {
      if (inside(toolButtonRect(i), p.x, p.y)) {
        // Right end of the Feed row is its BUY chip.
        if (TOOL_NAMES[i] === 'fertilizer' && p.x > toolButtonRect(i).x + toolButtonRect(i).w - 66) {
          actions.buyFertilizer();
        } else {
          actions.selectTool(TOOL_NAMES[i]);
        }
        return;
      }
    }
    for (let i = 0; i < 6; i++) {
      if (inside(seedBuyRect(i), p.x, p.y)) { actions.buySeed(i); return; }
      if (inside(seedRowRect(i), p.x, p.y)) { actions.selectSeed(i); return; }
    }
    if (inside(SELL_BUTTON, p.x, p.y)) { actions.sellAll(); return; }

    const hit = plotAt(p.x, p.y);
    if (hit) actions.useToolOnPlot(hit.index);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === ' ') {
      e.preventDefault();
      if (state.screen === 'title') actions.startGame();
      else if (state.screen === 'summary') actions.nextDay();
      else if (state.screen === 'play') actions.endDay();
      return;
    }
    if (e.key === 'Enter') {
      if (state.screen === 'title') actions.startGame();
      else if (state.screen === 'summary') actions.nextDay();
      else if (state.screen === 'end') actions.restart();
      return;
    }
    if (e.key === 'm' || e.key === 'M') { actions.toggleMute(); return; }
    if ((e.key === 'r' || e.key === 'R') && state.screen === 'end') { actions.restart(); return; }
    const toolIndex = ['1', '2', '3', '4', '5'].indexOf(e.key);
    if (toolIndex >= 0 && state.screen === 'play') actions.selectTool(TOOL_NAMES[toolIndex]);
  });
}
