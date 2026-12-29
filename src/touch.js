// On-screen buttons for phones and tablets: an arrow pad and a Space button.
// They press the same keys the keyboard does, so stories, walking and
// mini-games need no changes, and the words "arrow keys" and "Space" still make
// sense. They show only on a device whose main pointer is a finger, or once the
// screen has actually been touched, and only while walking or in a mini-game
// (talking and menus are tapped directly).

import { forced } from './phone.js';
import { input } from './input.js';

// Which buttons each mini-game uses: 'pad', 'act' (Space), 'both' or 'none'.
// Walking in a story, and any game not listed, uses both.
const NEEDS = { roundup: 'pad', lyre: 'pad', jars: 'pad', tambourine: 'act', arrows: 'act', sling: 'act', pairs: 'none', verses: 'none' };

const DEAD = 0.18;      // the middle of the pad, as a share of half its width, does nothing
const SLANT = 0.414;    // tan 22.5°: splits the pad into eight equal directions

// The keys for a finger at (dx, dy) from the middle of the pad, each -1 to 1 at the edges.
export function padKeys(dx, dy) {
  if (Math.hypot(dx, dy) < DEAD) return [];
  const keys = [];
  if (Math.abs(dx) > Math.abs(dy) * SLANT) keys.push(dx < 0 ? 'left' : 'right');
  if (Math.abs(dy) > Math.abs(dx) * SLANT) keys.push(dy < 0 ? 'up' : 'down');
  return keys;
}

export function createTouchControls() {
  const make = (className, text, attrs = {}) => {
    const e = document.createElement('div');
    e.className = className;
    if (text) e.textContent = text;
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  };
  const arrows = [['up', '▲'], ['left', '◀'], ['right', '▶'], ['down', '▼']].map(([key, mark]) => make(`touch-arrow ${key}`, mark, { 'data-key': key }));
  const pad = make('touch-pad', '', { 'aria-label': 'Arrow keys' });
  pad.append(...arrows);
  // Not a real button, so it never takes the keyboard's focus.
  const act = make('touch-act', 'Space', { role: 'button' });
  const el = make('touch-controls');
  el.append(pad, act);
  el.hidden = true;

  let enabled = false, visible = false, needs = 'both';
  let padFinger = null, actFinger = null;
  let down = [];        // arrow keys the pad is holding

  const steer = keys => {
    for (const key of down) if (!keys.includes(key)) input.release(key);
    for (const key of keys) if (!down.includes(key)) input.press(key);
    down = keys;
    for (const a of arrows) a.classList.toggle('on', keys.includes(a.dataset.key));
  };
  const letGoPad = () => { padFinger = null; steer([]); };
  const letGoAct = () => {
    if (actFinger === null) return;
    actFinger = null;
    input.release('act');
    act.classList.remove('on');
  };
  const release = () => { letGoPad(); letGoAct(); };

  const update = () => {
    const show = enabled && visible && needs !== 'none';
    pad.hidden = needs === 'act';
    act.hidden = needs === 'pad';
    el.hidden = !show;
    // A button that vanishes under a finger must not stay pressed.
    if (!show) release();
  };

  // Keep the finger's events coming to this button even if it slides off.
  const capture = (target, e) => { try { target.setPointerCapture(e.pointerId); } catch { /* not a real finger */ } };
  const slide = e => {
    const box = pad.getBoundingClientRect();
    steer(padKeys(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1));
  };
  pad.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (padFinger !== null) return;
    padFinger = e.pointerId;
    capture(pad, e);
    slide(e);
  });
  pad.addEventListener('pointermove', e => { if (e.pointerId === padFinger) slide(e); });
  act.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (actFinger !== null) return;
    actFinger = e.pointerId;
    capture(act, e);
    act.classList.add('on');
    input.press('act');
  });
  const lift = e => {
    if (e.pointerId === padFinger) letGoPad();
    if (e.pointerId === actFinger) letGoAct();
  };
  window.addEventListener('pointerup', lift, true);
  window.addEventListener('pointercancel', lift, true);
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', release);
  // A long press must not bring up the browser's menu.
  el.addEventListener('contextmenu', e => e.preventDefault());

  const enable = () => {
    if (enabled) return;
    enabled = true;
    document.documentElement.classList.add('touch');
    update();
  };
  if (forced || window.matchMedia?.('(pointer: coarse)').matches) enable();
  else window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') enable(); }, true);

  return {
    el,
    // Whether the game is at a point where walking or playing is possible.
    show(on) { visible = on; update(); },
    // Which mini-game is being played; nothing means walking in a story.
    // In a mini-game the buttons are see-through, since things to find can lie under them.
    use(game) {
      needs = NEEDS[game] || 'both';
      el.className = game ? `touch-controls mini mini-${game}` : 'touch-controls';
      update();
    },
    enable,   // for the robot play-tester, on a computer with no touch screen
    get enabled() { return enabled; },
  };
}
