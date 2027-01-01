/* Synaptic Visualizer · The 3D scene: builds the synapse and neuron, and animates each stage */
'use strict';

/* ─────────────────────────────────────────────────────────────── */
class SynapseScene {
  host;
  renderer;
  syn = new THREE.Scene();
  neu = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
  ctl;
  raf = 0;
  ro;
  w = 1;
  h = 1;
  last = 0;
  slow = 0;
  ratio;
  st = { stage: 1, p: 0, speed: 1, blocked: false, labels: true, view: 'synapse', np: 0, part: '' };
  // camera
  camKey = '';
  tween = null;
  shown = 'synapse';
  free = false; // user has taken the camera
  // overlay
  lines;
  labs = new Map();
  fade;
  // synapse parts
  preGlow = { y: { value: 14 }, a: { value: 0 }, c: { value: new THREE.Color(0xffb020) } };
  postGlow = { y: { value: -4 }, a: { value: 0 }, c: { value: new THREE.Color(0xff9a3c) } };
  ves = [];
  reserve = [];
  nt;
  bits;
  ca;
  na;
  chan;
  rec = [];
  plug;
  pocket;
  acet;
  heads = []; // near rows, then a lighter version for the rows behind
  tails = [];
  lip = [];
  poreKey = '';
  ntSeed = [];
  caSeed = [];
  naSeed = [];
  // neuron parts
  sparks = [];
  path = [];
  neuLabels = [];
  neuGroup = new THREE.Group();
  neuBox = new THREE.Box3(V(-5, -4, -1), V(5, 4, 1));
  moved = false;
  told = false;
  /** Called when the user moves the view away from, or back to, its normal place. */
  onMoved;
  /** Called when the user taps the synapse marker on the neuron. */
  onOpenSynapse;
  ready;
  constructor(host) {
    this.host = host;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.ratio = Math.min(window.devicePixelRatio || 1, 1.75);
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    const cv = this.renderer.domElement;
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;outline:none';
    host.appendChild(cv);
    this.fade = document.createElement('div');
    this.fade.className = 'syn-fade';
    host.appendChild(this.fade);
    this.lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.lines.setAttribute('class', 'syn-lines');
    host.appendChild(this.lines);
    for (const s of [this.syn, this.neu]) {
      s.add(new THREE.HemisphereLight(0xdfe8ff, 0x27304d, 1.9));
      const k = new THREE.DirectionalLight(0xffffff, 2.3);
      k.position.set(5, 9, 12);
      s.add(k);
      const r = new THREE.DirectionalLight(0x8fb6ff, 1.1);
      r.position.set(-9, 3, 5);
      s.add(r);
    }
    this.ctl = new THREE.OrbitControls(this.cam, cv);
    this.ctl.enableDamping = true;
    this.ctl.enablePan = false;
    this.ctl.addEventListener('change', () => { if (this.free && !this.tween)
      this.moved = true; });
    this.ctl.addEventListener('start', () => { this.free = true; this.tween = null; });
    this.build();
    this.ready = this.load();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
    this.raf = requestAnimationFrame(this.loop);
  }
  set(s) { this.st = s; }
  home() { this.free = false; this.camKey = ''; }
  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.ctl.dispose();
    for (const s of [this.syn, this.neu])
      s.traverse((o) => {
        const m = o;
        m.geometry?.dispose();
        (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach((x) => x.dispose());
      });
    this.renderer.dispose();
    this.host.replaceChildren();
  }
  /* ── build the coded parts ────────────────────────────────────── */
  build() {
    const s = this.syn, std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, ...o });
    const inst = (g, m, n) => {
      const i = new THREE.InstancedMesh(g, m, n);
      i.frustumCulled = false;
      i.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      s.add(i);
      return i;
    };
    // Sending and receiving cells
    s.add(cutCell(membraneLine(PRE_EDGE, 0, 56), wallMaterial(0x4a5fc4, THREE.DoubleSide, this.preGlow), wallMaterial(0x2c3b85, THREE.DoubleSide, this.preGlow), wallMaterial(0x1a2050, THREE.DoubleSide, this.preGlow)));
    s.add(cutCell(membraneLine(POST_EDGE, POST_Y, 50), wallMaterial(0x23805f, THREE.DoubleSide, this.postGlow), wallMaterial(0x17594a, THREE.DoubleSide, this.postGlow), wallMaterial(0x0d3328, THREE.DoubleSide, this.postGlow)));
    // Vesicles: docked ones can open, reserve ones drift
    const vm = new THREE.MeshStandardMaterial({ color: C.ves, roughness: 0.35, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });
    for (const x of VES_X) {
      const geo = new THREE.LatheGeometry(Array.from({ length: 22 }, (_, i) => new THREE.Vector2(0.01 + i * 0.01, i * 0.05)), 26);
      const g = new THREE.Group();
      g.add(new THREE.Mesh(geo, vm));
      g.position.set(x, 0, SLICE_Z);
      g.renderOrder = 2;
      s.add(g);
      this.ves.push({ g, geo, f: -1 });
    }
    const rg = new THREE.SphereGeometry(0.55, 20, 14), rm = std(0x5b5fd0, { roughness: 0.4 });
    for (const [x, y, z] of [[-4, 3.3, -1.3], [-2.7, 3.2, -1.5], [-1.1, 3.5, -1.7], [0.5, 3.1, -1.5], [1.9, 3.3, -1.8], [3.9, 3.2, -1.3], [-3.4, 4.5, -1.6], [0.1, 4.6, -1.9], [3.9, 4.5, -1.4]]) {
      const m = new THREE.Mesh(rg, rm);
      m.position.set(x, y, z);
      m.userData.y = y;
      s.add(m);
      this.reserve.push(m);
    }
    // Molecules and ions
    const ball = new THREE.IcosahedronGeometry(1, 1);
    const glowy = (c, e = 0.55) => std(c, { emissive: c, emissiveIntensity: e, roughness: 0.4 });
    this.nt = inst(molecule(ACH, ACH_BONDS), std(0xffffff, { vertexColors: true, roughness: 0.35 }), VES_X.length * NT_PER);
    this.bits = inst(molecule([...ACH.slice(0, 6), ACH[6]], ACH_BONDS.slice(0, 6)), std(0xffffff, { vertexColors: true, roughness: 0.35 }), VES_X.length * NT_PER);
    this.acet = inst(molecule([ACH[6], ...ACH.slice(7)], [[0, 1], [1, 2], [1, 3]]), std(0xffffff, { vertexColors: true, roughness: 0.35 }), VES_X.length * NT_PER);
    this.ca = inst(ball, glowy(C.ca), 28);
    this.na = inst(ball, glowy(C.na), 40);
    VES_X.forEach((vx, v) => {
      for (let k = 0; k < NT_PER; k++) {
        const a = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize().multiplyScalar(0.44 * Math.cbrt(rnd()));
        this.ntSeed.push({ v, k, in: a, cleft: V(clamp(vx + rr(-0.95, 0.95), -4.5, 4.5), rr(-2.15, -0.95), SLICE_Z + rr(-0.6, 0.45)), ph: rr(0, 6.28), d: k / NT_PER });
      }
    });
    for (let i = 0; i < 28; i++) {
      const c = i % 4, x = CHAN_X[c], side = rnd() < 0.5 ? -1 : 1;
      this.caSeed.push({ c, s: V(x + rr(-0.8, 0.8), rr(-2.1, -0.95), SLICE_Z + rr(-0.5, 0.5)), e: V(x + side * rr(0.35, 0.6), rr(0.85, 1.25), SLICE_Z + rr(0.1, 0.5)), d: rnd(), ph: rr(0, 6.28) });
    }
    for (let i = 0; i < 40; i++) {
      const r = i % 5, x = VES_X[r];
      this.naSeed.push({ r, s: V(x + rr(-0.8, 0.8), rr(-1.8, -1), SLICE_Z + rr(-0.4, 0.6)), e: V(x + rr(-0.8, 0.8), POST_Y - rr(1.2, 2.6), SLICE_Z + rr(-0.5, 0.5)), d: Math.floor(i / 5) / 8 });
    }
    // Proteins. Each is a ring of subunits that moves apart to open the pore.
    const cap = (r, l, y) => { const g = new THREE.CapsuleGeometry(r, l, 4, 10); g.translate(0, y, 0); return g; };
    const ballAt = (r, y) => { const g = new THREE.SphereGeometry(r, 12, 8); g.translate(0, y, 0); return g; };
    this.chan = inst(THREE.mergeGeometries([cap(0.15, 1.05, 0), ballAt(0.2, -0.6)]), std(C.chan), 16);
    this.plug = inst(molecule(BLOCKER, [...ACH_BONDS.slice(0, 4)], 0.05), std(0xffffff, { vertexColors: true, roughness: 0.4 }), 10);
    this.pocket = inst(bindingSite(), std(0xffffff, { vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }), 10);
    for (let i = 0; i < 10; i++)
      this.pocket.setColorAt(i, new THREE.Color(C.rec));
    const tg = THREE.mergeGeometries([cap(0.2, 1.1, 0), ballAt(0.26, 0.55), ballAt(0.26, -0.55)]), tm = std(C.trans);
    for (const x of TRANS_X)
      for (const dx of [-0.2, 0.2]) {
        const m = new THREE.Mesh(tg, tm);
        m.position.set(x + dx, 0, SLICE_Z);
        m.rotation.z = dx * 0.8;
        s.add(m);
      }
    const eg = THREE.mergeGeometries([ballAt(0.24, 0.15), cap(0.06, 0.5, -0.25)]), em = std(C.enz);
    {
      const b = new THREE.SphereGeometry(0.17, 12, 8);
      b.translate(0.2, 0.28, 0);
      const e2 = THREE.mergeGeometries([eg, b]);
      for (const x of CHAN_X) {
        const m = new THREE.Mesh(e2, em);
        m.position.set(x, POST_Y + 0.95, SLICE_Z);
        s.add(m);
      }
    }
  }
  /* ── load the two GLB models ──────────────────────────────────── */
  async load() {
    const L = new THREE.GLTFLoader();
    const get = (b64) => L.parseAsync(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer, '');
    const [lip, neu, rec, mito] = await Promise.all([get(MODEL_DATA.lipid), get(MODEL_DATA.neuron), get(MODEL_DATA.receptor), MODEL_DATA.mitochondrion ? get(MODEL_DATA.mitochondrion) : null]);
    // Phospholipids taken from the cell membrane model
    const geo = (n) => {
      const m = lip.scene.getObjectByName(n);
      const g = THREE.mergeVertices(m.geometry.clone());
      g.computeVertexNormals();
      return g;
    };
    const head = geo('Head');
    head.scale(0.38, 0.38, 0.38);
    const tails = [geo('Tails0'), geo('Tails1')];
    for (const g of tails) {
      g.scale(0.3, 0.165, 0.3);
    }
    const gap = GAP, far = new THREE.OctahedronGeometry(0.17, 1);
    const keep = (x, z, pre) => {
      const near = (xs, r) => xs.some((c) => (x - c) ** 2 + (z - SLICE_Z) ** 2 < r * r);
      return pre ? !near(CHAN_X, 0.42) && !near(TRANS_X, 0.48) : !VES_X.some((c) => ((x - c) / 0.63) ** 2 + ((z - SLICE_Z) / 0.5) ** 2 < 1);
    };
    const cnt = [0, 0], hc = [0, 0];
    for (const pre of [true, false])
      for (const up of [1, -1]) {
        let row = 0;
        for (let z = 0.02; z > -3.3; z -= gap * 0.87, row++)
          for (let x = -5.3 + (row % 2) * gap / 2; x < 5.3; x += gap) {
            if ((x / 4.85) ** 2 + (z / (4.85 * DEPTH)) ** 2 > 1 || !keep(x, z, pre))
              continue;
            const tail = row < 4 ? (rnd() < 0.5 ? 0 : 1) : -1; // tails only where they can be seen
            this.lip.push({ x: x + rr(-0.03, 0.03), z: z + rr(-0.03, 0.03), up, pre, yaw: rr(0, 6.28), tail, slot: tail < 0 ? 0 : cnt[tail]++, far: row < 4 ? 0 : 1, hs: hc[row < 4 ? 0 : 1]++ });
          }
      }
    const mk = (g, m, n) => { const i = new THREE.InstancedMesh(g, m, n); i.frustumCulled = false; this.syn.add(i); return i; };
    const hm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    this.heads = [mk(head, hm, hc[0]), mk(far, hm, hc[1])];
    const tm = new THREE.MeshStandardMaterial({ color: 0xf2d9a0, roughness: 0.7 });
    this.tails = tails.map((g, i) => mk(g, tm, cnt[i]));
    const cPre = new THREE.Color(0x7d90ff), cPost = new THREE.Color(0x2fa37f);
    this.lip.forEach((l) => this.heads[l.far].setColorAt(l.hs, l.pre ? cPre : cPost));
    this.poreKey = '';
    // The same bilayer carries on round the corners and along the cut edge of each cell
    const wallTails = [[], []], UP = V(0, 1, 0);
    for (const [edge, y0, color, glow] of [[PRE_EDGE, 0, 0x7d90ff, this.preGlow], [POST_EDGE, POST_Y, 0x2fa37f, this.postGlow]]) {
      const line = membraneLine(edge, y0), front = [], back = [];
      line.forEach((e, i) => {
        for (const side of [1, -1]) {
          for (const sx of [1, -1]) { // the cut edge, left and right
            const dir = V(sx * e.nr * side, e.ny * side, 0), q = new THREE.Quaternion().setFromUnitVectors(UP, dir).multiply(new THREE.Quaternion().setFromAxisAngle(UP, rr(0, 6.28)));
            const m = new THREE.Matrix4().compose(V(sx * (e.r + e.nr * HEAD_Y * side), e.y + e.ny * HEAD_Y * side, 0.02 + rr(-0.03, 0.03)), q, V(1, 1, 1));
            front.push(m);
            wallTails[rnd() < 0.5 ? 0 : 1].push(m);
          }
          if (i > 4)
            continue; // round the corner behind, where the smooth wall takes over
          const R = e.r + e.nr * HEAD_Y * side, yy = e.y + e.ny * HEAD_Y * side;
          for (let a = Math.PI / 2 + 0.33 / (R * DEPTH); a < Math.PI * 1.5 - 0.05; a += GAP / (R * Math.hypot(Math.cos(a), DEPTH * Math.sin(a)))) {
            back.push(new THREE.Matrix4().makeTranslation(R * Math.sin(a) + rr(-0.03, 0.03), yy + rr(-0.02, 0.02), R * Math.cos(a) * DEPTH));
          }
        }
      });
      for (const [g, list] of [[head, front], [far, back]]) {
        const im = mk(g, wallMaterial(color, THREE.FrontSide, glow), list.length);
        list.forEach((m, k) => im.setMatrixAt(k, m));
      }
    }
    wallTails.forEach((list, i) => { const im = mk(tails[i], tm, list.length); list.forEach((m, k) => im.setMatrixAt(k, m)); });
    // Receptor: the seven-helix protein, in two halves so it can open
    const rm = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.5, side: THREE.DoubleSide });
    this.rec = ['RecL', 'RecR'].map((n) => { const g = smooth(rec.scene.getObjectByName(n)); g.scale(1.5, 2.2, 1.5); return mk(g, rm, 5); });
    // Mitochondria, for the axon terminal and the cell body
    let newMito = mitochondrion;
    if (mito) {
      const proto = new THREE.Group(), inner = new THREE.Group();
      proto.add(inner);
      mito.scene.traverse((o) => {
        const m = o;
        if (!m.isMesh)
          return;
        const mg = smooth(m), c = mg.attributes.color, k = new THREE.Color();
        // Baked colours are sRGB; convert them so they do not look washed out
        const lin = new Float32Array(c.count * 3);
        for (let i = 0; i < c.count; i++)
          k.setRGB(c.getX(i), c.getY(i), c.getZ(i), THREE.SRGBColorSpace).toArray(lin, i * 3);
        mg.setAttribute('color', new THREE.BufferAttribute(lin, 3));
        inner.add(new THREE.Mesh(mg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide })));
      });
      inner.scale.setScalar(0.0112);
      inner.rotation.x = Math.PI / 2; // turn the open side towards the viewer
      newMito = () => proto.clone();
    }
    const addMito = (to, x, y, z, rz, k) => { const m = newMito(); m.position.set(x, y, z); m.rotation.z = mito ? rz : rz + Math.PI / 2; m.scale.setScalar(k); to.add(m); };
    addMito(this.syn, 2.1, 5.1, -1.1, -0.5, 1.35);
    addMito(this.syn, -1.5, 6, -1.1, 0.5, 1.15);
    // Whole neuron, with the cell body cut open to show the nucleus
    const g = this.neuGroup, soma = V(-3.68, 0, 0);
    g.rotation.set(0, 0, -0.8);
    const nm = (n, bump, rough = 0.55) => {
      const m = neu.scene.getObjectByName(n), out = new THREE.Mesh(m.geometry, livingMaterial(bump, rough));
      g.add(out);
      return out;
    };
    const body = nm('Body', 0.5).geometry.attributes.position;
    nm('Myelin', 0.3, 0.42);
    nm('Nucleus', 0.5);
    nm('Nucleolus', 0.3);
    nm('ER', 0.2);
    nm('Golgi', 0.1);
    for (const [a, rz] of [[1.2, 0.3], [2.75, 1.3], [4.35, -0.6], [5.6, 0.8]])
      addMito(g, soma.x + Math.cos(a) * 0.37, Math.sin(a) * 0.33, 0.03, rz, 0.085);
    this.neu.add(g);
    g.updateMatrixWorld(true);
    this.neuBox.setFromObject(g, true);
    const P = (x, y, z) => g.localToWorld(V(x, y, z));
    /** The point on the neuron's surface nearest to the one given, so label dots always touch it. */
    const on = (x, y, z) => {
      const t = V(x, y, z), b = V(0, 0, 0), q = V(0, 0, 0);
      let m = 1e9;
      for (let i = 0; i < body.count; i++) {
        const d = q.fromBufferAttribute(body, i).distanceToSquared(t);
        if (d < m) {
          m = d;
          b.copy(q);
        }
      }
      return g.localToWorld(b);
    };
    this.path = [P(-3.9, 2.7, -0.9), P(-3.68, 0, 0.1), P(-2.95, 0.03, -0.1), P(-1.8, 0.19, 0.03), P(-0.82, 0.21, -0.02), P(0.17, 0.1, -0.11), P(1.15, -0.06, -0.21), P(2.13, -0.17, -0.27), P(3.3, -0.13, -0.28), P(4.6, -0.3, -0.67)];
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const x = cv.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#fffbe6');
    gr.addColorStop(0.3, '#ffc83d');
    gr.addColorStop(1, 'rgba(255,150,0,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    const tx = new THREE.CanvasTexture(cv);
    this.sparks = this.path.map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false, blending: THREE.AdditiveBlending })); sp.visible = false; this.neu.add(sp); return sp; });
    this.sparks.forEach((sp, i) => sp.position.copy(this.path[i]));
    const all = [1, 2, 3, 4, 5, 6];
    this.neuLabels = [
      { text: 'Dendrites', side: 'R', at: on(-3.2, 2.2, -0.3), stages: all, color: '#fca5a5' },
      { text: 'Cell body (soma)', side: 'R', at: on(-3.25, 0.36, 0.25), stages: all, color: '#fda4af' },
      { text: 'Nucleus', side: 'R', at: P(-3.7, 0.03, 0.15), stages: all, color: '#d8b4fe' },
      { text: 'Node of Ranvier', side: 'R', at: P(0.17, 0.1, -0.04), stages: all, color: '#fca5a5' },
      { text: 'Myelin sheath', side: 'L', at: P(-0.33, 0.16, 0.1), stages: all, color: '#bae6fd' },
      { text: 'Axon terminals', side: 'L', at: on(4.28, -0.77, -1.28), stages: all, color: '#fda4af' },
      { text: 'See the synapse', side: 'R', at: P(4.6, -0.3, -0.67), stages: all, color: '', go: true },
    ];
  }
  resize() {
    this.w = Math.max(1, this.host.clientWidth);
    this.h = Math.max(1, this.host.clientHeight);
    this.renderer.setSize(this.w, this.h, false);
    this.cam.aspect = this.w / this.h;
    this.cam.updateProjectionMatrix();
    if (!this.free)
      this.camKey = '';
    // Resizing clears the picture, so redraw at once to avoid a flash
    if (this.last) {
      this.moveCamera(0, false);
      this.renderer.render(this.shown === 'neuron' ? this.neu : this.syn, this.cam);
    }
  }
  /* ── camera ───────────────────────────────────────────────────── */
  /** Places the camera so a box of the given size fits the screen. */
  frame(c, w, h, dir) {
    const t = Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2));
    const d = Math.max(h / 2 / t, w / 2 / t / this.cam.aspect);
    return [c.clone().addScaledVector(dir.clone().normalize(), d), c];
  }
  shot() {
    const { stage, p } = this.st, narrow = this.w < 560, pad = this.st.labels ? (narrow ? 1.12 : 1.45) : 1.05;
    if (this.shown === 'neuron') {
      const tour = this.st.view === 'synapse';
      if (tour && p > 0.36 && this.path.length) {
        const e = this.path[this.path.length - 1];
        return { key: 'n-zoom', to: [e.clone().add(V(0.3, 0.25, 1.1)), e], dur: 1.1 };
      }
      const c = this.neuBox.getCenter(V(0, 0, 0)), b = this.neuBox.getSize(V(0, 0, 0));
      return { key: 'n', to: this.frame(c, b.x * (narrow ? 1.06 : 1.3), b.y * 1.14, V(0.06, 0.08, 1)), dur: 1 };
    }
    if (stage === 5 && p > 0.05 && p < 0.64) {
      return { key: 's5-close', to: this.frame(V(VES_X[FOCUS], POST_Y + 1.1, SLICE_Z), narrow ? 2.9 : 4, 3.5, V(0.06, 0.16, 1)), dur: 1.5 };
    }
    const d = V(0.08, 0.1, 1);
    const box = { 1: [0.1, 11.4 * pad, 16.5], 2: [0.9, 11.4 * pad, 16.5], 3: [0.3, 10.6 * pad, 7], 4: [-0.9, 10.6 * pad, 7.6], 5: [-3.3, 10.6 * pad, 8], 6: [-0.9, 10.9 * pad, 8.6] };
    const [y, w, h] = box[stage];
    return { key: 's' + stage, to: this.frame(V(0, y, -0.6), w, h, d), dur: 1.3 };
  }
  moveCamera(dt, stageChanged) {
    if (stageChanged)
      this.free = false;
    const s = this.shot();
    if (!this.free && s.key !== this.camKey) {
      const jump = this.camKey === '' || this.camKey[0] !== s.key[0];
      this.camKey = s.key;
      this.ctl.minDistance = this.shown === 'neuron' ? 0.5 : 2.5;
      this.ctl.maxDistance = 60;
      // The cells are cut open, so keep the viewer on the open side of the synapse
      const lim = this.shown === 'neuron' ? Infinity : 0.95;
      this.ctl.minAzimuthAngle = -lim;
      this.ctl.maxAzimuthAngle = lim;
      this.ctl.minPolarAngle = this.shown === 'neuron' ? 0.1 : 1;
      this.ctl.maxPolarAngle = this.shown === 'neuron' ? 3 : 2.1;
      if (jump) {
        this.cam.position.copy(s.to[0]);
        this.ctl.target.copy(s.to[1]);
        this.tween = null;
      }
      else
        this.tween = { t: 0, d: s.dur, p0: this.cam.position.clone(), q0: this.ctl.target.clone(), p1: s.to[0], q1: s.to[1] };
    }
    if (this.tween) {
      const w = this.tween;
      w.t += dt / w.d;
      const e = ease(w.t);
      this.cam.position.lerpVectors(w.p0, w.p1, e);
      this.ctl.target.lerpVectors(w.q0, w.q1, e);
      if (w.t >= 1)
        this.tween = null;
    }
    this.ctl.update();
  }
  /* ── frame loop ───────────────────────────────────────────────── */
  prevStage = 1;
  clock = 0;
  loop = (now) => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.1, (now - (this.last || now)) / 1000);
    this.last = now;
    // Drop resolution if the device cannot keep up
    this.slow = dt > 0.036 ? this.slow + 1 : Math.max(0, this.slow - 1);
    if (this.slow > 45 && this.ratio > 0.8) {
      this.ratio = Math.max(0.75, this.ratio * 0.78);
      this.renderer.setPixelRatio(this.ratio);
      this.resize();
      this.slow = 0;
    }
    const { stage, p, view } = this.st, t = (this.clock += dt * this.st.speed * 0.5);
    const tour = stage === 2 && p < 0.5 && this.neuLabels.length > 0;
    const want = view === 'neuron' || tour ? 'neuron' : 'synapse';
    if (want !== this.shown) {
      this.shown = want;
      this.free = false;
    }
    const dip = stage === 2 && view === 'synapse' ? clamp(1 - Math.abs(p - 0.5) / 0.045) : 0;
    this.fade.style.opacity = String(dip);
    this.moveCamera(dt, stage !== this.prevStage);
    this.prevStage = stage;
    if (!this.free)
      this.moved = false;
    if (this.moved !== this.told) {
      this.told = this.moved;
      this.onMoved?.(this.moved);
    }
    if (this.shown === 'neuron')
      this.drawNeuron(stage, p, t);
    else
      this.drawSynapse(stage, p, t);
    this.renderer.render(this.shown === 'neuron' ? this.neu : this.syn, this.cam);
    this.drawLabels();
  };
  drawNeuron(stage, p, t) {
    // The signal jumps from node to node along the myelinated axon
    const np = this.st.np, run = this.st.view === 'neuron' ? (np > 0 && np < 1 ? np * (this.sparks.length + 0.5) - 0.5 : -9) : stage === 2 && p < 0.5 ? (p / 0.4) * (this.sparks.length + 0.5) - 0.5 : -9;
    this.sparks.forEach((s, i) => {
      const a = Math.exp(-((run - i) ** 2) * 2.2);
      s.visible = a > 0.02;
      const size = i < 3 ? 1.6 : i < 8 ? 1.1 : 0.8;
      s.scale.setScalar(size * (0.6 + a * 0.5));
      s.material.opacity = a;
    });
    this.neuGroup.position.y = Math.sin(t * 0.7) * 0.02;
  }
  m4 = new THREE.Matrix4();
  q = new THREE.Quaternion();
  e = new THREE.Euler();
  v = new THREE.Vector3();
  sc = new THREE.Vector3();
  put(i, n, p, s, rx = 0, ry = 0, rz = 0) {
    i.setMatrixAt(n, this.m4.compose(p, this.q.setFromEuler(this.e.set(rx, ry, rz)), this.sc.setScalar(Math.max(s, 1e-4))));
  }
  /** How far vesicle v has opened: 0 sealed, 1 wide open. */
  fusion(stage, p, v) {
    const o = [0.06, 0.02, 0, 0.03, 0.08][v];
    if (stage < 4)
      return 0;
    if (stage === 4)
      return span(p, 0.12 + o, 0.42 + o);
    if (stage === 5)
      return 1;
    return 1 - span(p, 0.5 + o, 0.74 + o);
  }
  shapeVesicle(i, f, y) {
    const ves = this.ves[i];
    const key = f * 100 + y;
    if (Math.abs(ves.f - key) < 1e-4)
      return;
    ves.f = key;
    const th = f * 0.95, neck = R_VES * Math.sin(th), pos = ves.geo.attributes.position, N = 22, S = 26;
    for (let k = 0; k < N; k++) {
      let r, yy;
      if (k < 5) {
        const u = k / 4;
        const yn = y - R_VES * Math.cos(th);
        r = neck * (1 + 0.28 * (1 - u) ** 2);
        yy = f > 0.01 ? lerp(-0.42, yn, u) : yn;
      }
      else {
        const a = lerp(th, Math.PI, (k - 4) / (N - 5));
        r = R_VES * Math.sin(a);
        yy = y - R_VES * Math.cos(a);
      }
      for (let j = 0; j <= S; j++) {
        const a = (j / S) * Math.PI * 2;
        pos.setXYZ(j * N + k, r * Math.sin(a), yy, r * Math.cos(a));
      }
    }
    pos.needsUpdate = true;
    ves.geo.computeVertexNormals();
  }
  drawSynapse(stage, p, t) {
    const { blocked } = this.st;
    /* action potential */
    const ap = stage === 2 ? clamp((p - 0.54) / 0.42) : 0;
    this.preGlow.y.value = lerp(13, 0, ap);
    this.preGlow.a.value = stage === 2 ? 1.5 * clamp((p - 0.52) / 0.04) * (1 - span(p, 0.96, 1) * 0.6) : stage === 3 ? 0.6 * (1 - span(p, 0, 0.3)) : 0;
    /* calcium channels */
    const open = stage === 3 ? span(p, 0.05, 0.25) : stage === 4 ? 1 - span(p, 0.5, 0.8) : 0;
    for (let i = 0; i < 16; i++) {
      const a = (i % 4) * Math.PI / 2 + 0.78, r = lerp(0.17, 0.29, open);
      this.put(this.chan, i, this.v.set(CHAN_X[i >> 2] + r * Math.cos(a), 0, SLICE_Z + r * Math.sin(a)), 1, 0, 0, 0);
    }
    this.chan.instanceMatrix.needsUpdate = true;
    /* vesicles */
    const fs = VES_X.map((_, i) => this.fusion(stage, p, i));
    const dock = stage < 3 ? 0 : stage === 3 ? span(p, 0.5, 0.95) : stage === 6 ? 1 - span(p, 0.8, 1) : 1;
    const vy = fs.map((f, i) => lerp(1.65, 1.14, dock) - f * 0.3 + Math.sin(t * 1.3 + i * 1.7) * 0.03 * (1 - f) * (1 - dock * 0.7));
    this.ves.forEach((_, i) => this.shapeVesicle(i, fs[i], vy[i]));
    this.reserve.forEach((m, i) => { m.position.y = m.userData.y + Math.sin(t * 0.9 + i) * 0.05; });
    /* lipids part around the pores */
    const key = fs.map((f) => f.toFixed(3)).join();
    if (this.heads.length && key !== this.poreKey) {
      this.poreKey = key;
      this.lip.forEach((l) => {
        let x = l.x, z = l.z;
        if (l.pre)
          fs.forEach((f, k) => {
            if (f <= 0)
              return;
            const rho = R_VES * Math.sin(f * 0.95) * 1.28 + 0.12 * f, D = rho * 1.55, dx = x - VES_X[k], dz = z - SLICE_Z, d = Math.hypot(dx, dz) || 0.01;
            if (d < D) {
              const n = rho + d * (D - rho) / D;
              x = VES_X[k] + dx / d * n;
              z = SLICE_Z + dz / d * n;
            }
          });
        const y = (l.pre ? 0 : POST_Y) + l.up * HEAD_Y, rx = l.up > 0 ? 0 : Math.PI;
        this.put(this.heads[l.far], l.hs, this.v.set(x, y, z), 1, rx, l.yaw);
        if (l.tail >= 0)
          this.put(this.tails[l.tail], l.slot, this.v.set(x, y, z), 1, rx, l.yaw);
      });
      [...this.heads, ...this.tails].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    }
    /* calcium ions */
    this.caSeed.forEach((c, i) => {
      const go = stage === 3 ? span(p, 0.15 + c.d * 0.45, 0.45 + c.d * 0.45) : stage === 4 || stage === 5 ? 1 : stage === 6 ? 1 - span(p, 0.15 + c.d * 0.3, 0.5 + c.d * 0.3) : 0;
      const pos = this.v, cx = CHAN_X[c.c];
      if (go < 0.4)
        pos.lerpVectors(c.s, V(cx, -0.75, SLICE_Z), go / 0.4);
      else if (go < 0.65)
        pos.set(cx, lerp(-0.75, 0.75, (go - 0.4) / 0.25), SLICE_Z);
      else
        pos.lerpVectors(V(cx, 0.75, SLICE_Z), c.e, (go - 0.65) / 0.35);
      const j = go < 0.3 || go > 0.9 ? 0.06 : 0;
      pos.x += Math.sin(t * 1.7 + c.ph) * j;
      pos.y += Math.cos(t * 2.1 + c.ph) * j;
      const size = stage === 4 ? lerp(0.1, 0.05, span(p, 0.3, 0.8)) : stage === 5 ? 0.05 : stage === 6 ? lerp(0.05, 0.1, span(p, 0.2, 0.6)) : 0.1;
      this.put(this.ca, i, pos, size);
    });
    this.ca.instanceMatrix.needsUpdate = true;
    /* receptors */
    const col = new THREE.Color();
    const on = (r) => blocked ? 0 : stage === 5 ? span(p, 0.4 + Math.abs(r - FOCUS) * 0.01, 0.5 + Math.abs(r - FOCUS) * 0.01) : stage === 6 ? 1 - span(p, 0.05, 0.25) : 0;
    this.rec.forEach((half, h) => {
      const d = h ? 1 : -1;
      VES_X.forEach((x, r) => {
        const o = on(r);
        this.put(half, r, this.v.set(x + d * 0.1 * o, POST_Y + 0.24, SLICE_Z), 1, 0, 0, -d * 0.07 * o);
        half.setColorAt(r, col.set(C.rec).lerp(new THREE.Color(C.recOn), o));
      });
      half.instanceMatrix.needsUpdate = true;
      if (half.instanceColor)
        half.instanceColor.needsUpdate = true;
    });
    // Each half of a receptor carries one binding pocket, which moves with it
    const site = (r, k, out) => out.set(VES_X[r] + (k ? 1 : -1) * (0.33 + 0.1 * on(r)) - 0.02, POST_Y + 1.31, SLICE_Z + 0.1);
    for (let i = 0; i < 10; i++) {
      site(i >> 1, i & 1, this.v);
      this.put(this.pocket, i, this.v, KEY);
      this.v.z += BED * KEY;
      this.put(this.plug, i, this.v, KEY);
      this.pocket.setColorAt(i, col.set(C.rec).lerp(new THREE.Color(C.recOn), on(i >> 1)));
    }
    this.pocket.instanceMatrix.needsUpdate = true;
    this.plug.instanceMatrix.needsUpdate = true;
    this.plug.visible = blocked;
    if (this.pocket.instanceColor)
      this.pocket.instanceColor.needsUpdate = true;
    this.bits.visible = this.acet.visible = stage === 6;
    this.na.visible = stage === 5;
    /* acetylcholine: tumbles freely, then lines up with the pocket and docks */
    const S = V(0, 0, 0), from = V(0, 0, 0), FREE = 0.62;
    this.ntSeed.forEach((n, i) => {
      const vx = VES_X[n.v], pos = this.v, binds = n.k < 2;
      let size = FREE, turn = 1, chol = 0, ac = 0;
      const drift = (amp) => { pos.x += Math.sin(t * 1.1 + n.ph) * amp; pos.y += Math.cos(t * 1.4 + n.ph * 2) * amp; pos.z += Math.sin(t * 0.9 + n.ph * 3) * amp; };
      const inside = () => pos.set(vx + n.in.x, vy[n.v] + n.in.y, SLICE_Z + n.in.z);
      const hover = (away) => { site(n.v, n.k, pos); pos.y += away; pos.z += BED * KEY + away * 0.55; };
      const settle = () => {
        if (binds && !blocked) {
          hover(0);
          size = KEY;
          turn = 0;
        }
        else if (binds) {
          hover(0.74 + Math.sin(t * 1.5 + n.ph) * 0.05);
          size = KEY;
          turn = 0;
        }
        else {
          pos.copy(n.cleft);
          pos.y = lerp(pos.y, -1.15, 0.45);
          pos.z -= 0.35;
          drift(0.1);
        }
      };
      if (stage < 4)
        inside();
      else if (stage === 4) {
        const go = span(p, 0.26 + n.d * 0.28, 0.58 + n.d * 0.34);
        inside();
        from.copy(pos);
        if (go > 0) {
          if (go < 0.5)
            pos.lerpVectors(from, S.set(vx + n.in.x * 0.35, -0.5, SLICE_Z + n.in.z * 0.35), go * 2);
          else {
            pos.lerpVectors(S.set(vx + n.in.x * 0.35, -0.5, SLICE_Z + n.in.z * 0.35), n.cleft, go * 2 - 1);
            drift(0.1 * (go * 2 - 1));
          }
        }
      }
      else if (stage === 5) {
        pos.copy(n.cleft);
        drift(0.1);
        from.copy(pos);
        if (binds) {
          const near = span(p, 0.06, 0.22), slide = blocked ? 0 : span(p, 0.27, 0.35);
          hover(blocked ? 0.74 + Math.sin(t * 1.5 + n.ph) * 0.05 : 0.62 * (1 - slide));
          pos.lerpVectors(from, S.copy(pos), near);
          size = lerp(FREE, KEY, near);
          turn = 1 - near;
        }
        else {
          settle();
          pos.lerpVectors(from, S.copy(pos), span(p, 0, 0.15));
        }
      }
      else {
        // Acetylcholinesterase splits ACh. Choline goes back to the sending neuron; acetate drifts off.
        settle();
        from.copy(pos);
        const d = n.d * 0.2, wide = size;
        const ex = CHAN_X.reduce((m, c) => (Math.abs(c - from.x) < Math.abs(m - from.x) ? c : m), 9), ey = POST_Y + 1.5, ez = SLICE_Z + 0.2;
        const a = span(p, 0.08 + d, 0.3 + d), cut = span(p, 0.31 + d, 0.33 + d);
        pos.lerpVectors(from, S.set(ex, ey, ez), a);
        size = lerp(wide, FREE, a) * (1 - cut);
        turn = Math.max(turn, a);
        if (cut > 0) {
          const tx = ex < 0 ? TRANS_X[0] : TRANS_X[1], go = span(p, 0.34 + d, 0.5 + d), up = span(p, 0.5 + d, 0.6 + d);
          chol = cut * (1 - span(p, 0.58 + d, 0.64 + d));
          S.set(lerp(ex, tx, go), up > 0 ? lerp(-0.85, 1.5, up) : lerp(ey, -0.85, go), ez);
          this.put(this.bits, i, S, FREE * chol, 0, t * 0.6, n.ph + t * 0.4);
          ac = cut * (1 - span(p, 0.42 + d, 0.58 + d));
          const q = clamp((p - 0.32 - d) / 0.26);
          S.set(ex + Math.sin(n.ph) * 0.7 * q, ey + 0.1 + q * 0.5, ez + 0.3 * q);
          this.put(this.acet, i, S, FREE * ac, t * 0.5 + n.ph, t * 0.5);
        }
        const refill = span(p, 0.84, 0.97);
        if (refill > 0) {
          inside();
          size = FREE * refill;
          turn = 1;
        }
      }
      if (!chol)
        this.put(this.bits, i, pos, 0);
      if (!ac)
        this.put(this.acet, i, pos, 0);
      this.put(this.nt, i, pos, size, Math.sin(t * 0.7 + n.ph) * 0.5 * turn, Math.sin(t * 0.5 + n.ph * 2) * 0.7 * turn, (n.ph - 3.14 + Math.sin(t * 0.6 + n.ph) * 0.4) * turn);
    });
    for (const m of [this.nt, this.bits, this.acet])
      m.instanceMatrix.needsUpdate = true;
    /* sodium ions through the open receptors, then the new signal */
    this.naSeed.forEach((n, i) => {
      const show = stage === 5 && !blocked ? span(p, 0.4, 0.48) : 0, go = stage === 5 && !blocked ? span(p, 0.49 + n.d * 0.3, 0.67 + n.d * 0.32) : 0, x = VES_X[n.r], pos = this.v;
      if (go < 0.35)
        pos.lerpVectors(n.s, S.set(x, POST_Y + 1.4, SLICE_Z), go / 0.35);
      else if (go < 0.65)
        pos.set(x, lerp(POST_Y + 1.4, POST_Y - 0.9, (go - 0.35) / 0.3), SLICE_Z);
      else
        pos.lerpVectors(S.set(x, POST_Y - 0.9, SLICE_Z), n.e, (go - 0.65) / 0.35);
      if (go < 0.2 || go > 0.9)
        pos.y += Math.sin(t * 2 + i) * 0.05;
      this.put(this.na, i, pos, 0.085 * show);
    });
    this.na.instanceMatrix.needsUpdate = true;
    const fire = stage === 5 && !blocked ? p : stage === 6 && !blocked ? 1 : 0;
    this.postGlow.y.value = lerp(POST_Y - 0.5, POST_Y - 10, clamp((fire - 0.76) / 0.24) ** 1.4);
    this.postGlow.a.value = stage === 5 ? 1.5 * span(fire, 0.7, 0.8) : 0;
  }
  /* ── textbook-style callouts ──────────────────────────────────── */
  drawLabels() {
    const { stage, p, labels, blocked, view } = this.st, neuron = this.shown === 'neuron';
    let list = !labels ? [] : neuron ? (view === 'neuron' ? this.neuLabels : p < 0.34 ? this.neuLabels.filter((l) => !l.go) : [])
      : SYN_LABELS.filter((l) => l.stages.includes(stage) && (l.blocked === undefined || l.blocked === blocked) && p >= (l.from ?? 0) && p < (l.to ?? 2) && !(stage === 2 && p < 0.55));
    // Little room (phone with the list open): show just the part being read about
    if (neuron && this.h < 260 && this.st.part)
      list = list.filter((l) => l.text === this.st.part);
    const live = new Set();
    for (const side of ['L', 'R']) {
      const rows = list.filter((l) => l.side === side).map((l) => { const v = l.at.clone().project(this.cam); return { l, x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h, ok: v.z < 1 }; })
        .filter((r) => r.ok && r.y > -20 && r.y < this.h + 20 && r.x > -20 && r.x < this.w + 20).sort((a, b) => a.y - b.y);
      let floor = 10;
      const placed = rows.map((r) => {
        const k = (neuron ? 'n' : 's') + r.l.text;
        live.add(k);
        let o = this.labs.get(k);
        if (!o) {
          const el = document.createElement('div');
          el.className = 'syn-label ' + side;
          el.innerHTML = ionHtml(r.l.text);
          if (r.l.go) {
            el.classList.add('go');
            el.setAttribute('role', 'button');
            el.tabIndex = 0;
            el.onclick = () => this.onOpenSynapse?.();
            el.onkeydown = (ev) => { if (ev.key === 'Enter')
              this.onOpenSynapse?.(); };
          }
          this.host.appendChild(el);
          const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'), dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          dot.setAttribute('r', '4');
          this.lines.append(ln, dot);
          o = { el, ln, dot };
          this.labs.set(k, o);
        }
        const hh = o.el.offsetHeight || 24, top = Math.max(floor, r.y - hh / 2 + (r.l.go && this.w < 560 ? 46 : 0));
        floor = top + hh + 6;
        return { r, o, hh, top };
      });
      // Push back up if the column runs off the bottom (leave room for the buttons)
      let ceil = this.h - 10;
      for (let i = placed.length - 1; i >= 0; i--) {
        const q = placed[i];
        q.top = Math.min(q.top, ceil - q.hh);
        ceil = q.top - 6;
      }
      for (const { r, o, hh, top } of placed) {
        const pick = neuron && r.l.text === this.st.part;
        o.el.classList.toggle('on', pick);
        o.ln.classList.toggle('on', pick);
        o.dot.classList.toggle('on', pick);
        o.el.style.transform = `translateY(${top.toFixed(1)}px)`;
        const w = o.el.offsetWidth, x1 = side === 'L' ? 10 + w + 4 : this.w - 10 - w - 4;
        // No leader line when the label already sits on its target
        const hide = (side === 'L' ? r.x < x1 + 4 : r.x > x1 - 4) ? 'none' : '';
        o.ln.style.display = hide;
        o.dot.style.display = hide;
        o.ln.setAttribute('x1', String(x1));
        o.ln.setAttribute('y1', String(top + hh / 2));
        o.ln.setAttribute('x2', String(r.x));
        o.ln.setAttribute('y2', String(r.y));
        o.dot.setAttribute('cx', String(r.x));
        o.dot.setAttribute('cy', String(r.y));
      }
    }
    for (const [k, o] of this.labs)
      if (!live.has(k)) {
        o.el.remove();
        o.ln.remove();
        o.dot.remove();
        this.labs.delete(k);
      }
  }
}
