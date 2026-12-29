// Phones. A "phone" is a touch screen whose short side is under 600 px; tablets and computers are left alone.
// Upright, the 16:9 game would be a thin strip, so a card asks to turn the phone and the game waits behind it.
// To try it on a computer, add ?phone to the address and make the window (or an iframe) phone-sized.

export const forced = new URLSearchParams(location.search).has('phone');
const LIMIT = 600;

let held = false, dismissed = false;
const listeners = [];

export const phone = {
  // True while the turn-your-phone card is up: nothing behind it may move on or speak.
  get held() { return held; },
  onChange(fn) { listeners.push(fn); fn(held); },
};

const coarse = () => forced || !!window.matchMedia?.('(pointer: coarse)').matches;
const small = () => (forced ? Math.min(innerWidth, innerHeight) : Math.min(screen.width, screen.height)) < LIMIT;

const card = document.createElement('div');
card.className = 'turn-card';
card.hidden = true;
card.tabIndex = -1;
card.setAttribute('role', 'dialog');
card.setAttribute('aria-modal', 'true');
card.setAttribute('aria-labelledby', 'turn-title');
card.setAttribute('aria-describedby', 'turn-text');
card.innerHTML = `
  <svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
    <rect x="14" y="26" width="40" height="72" rx="8" stroke-dasharray="7 9" opacity="0.6"/>
    <rect x="36" y="62" width="72" height="40" rx="8"/>
    <path d="M66 22 C88 22 96 34 96 48 M87 41 L96 50 L104 40"/>
  </svg>
  <h2 id="turn-title">Turn your phone sideways</h2>
  <p id="turn-text">The game is bigger that way. It will wait for you.</p>
  <button type="button">Play anyway</button>
  <p class="turn-grown">Grown-ups: if the picture does not turn, switch off the phone's rotation lock.</p>`;
document.body.append(card);

function check() {
  const on = !dismissed && coarse() && small() && innerHeight > innerWidth;
  document.documentElement.classList.toggle('phone', coarse() && small());
  if (on === held) return;
  held = on;
  card.hidden = !on;
  const stage = document.getElementById('stage');
  stage.inert = on;
  if (on) card.focus();
  else stage.querySelector('#ui button.primary')?.focus();
  listeners.forEach(fn => fn(on));
}

card.querySelector('button').addEventListener('click', () => { dismissed = true; check(); });
// Keys do not reach the game behind the card (Tab and Enter still work the card's own button).
window.addEventListener('keydown', e => { if (held) e.stopImmediatePropagation(); }, true);
window.addEventListener('resize', check);
window.addEventListener('orientationchange', check);
check();
