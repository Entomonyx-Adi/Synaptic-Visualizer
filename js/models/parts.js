/* Synaptic Visualizer · The pieces of the synapse: membranes, molecules, binding pocket, mitochondrion */
'use strict';

/* ── glow that travels along a cell wall ────────────────────────── */
function wallMaterial(color, side, glow) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.62, side });
  m.onBeforeCompile = (s) => {
    s.uniforms.uY = glow.y;
    s.uniforms.uA = glow.a;
    s.uniforms.uC = glow.c;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vWY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWY = position.y;\n#ifdef USE_INSTANCING\nvWY = (instanceMatrix * vec4(position, 1.0)).y;\n#endif');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vWY; uniform float uY; uniform float uA; uniform vec3 uC;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat gd = vWY - uY; totalEmissiveRadiance += uC * uA * exp(-gd*gd*0.9);');
  };
  return m;
}
/* The cell membrane is one continuous sheet. These lines run along its middle, from the flat
   synapse, round the corner and up (or down) the cell. Lipids and walls both follow them. */
const PRE_EDGE = [[4.7, 0], [5.25, 0.05], [5.75, 0.4], [6, 1.05], [6, 2], [5.75, 3.3], [5.05, 5.1], [3.6, 7], [2.2, 8.7], [1.65, 11], [1.6, 15]];
const POST_EDGE = [[4.7, 0], [5.25, -0.05], [5.75, -0.4], [5.95, -1.05], [5.85, -2], [5.3, -3.2], [3.9, -4.7], [2.5, -6.1], [2.05, -8], [2, -11]];
function membraneLine(profile, y0, count) {
  const curve = new THREE.CatmullRomCurve3(profile.map(([r, y]) => V(r, y + y0, 0)), false, 'centripetal');
  curve.arcLengthDivisions = 400;
  const up = profile[profile.length - 1][1] > 0 ? 1 : -1, n = count ?? Math.round(curve.getLength() / GAP);
  return Array.from({ length: n + 1 }, (_, i) => { const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n); return { r: p.x, y: p.y, nr: up * t.y, ny: -up * t.x }; });
}
/** Back half of a cell. Its two faces sit exactly where the lipid heads are. */
function cutCell(line, outer, inner, rim) {
  const face = (d) => line.map((p) => new THREE.Vector2(Math.max(0.05, p.r + p.nr * d), p.y + p.ny * d));
  const out = face(HEAD_Y), inn = face(-HEAD_Y), a0 = Math.PI / 2 + 0.03, len = Math.PI - 0.06, g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.LatheGeometry(out, 40, a0, len), outer), new THREE.Mesh(new THREE.LatheGeometry(inn, 40, a0, len), inner));
  for (const a of [a0, a0 + len]) { // dark filling behind the lipid tails
    const pos = [], idx = [];
    out.forEach((p, i) => {
      pos.push(p.x * Math.sin(a), p.y, p.x * Math.cos(a), inn[i].x * Math.sin(a), inn[i].y, inn[i].x * Math.cos(a));
      if (i) {
        const k = i * 2;
        idx.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
    });
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    rg.setIndex(idx);
    rg.computeVertexNormals();
    g.add(new THREE.Mesh(rg, rim));
  }
  g.scale.z = DEPTH;
  return g;
}
const ELEMENT = { C: 0xc3cede, N: 0x3b6cff, O: 0xff4b3e, X: 0xff8a80 };
const ACH = [
  [0, -0.12, 0, 'N'], [-0.078, -0.145, 0, 'C'], [0.03, -0.195, 0.015, 'C'], [0.075, -0.1, -0.01, 'C'],
  [-0.025, -0.045, 0, 'C'], [0.035, 0.01, 0, 'C'], [-0.005, 0.075, 0, 'O'], [0.04, 0.138, 0, 'C'], [0.118, 0.142, 0, 'O'], [-0.015, 0.2, 0, 'C'],
];
const ACH_BONDS = [[0, 1], [0, 2], [0, 3], [0, 4], [4, 5], [5, 6], [6, 7], [7, 8], [7, 9]];
// Curare-like blocker: the same charged N+ end, on a bulky ring system that caps the site
const RINGS = [[-0.06, 0.03], [0.02, 0.07], [0.1, 0.03], [0.1, -0.05], [-0.06, 0.12], [0.02, 0.16], [-0.14, 0.16], [-0.14, 0.24], [-0.06, 0.28], [0.02, 0.24], [0.1, 0.2], [0.17, 0.15], [0.17, 0.07]]
  .map(([x, y], i) => [x, y, 0.07 + (i % 3) * 0.02, i === 7 || i === 11 ? 'O' : 'X']);
const BLOCKER = [...ACH.slice(0, 5), ...RINGS];
function molecule(atoms, bonds, radius = 0.046) {
  const parts = [], c = new THREE.Color();
  const paint = (g, hex) => {
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    c.set(hex);
    for (let i = 0; i < n; i++)
      c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  };
  for (const [x, y, z, el] of atoms) {
    const g = new THREE.IcosahedronGeometry(el === 'N' ? radius * 1.12 : radius, 1);
    g.translate(x, y, z);
    parts.push(paint(g, ELEMENT[el]));
  }
  for (const [i, j] of bonds) {
    const p = V(...atoms[i].slice(0, 3)), q = V(...atoms[j].slice(0, 3)), d = q.clone().sub(p);
    const g = new THREE.CylinderGeometry(0.018, 0.018, d.length(), 6, 1, true).toNonIndexed();
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    g.translate(...p.add(q).multiplyScalar(0.5).toArray());
    parts.push(paint(g, 0xaab6c8));
  }
  return THREE.mergeGeometries(parts);
}
const BED = 0.085; // height of the bound molecule above the protein's base
/** Rounded, lumpy protein domain with a pocket in the shape of acetylcholine pressed into its face. */
function bindingSite() {
  const R = 26, A = 52, pos = [], col = [], idx = [];
  for (let i = 0; i <= R; i++)
    for (let j = 0; j < A; j++) {
      const a = (j / A) * Math.PI * 2, rho = i / R, rim = 1 + 0.06 * Math.sin(a * 5 + 1) + 0.045 * Math.sin(a * 8);
      const x = 0.024 + Math.cos(a) * rho * 0.215 * rim, y = Math.sin(a) * rho * 0.3 * rim;
      const lump = 0.014 * (Math.sin(x * 42 + 1) * Math.cos(y * 34) + Math.sin(x * 23 - y * 47));
      const top = 0.15 * Math.sqrt(Math.max(0, 1 - rho ** 4)) + lump * (1 - rho ** 6);
      let z = top;
      for (const [ax, ay, az] of ACH) {
        const q = 0.062 ** 2 - (x - ax) ** 2 - (y - ay) ** 2;
        if (q > 0)
          z = Math.min(z, BED + az - Math.sqrt(q));
      }
      const deep = clamp((top - z) / 0.07), shade = lerp(0.82 + lump * 9, 0.2, deep);
      pos.push(x, y, i === R ? -0.1 : z);
      col.push(shade, shade, shade);
      if (i) {
        const k = i * A + j, l = i * A + ((j + 1) % A);
        idx.push(k - A, k, l, k - A, l, l - A);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** Soft tissue: fine surface grain and a pale rim, like a microscope picture. */
function livingMaterial(bump, roughness) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vOP;
    float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
           mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    vec3 q = vOP * 34.0; float n0 = n3(q);
    vec3 grad = vec3(n3(q + vec3(0.35,0,0)) - n0, n3(q + vec3(0,0.35,0)) - n0, n3(q + vec3(0,0,0.35)) - n0);
    normal = normalize(normal - grad * ${bump.toFixed(2)});
    diffuseColor.rgb *= 0.90 + 0.2 * n0;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    float rim = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 3.0);
    totalEmissiveRadiance += diffuseColor.rgb * rim * 0.3;`);
  };
  return m;
}
/** Smooth-shaded copy of a model part, keeping any baked colours. */
function smooth(m) {
  const g = m.geometry.clone();
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  const out = THREE.mergeVertices(g);
  out.computeVertexNormals();
  return out;
}
function mitochondrion() {
  const g = new THREE.Group();
  const half = (r, l) => {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI / 2;
      pts.push(new THREE.Vector2(r * Math.sin(a) + 0.001, -l - r * Math.cos(a)));
    }
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI / 2;
      pts.push(new THREE.Vector2(r * Math.cos(a) + 0.001, l + r * Math.sin(a)));
    }
    return new THREE.LatheGeometry(pts, 20, Math.PI / 2, Math.PI);
  };
  const out = new THREE.MeshStandardMaterial({ color: 0xd9812b, roughness: 0.6, side: THREE.DoubleSide });
  const inn = new THREE.MeshStandardMaterial({ color: 0x8f4513, roughness: 0.7, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(half(0.52, 0.55), out), new THREE.Mesh(half(0.43, 0.55), inn));
  const cr = new THREE.MeshStandardMaterial({ color: 0xffb35c, roughness: 0.6 });
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.52, 3, 8), cr);
    m.rotation.z = Math.PI / 2;
    m.scale.z = 4;
    m.position.set(i % 2 ? 0.1 : -0.1, -0.72 + i * 0.24, -0.16);
    g.add(m);
  }
  return g;
}
