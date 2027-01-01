/* Synaptic Visualizer · Page controls: views, player, stage list and settings */
'use strict';

const $ = (id) => document.getElementById(id);
const isPhone = () => window.matchMedia('(max-width: 860px), (orientation: portrait)').matches;

/** IBM Plex Sans has no raised plus sign, so charges are set as real superscripts. Only used on this app's own text. */
function ionHtml(t) {
  return t.replace(/²⁺/g, '<sup>2+</sup>').replace(/⁺/g, '<sup>+</sup>');
}

const state = {
  view: 'synapse',    // 'synapse' or 'neuron'
  si: 0,              // stage shown, counted from 0
  p: 0,               // position in the stage, 0 to 1
  mode: 'idle',       // 'idle', 'one' (play this stage) or 'all' (play on to the end)
  np: 0,              // position of the signal on the neuron, 0 to 1
  sending: false,     // signal running along the neuron
  part: '',           // neuron part picked in the list
  speed: 1,
  labels: true,
  blocked: false,
  text: true,         // paragraph of the current stage unfolded
  sheet: false,       // phones: the lower card unfolded
  settings: false,    // settings tab open
};
const NEURON_MS = 11000;
let scene = null;

/* ── actions ────────────────────────────────────────────────────── */
function goTo(i, mode = 'one') {
  state.si = Math.max(0, Math.min(STAGES.length - 1, i));
  state.p = 0;
  state.mode = mode;
  state.view = 'synapse';
  render();
}

function show(view) {
  state.view = view;
  state.mode = 'idle';
  state.sending = false;
  state.np = 0;
  render();
}

function togglePlay() {
  if (state.view === 'neuron') {
    if (!state.sending && state.np >= 1) state.np = 0;
    state.sending = !state.sending;
  } else if (state.mode !== 'idle') {
    state.mode = 'idle';
  } else if (state.p >= 1) {
    goTo(state.si === STAGES.length - 1 ? 0 : state.si + 1, 'all');
  } else {
    state.mode = 'all';
  }
  render();
}

function restart() {
  if (state.view === 'neuron') {
    state.np = 0;
    state.sending = false;
    render();
  } else {
    goTo(0, 'idle');
  }
  scene?.home();
}

/* ── drawing the page ───────────────────────────────────────────── */
function row({ n, color, name, role, text, open, on }) {
  return `<div class="t${on ? ' on' : ''}" style="--c:${color}">
    <button aria-expanded="${open}"><span class="n">${n}</span><span class="sw"></span><span class="tn">${name}</span><span class="tr">${ionHtml(role)}</span></button>
    ${open ? `<p class="td">${ionHtml(text)}</p>` : ''}
  </div>`;
}

let listKey = '';
function renderList() {
  const { view, si, text, blocked, part } = state;
  const key = [view, si, text, blocked, part].join('|');
  if (key === listKey) return;
  listKey = key;
  const focused = [...$('list').querySelectorAll('button')].indexOf(document.activeElement);
  $('list').innerHTML = (view === 'neuron'
    ? PARTS.map((x, i) => row({ n: i + 1, color: x.color, name: x.name, role: x.role, text: x.desc, on: x.name === part, open: x.name === part }))
    : STAGES.map((s, i) => row({ n: s.id, color: s.color, name: s.name, role: s.role, text: blocked && i === 4 ? BLOCKED_DESC : s.desc, on: i === si, open: i === si && text }))
  ).join('');
  if (focused >= 0) $('list').querySelectorAll('button')[focused]?.focus({ preventScroll: true });
}

function render() {
  const neuron = state.view === 'neuron', stage = STAGES[state.si];
  const playing = neuron ? state.sending : state.mode !== 'idle';

  $('viewNeuron').setAttribute('aria-pressed', neuron);
  $('viewSynapse').setAttribute('aria-pressed', !neuron);
  $('thumb').classList.toggle('r', !neuron);

  const name = playing ? 'Pause' : 'Play';
  $('play').setAttribute('aria-label', name);
  $('play').title = name;
  $('play').querySelector('use').setAttribute('href', playing ? '#i-pause' : '#i-play');
  $('prev').hidden = $('next').hidden = neuron;
  $('prev').disabled = state.si === 0;
  $('next').disabled = state.si === STAGES.length - 1;

  $('peekN').innerHTML = neuron ? '<svg class="ic" width="14" height="14"><use href="#i-neuron"/></svg>' : stage.id;
  $('peekName').textContent = neuron ? state.part || 'Parts of a neuron' : stage.name;
  $('peekSub').textContent = neuron ? (state.part ? '' : `${PARTS.length} parts`) : `${stage.id} of ${STAGES.length}`;
  $('peek').setAttribute('aria-expanded', state.sheet);
  $('info').classList.toggle('open', state.sheet);

  $('infoTitle').textContent = state.settings ? 'Settings' : neuron ? 'Parts of a neuron' : 'Stages';
  $('tabList').textContent = neuron ? 'Parts' : 'Stages';
  $('tabList').setAttribute('aria-selected', !state.settings);
  $('tabSettings').setAttribute('aria-selected', state.settings);
  $('list').hidden = state.settings;
  $('settings').hidden = !state.settings;
  $('blocked').checked = state.blocked;
  for (const b of $('speed').children) b.setAttribute('aria-pressed', Number(b.dataset.v) === state.speed);
  renderList();
}

/* ── one clock drives the lesson ────────────────────────────────── */
let last = 0, shownCaption = '';
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(100, now - (last || now)), neuron = state.view === 'neuron';
  last = now;

  if (state.mode !== 'idle') {
    state.p += (dt * state.speed) / STAGES[state.si].ms;
    if (state.p >= 1) {
      if (state.mode === 'all' && state.si < STAGES.length - 1) { state.p = 0; state.si += 1; }
      else { state.p = 1; state.mode = 'idle'; }
      render();
    }
  }
  if (neuron && state.sending) {
    state.np = Math.min(1, state.np + (dt * state.speed) / NEURON_MS);
    if (state.np >= 1) { state.sending = false; render(); }
  }

  const at = neuron ? state.np : state.p, slider = $('slider');
  if (document.activeElement !== slider) slider.value = at;
  slider.style.setProperty('--p', `${at * 100}%`);

  const captions = neuron ? NEURON_CAPTIONS : state.si === 4 && state.blocked ? BLOCKED_CAPTIONS : CAPTIONS[state.si];
  const caption = captions.filter(([from]) => at >= from).pop()[1];
  if (caption !== shownCaption) { shownCaption = caption; $('now').innerHTML = ionHtml(caption); }

  scene?.set({ stage: state.si + 1, p: state.p, speed: state.speed, blocked: state.blocked, labels: state.labels, view: state.view, np: state.np, part: state.part });
}

/* ── buttons ────────────────────────────────────────────────────── */
$('viewNeuron').onclick = () => show('neuron');
$('viewSynapse').onclick = () => show('synapse');
$('play').onclick = togglePlay;
$('prev').onclick = () => goTo(state.si - 1);
$('next').onclick = () => goTo(state.si + 1);
$('restart').onclick = restart;
$('labels').onchange = (e) => { state.labels = e.target.checked; };
$('reset').onclick = () => scene?.home();
$('slider').oninput = (e) => {
  state.mode = 'idle';
  state.sending = false;
  if (state.view === 'neuron') state.np = Number(e.target.value); else state.p = Number(e.target.value);
  render();
};
$('slider').onpointerup = (e) => e.target.blur();
$('peek').onclick = () => { state.sheet = !state.sheet; render(); };
$('tabList').onclick = () => { state.settings = false; render(); };
$('tabSettings').onclick = () => { state.settings = true; render(); };
$('speed').onclick = (e) => { if (e.target.dataset.v) { state.speed = Number(e.target.dataset.v); render(); } };
$('blocked').onchange = (e) => {
  state.blocked = e.target.checked;
  if (state.blocked || state.si === 4) goTo(4); else render();
};
$('list').onclick = (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  const i = [...$('list').children].indexOf(button.parentElement);
  if (state.view === 'neuron') {
    state.part = state.part === PARTS[i].name ? '' : PARTS[i].name;
    render();
    $('list').children[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  } else if (i === state.si) {
    state.text = !state.text;
    render();
  } else {
    state.text = true;
    if (isPhone()) state.sheet = false;
    goTo(i);
  }
};

if (document.fullscreenEnabled) {
  $('full').hidden = false;
  $('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
}

function credits(open) {
  $('credits').hidden = !open;
  (open ? $('creditsClose') : $('creditsOpen')).focus();
}
$('creditsOpen').onclick = () => credits(true);
$('creditsClose').onclick = $('creditsBack').onclick = () => credits(false);

window.addEventListener('keydown', (e) => {
  if (!$('credits').hidden) { if (e.key === 'Escape') credits(false); return; }
  if (e.target instanceof HTMLInputElement) return;
  if (e.code === 'Space') { e.preventDefault(); document.activeElement?.blur?.(); togglePlay(); }
  else if (e.key === 'ArrowRight' && state.si < STAGES.length - 1) goTo(state.si + 1);
  else if (e.key === 'ArrowLeft' && state.si > 0) goTo(state.si - 1);
});

/* ── start ──────────────────────────────────────────────────────── */
const failed = () => { $('msg').hidden = false; $('msg').textContent = 'The 3D view could not start on this device. Try reloading the page, or open it in an up-to-date Chrome.'; };
render();
requestAnimationFrame(tick);
try {
  scene = new SynapseScene($('host'));
  scene.onMoved = (moved) => { $('reset').hidden = !moved; };
  scene.onOpenSynapse = () => show('synapse');
  scene.ready.then(() => { $('msg').hidden = true; }, failed);
} catch {
  failed();
}
