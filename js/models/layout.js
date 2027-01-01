/* Synaptic Visualizer · Shared helpers, sizes and colours */
'use strict';

/* ─────────────────────────────────────────────────────────────────
   3D SYNAPSE
   Everything on screen is a pure function of (stage, progress), so the
   lesson can be scrubbed, stepped or replayed from any point.

   Stages: 1 rest · 2 action potential · 3 Ca²⁺ entry · 4 release
       5 receptor binding · 6 clearing and recycling
───────────────────────────────────────────────────────────────── */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };
/** Progress of a sub-step that runs from a to b inside the stage. */
const span = (p, a, b) => ease((p - a) / (b - a));
// Seeded random, so every run looks the same
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const rr = (a, b) => a + (b - a) * rnd();
/* ── layout ─────────────────────────────────────────────────────── */
const SLICE_Z = -0.35; // machinery sits just behind the cut face
const VES_X = [-3.6, -1.8, 0, 1.8, 3.6];
const CHAN_X = [-2.7, -0.9, 0.9, 2.7];
const TRANS_X = [-4.55, 4.55];
const POST_Y = -3.7; // centre of the receiving membrane
const HEAD_Y = 0.48; // lipid head height above membrane centre
const R_VES = 0.62;
const GAP = 0.37; // spacing between lipids
const DEPTH = 0.66; // front-to-back squash of the cells
const NT_PER = 10;
const KEY = 1.2; // size of a bound ACh molecule and its site
const FOCUS = 2; // receptor shown in the binding close-up
const C = {
  ves: 0x8b8df8, nt: 0x2f8fff, ca: 0x12c27e, na: 0xfbbf24,
  chan: 0xb79cf7, rec: 0xb9d94f, recOn: 0xf472b6, trans: 0xf59e6b, enz: 0xdfe5f2,
};
