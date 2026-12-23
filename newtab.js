"use strict";

/* =========================================================================
   Satwa: Living New Tab
   Animals are procedural shapes sampled onto a coarse cell grid. Solid parts
   become tinted square cells, wispy parts (tentacles, antennae, trails)
   become monospace glyphs.
   ========================================================================= */

// ---------- small math helpers ----------

const TAU = Math.PI * 2;
const sq = (x) => x * x;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const ell = (u, v, cu, cv, ru, rv) => sq((u - cu) / ru) + sq((v - cv) / rv);
const angleDiff = (a, b) => {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};

function hash2(i, j, s) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function vnoise(x, y, s) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const sx = xf * xf * (3 - 2 * xf);
  const sy = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s);
  const b = hash2(xi + 1, yi, s);
  const c = hash2(xi, yi + 1, s);
  const d = hash2(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
}

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

// ---------- sampler output (reused to avoid allocations) ----------

const out = { r: 0, g: 0, b: 0, a: 1, ch: null, shine: 0 };

function hit(c, a = 1, shine = 0, k = 1) {
  out.r = c[0] * k;
  out.g = c[1] * k;
  out.b = c[2] * k;
  out.a = a;
  out.ch = null;
  out.shine = shine;
  return true;
}

function glyph(chars, c, a = 1, k = 1) {
  out.r = c[0] * k;
  out.g = c[1] * k;
  out.b = c[2] * k;
  out.a = a;
  out.ch = chars;
  out.shine = 0;
  return true;
}

const mix = (c1, c2, t) => [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
const WHITE = [240, 244, 255];

/* =========================================================================
   Animals
   Each sampler works in sprite units: +u points the way the animal faces,
   v is lateral. `prep` runs once per frame per animal.
   Motion: `agility` is how quickly a turn builds up, `accel` how quickly speed
   follows, and `bend` (behind `pivot`) curves the body into its turns.
   ========================================================================= */

const ANIMALS = [
  {
    id: "butterflies",
    label: "Butterfly",
    swatch: [50, 135, 255],
    radius: 10,
    count: 14,
    speed: 5.2,
    turn: 3.2,
    agility: 6,
    accel: 5,
    phaseRate: 9,
    mode: "flow",
    hoverShy: true,
    direction: 30,
    spread: 0.3,
    trail: { chars: ".'`·", color: [90, 150, 255], life: 1.1, at: [[-4, 0]] },
    variants: [
      { wing: [50, 135, 255], inner: [24, 64, 170], edge: [12, 22, 56] },
      { wing: [92, 176, 255], inner: [38, 92, 200], edge: [16, 30, 70] },
      { wing: [42, 96, 236], inner: [20, 46, 140], edge: [10, 15, 46] },
    ],
    prep(e, sway, t) {
      const c = 0.5 + 0.5 * Math.cos(e.phase);
      e.f = 0.14 + 0.86 * Math.pow(c, 0.75);
      // bursts of quick flapping between lazier spells, with a little lift on each stroke
      e.phaseMod = 0.6 + 0.8 * vnoise(t * 0.7, 2.5, e.seed);
      e.speedMod = 0.8 + 0.35 * Math.max(0, Math.sin(e.phase));
      e.oy = -0.7 * Math.sin(e.phase - 0.8);
    },
    wobble(e, t) {
      return 0.55 * Math.sin(t * 1.7 + e.seed * 5) + 0.25 * Math.sin(t * 3.3 + e.seed);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (ell(u, v, 5.0, 0, 1.15, 1.0) < 1) return hit([30, 40, 72]);
      if (av < 0.7 && u > -5.2 && u < 4.4) return hit([38, 50, 88]);
      if (u > 5.8 && u < 9.3) {
        const cv = 0.45 + (u - 5.8) * 0.5;
        if (Math.abs(av - cv) < 0.5) return glyph(u > 8.4 ? "o" : ".", [150, 180, 240], 0.9);
      }
      if (av < 0.6) return false;
      const w = (av - 0.6) / e.f;
      const d1 = sq((u - 0.8 - 0.42 * w) / 3.7) + sq((w - 4.4) / 4.7);
      const d2 = sq((u + 3.1 + 0.15 * w) / 3.1) + sq((w - 3.3) / 3.7);
      const d = Math.min(d1, d2);
      if (d >= 1) return false;
      const shade = 0.58 + 0.42 * e.f;
      if (d > 0.7) {
        if (vnoise(u * 1.1 + 3, w * 1.1, e.seed) > 0.7) return hit(WHITE, 1, 0, shade);
        return hit(P.edge, 1, 0, shade);
      }
      const c = w < 1.3 ? P.inner : mix(P.inner, P.wing, clamp((w - 1.3) / 2.4, 0, 1));
      return hit(c, 1, 0.35, shade);
    },
  },
  {
    id: "koi",
    label: "Koi",
    swatch: [244, 196, 44],
    radius: 15,
    count: 12,
    speed: 4.4,
    turn: 0.8,
    agility: 2.5,
    accel: 1.6,
    bend: 0.011,
    pivot: 5,
    phaseRate: 5,
    mode: "wander",
    feeds: true,
    retarget: [2.5, 6],
    direction: 0,
    spread: 0.9,
    trail: { chars: "~-~=", color: [150, 175, 210], life: 1.8, at: [[-10, 0]] },
    variants: [
      { base: [236, 232, 226], patch: [214, 48, 36], thr: 0.5 },
      { base: [236, 232, 226], patch: [205, 45, 35], thr: 0.55, dark: [30, 30, 34] },
      { base: [244, 196, 44], patch: [250, 150, 30], thr: 0.72 },
      { base: [240, 118, 38], patch: [255, 172, 72], thr: 0.68 },
      { base: [214, 220, 228], patch: [176, 186, 202], thr: 0.6 },
    ],
    prep(e, sway) {
      // the tail beats faster and wider as the koi speeds up, and the pectoral fins tuck in
      const pace = Math.min(e.spd, 2.4);
      e.amp = 1.3 * (0.35 + sway) * (0.55 + 0.4 * pace);
      e.phaseMod = 0.45 + 0.6 * pace;
      e.finOpen = clamp(1.25 - 0.35 * e.spd, 0.4, 1);
      e.finPaddle = 0.35 * Math.sin(e.phase * 0.5);
    },
    sample(u, v, e) {
      if (u < -12.6 || u > 8.4) return false;
      const P = e.pal;
      const tw = clamp((8 - u) / 20, 0, 1);
      // the wave runs from head to tail; a trace of it reaches the head as a gentle yaw
      const vv = v - e.amp * Math.sin(e.phase + u * 0.34) * (0.08 + tw * tw * 1.6);
      const av = Math.abs(vv);
      let hw = 0;
      if (u > 3.6) hw = 3.0 * Math.sqrt(Math.max(0, 1 - sq((u - 3.6) / 4.7)));
      else if (u > -8) hw = 0.75 + 2.25 * Math.pow((u + 8) / 11.6, 1.25);
      if (av < hw) {
        if (u > 5.5 && u < 6.9 && av > hw - 1.15 && av < hw - 0.2) return hit([22, 22, 26]);
        const n = vnoise(u * 0.3 + e.seed * 7, vv * 0.42, e.seed);
        let c = n > P.thr ? P.patch : P.base;
        if (P.dark && vnoise(u * 0.45, vv * 0.5 + 9, e.seed + 3) > 0.68) c = P.dark;
        const k = hw - av < 0.65 ? 0.78 : av < 0.5 ? 1.05 : 1;
        return hit(c, 1, 0.2, k);
      }
      const fin = mix(P.base, WHITE, 0.25);
      const fu = 1.6 + e.finPaddle;
      if (u > fu - 1.4 && u < fu + 1.8 && ell(u + (av - hw) * 0.45, av, fu, hw + 1.1 * e.finOpen, 1.3, 1.3 * e.finOpen) < 1) return hit(fin, 0.55);
      if (u <= -7.4) {
        const t = -7.4 - u;
        const fw = 0.55 + t * 0.72;
        if (av < fw && !(t > 3.7 && av < (t - 3.7) * 1.1)) return hit(fin, 0.62);
      }
      return false;
    },
  },
  {
    id: "jellyfish",
    label: "Jellyfish",
    swatch: [232, 56, 182],
    scale: 1.35,
    radius: 17,
    count: 9,
    speed: 3.2,
    turn: 0.6,
    agility: 2,
    accel: 3.5,
    bend: 0.008,
    pivot: 0,
    phaseRate: 2.6,
    mode: "flow",
    rippleChars: "°",
    onScare(e) {
      // start a fresh contraction right away
      e.phase = Math.floor(e.phase / TAU) * TAU + TAU + 0.1;
    },
    direction: 0,
    spread: 0.12,
    trail: { chars: "°.o", color: [220, 120, 210], life: 1.4, at: [[-15, -2], [-15, 2]] },
    variants: [
      { bell: [232, 56, 182], core: [255, 172, 230], arm: [240, 112, 202] },
      { bell: [168, 78, 240], core: [226, 182, 255], arm: [190, 122, 250] },
      { bell: [255, 96, 142], core: [255, 192, 208], arm: [255, 132, 172] },
    ],
    prep(e) {
      const c = Math.pow(Math.max(0, Math.sin(e.phase)), 2);
      e.c = c;
      e.Rw = 5.4 * (1 - 0.2 * c);
      e.H = 4.6 * (1 + 0.18 * c);
      e.speedMod = 0.35 + 1.4 * c;
    },
    wobble(e, t) {
      return 0.18 * Math.sin(t * 0.4 + e.seed * 3);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (u >= -0.5) {
        const d = sq(Math.max(u, 0) / e.H) + sq(v / e.Rw);
        if (d < 1) {
          if (u < 0 && ((Math.floor((v + 40) * 0.8) & 1) === 1)) return false;
          const glow = 1 + 0.35 * e.c;
          if (d < 0.32) return hit(P.core, 0.95, 0.2, glow);
          if (d > 0.78) return hit(P.bell, 0.95, 0, 0.72 * glow);
          return hit(P.bell, 0.95, 0.15, glow);
        }
        return false;
      }
      const depth = -u;
      if (depth > 16) return false;
      // waves run down the arms and tentacles, away from the bell
      const armW = 1.5 + 0.5 * Math.sin(e.phase * 0.8 - depth * 0.6);
      if (depth < 8.5 && av < armW * (1 - depth / 12)) return glyph("$§%&", P.arm, 0.95 - depth * 0.05);
      const pull = 1 - 0.12 * e.c;
      for (let k = -4.3; k <= 4.4; k += 2.15) {
        if (Math.abs(k) < 1) continue;
        const cx = k * pull + 0.9 * Math.sin(e.phase * 0.7 - depth * 0.42 + k) * (depth / 12);
        if (Math.abs(v - cx) < 0.6) return glyph("()|:", P.arm, 0.85 * (1 - depth / 16), 0.8);
      }
      return false;
    },
  },
  {
    id: "dragonflies",
    label: "Dragonfly",
    swatch: [50, 220, 120],
    radius: 13,
    count: 11,
    speed: 8,
    turn: 4,
    agility: 9,
    accel: 5,
    bend: 0.01,
    pivot: -1,
    phaseRate: 38,
    mode: "wander",
    hoverShy: true,
    retarget: [0.8, 2.6],
    direction: 60,
    spread: 0.55,
    trail: { chars: ".·", color: [120, 230, 170], life: 0.9, at: [[-12, 0]] },
    variants: [
      { body: [50, 220, 120], band: [24, 118, 90], eye: [30, 150, 110] },
      { body: [56, 200, 150], band: [20, 96, 80], eye: [24, 130, 100] },
      { body: [62, 170, 255], band: [24, 70, 150], eye: [40, 110, 200] },
    ],
    prep(e, sway, t) {
      e.beat = 0.8 + 0.2 * Math.cos(e.phase);
      const dart = 0.5 + 0.5 * Math.sin(t * 1.3 + e.seed * 9);
      e.speedMod = 0.12 + 1.7 * dart * dart;
      // a faint hovering shimmy while it idles
      const idle = 1 - dart;
      e.ox = 0.3 * idle * Math.sin(t * 6.3 + e.seed);
      e.oy = 0.3 * idle * Math.cos(t * 5.1 + e.seed * 2);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (ell(u, v, 2.6, 0, 1.0, 1.5) < 1) return av > 0.5 ? hit(P.eye) : hit(P.body, 1, 0, 0.8);
      if (ell(u, v, 0.4, 0, 1.9, 1.15) < 1) return hit(P.body, 1, 0.2, 0.9);
      if (u < -1 && u > -12.5 && av < (u > -3 ? 0.62 : 0.5)) {
        return hit(((-u * 0.75) | 0) & 1 ? P.band : P.body, 1, 0.15);
      }
      if (av > 0.6) {
        const w = (av - 0.6) / e.beat;
        for (let k = 0; k < 2; k++) {
          const base = k ? -0.3 : 1.1;
          const tilt = k ? -0.12 : 0.22;
          const len = k ? 5.8 : 6.4;
          const perp = u - base - tilt * w;
          const d = sq((w - len * 0.5 - 0.2) / (len * 0.55)) + sq(perp / 1.15);
          if (d < 1) {
            if (w > len * 0.86 && Math.abs(perp) < 0.6) return hit([70, 84, 98], 0.9);
            return hit([196, 232, 255], d > 0.6 ? 0.55 : 0.38);
          }
        }
      }
      return false;
    },
  },
  {
    id: "frogs",
    label: "Frog",
    swatch: [104, 184, 76],
    radius: 11,
    count: 10,
    speed: 3.4,
    turn: 2,
    agility: 6,
    accel: 14,
    phaseRate: 3.2,
    mode: "wander",
    hops: true,
    rippleChars: "o°",
    onScare(e) {
      // kick off a leap immediately
      e.phase = Math.floor(e.phase / TAU) * TAU + TAU + 0.05;
    },
    retarget: [2, 5],
    direction: 0,
    spread: 1,
    trail: { chars: "o°.", color: [120, 190, 150], life: 1.5, at: [[-6, 0]] },
    variants: [
      { skin: [104, 184, 76], spot: [52, 110, 40], eye: [196, 224, 112] },
      { skin: [150, 170, 70], spot: [82, 96, 36], eye: [214, 214, 120] },
      { skin: [72, 170, 130], spot: [30, 100, 80], eye: [170, 226, 160] },
    ],
    prep(e, sway, t) {
      // phase 0..π is a leap, π..2π a rest of varying length
      const p = ((e.phase % TAU) + TAU) % TAU;
      if (p < Math.PI) {
        const air = p / Math.PI;
        const arc = Math.sin(Math.PI * air);
        e.ext = Math.sin(Math.PI * Math.pow(air, 0.55)); // legs kick out at take-off and fold before landing
        e.speedMod = 2.2 * Math.pow(arc, 0.35);
        e.pop = 0.16 * arc; // rises toward the viewer mid-leap
        e.turnMod = 0.15;
        e.phaseMod = 1.2;
      } else {
        e.ext = 0;
        e.speedMod = 0;
        e.pop = 0;
        e.phaseMod = 0.3 + 0.9 * vnoise(t * 0.5, 1.5, e.seed);
      }
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (ell(u, av, 3.1, 1.85, 1.0, 1.0) < 1) {
        if (ell(u, av, 3.25, 2.0, 0.48, 0.48) < 1) return hit([16, 22, 16]);
        return hit(P.eye);
      }
      const rv = 3.0 * (1 - 0.28 * Math.max(0, (u - 0.4) / 4.6));
      if (ell(u, v, 0.4, 0, 4.6, rv) < 1) {
        if (vnoise(u * 0.55 + 4, v * 0.55, e.seed) > 0.68) return hit(P.spot);
        return hit(P.skin, 1, 0.15, av < 0.6 ? 1.08 : 1);
      }
      const x = e.ext;
      const kx = lerp(-1.2, -5.2, x);
      const ky = lerp(4.8, 3.4, x);
      const fx = lerp(-4.4, -9.8, x);
      const fy = lerp(4.6, 2.9, x);
      if (segDist(u, av, -2.6, 2.0, kx, ky) < 0.95 || segDist(u, av, kx, ky, fx, fy) < 0.7) return hit(P.skin, 1, 0, 0.84);
      if (ell(u, av, fx - 0.6, fy, 1.3, 1.1) < 1) return hit(P.skin, 0.9, 0, 0.72);
      const hx = lerp(3.8, 3.2, x);
      const hy = lerp(4.2, 4.4, x);
      if (segDist(u, av, 2.0, 2.3, hx, hy) < 0.55) return hit(P.skin, 1, 0, 0.84);
      return false;
    },
  },
  {
    id: "cranes",
    label: "Crane",
    swatch: [214, 220, 238],
    scale: 1.15,
    radius: 15,
    count: 8,
    speed: 5.5,
    turn: 0.5,
    agility: 1.8,
    accel: 2,
    phaseRate: 3.4,
    mode: "flow",
    direction: 315,
    spread: 0.12,
    trail: { chars: "'`.", color: [190, 200, 225], life: 1.0, at: [[-9, 0]] },
    variants: [
      { white: [226, 230, 240], black: [44, 46, 54], feather: [78, 82, 96], crown: [222, 42, 42] },
      { white: [214, 220, 238], black: [50, 54, 62], feather: [88, 92, 106], crown: [210, 52, 52] },
      { white: [172, 180, 196], black: [64, 68, 78], feather: [98, 104, 120], crown: [200, 56, 56] },
    ],
    prep(e, sway, t) {
      e.f = 0.55 + 0.45 * Math.cos(e.phase);
      e.span = 3.5 + 9.5 * e.f;
      // unhurried strokes that drift in and out of step, and a lift on each downstroke
      e.phaseMod = 0.55 + 0.6 * vnoise(t * 0.25, 3.5, e.seed);
      e.oy = -0.45 * Math.sin(e.phase - 0.6);
    },
    wobble(e, t) {
      return 0.08 * Math.sin(t * 0.5 + e.seed * 2);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (u > 9.0 && u < 10.8 && av < 0.34) return hit([196, 186, 136]);
      if (ell(u, v, 8.3, 0, 0.95, 0.78) < 1) return u > 8.3 && av < 0.42 ? hit(P.crown) : hit(P.black);
      if (u > 2.3 && u <= 8.3 && av < 0.5) return hit(u > 4.6 ? P.black : P.white);
      if (ell(u, v, -1, 0, 3.8, 1.45) < 1) return hit(P.white, 1, 0.1);
      if (u < -4.4 && u > -6.0 && av < 0.9) return hit(P.black);
      if (u <= -5.6 && u > -10.5 && Math.abs(av - 0.45) < 0.32) return glyph(":|", [130, 130, 136], 0.8);
      if (av >= 1.1 && av < 1.1 + e.span) {
        const w = av - 1.1;
        const s = w / e.span;
        const uf = 1.5 - 1.7 * s - (s > 0.82 ? sq((s - 0.82) * 9) * 0.5 : 0);
        const ub = -2.5 - 1.0 * s + (s > 0.74 ? sq((s - 0.74) * 6.5) : 0);
        if (u < uf && u > ub) {
          if (u - ub < 0.55 && ((w * 1.4) | 0) & 1) return false;
          const shade = 0.72 + 0.28 * e.f;
          if (s > 0.84 || (s < 0.74 && u - ub < (uf - ub) * 0.4)) return hit(P.feather, 1, 0, shade);
          return hit(P.white, 1, 0.1, shade);
        }
      }
      return false;
    },
  },
  {
    id: "axolotls",
    label: "Axolotl",
    swatch: [255, 158, 178],
    scale: 1.25,
    radius: 15,
    count: 9,
    speed: 2.8,
    turn: 1,
    agility: 3,
    accel: 3,
    bend: 0.016,
    pivot: 3,
    phaseRate: 4,
    mode: "wander",
    curious: true,
    rippleChars: "°o",
    retarget: [2.5, 6],
    direction: 90,
    spread: 0.9,
    trail: { chars: "°.o", color: [240, 170, 190], life: 1.6, at: [[-13, 0]] },
    variants: [
      { skin: [255, 188, 200], shade: [232, 138, 160], gill: [236, 62, 104], fin: [255, 214, 222], eye: [24, 20, 30] },
      { skin: [250, 212, 120], shade: [220, 166, 74], gill: [240, 112, 70], fin: [255, 232, 170], eye: [30, 24, 20] },
      { skin: [118, 124, 156], shade: [74, 80, 112], gill: [176, 92, 164], fin: [150, 158, 190], eye: [232, 206, 120] },
    ],
    prep(e, sway, t) {
      // it swims a little, then hangs still in the water with only its gills waving
      const w = clamp((Math.sin(t * 0.55 + e.seed * 7) + 0.6) / 1.2, 0, 1);
      e.swim = e.scared > 0 ? 1 : w * w * (3 - 2 * w);
      e.speedMod = 0.15 + 1.25 * e.swim;
      e.phaseMod = 0.35 + 0.85 * e.swim;
      e.amp = (0.4 + sway) * (0.5 + 0.9 * e.swim);
      e.flare = Math.sin(t * 1.6 + e.seed);
    },
    sample(u, v, e) {
      const P = e.pal;
      const av = Math.abs(v);
      // a broad flat head
      if (ell(u, v, 6.2, 0, 3.0, 3.5) < 1) {
        if (ell(u, av, 7.2, 2.2, 0.62, 0.62) < 1) return hit(P.eye);
        if (ell(u, av, 5.7, 2.4, 0.7, 0.6) < 1) return hit(mix(P.skin, P.gill, 0.4));
        return hit(P.skin, 1, 0.15, u > 8.4 ? 0.92 : 1);
      }
      // three feathery gills on each side, swept back
      if (u > -0.5 && u < 7.5 && av > 2 && av < 8) {
        for (let k = 0; k < 3; k++) {
          const tu = 5.6 - k * 2.4 + 0.45 * e.flare;
          const tv = 6.9 - Math.abs(k - 1) * 0.3 + 0.25 * e.flare;
          const d = segDist(u, av, 4.6 - k * 0.6, 2.9 - k * 0.3, tu, tv);
          if (d < 0.55) return hit(P.gill, 1, 0.1, av > 5.6 ? 1.15 : 0.9);
        }
      }
      // stubby legs that paddle in turn
      const side = v > 0 ? 0 : Math.PI;
      const p1 = 0.8 * Math.sin(e.phase + side);
      const p2 = 0.8 * Math.sin(e.phase + side + Math.PI);
      if (segDist(u, av, 1.4, 1.8, 0.4 + p1, 4.3) < 0.62) return hit(P.shade);
      if (segDist(u, av, -3.6, 1.3, -5.0 + p2, 3.7) < 0.6) return hit(P.shade);
      if (u > 4.5 || u < -14) return false;
      // the body narrows into a finned tail that does the swimming
      const back = clamp((1 - u) / 14, 0, 1);
      const w = v - e.amp * 2.1 * back * back * Math.sin(e.phase + u * 0.4);
      const aw = Math.abs(w);
      const hw = u > -4 ? 1.75 + 0.55 * Math.sin(((u + 4) / 8.5) * Math.PI) : 1.7 * (1 - (-4 - u) / 10.5);
      if (aw < hw) {
        if (aw < 0.5 && u < 2.5) return hit(P.shade, 1, 0, 1.05);
        return hit(vnoise(u * 0.8, w * 0.8, e.seed) > 0.74 ? P.shade : P.skin, 1, 0.15);
      }
      if (u < -4 && aw < hw + 1.25 * Math.sin(((-4 - u) / 10) * Math.PI)) return hit(P.fin, 0.5);
      return false;
    },
  },
  {
    id: "mantas",
    label: "Manta ray",
    swatch: [70, 160, 220],
    scale: 1.25,
    radius: 18,
    count: 6,
    speed: 3.4,
    turn: 0.5,
    agility: 1.8,
    accel: 2,
    bend: 0.02,
    pivot: -5,
    phaseRate: 2.1,
    mode: "flow",
    rippleChars: "~",
    direction: 60,
    spread: 0.35,
    trail: { chars: "°o.", color: [140, 190, 230], life: 1.6, at: [[-16, 0]] },
    variants: [
      { top: [52, 110, 196], deep: [22, 46, 112], mark: [214, 232, 250], tail: [140, 176, 226] },
      { top: [96, 84, 206], deep: [44, 34, 118], mark: [228, 218, 255], tail: [172, 164, 232] },
      { top: [38, 148, 168], deep: [16, 70, 94], mark: [206, 246, 238], tail: [130, 196, 206] },
    ],
    prep(e) {
      // wingtips dip out of view at the bottom of each stroke and trail behind it
      e.span = 12.5 * (0.8 + 0.2 * Math.cos(e.phase));
      e.curl = Math.sin(e.phase);
      e.shade = 0.82 + 0.18 * Math.cos(e.phase);
      e.speedMod = 0.8 + 0.35 * (0.5 + 0.5 * Math.sin(e.phase - 1));
    },
    wobble(e, t) {
      return 0.22 * Math.sin(t * 0.31 + e.seed * 3) + 0.12 * Math.sin(t * 0.73 + e.seed);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      // cephalic fins curl forward either side of the mouth
      if (ell(u, av, 6.4, 1.7, 1.3, 0.55) < 1) return hit(P.deep, 1, 0, 1.15);
      const s = av / e.span;
      if (s < 1) {
        const lag = 1.3 * s * s * e.curl;
        const uf = 5.6 - 6.2 * Math.pow(s, 1.4) - lag;
        const ub = -6 + 7.2 * s - 1.8 * s * s * s - lag;
        if (u < uf && u > ub) {
          if (ell(u, av, 4.0, 2.1, 0.45, 0.45) < 1) return hit([14, 18, 30]);
          if (av < 1.1 && u > 4.6) return hit(P.deep);
          // pale chevrons on the shoulders, just behind the leading edge
          if (s > 0.1 && s < 0.5 && uf - u < 1.7 && u > -1 && vnoise(u * 0.8, av * 0.8, e.seed) > 0.3) return hit(P.mark, 1, 0.2, e.shade);
          if (Math.min(uf - u, u - ub) < 0.55) return hit(P.deep, 1, 0, 0.85 * e.shade);
          const c = mix(P.top, P.deep, clamp(s * 1.2 - 0.15, 0, 1));
          return hit(c, 1, s < 0.3 ? 0.25 : 0.1, e.shade * (s < 0.18 ? 1.1 : 1));
        }
      }
      if (ell(u, av, -6, 1.3, 1.0, 0.6) < 1) return hit(P.deep);
      // a long whip of a tail, wispy toward the tip
      if (u < -5 && u > -17) {
        const t = (-5 - u) / 12;
        const tv = v - 0.7 * Math.sin(e.phase * 0.8 + u * 0.3) * t * t;
        if (Math.abs(tv) < 0.5 - 0.15 * t) return t < 0.3 ? hit(P.deep, 1, 0, 0.9) : glyph("~-", P.tail, 0.85 - 0.45 * t);
      }
      return false;
    },
  },
  {
    id: "redpandas",
    label: "Red panda",
    swatch: [222, 104, 48],
    scale: 1.25,
    radius: 15,
    count: 7,
    speed: 3,
    turn: 1.6,
    agility: 4,
    accel: 4,
    bend: 0.012,
    pivot: -2,
    phaseRate: 6.5,
    mode: "wander",
    curious: true,
    rippleChars: "·:",
    retarget: [2.5, 6.5],
    direction: 90,
    spread: 0.9,
    trail: { chars: "·:.", color: [214, 160, 120], life: 1.7, at: [[-4, -2.4], [-4, 2.4]] },
    variants: [
      { fur: [214, 94, 42], dark: [104, 52, 42], cream: [250, 230, 204], ring: [244, 172, 104] },
      { fur: [190, 74, 38], dark: [92, 46, 40], cream: [244, 222, 198], ring: [226, 148, 88] },
      { fur: [232, 126, 58], dark: [120, 62, 44], cream: [255, 238, 214], ring: [255, 198, 128] },
    ],
    prep(e, sway, t) {
      // it ambles, then stops to look about, its tail still swishing
      const w = clamp((Math.sin(t * 0.6 + e.seed * 9) + 0.55) / 1.1, 0, 1);
      e.walk = e.scared > 0 ? 1 : w * w * (3 - 2 * w);
      e.speedMod = 1.3 * e.walk;
      e.phaseMod = e.walk;
      e.look = (1 - e.walk) * 1.1 * Math.sin(t * 1.1 + e.seed * 3);
      e.swish = (0.5 + sway) * 1.7 * Math.sin(t * 2 + e.seed);
    },
    sample(u, v, e) {
      const P = e.pal;
      // the head turns from side to side while it stands
      const hv = v - e.look * clamp((u - 3) / 5, 0, 1);
      const ah = Math.abs(hv);
      if (ell(u, ah, 9.7, 0, 0.8, 0.8) < 1) return hit([26, 20, 22]);
      if (ell(u, hv, 8.6, 0, 1.4, 1.6) < 1) return hit(P.cream);
      if (ell(u, hv, 6.0, 0, 3.1, 4.0) < 1) {
        if (ell(u, ah, 7.2, 1.7, 0.7, 0.6) < 1) return hit([22, 18, 22]);
        if (ell(u, ah, 6.6, 3.1, 1.3, 0.9) < 1) return hit(P.cream);
        return hit(P.fur, 1, 0.12, ah < 0.6 ? 1.12 : 1);
      }
      // ears rimmed in cream
      const ear = ell(u, ah, 3.9, 3.7, 1.5, 1.4);
      if (ear < 1) return hit(ear < 0.16 ? P.dark : P.cream);

      const av = Math.abs(v);
      if (ell(u, v, -0.6, 0, 4.8, 2.7) < 1) {
        if (av > 2.1) return hit(mix(P.fur, P.dark, 0.5));
        return hit(P.fur, 1, 0.15, av < 0.7 ? 1.12 : vnoise(u * 0.8, v * 0.8, e.seed) > 0.68 ? 0.86 : 1);
      }
      // dark legs, stepping in diagonal pairs
      const side = v > 0 ? 0 : Math.PI;
      const s1 = 1.3 * e.walk * Math.sin(e.phase + side);
      if (segDist(u, av, 1.0, 2.0, 1.3 + s1, 3.6) < 0.95) return hit(P.dark, 1, 0, 1.15);
      if (segDist(u, av, -3.0, 2.2, -3.2 - s1, 3.7) < 0.95) return hit(P.dark, 1, 0, 1.15);

      // a long bushy tail in rings
      if (u < -4.4 && u > -14.6) {
        const s = (-4.4 - u) / 10.2;
        const tw = v - e.swish * s * s;
        const hw = 1.0 + 1.0 * Math.sin(Math.PI * Math.pow(s, 0.8) * 0.92);
        if (Math.abs(tw) < hw * (s > 0.9 ? 1 - (s - 0.9) * 6 : 1)) {
          if (s > 0.88) return hit(P.dark);
          return hit((s * 5) % 1 < 0.5 ? mix(P.fur, P.dark, 0.45) : P.ring, 1, 0.1);
        }
      }
      return false;
    },
  },
  {
    id: "fireflies",
    label: "Firefly",
    swatch: [214, 240, 110],
    scale: 1.3,
    radius: 9,
    count: 26,
    speed: 1.8,
    turn: 1.8,
    agility: 3,
    accel: 3,
    phaseRate: 1.5,
    mode: "wander",
    curious: true,
    pose: Math.PI / 2, // portrait phase: lantern fully lit
    rippleChars: "*·",
    retarget: [1.2, 3.5],
    direction: 0,
    spread: 1,
    trail: { chars: "·.", color: [200, 230, 130], life: 1.2, at: [[-2, 0]] },
    variants: [
      { glow: [214, 255, 120], body: [46, 38, 30], head: [150, 74, 52] },
      { glow: [255, 204, 96], body: [50, 36, 28], head: [160, 70, 50] },
      { glow: [150, 232, 255], body: [34, 40, 48], head: [130, 96, 88] },
    ],
    prep(e, sway, t) {
      // each keeps its own slow rhythm of short flashes; a tap makes them all flare at once
      const b = Math.max(0, Math.sin(e.phase));
      e.glow = Math.max(0.1 + 0.9 * b * b * b, Math.min(1, e.scared * 1.4));
      e.lamp = mix(e.pal.body, e.pal.glow, 0.2 + 0.8 * e.glow);
      // a slow hovering bob
      e.ox = 0.5 * Math.sin(t * 0.9 + e.seed);
      e.oy = 0.8 * Math.sin(t * 1.3 + e.seed * 2);
    },
    sample(u, v, e) {
      const P = e.pal;
      const g = e.glow;
      if (ell(u, v, 1.5, 0, 0.6, 0.55) < 1) return hit(P.head);
      if (ell(u, v, -1.8, 0, 0.95, 0.65) < 1) return hit(e.lamp, 1, 0.4 * g, 1 + 0.3 * g);
      if (ell(u, v, 0, 0, 1.4, 0.8) < 1) return hit(P.body);
      // a soft halo around the lantern, with a few sparks at its edge
      const r = Math.hypot(u + 1.8, v);
      const hr = 1.5 + 4.5 * g;
      if (r < hr) return hit(P.glow, sq(1 - r / hr) * g * 0.85);
      const av = Math.abs(v);
      if (av > 0.8 && av < 2.3 && u > -1 && u < 1.1) return hit([190, 200, 220], 0.12);
      if (g > 0.35 && r < hr + 1.5 && vnoise(u * 1.8 + e.phase * 3, v * 1.8, e.seed) > 0.64) return glyph("·.'", P.glow, (g - 0.3) * 0.8);
      return false;
    },
  },
];

const ANIMAL_BY_ID = Object.fromEntries(ANIMALS.map((a) => [a.id, a]));

/* =========================================================================
   Settings
   ========================================================================= */

// the storage keys keep the name from before Satwa: a new one would lose everyone's settings
const STORAGE_KEY = "asciiNewtab.v1";

function defaultTune() {
  return Object.fromEntries(ANIMALS.map((a) => [a.id, { direction: a.direction, spread: a.spread }]));
}

const DEFAULTS = {
  animal: "butterflies",
  name: "",
  clock24: false,
  engine: "default", // where a search goes: the browser's own engine, or one of ENGINES
  suggest: true, // complete what's typed in the search bar with the search engine's suggestions
  suggestFrom: "google", // whose suggestions, while searching with the browser's own engine
  commands: true, // ">" in the search bar lists things to do
  timer: true, // "25m" in the search bar starts a countdown
  history: true, // past searches and visited pages from the browser history under the search bar
  focusSearch: true, // a new tab puts the cursor in the search bar, not the address bar (see focus.js)
  tabs: true, // open tabs under the search bar, to switch to
  bookmarks: true,
  closedTabs: true, // recently closed tabs under the search bar before anything is typed, to reopen
  calc: true, // sums and unit conversions answered under the search bar (answers.js)
  pasteGo: true, // before anything is typed, the link you copied, to open
  tabTitle: "", // empty keeps "New Tab"
  tabIcon: "default", // default | animal | emoji | image
  tabEmoji: "🦋",
  tabEmojiBg: true,
  tabEmojiColor: "#141a26",
  shortcuts: true,
  layout: "classic", // how the page is arranged: one of LAYOUTS
  density: 1,
  speed: 1,
  size: 1,
  depth: 0.6,
  sway: 0.5,
  cell: 9,
  trails: true,
  bokeh: true,
  sky: true, // the background takes the colours of the time of day
  seasonal: true, // snow in December, fireworks at New Year
  weather: false, // the weather in weatherCity, next to the clock and in the scene (Open-Meteo)
  weatherCity: "",
  weatherUnit: "c", // c | f
  // glass: the search bar, tiles, buttons and panels
  glassRim: 0.7, // the bright edge
  glassFrost: 12, // px of blur
  glassTint: 0.3,
  glassVersion: 2, // raised when the glass look changes, so older saves move to the new defaults
  random: false,
  watchTyping: true, // the animals come over to the search bar while you type
  startle: true, // and scatter when a keyword lands or a timer ends
  sleep: true, // and doze off late at night
  reach: 220,
  scare: 1,
  tune: defaultTune(),
  // shortcut tiles: placement
  scPos: "below", // below | above | top | bottom | left | right | top-left | top-right | bottom-left | bottom-right
  scX: 0,
  scY: 0,
  scCols: 8,
  scGap: 16,
  // shortcut tiles: look
  scShape: "squircle",
  scSize: 48,
  scIcon: 0.5, // icon size as a share of the tile
  scBg: "#10131b",
  scBgAlpha: 0.3,
  scBlur: 10,
  scShadow: 0.5,
  scBorder: 0,
  scBorderAlpha: 0.09,
  scBorderColor: "#ffffff",
  scOpacity: 1,
  scGray: false,
  scHover: 1.08, // how much a tile grows under the pointer; 1 is not at all
  scAddTile: true,
  topSites: true, // with no shortcuts yet, your most visited sites are offered as tiles
  workspaces: [], // sites that open together: [{ id, name, urls }], from ">" and Settings > Shortcuts
  // shortcut tiles: label
  scLabel: "below", // below | right | hidden
  scFont: "sans", // sans | mono
  scLabelSize: 11.5,
  scLabelWidth: 76,
  scLabelColor: "#e6eaf2",
  scLabelBg: false,
  links: [], // the shortcuts: [{ id, title, url, icon: "auto" | "text" | "image", glyph, color }], added by the user
  // typed in the search bar and followed by Tab, a keyword turns into its site's address, or, with
  // %s in the address, into a search of that site
  keywords: [
    { id: "yt", key: "yt", url: "https://www.youtube.com/results?search_query=%s" },
    { id: "gh", key: "gh", url: "https://github.com/search?q=%s" },
  ],
  keywordsVersion: 2, // raised when the default keywords change, so older saves move to the new ones
  savedAt: 0,
};

const MAX_LINKS = 24;
const MAX_WORKSPACES = 12;
const MAX_WORKSPACE_SITES = 20;
const MAX_KEYWORDS = 30;
const MAX_KEY_LENGTH = 16;

// a keyword as it's matched: lower case, no spaces
function normKey(text) {
  return String(text).toLowerCase().replace(/\s+/g, "").slice(0, MAX_KEY_LENGTH);
}

let settings = structuredClone(DEFAULTS);

const hasChromeStorage = typeof chrome !== "undefined" && chrome.storage && chrome.storage.sync;

const newId = () => Math.random().toString(36).slice(2, 10);

// saved settings over the defaults, so settings added in later versions get their default
// the glass defaults of earlier versions (frosted tiles, then liquid glass): settings still on these
// move to the new defaults
const OLD_GLASS = [
  { scBgAlpha: 0.55, scBlur: 10, scShadow: 0.6, scBorder: 1 },
  { scBgAlpha: 0.16, scBlur: 1, scShadow: 0.45, glassFrost: 1, glassTint: 0.14 },
];

function mergeSettings(saved) {
  const next = { ...structuredClone(DEFAULTS), ...saved, tune: { ...defaultTune(), ...(saved.tune || {}) } };
  if ((saved.glassVersion || 0) < DEFAULTS.glassVersion) {
    for (const old of OLD_GLASS) for (const k in old) if (next[k] === old[k]) next[k] = DEFAULTS[k];
    next.glassVersion = DEFAULTS.glassVersion;
  }
  delete next.glassRefract; // the liquid glass's settings, gone with it
  delete next.glassFringe;
  delete next.notes; // notes, gone too
  if (!ANIMAL_BY_ID[next.animal]) next.animal = DEFAULTS.animal;
  if (next.engine !== "default" && !ENGINES[next.engine]) next.engine = DEFAULTS.engine;
  if (!ENGINES[next.suggestFrom]) next.suggestFrom = DEFAULTS.suggestFrom;
  if (!LAYOUTS.some((L) => L.value === next.layout)) next.layout = DEFAULTS.layout;
  // http(s) only: a file to import could hold anything (see the backup in Settings > General)
  const web = (url) => typeof url === "string" && /^https?:\/\//i.test(url);
  const links = Array.isArray(next.links) ? next.links : [];
  next.links = links
    .filter((l) => l && web(l.url))
    .map((l) => ({ id: l.id || newId(), title: l.title || "", url: l.url, icon: l.icon || "auto", glyph: l.glyph || "", color: l.color || "" }));
  const keys = new Set();
  next.keywords = (Array.isArray(next.keywords) ? next.keywords : [])
    .filter((w) => w && web(w.url) && typeof w.key === "string")
    .map((w) => ({ id: w.id || newId(), key: normKey(w.key), url: w.url }))
    .filter((w) => w.key && !keys.has(w.key) && keys.add(w.key));
  next.workspaces = (Array.isArray(next.workspaces) ? next.workspaces : [])
    .filter((w) => w && typeof w.name === "string" && Array.isArray(w.urls))
    .slice(0, MAX_WORKSPACES)
    .map((w) => ({ id: w.id || newId(), name: w.name.slice(0, 40), urls: w.urls.filter(web).slice(0, MAX_WORKSPACE_SITES) }));
  if (typeof next.weatherCity !== "string") next.weatherCity = "";
  if (next.weatherUnit !== "f") next.weatherUnit = "c";
  // the first default keywords only opened their site; untouched, they now search it too
  if ((saved.keywordsVersion || 0) < 2) {
    const upgrade = { yt: ["https://www.youtube.com/", DEFAULTS.keywords[0].url], gh: ["https://github.com/", DEFAULTS.keywords[1].url] };
    for (const w of next.keywords) if (upgrade[w.id] && w.url === upgrade[w.id][0]) w.url = upgrade[w.id][1];
  }
  next.keywordsVersion = DEFAULTS.keywordsVersion;
  return next;
}

async function loadSettings() {
  let saved = null;
  try {
    if (hasChromeStorage) {
      const [synced, local] = await Promise.all([chrome.storage.sync.get(STORAGE_KEY), chrome.storage.local.get(STORAGE_KEY)]);
      const a = synced[STORAGE_KEY];
      const b = local[STORAGE_KEY];
      // the local copy is newer when sync refused a write (its size and rate limits)
      saved = a && b ? ((b.savedAt || 0) > (a.savedAt || 0) ? b : a) : a || b || null;
    } else {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    }
  } catch {
    saved = null;
  }
  if (saved && typeof saved === "object") {
    settings = mergeSettings(saved);
    // links from older versions have no id yet: store the new ones so every tab agrees on them
    if (Array.isArray(saved.links) && saved.links.some((l) => l && !l.id)) saveSettings();
  }
}

// focus.js reads this before the page loads, when chrome.storage can't be read yet
const FOCUS_KEY = "asciiNewtab.focusSearch";
const LAYOUT_KEY = "asciiNewtab.layout";
function mirrorFocusSetting() {
  try {
    localStorage.setItem(FOCUS_KEY, settings.focusSearch ? "1" : "0");
    localStorage.setItem(LAYOUT_KEY, settings.layout);
  } catch {
    /* focus.js then keeps its defaults */
  }
}

let saveTimer = 0;
function saveSettings() {
  mirrorFocusSetting();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    settings.savedAt = Date.now();
    try {
      if (hasChromeStorage) {
        chrome.storage.local.set({ [STORAGE_KEY]: settings });
        chrome.storage.sync.set({ [STORAGE_KEY]: settings }).catch(() => {});
      } else localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      /* storage is best effort */
    }
  }, 300);
}

/* ---------- uploaded images (tab icon, shortcut icons) ---------- */

// kept in chrome.storage.local next to the synced settings: images are too big for sync
const MEDIA_KEY = "asciiNewtab.media";
let media = {}; // { tab: dataUrl, "link:<id>": dataUrl }

async function loadMedia() {
  try {
    if (hasChromeStorage) media = (await chrome.storage.local.get(MEDIA_KEY))[MEDIA_KEY] || {};
    else media = JSON.parse(localStorage.getItem(MEDIA_KEY) || "{}") || {};
  } catch {
    media = {};
  }
}

function saveMedia() {
  try {
    if (hasChromeStorage) chrome.storage.local.set({ [MEDIA_KEY]: media });
    else localStorage.setItem(MEDIA_KEY, JSON.stringify(media));
  } catch {
    /* storage is best effort */
  }
}

// a picked image file as a small square PNG, cropped to its centre
function readImage(file, size = 96) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || size;
      const h = img.naturalHeight || size;
      const s = Math.min(w, h);
      const c = document.createElement("canvas");
      c.width = c.height = size;
      c.getContext("2d").drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/png"));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("not an image"));
    };
    img.src = url;
  });
}

function pickImage(onPicked) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.addEventListener("change", async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    try {
      onPicked(await readImage(file));
    } catch {
      /* not an image: nothing changes */
    }
  });
  input.click();
}

/* =========================================================================
   Renderer
   ========================================================================= */

const world = document.getElementById("world");
const bokehCanvas = document.getElementById("bokeh");
const ctx = world.getContext("2d", { alpha: false });
const bctx = bokehCanvas.getContext("2d");

const BG = [13, 16, 22];
const BG_PACKED = (255 << 24) | (BG[2] << 16) | (BG[1] << 8) | BG[0];
const GRID_LINE = "rgba(5, 6, 9, 0.94)";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const R = {
  dpr: 1,
  W: 0,
  H: 0,
  cell: 9,
  cols: 0,
  rows: 0,
  line: 1,
  lo: document.createElement("canvas"),
  loCtx: null,
  img: null,
  buf: null,
  blo: document.createElement("canvas"),
  bloCtx: null,
  bimg: null,
  bbuf: null,
  overlay: document.createElement("canvas"),
  occ: null,
  tLife: null,
  tChar: null,
  tCol: null,
  font: "",
};
R.loCtx = R.lo.getContext("2d");
R.bloCtx = R.blo.getContext("2d");

function resize() {
  R.dpr = window.devicePixelRatio || 1;
  R.W = Math.round(window.innerWidth * R.dpr);
  R.H = Math.round(window.innerHeight * R.dpr);
  R.cell = Math.max(4, Math.round(settings.cell * R.dpr));
  R.line = Math.max(1, Math.round(R.dpr));
  R.cols = Math.ceil(R.W / R.cell) + 1;
  R.rows = Math.ceil(R.H / R.cell) + 1;

  for (const c of [world, bokehCanvas]) {
    c.width = R.W;
    c.height = R.H;
  }

  R.lo.width = R.blo.width = R.cols;
  R.lo.height = R.blo.height = R.rows;
  R.img = R.loCtx.createImageData(R.cols, R.rows);
  R.buf = new Uint32Array(R.img.data.buffer);
  R.bimg = R.bloCtx.createImageData(R.cols, R.rows);
  R.bbuf = new Uint32Array(R.bimg.data.buffer);

  const n = R.cols * R.rows;
  R.occ = new Int16Array(n);
  R.tLife = new Float32Array(n);
  R.tChar = new Uint8Array(n);
  R.tCol = new Uint8Array(n * 3);

  R.font = `600 ${Math.round(R.cell * 1.02)}px "Geist Mono", ui-monospace, monospace`;
  drawOverlay();
  paintSky();
  placePixelClock();
  findShelter();
}

function drawOverlay() {
  const o = R.overlay;
  o.width = R.W;
  o.height = R.H;
  const g = o.getContext("2d");
  g.clearRect(0, 0, R.W, R.H);
  g.fillStyle = GRID_LINE;
  for (let i = 0; i <= R.cols; i++) g.fillRect(i * R.cell, 0, R.line, R.H);
  for (let j = 0; j <= R.rows; j++) g.fillRect(0, j * R.cell, R.W, R.line);
  const rg = g.createRadialGradient(R.W / 2, R.H * 0.45, Math.min(R.W, R.H) * 0.2, R.W / 2, R.H * 0.5, Math.hypot(R.W, R.H) * 0.62);
  rg.addColorStop(0, "rgba(0,0,0,0)");
  rg.addColorStop(1, "rgba(0,0,0,0.55)");
  g.fillStyle = rg;
  g.fillRect(0, 0, R.W, R.H);
}

/* ---------- entities ---------- */

let entities = [];
let bokehs = [];
let seedCounter = 1;
let simTime = 0;
let current = DEFAULTS.animal; // the animal shown in this tab (can differ from the saved pick in random mode)
const pointer = { x: -1e9, y: -1e9, active: false };
const foods = []; // koi pellets: { x, y, vx, vy, age, life, tint }
const ripples = []; // tap feedback: { x, y, age, dur, maxR, chars, color }

// Moods (Settings > Animals): the search bar they come to watch while you type, and how sleepy
// they are. Places are in canvas pixels, times in simTime.
const attention = { until: -1, x0: 0, y0: 0, x1: 0, y1: 0 };
let drowse = 0; // 0 awake … 1 asleep, eased towards the hour's sleepiness
let wakeUntil = -1; // a tap or typing keeps them up until then
const zs = []; // the z's that rise from sleeping animals: { x, y, age, life, color, sway }
let nextZ = 0;
const sleepiness = { at: 0, value: 0 }; // read off the clock every half minute

// how asleep they are at this hour: nodding off from 22:00, fast asleep 23:00–5:30, up by 7:00
function sleepTarget(date = new Date()) {
  const h = date.getHours() + date.getMinutes() / 60;
  if (h >= 23 || h < 5.5) return 1;
  if (h >= 22) return h - 22;
  if (h < 7) return 1 - (h - 5.5) / 1.5;
  return 0;
}

function wakeAnimals(seconds = 40) {
  wakeUntil = simTime + seconds;
}

// a page rectangle (getBoundingClientRect) in canvas pixels
function canvasRect(rect) {
  return { x0: rect.left * R.dpr, y0: rect.top * R.dpr, x1: rect.right * R.dpr, y1: rect.bottom * R.dpr };
}

// while you type, the animals near the search bar come over to watch
function watchBar(rect) {
  wakeAnimals();
  if (!settings.watchTyping) return;
  Object.assign(attention, canvasRect(rect), { until: simTime + 1.8 });
}

// something landed on the search bar or the timer: the animals near it scatter, and the ground
// ripples out from `at` (page px) in `color` ([r, g, b])
function startleAround(rect, at, color) {
  wakeAnimals();
  if (!settings.startle) return;
  const A = ANIMAL_BY_ID[current];
  const { x0, y0, x1, y1 } = canvasRect(rect);
  const reach = tapReach() * 1.6;
  for (const e of entities) {
    if (e.leaving) continue;
    // away from the nearest point of the rectangle; from its middle when it's right over it
    let dx = e.x - clamp(e.x, x0, x1);
    let dy = e.y - clamp(e.y, y0, y1);
    let d = Math.hypot(dx, dy);
    const lim = reach + A.radius * scaleFor(e) * R.cell;
    if (d > lim) continue;
    const s = 0.5 + 0.5 * (1 - d / lim);
    if (!d) {
      dx = e.x - (x0 + x1) / 2;
      dy = (e.y - (y0 + y1) / 2) * 4; // mostly up or down, out from under a wide bar
      d = Math.hypot(dx, dy) || 1;
    }
    e.scared = Math.max(e.scared, s);
    e.scareX = dx / d;
    e.scareY = dy / d;
    if (A.onScare) A.onScare(e);
  }
  if (!at) return;
  const x = at.x * R.dpr;
  const y = at.y * R.dpr;
  addRipple(x, y, { dur: 1, maxR: 9, chars: "·", color });
  addRipple(x, y, { dur: 1.4, maxR: 17, chars: "·:", color: mix(color, WHITE, 0.4), delay: 0.12 });
}

function scaleFor(e) {
  const far = 1 - settings.depth * 0.62;
  return settings.size * (e.A.scale || 1) * lerp(far, 1.12, e.z) * (e.bokeh ? 1.7 : 1) * (1 + e.pop);
}

function makeEntity(A, opts = {}) {
  const tune = settings.tune[A.id];
  const dirRad = ((tune.direction - 90) * Math.PI) / 180;
  const e = {
    A,
    x: opts.x ?? rand(0, R.W),
    y: opts.y ?? rand(0, R.H),
    z: opts.z ?? Math.pow(Math.random(), 0.85),
    seed: (seedCounter++ * 2654435761) >>> 16,
    pal: pick(A.variants),
    phase: rand(0, TAU),
    rateMul: rand(0.85, 1.15),
    speedMul: rand(0.75, 1.25),
    baseOff: rand(-1, 1),
    heading: 0,
    target: 0,
    retargetAt: 0,
    fade: opts.fade ?? 0,
    leaving: false,
    bokeh: !!opts.bokeh,
    speedMod: 1,
    phaseMod: 1,
    turnMod: 1,
    spd: 1, // eased speed factor that follows speedMod * boost
    turnRate: 0, // eased angular velocity, rad/s
    bend: 0,
    ox: 0, // drawing offset in sprite units (bobbing, hovering)
    oy: 0,
    pop: 0, // extra scale, e.g. a frog mid-leap
    lastTrail: -1,
    trailFlip: 0,
    scared: 0,
    scareX: 0,
    scareY: 0,
  };
  e.heading = e.target = dirRad + (A.mode === "flow" ? e.baseOff * Math.PI * tune.spread * 0.35 : rand(-1, 1) * Math.PI * tune.spread);
  return e;
}

function desiredCount(A) {
  const area = (window.innerWidth * window.innerHeight) / (1440 * 900);
  return Math.max(1, Math.round(A.count * settings.density * clamp(area, 0.35, 2.2)));
}

function syncPopulation(initial = false) {
  const A = ANIMAL_BY_ID[current];
  const live = entities.filter((e) => !e.leaving && e.A === A);
  const want = desiredCount(A);
  if (live.length < want) {
    for (let i = live.length; i < want; i++) entities.push(makeEntity(A, { fade: initial ? 1 : 0 }));
  } else if (live.length > want) {
    live.slice(want).forEach((e) => (e.leaving = true));
  }
  const bWant = settings.bokeh && !reducedMotion.matches ? 2 : 0;
  bokehs = bokehs.filter((b) => b.A === A || b.fade > 0);
  bokehs.forEach((b) => {
    if (b.A !== A) b.leaving = true;
  });
  const liveB = bokehs.filter((b) => !b.leaving);
  for (let i = liveB.length; i < bWant; i++) bokehs.push(makeEntity(A, { bokeh: true, z: 1, fade: initial ? 1 : 0 }));
  liveB.slice(bWant).forEach((b) => (b.leaving = true));
}

function showAnimal(id) {
  if (!ANIMAL_BY_ID[id] || id === current) return false;
  current = id;
  entities.forEach((e) => (e.leaving = true));
  bokehs.forEach((b) => (b.leaving = true));
  foods.length = 0;
  syncPopulation();
  if (settings.tabIcon === "animal") updateTab();
  return true;
}

function switchAnimal(id) {
  if (!showAnimal(id)) return;
  settings.animal = id;
  rememberShown(id);
  saveSettings();
}

/* ---------- the sky: time of day, seasons and weather ---------- */

// The background through the day (Settings > Look > Sky): a base colour, and a glow along the bottom
// at dawn and dusk ([r, g, b, strength]). The hours between are blended.
const SKY = [
  { h: 0, base: [8, 10, 19], glow: [40, 60, 140, 0.14] },
  { h: 5, base: [9, 11, 20], glow: [60, 70, 150, 0.14] },
  { h: 6.2, base: [19, 14, 27], glow: [255, 120, 140, 0.3] },
  { h: 7.5, base: [15, 16, 25], glow: [255, 180, 110, 0.22] },
  { h: 10, base: [13, 17, 24], glow: [120, 170, 255, 0.1] },
  { h: 16, base: [13, 16, 22], glow: [140, 170, 255, 0.1] },
  { h: 18, base: [21, 14, 18], glow: [255, 120, 70, 0.32] },
  { h: 19.5, base: [14, 12, 24], glow: [150, 90, 200, 0.22] },
  { h: 21, base: [9, 11, 20], glow: [40, 60, 140, 0.14] },
  { h: 24, base: [8, 10, 19], glow: [40, 60, 140, 0.14] },
];
const packRgb = (c) => (255 << 24) | ((c[2] | 0) << 16) | ((c[1] | 0) << 8) | (c[0] | 0);
let skyRows = []; // one packed colour per row of cells
let skyKey = "";

function skyAt(date) {
  const h = date.getHours() + date.getMinutes() / 60;
  let i = 0;
  while (i < SKY.length - 2 && SKY[i + 1].h <= h) i++;
  const a = SKY[i];
  const b = SKY[i + 1];
  const t = clamp((h - a.h) / (b.h - a.h), 0, 1);
  return { base: mix(a.base, b.base, t), glow: [...mix(a.glow, b.glow, t), lerp(a.glow[3], b.glow[3], t)] };
}

// the rows of the sky as they are now; cloud, rain and fog grey it over
function paintSky(force = false) {
  let base = BG;
  let glow = null;
  if (settings.sky) ({ base, glow } = skyAt(new Date()));
  const grey = settings.weather && weatherNow ? WEATHER_GREY[weatherNow.look] || 0 : 0;
  if (grey) {
    base = mix(base, [15, 17, 21], grey);
    if (glow) glow = [...mix(glow, [150, 160, 175], grey), glow[3] * (1 - grey * 0.6)];
  }
  const key = `${R.rows}:${base.map(Math.round)}:${glow ? glow.map((v) => v.toFixed(3)) : ""}`;
  if (key === skyKey && !force) return;
  skyKey = key;
  skyRows = new Array(R.rows);
  for (let j = 0; j < R.rows; j++) {
    // the glow rises from the bottom to about the middle, easing in
    const up = clamp((j / Math.max(1, R.rows - 1) - 0.45) / 0.55, 0, 1);
    skyRows[j] = packRgb(glow ? mix(base, glow, glow[3] * up * up) : base);
  }
  document.documentElement.style.setProperty("--bg", `rgb(${base.map(Math.round).join(" ")})`);
}

/* ---------- weather and seasons in the scene ---------- */

// Settings > General > Weather: the weather now in a city you name, from Open-Meteo (no key, no
// location access). WMO weather codes: [what to call it, how the scene shows it].
const WMO = {
  0: ["Clear", "clear"],
  1: ["Mostly clear", "clear"],
  2: ["Partly cloudy", "cloud"],
  3: ["Overcast", "cloud"],
  45: ["Fog", "fog"],
  48: ["Fog", "fog"],
  51: ["Light drizzle", "drizzle"],
  53: ["Drizzle", "drizzle"],
  55: ["Heavy drizzle", "rain"],
  56: ["Freezing drizzle", "drizzle"],
  57: ["Freezing drizzle", "rain"],
  61: ["Light rain", "drizzle"],
  63: ["Rain", "rain"],
  65: ["Heavy rain", "rain"],
  66: ["Freezing rain", "rain"],
  67: ["Freezing rain", "rain"],
  71: ["Light snow", "snow"],
  73: ["Snow", "snow"],
  75: ["Heavy snow", "snow"],
  77: ["Snow grains", "snow"],
  80: ["Showers", "rain"],
  81: ["Showers", "rain"],
  82: ["Heavy showers", "rain"],
  85: ["Snow showers", "snow"],
  86: ["Snow showers", "snow"],
  95: ["Thunderstorm", "storm"],
  96: ["Thunderstorm with hail", "storm"],
  99: ["Thunderstorm with hail", "storm"],
};
const WEATHER_GREY = { cloud: 0.3, fog: 0.5, drizzle: 0.4, rain: 0.55, snow: 0.35, storm: 0.7 };
const RAIN_AMOUNT = { drizzle: 0.45, rain: 0.85, storm: 1 };
const WEATHER_KEY = "asciiNewtab.weather"; // the last answer, in chrome.storage.local
const WEATHER_TTL = 30 * 60e3; // asked again after half an hour
let weatherNow = null; // { temp, label, look, place, at }
let weatherStatus = ""; // what went wrong, for Settings
let weatherGen = 0;

// what the scene shows: how much snow and rain (0..1), a storm, fireworks
const scene = { snow: 0, rain: 0, storm: false, fireworks: false };
const overrides = { snow: null, rain: null }; // switched on or off with ">" in this tab
let showUntil = -1; // a fireworks show asked for with ">" lasts until then (simTime)
let shelter = null; // where they keep out of the rain: under the search bar, in canvas px

/* ---------- the pixel clock ---------- */

// Digits of 5 by 7 dots, each dot a few cells of the scene, drawn over the animals (see the Pixel
// clock layout). The page leaves room for them in #pixelClock and keeps the time itself as text.
const PIXEL_DIGITS = {
  0: "01110 10001 10001 10001 10001 10001 01110",
  1: "00100 01100 00100 00100 00100 00100 01110",
  2: "01110 10001 00001 00110 01000 10000 11111",
  3: "01110 10001 00001 00110 00001 10001 01110",
  4: "00010 00110 01010 10010 11111 00010 00010",
  5: "11111 10000 11110 00001 00001 10001 01110",
  6: "01110 10000 10000 11110 10001 10001 01110",
  7: "11111 00001 00010 00100 00100 01000 01000",
  8: "01110 10001 10001 01110 10001 10001 01110",
  9: "01110 10001 10001 01111 00001 00001 01110",
  ":": "0 0 1 0 1 0 0",
};
const PIXEL_FLIP = 0.7; // seconds for the cells to change over to a new minute
let pixelClock = null; // { text, at: [i0, j0], dots, rows, now: Set, before: Set, t }, in cells

function placePixelClock() {
  const box = $("pixelClock");
  if (settings.layout !== "clock") {
    pixelClock = null;
    return;
  }
  const d = new Date();
  const h = settings.clock24 ? String(d.getHours()).padStart(2, "0") : String(d.getHours() % 12 || 12);
  const text = `${h}:${String(d.getMinutes()).padStart(2, "0")}`;
  const glyphRows = [...text].map((ch) => PIXEL_DIGITS[ch].split(" "));
  const wide = glyphRows.reduce((n, g) => n + g[0].length + 1, -1);
  const cell = R.cell / R.dpr;
  // about 16px a dot, less where the window is narrow
  let dot = Math.max(1, Math.round(16 / cell));
  while (dot > 1 && wide * dot * cell > window.innerWidth - 32) dot--;
  box.style.width = `${wide * dot * cell}px`;
  box.style.height = `${7 * dot * cell}px`;
  const r = canvasRect(box.getBoundingClientRect());
  const i0 = Math.round(r.x0 / R.cell);
  const j0 = Math.round(r.y0 / R.cell);
  const key = [text, i0, j0, dot, R.cols].join();
  if (pixelClock?.key === key) return;

  const now = new Set();
  let x = 0;
  for (const g of glyphRows) {
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < g[0].length; col++) {
        if (g[row][col] !== "1") continue;
        for (let b = 0; b < dot; b++) for (let a = 0; a < dot; a++) now.add((j0 + row * dot + b) * R.cols + i0 + (x + col) * dot + a);
      }
    }
    x += g[0].length + 1;
  }
  // the minute turns cell by cell; a clock that moved, with the window or the layout, only moves
  const turned = pixelClock && pixelClock.text !== text && pixelClock.cols === R.cols;
  const before = turned ? pixelClock.now : pixelClock ? now : new Set();
  pixelClock = { key, text, cols: R.cols, j0, rows: 7 * dot, now, before, t: reducedMotion.matches ? 1 : 0 };
}

function drawPixelClock(buf, dt) {
  const C = pixelClock;
  if (!C || C.cols !== R.cols) return;
  C.t = Math.min(1, C.t + dt / PIXEL_FLIP);
  const { cols, rows, occ } = R;
  const lit = new Set();
  const turn = (idx) => (((idx * 2654435761) >>> 0) % 997) / 997 < C.t; // each cell at its own moment
  for (const idx of C.now) if (C.before.has(idx) || C.t >= 1 || turn(idx)) lit.add(idx);
  if (C.t < 1) for (const idx of C.before) if (!C.now.has(idx) && !turn(idx)) lit.add(idx);

  // a dark edge around the digits keeps them clear of the animals behind
  for (const idx of lit) {
    const i = idx % cols;
    const j = (idx / cols) | 0;
    for (let b = -1; b <= 1; b++) {
      for (let a = -1; a <= 1; a++) {
        const n = (j + b) * cols + i + a;
        if (i + a < 0 || i + a >= cols || j + b < 0 || j + b >= rows || lit.has(n) || occ[n] === CLOCK_EDGE) continue;
        const c = buf[n];
        buf[n] = packRgb(mix([c & 255, (c >> 8) & 255, (c >> 16) & 255], BG, 0.72));
        occ[n] = CLOCK_EDGE; // no trails or letters over it either
      }
    }
  }
  const tint = ANIMAL_BY_ID[current].swatch;
  for (const idx of lit) {
    const i = idx % cols;
    const j = (idx / cols) | 0;
    if (i < 0 || j < 0 || j >= rows) continue;
    const down = (j - C.j0) / C.rows; // white at the top, into the animal's colour further down
    const grain = ((((idx * 7919) >>> 0) % 100) / 100) * 0.12;
    buf[idx] = packRgb(mix(WHITE, tint, clamp(down * 0.42 + grain, 0, 1)));
    occ[idx] = CLOCK_EDGE;
  }
}
const CLOCK_EDGE = 32000; // in R.occ, above any animal

function findShelter() {
  const bar = document.getElementById("composer");
  shelter = bar ? canvasRect(bar.getBoundingClientRect()) : null;
}

// snow from December to Epiphany, fireworks from New Year's Eve evening through New Year's Day
function seasonNow(date = new Date()) {
  const m = date.getMonth();
  const d = date.getDate();
  return {
    snow: m === 11 || (m === 0 && d <= 6),
    fireworks: (m === 11 && d === 31 && date.getHours() >= 20) || (m === 0 && d === 1),
  };
}

// called every half minute, and when the weather, a setting or an override changes
function updateScene() {
  const season = settings.seasonal ? seasonNow() : { snow: false, fireworks: false };
  const look = settings.weather && weatherNow ? weatherNow.look : null;
  let rain = RAIN_AMOUNT[look] || 0;
  let snow = look === "snow" ? 1 : !rain && season.snow ? 0.5 : 0;
  if (overrides.rain !== null) rain = overrides.rain ? 0.9 : 0;
  if (overrides.snow !== null) snow = overrides.snow ? 0.8 : 0;
  scene.rain = rain;
  scene.snow = snow;
  scene.storm = look === "storm" && rain > 0;
  scene.fireworks = season.fireworks;
  paintSky();
}

const flakes = []; // snow: { x, y, z, vy, sway, ch, last }
const drops = []; // rain: { x, y, z, vy, last }
const rockets = []; // { x, y, vy, top, color }
const sparks = []; // { x, y, vx, vy, age, life, color, ch }
const FIREWORK_COLORS = [
  [255, 96, 96],
  [255, 200, 90],
  [120, 200, 255],
  [190, 130, 255],
  [120, 255, 180],
  [255, 150, 220],
];
let flash = 0; // lightning, fading from 1
let nextBolt = 6;
let nextRocket = 0;

// keep `list` at `want` items: new ones start above the top edge (or anywhere, the first time);
// extra ones finish their fall and go
function keepCount(list, want, make) {
  const live = list.filter((p) => !p.last).length;
  for (let i = live; i < want; i++) list.push(make(list.length === 0 || live === 0));
  let extra = live - want;
  for (const p of list) if (extra > 0 && !p.last) (p.last = true), extra--;
}

function launchRocket() {
  rockets.push({
    x: rand(0.12, 0.88) * R.W,
    y: R.H + R.cell,
    vy: -rand(720, 920) * R.dpr,
    top: rand(0.1, 0.42) * R.H,
    color: pick(FIREWORK_COLORS),
  });
}

// a ring of sparks, and a smaller one inside it in a second colour
function burst(r) {
  const n = 64 + ((Math.random() * 30) | 0);
  const speed = rand(230, 330) * R.dpr;
  const inner = pick(FIREWORK_COLORS);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rand(-0.06, 0.06);
    const core = i % 3 === 0;
    const v = speed * (core ? rand(0.3, 0.5) : rand(0.75, 1));
    const color = mix(core ? inner : r.color, WHITE, rand(0, 0.3));
    sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: rand(1.3, 2.2), color, ch: pick("*+*o") });
  }
  if (sparks.length > 1200) sparks.splice(0, sparks.length - 1200);
  addRipple(r.x, r.y, { dur: 0.5, maxR: 4, chars: "·", color: mix(r.color, WHITE, 0.6) });
  const at = { left: r.x / R.dpr, right: r.x / R.dpr, top: r.y / R.dpr, bottom: r.y / R.dpr };
  startleAround(at, null);
}

function stepWeather(dt) {
  const still = reducedMotion.matches;
  const area = clamp((R.W * R.H) / (1440 * 900 * R.dpr * R.dpr), 0.35, 2.2);

  keepCount(flakes, Math.round(120 * area * scene.snow * (still ? 0.3 : 1)), (anywhere) => {
    const z = Math.random();
    return { x: rand(0, R.W), y: anywhere ? rand(0, R.H) : -rand(0, R.H * 0.2), z, vy: lerp(22, 70, z) * R.dpr, sway: rand(0, TAU), ch: z > 0.7 ? pick("*+") : pick("·.·") };
  });
  for (let i = flakes.length - 1; i >= 0; i--) {
    const f = flakes[i];
    f.y += f.vy * dt * (still ? 0.4 : 1);
    f.x += Math.sin(simTime * 0.7 + f.sway) * 14 * R.dpr * dt;
    if (f.y > R.H + R.cell) {
      if (f.last) flakes.splice(i, 1);
      else (f.y = -R.cell), (f.x = rand(0, R.W));
    }
  }

  keepCount(drops, still ? 0 : Math.round(170 * area * scene.rain), (anywhere) => {
    const z = Math.random();
    return { x: rand(0, R.W * 1.15), y: anywhere ? rand(0, R.H) : -rand(0, R.H * 0.3), z, vy: lerp(650, 1100, z) * R.dpr };
  });
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    d.y += d.vy * dt;
    d.x -= d.vy * 0.16 * dt; // the wind leans it
    if (d.y > R.H + R.cell) {
      if (d.last) drops.splice(i, 1);
      else (d.y = -rand(0, R.cell * 6)), (d.x = rand(0, R.W * 1.15));
    }
  }

  // a storm: now and then lightning, and everyone jumps
  flash = Math.max(0, flash - dt * 3.2);
  if (scene.storm && !still) {
    nextBolt -= dt;
    if (nextBolt <= 0) {
      flash = 1;
      nextBolt = rand(6, 14);
      setTimeout(() => (flash = Math.max(flash, 0.7)), 140); // the flicker after the first strike
      startleAround({ left: R.W / R.dpr / 2, right: R.W / R.dpr / 2, top: 0, bottom: 0 }, null);
    }
  }

  // fireworks: rockets rise, slow, and burst
  if ((scene.fireworks || simTime < showUntil) && !still) {
    nextRocket -= dt;
    if (nextRocket <= 0) {
      launchRocket();
      nextRocket = simTime < showUntil ? rand(0.25, 0.6) : rand(0.9, 2.8);
    }
  }
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i];
    r.y += r.vy * dt;
    r.vy += 320 * R.dpr * dt;
    if (r.y <= r.top || r.vy > -80 * R.dpr) {
      rockets.splice(i, 1);
      burst(r);
    }
  }
  const drag = Math.exp(-dt * 1.5);
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i];
    p.age += dt;
    if (p.age > p.life) {
      sparks.splice(i, 1);
      continue;
    }
    p.vx *= drag;
    p.vy = p.vy * drag + 110 * R.dpr * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

// one character at a cell, if the cell is on the canvas
function cellText(ch, x, y, half, color, a) {
  const i = Math.floor(x / R.cell);
  const j = Math.floor(y / R.cell);
  if (i < 0 || j < 0 || i >= R.cols || j >= R.rows || a <= 0.02) return;
  ctx.fillStyle = `rgba(${color[0] | 0},${color[1] | 0},${color[2] | 0},${a.toFixed(3)})`;
  ctx.fillText(ch, i * R.cell + half, j * R.cell + half);
}

const SNOW = [236, 242, 255];
const RAIN = [150, 178, 225];
function drawWeather(half) {
  for (const f of flakes) cellText(f.ch, f.x, f.y, half, SNOW, 0.4 + 0.55 * f.z);
  for (const d of drops) {
    cellText("/", d.x, d.y, half, RAIN, 0.18 + 0.4 * d.z);
    if (d.z > 0.6) cellText("/", d.x + R.cell * 0.6, d.y - R.cell, half, RAIN, 0.12 + 0.25 * d.z);
  }
  for (const r of rockets) {
    cellText("^", r.x, r.y, half, mix(r.color, WHITE, 0.5), 1);
    cellText("·", r.x, r.y + R.cell, half, r.color, 0.6);
    cellText(".", r.x, r.y + R.cell * 2, half, r.color, 0.3);
  }
  for (const p of sparks) {
    const k = p.age / p.life;
    cellText(k > 0.75 ? "·" : p.ch, p.x, p.y, half, p.color, Math.min(1, Math.pow(1 - k, 1.1) * 1.15));
  }
  if (flash > 0.01) {
    ctx.fillStyle = `rgba(215, 225, 255, ${(flash * 0.22).toFixed(3)})`;
    ctx.fillRect(0, 0, R.W, R.H);
  }
}

// the weather, from what was kept or from Open-Meteo, then shown and put in the scene
async function loadWeather(force = false) {
  const gen = ++weatherGen;
  const city = settings.weatherCity.trim();
  if (!settings.weather || !city || !hasChromeStorage) return setWeather(null, "");
  const key = city.toLowerCase();
  const { [WEATHER_KEY]: saved } = await chrome.storage.local.get(WEATHER_KEY);
  let data = saved && saved.city === key ? saved : null;
  if (!data || force || Date.now() - data.at > WEATHER_TTL) {
    if (!data) setWeather(null, "Looking it up…");
    try {
      let place = data?.place;
      if (!place) {
        const q = new URLSearchParams({ name: city, count: "1", language: "en", format: "json" });
        const found = (await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?${q}`, { credentials: "omit" })).json()).results?.[0];
        if (gen !== weatherGen) return;
        if (!found) return setWeather(null, `Couldn't find a place called "${city}".`);
        place = { name: found.name, country: found.country || "", lat: found.latitude, lon: found.longitude };
      }
      const q = new URLSearchParams({ latitude: place.lat, longitude: place.lon, current: "temperature_2m,weather_code,is_day", timezone: "auto" });
      const now = (await (await fetch(`https://api.open-meteo.com/v1/forecast?${q}`, { credentials: "omit" })).json()).current;
      if (!now) throw new Error("no weather in the answer");
      data = { city: key, at: Date.now(), place, temp: now.temperature_2m, code: now.weather_code, day: !!now.is_day };
      chrome.storage.local.set({ [WEATHER_KEY]: data });
    } catch {
      // offline: the last known weather, if there is one
      if (gen === weatherGen) setWeather(data ? weatherFrom(data) : null, "Couldn't reach Open-Meteo. Trying again later.");
      return;
    }
  }
  if (gen === weatherGen) setWeather(weatherFrom(data), "");
}

function weatherFrom(data) {
  const [label, look] = WMO[data.code] || ["", "clear"];
  return { temp: data.temp, label, look, place: data.place, at: data.at };
}

function setWeather(next, status) {
  weatherNow = next;
  weatherStatus = status;
  renderWeather();
  updateScene();
  paintControl("weatherCity");
}

const tempText = (c) => `${Math.round(settings.weatherUnit === "f" ? (c * 9) / 5 + 32 : c)}°`;

// next to the clock: "27° Light rain"
function renderWeather() {
  const el = $("weather");
  el.hidden = !settings.weather || !weatherNow;
  if (el.hidden) return;
  el.textContent = `${tempText(weatherNow.temp)} ${weatherNow.label}`;
  const p = weatherNow.place;
  el.title = `${p.name}${p.country ? `, ${p.country}` : ""} · ${new Date(weatherNow.at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
}

// under the city in Settings: where it found, and what it's like there, or what went wrong
function weatherSummary() {
  if (weatherStatus) return weatherStatus;
  if (!weatherNow) return settings.weatherCity.trim() ? "" : "Type your city: only its name is sent, to Open-Meteo.";
  const p = weatherNow.place;
  return `${p.name}${p.country ? `, ${p.country}` : ""}: ${tempText(weatherNow.temp)}, ${weatherNow.label.toLowerCase()}`;
}

/* ---------- taps: feeding and startling ---------- */

function tapReach() {
  return settings.reach * R.dpr;
}

function addRipple(x, y, opts = {}) {
  const age = -(opts.delay ?? 0); // a delayed ripple waits, unseen, at a negative age
  ripples.push({ x, y, age, dur: opts.dur ?? 0.9, maxR: opts.maxR ?? 6, chars: opts.chars ?? "·", color: opts.color ?? [200, 210, 230] });
  if (ripples.length > 24) ripples.shift();
}

function tap(x, y) {
  wakeAnimals();
  const A = ANIMAL_BY_ID[current];
  const pale = mix(A.swatch, WHITE, 0.55);

  if (A.feeds) {
    const n = 6 + ((Math.random() * 4) | 0);
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const r = Math.sqrt(Math.random()) * 2.6 * R.cell;
      const s = rand(0.3, 1.2) * R.cell;
      foods.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: rand(14, 18), tint: rand(0.85, 1.12) });
    }
    while (foods.length > 80) foods.shift();
    addRipple(x, y, { dur: 1.3, maxR: 7, chars: "~", color: [150, 185, 220] });
    return;
  }

  const reach = tapReach();
  for (const e of entities) {
    if (e.leaving) continue;
    const dx = e.x - x;
    const dy = e.y - y;
    const d = Math.hypot(dx, dy) || 1;
    const lim = reach + A.radius * scaleFor(e) * R.cell;
    if (d > lim) continue;
    const s = 0.45 + 0.55 * (1 - d / lim);
    e.scared = Math.max(e.scared, s);
    e.scareX = dx / d;
    e.scareY = dy / d;
    if (A.onScare) A.onScare(e);
  }
  addRipple(x, y, { dur: 0.75, maxR: Math.max(4, (reach / R.cell) * 0.45), chars: A.rippleChars || "·", color: pale });
}

/* ---------- simulation ---------- */

function step(dt) {
  const motion = reducedMotion.matches ? 0.3 : 1;
  const sp = settings.speed * motion;
  simTime += dt * motion;
  const t = simTime;
  const all = entities.concat(bokehs);
  const reachPx = tapReach();

  // pellets drift apart a little, then sit and slowly dissolve
  for (const f of foods) {
    f.age += dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.vx *= Math.pow(0.12, dt);
    f.vy *= Math.pow(0.12, dt);
  }
  for (let i = foods.length - 1; i >= 0; i--) if (foods[i].age > foods[i].life || foods[i].eaten) foods.splice(i, 1);

  for (const r of ripples) r.age += dt;
  while (ripples.length && ripples[0].age > ripples[0].dur) ripples.shift();

  // late at night they doze off, slowly; a tap or typing wakes them at once, for a while
  const nowMs = Date.now();
  if (nowMs >= sleepiness.at) {
    sleepiness.value = sleepTarget();
    sleepiness.at = nowMs + 30e3;
  }
  const wantSleep = settings.sleep && t >= wakeUntil ? sleepiness.value : 0;
  drowse += (wantSleep - drowse) * (1 - Math.exp(-dt * (wantSleep > drowse ? 0.25 : 2)));

  for (const e of all) {
    const A = e.A;
    const tune = settings.tune[A.id];
    const dirRad = ((tune.direction - 90) * Math.PI) / 180;

    e.fade = e.leaving ? Math.max(0, e.fade - dt / 0.6) : Math.min(1, e.fade + dt / 0.9);
    if (e.scared > 0) e.scared = Math.max(0, e.scared - dt / 1.4);
    const scare = e.scared * settings.scare;

    e.speedMod = 1;
    e.phaseMod = 1;
    e.turnMod = 1;
    A.prep(e, settings.sway, t);
    if (scare > 0) {
      // hoppers flee by leaping sooner, not by sliding along the ground
      if (!A.hops) e.speedMod = Math.max(e.speedMod, 0.9);
      e.phaseMod = Math.max(e.phaseMod, 1) * (1 + scare * 1.6);
    }
    const doze = drowse * (1 - Math.min(1, scare)); // a startled animal is wide awake
    e.phase += dt * A.phaseRate * e.rateMul * e.phaseMod * (0.55 + 0.45 * sp) * (1 - 0.6 * doze);

    // where does it want to go?
    if (A.mode === "flow") {
      e.target = dirRad + e.baseOff * Math.PI * tune.spread * 0.35 + (A.wobble ? A.wobble(e, t) * (0.4 + settings.sway * 1.2) : 0);
    } else if (t >= e.retargetAt) {
      e.target = dirRad + rand(-1, 1) * Math.PI * tune.spread;
      e.retargetAt = t + rand(A.retarget[0], A.retarget[1]);
    }

    // wanderers also meander, so their paths curve instead of running straight between picks
    const aim = A.mode === "flow" ? e.target : e.target + (vnoise(t * 0.35 + e.seed, 0.5, e.seed) - 0.5) * 1.4 * (0.3 + settings.sway);
    let dx = Math.cos(aim);
    let dy = Math.sin(aim);
    const k = scaleFor(e);
    const reach = A.radius * k * R.cell;
    let boost = 1;
    let turnMul = 1;
    let crowd = 1.6;

    // koi: find the nearest pellet in range and go for it
    if (A.feeds && foods.length && !e.bokeh && !e.leaving) {
      const hx = e.x + Math.cos(e.heading) * 6.5 * k * R.cell;
      const hy = e.y + Math.sin(e.heading) * 6.5 * k * R.cell;
      // close koi rush in; koi further out notice more slowly and drift over
      const sense = reachPx * 2.6;
      let best = null;
      let bestD = sense;
      for (const f of foods) {
        if (f.eaten) continue;
        const d = Math.hypot(f.x - hx, f.y - hy);
        if (d < bestD) {
          bestD = d;
          best = f;
        }
      }
      if (best) {
        const close = clamp(1 - bestD / reachPx, 0, 1);
        const far = bestD > reachPx;
        const fx = (best.x - hx) / (bestD || 1);
        const fy = (best.y - hy) / (bestD || 1);
        const pull = far ? 2.2 : 3 + 5 * close;
        dx += fx * pull;
        dy += fy * pull;
        boost = far ? 3.2 : 3.6 + 3.0 * close;
        turnMul = far ? 2.2 : 2.6 + 3.5 * close;
        crowd = far ? 0.8 : 0.35;
        if (bestD < 3.5 * k * R.cell) boost *= 0.45;
        if (bestD < (1.3 * k + 0.8) * R.cell && best.age > 0.4 && t >= (e.nextBite || 0)) {
          best.eaten = true;
          e.nextBite = t + rand(0.5, 0.9);
          addRipple(best.x, best.y, { dur: 0.7, maxR: 2.5, chars: "°", color: [170, 200, 230] });
          e.retargetAt = t + rand(0.4, 1.4);
        }
      }
    }

    if (!e.bokeh) {
      for (const o of entities) {
        if (o === e || o.leaving || Math.abs(o.z - e.z) > 0.35) continue;
        const ox = e.x - o.x;
        const oy = e.y - o.y;
        const d = Math.hypot(ox, oy);
        const lim = (reach + o.A.radius * scaleFor(o) * R.cell) * 0.75;
        if (d > 0 && d < lim) {
          const w = (1 - d / lim) * crowd;
          dx += (ox / d) * w;
          dy += (oy / d) * w;
        }
      }
    }

    if (scare > 0 && !e.bokeh) {
      dx += e.scareX * 7 * scare;
      dy += e.scareY * 7 * scare;
      boost *= 1 + 2.2 * scare;
      turnMul *= 1 + 4 * scare;
    }

    if (A.hoverShy && pointer.active && !e.bokeh) {
      const px = e.x - pointer.x;
      const py = e.y - pointer.y;
      const d = Math.hypot(px, py);
      const lim = reach + 70 * R.dpr;
      if (d > 0 && d < lim) {
        const w = (1 - d / lim) * 2.5;
        dx += (px / d) * w;
        dy += (py / d) * w;
        boost *= 1 + (1 - d / lim) * 0.9;
        turnMul *= 1.8;
      }
    }

    // curious animals drift over to the cursor and circle it rather than piling onto it
    if (A.curious && pointer.active && !e.bokeh) {
      const px = pointer.x - e.x;
      const py = pointer.y - e.y;
      const d = Math.hypot(px, py);
      const lim = reachPx * 1.6;
      if (d > 0 && d < lim) {
        const w = (1 - d / lim) * 1.4;
        const pull = d < lim * 0.25 ? -0.6 : 1;
        const spin = e.baseOff < 0 ? -0.9 : 0.9;
        dx += ((px * pull - py * spin) / d) * w;
        dy += ((py * pull + px * spin) / d) * w;
      }
    }

    // watching you type: they gather round the search bar, just off it, and slow down to look
    if (attention.until > t && !e.bokeh && !e.leaving) {
      const nx = clamp(e.x, attention.x0, attention.x1);
      const ny = clamp(e.y, attention.y0, attention.y1);
      const ax = nx - e.x;
      const ay = ny - e.y;
      const d = Math.hypot(ax, ay);
      const lim = reachPx * 3;
      if (d < lim) {
        const fade = Math.min(1, (attention.until - t) / 0.6);
        const ring = reach + 28 * R.dpr; // how close they come: their own size and a little more
        if (d > 0) {
          const w = (d > ring ? (0.4 + 0.6 * (1 - d / lim)) * 2.6 : -(1 - d / ring) * 2.6) * fade;
          dx += (ax / d) * w;
          dy += (ay / d) * w;
        } else {
          dy += (e.y < (attention.y0 + attention.y1) / 2 ? -2.4 : 2.4) * fade;
        }
        boost *= 1 - (d < ring * 1.6 ? 0.45 : 0.15) * fade;
      }
    }

    // in the rain they take shelter under the glass of the search bar, and keep still
    if (scene.rain > 0.3 && shelter && !e.bokeh && !e.leaving) {
      // to the middle line of the bar, so they settle along it rather than at its edge
      const cy = (shelter.y0 + shelter.y1) / 2;
      const sx = clamp(e.x, shelter.x0 + reach * 0.5, shelter.x1 - reach * 0.5) - e.x;
      const sy = cy - e.y;
      const d = Math.hypot(sx, sy);
      const under = Math.abs(sy) < (shelter.y1 - shelter.y0) / 2 && !sx;
      if (d > 0) {
        const w = (under ? 0.6 : 2.2) * scene.rain;
        dx += (sx / d) * w;
        dy += (sy / d) * w * 1.5;
      }
      boost *= 1 - (under ? 0.6 : 0.2) * scene.rain;
    }

    // steer the turn rate rather than the heading, so turns ease in and settle instead of snapping
    const desired = Math.atan2(dy, dx);
    const maxTurn = A.turn * turnMul * e.turnMod;
    const wantTurn = clamp(angleDiff(desired, e.heading) * 2.5, -maxTurn, maxTurn);
    e.turnRate += (wantTurn - e.turnRate) * (1 - Math.exp(-dt * (A.agility || 4) * Math.sqrt(turnMul)));
    e.heading += e.turnRate * dt;

    // speed eases too, so dashes and stops build up and die away
    const accel = (A.accel || 3) * (1 + 2 * scare);
    e.spd += (e.speedMod * boost - e.spd) * (1 - Math.exp(-dt * accel));

    // bendy bodies curve into the turn, the tail following the head's path
    if (A.bend) {
      const want = clamp(e.turnRate / A.turn, -1, 1) * A.bend;
      e.bend += (want - e.bend) * (1 - Math.exp(-dt * 5));
    }

    const parallax = e.bokeh ? 0.55 : 0.55 + 0.45 * e.z;
    const v = A.speed * e.speedMul * e.spd * sp * parallax * R.cell * k * 0.6 * (1 - 0.75 * doze);
    e.x += Math.cos(e.heading) * v * dt;
    e.y += Math.sin(e.heading) * v * dt;

    // wrap around, re-entering at a fresh spot along the far edge
    const m = reach + 4 * R.cell;
    if (e.x < -m) {
      e.x = R.W + m;
      e.y = rand(0, R.H);
    } else if (e.x > R.W + m) {
      e.x = -m;
      e.y = rand(0, R.H);
    }
    if (e.y < -m) {
      e.y = R.H + m;
      e.x = rand(0, R.W);
    } else if (e.y > R.H + m) {
      e.y = -m;
      e.x = rand(0, R.W);
    }
  }

  entities = entities.filter((e) => !(e.leaving && e.fade <= 0));
  bokehs = bokehs.filter((e) => !(e.leaving && e.fade <= 0));

  stepWeather(dt);

  // asleep: now and then a z rises from one of them
  for (const z of zs) z.age += dt;
  for (let i = zs.length - 1; i >= 0; i--) if (zs[i].age > zs[i].life) zs.splice(i, 1);
  if (drowse > 0.5) {
    nextZ -= dt * drowse;
    if (nextZ <= 0) {
      nextZ = rand(0.6, 1.4);
      const sleepers = entities.filter((e) => !e.leaving && e.fade > 0.8 && e.x > 0 && e.x < R.W && e.y > 0 && e.y < R.H);
      if (sleepers.length) {
        const e = pick(sleepers);
        const size = e.A.radius * scaleFor(e) * R.cell;
        zs.push({ x: e.x + size * 0.3, y: e.y - size * 0.5, age: 0, life: rand(2.4, 3.2), color: mix(e.A.swatch, WHITE, 0.78), sway: rand(0, TAU) });
        if (zs.length > 14) zs.shift();
      }
    }
  }
}

/* ---------- drawing ---------- */

const glyphs = [];

function rasterize(e, order, buf, transparentBg) {
  const A = e.A;
  const k = scaleFor(e);
  const cx = e.x / R.cell + e.ox * k;
  const cy = e.y / R.cell + e.oy * k;
  const rad = A.radius * k;
  const i0 = Math.max(0, Math.floor(cx - rad));
  const i1 = Math.min(R.cols - 1, Math.ceil(cx + rad));
  const j0 = Math.max(0, Math.floor(cy - rad));
  const j1 = Math.min(R.rows - 1, Math.ceil(cy + rad));
  if (i0 > i1 || j0 > j1) return;

  const ang = e.heading + (A.facing || 0);
  const cs = Math.cos(ang) / k;
  const sn = Math.sin(ang) / k;
  const bend = A.bend ? e.bend : 0;
  const pivot = A.pivot || 0;
  const bright = e.bokeh ? 1 : lerp(0.38, 1, e.z);
  const fade = e.fade;
  const tick = (simTime * 5) | 0;
  const cols = R.cols;
  const occ = R.occ;

  for (let j = j0; j <= j1; j++) {
    const dy = j + 0.5 - cy;
    for (let i = i0; i <= i1; i++) {
      const dx = i + 0.5 - cx;
      const u = dx * cs + dy * sn;
      let v = -dx * sn + dy * cs;
      if (bend && u < pivot) v -= bend * sq(pivot - u);
      if (!A.sample(u, v, e)) continue;
      const idx = j * cols + i;
      const a = out.a * fade;
      if (a <= 0.01) continue;

      if (out.ch) {
        if (transparentBg) continue;
        const set = out.ch;
        const ch = set.length > 1 ? set[(hash2(i, j, e.seed + tick) * set.length) | 0] : set;
        glyphs.push(i, j, order, out.r * bright, out.g * bright, out.b * bright, a * (0.45 + 0.55 * bright), ch);
        continue;
      }

      const jit = 0.86 + 0.28 * hash2(i, j, e.seed);
      let r = out.r * jit;
      let g = out.g * jit;
      let b = out.b * jit;
      if (out.shine && hash2(i, j, e.seed ^ 77) < out.shine * 0.18) {
        r = lerp(r, 245, 0.65);
        g = lerp(g, 248, 0.65);
        b = lerp(b, 255, 0.65);
      }

      if (transparentBg) {
        const al = clamp(a * 255, 0, 255) | 0;
        buf[idx] = (al << 24) | (clamp(b, 0, 255) << 16) | (clamp(g, 0, 255) << 8) | clamp(r, 0, 255);
        continue;
      }

      const p = buf[idx];
      const t = a * bright;
      const pr = p & 255;
      const pg = (p >>> 8) & 255;
      const pb = (p >>> 16) & 255;
      r = clamp(lerp(pr, r, t), 0, 255) | 0;
      g = clamp(lerp(pg, g, t), 0, 255) | 0;
      b = clamp(lerp(pb, b, t), 0, 255) | 0;
      buf[idx] = (255 << 24) | (b << 16) | (g << 8) | r;
      if (a > 0.5) occ[idx] = order;
    }
  }
}

function emitTrails(e, dt) {
  if (!settings.trails || e.bokeh || e.fade < 0.5) return;
  const A = e.A;
  const tr = A.trail;
  const k = scaleFor(e);
  const ang = e.heading + (A.facing || 0);
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  e.trailFlip = (e.trailFlip + 1) % tr.at.length;
  const [tu, tv0] = tr.at[e.trailFlip];
  // follow the body's bend, so the trail leaves from where the tail actually is
  const pivot = A.pivot || 0;
  const tv = A.bend && tu < pivot ? tv0 + e.bend * sq(pivot - tu) : tv0;
  const wx = e.x / R.cell + (e.ox + tu * c - tv * s) * k;
  const wy = e.y / R.cell + (e.oy + tu * s + tv * c) * k;
  const i = Math.floor(wx);
  const j = Math.floor(wy);
  if (i < 0 || j < 0 || i >= R.cols || j >= R.rows) return;
  const idx = j * R.cols + i;
  if (idx === e.lastTrail) return;
  e.lastTrail = idx;
  if (Math.random() > 0.75) return;
  const bright = lerp(0.35, 0.9, e.z);
  R.tLife[idx] = bright;
  R.tChar[idx] = (Math.random() * tr.chars.length) | 0;
  R.tCol[idx * 3] = tr.color[0];
  R.tCol[idx * 3 + 1] = tr.color[1];
  R.tCol[idx * 3 + 2] = tr.color[2];
}

let trailChars = ".";

function render(dt) {
  const buf = R.buf;
  // the sky, a row of cells at a time: its colour, lit along the bottom at dawn and dusk
  for (let j = 0; j < R.rows; j++) buf.fill(skyRows[j] ?? BG_PACKED, j * R.cols, (j + 1) * R.cols);
  R.occ.fill(-1);
  glyphs.length = 0;

  const sorted = entities.slice().sort((a, b) => a.z - b.z);
  for (let n = 0; n < sorted.length; n++) {
    rasterize(sorted[n], n, buf, false);
    emitTrails(sorted[n], dt);
  }
  drawFood(buf);
  drawPixelClock(buf, dt);

  R.loCtx.putImageData(R.img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(R.lo, 0, 0, R.cols * R.cell, R.rows * R.cell);
  ctx.drawImage(R.overlay, 0, 0);

  ctx.font = R.font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const half = R.cell / 2 + R.line / 2;

  // trails fade out underneath the animals
  const A = ANIMAL_BY_ID[current];
  trailChars = A.trail.chars;
  const life = R.tLife;
  const decay = dt / A.trail.life;
  const occ = R.occ;
  for (let idx = 0; idx < life.length; idx++) {
    const l = life[idx];
    if (l <= 0) continue;
    const nl = l - decay;
    life[idx] = nl;
    if (nl <= 0.02 || occ[idx] >= 0) continue;
    const i = idx % R.cols;
    const j = (idx / R.cols) | 0;
    ctx.fillStyle = `rgba(${R.tCol[idx * 3]},${R.tCol[idx * 3 + 1]},${R.tCol[idx * 3 + 2]},${(nl * 0.55).toFixed(3)})`;
    ctx.fillText(trailChars[R.tChar[idx] % trailChars.length], i * R.cell + half, j * R.cell + half);
  }

  for (let g = 0; g < glyphs.length; g += 8) {
    const i = glyphs[g];
    const j = glyphs[g + 1];
    const order = glyphs[g + 2];
    if (occ[j * R.cols + i] > order) continue;
    ctx.fillStyle = `rgba(${glyphs[g + 3] | 0},${glyphs[g + 4] | 0},${glyphs[g + 5] | 0},${glyphs[g + 6].toFixed(3)})`;
    ctx.fillText(glyphs[g + 7], i * R.cell + half, j * R.cell + half);
  }

  drawRipples(half);
  drawZs(half);
  drawWeather(half);

  // out-of-focus foreground animals
  bctx.clearRect(0, 0, R.W, R.H);
  if (bokehs.length) {
    R.bbuf.fill(0);
    for (const b of bokehs) rasterize(b, 0, R.bbuf, true);
    R.bloCtx.putImageData(R.bimg, 0, 0);
    bctx.imageSmoothingEnabled = false;
    bctx.drawImage(R.blo, 0, 0, R.cols * R.cell, R.rows * R.cell);
  }
}

// pellets float on the surface, so they sit above the koi
const FOOD = [204, 126, 58];
function drawFood(buf) {
  const occ = R.occ;
  for (const f of foods) {
    const i = Math.floor(f.x / R.cell);
    const j = Math.floor(f.y / R.cell);
    if (i < 0 || j < 0 || i >= R.cols || j >= R.rows) continue;
    const pop = clamp(f.age / 0.18, 0, 1);
    const a = pop * clamp((f.life - f.age) / 2.5, 0, 1);
    if (a <= 0.02) continue;
    const idx = j * R.cols + i;
    const p = buf[idx];
    const r = clamp(lerp(p & 255, FOOD[0] * f.tint, a), 0, 255) | 0;
    const g = clamp(lerp((p >>> 8) & 255, FOOD[1] * f.tint, a), 0, 255) | 0;
    const b = clamp(lerp((p >>> 16) & 255, FOOD[2] * f.tint, a), 0, 255) | 0;
    buf[idx] = (255 << 24) | (b << 16) | (g << 8) | r;
    occ[idx] = 32000;
  }
}

// a z drifts up and to the side, growing into a Z, on the grid like everything else; a size or two
// up from the trails, so it reads as a z and not as one more speck
function drawZs(half) {
  if (!zs.length) return;
  const small = `600 ${Math.round(R.cell * 1.35)}px "Geist Mono", ui-monospace, monospace`;
  const big = `600 ${Math.round(R.cell * 1.9)}px "Geist Mono", ui-monospace, monospace`;
  for (const z of zs) {
    const p = z.age / z.life;
    const a = Math.min(1, p * 5) * Math.pow(1 - p, 0.7);
    if (a <= 0.02) continue;
    const i = Math.floor((z.x + (p * 2.2 + Math.sin(z.sway + p * 5) * 0.6) * R.cell) / R.cell);
    const j = Math.floor((z.y - p * 4.5 * R.cell) / R.cell);
    ctx.fillStyle = `rgba(${z.color[0] | 0},${z.color[1] | 0},${z.color[2] | 0},${a.toFixed(3)})`;
    ctx.font = p < 0.45 ? small : big;
    ctx.fillText(p < 0.45 ? "z" : "Z", i * R.cell + half, j * R.cell + half);
  }
  ctx.font = R.font;
}

function drawRipples(half) {
  for (const rp of ripples) {
    if (rp.age < 0) continue;
    const p = clamp(rp.age / rp.dur, 0, 1);
    const radius = 0.6 + rp.maxR * (1 - Math.pow(1 - p, 2.2));
    const alpha = Math.pow(1 - p, 1.3) * 0.8;
    if (alpha <= 0.02) continue;
    const ci = rp.x / R.cell;
    const cj = rp.y / R.cell;
    const n = Math.max(8, Math.ceil(TAU * radius * 1.15));
    const seen = new Set();
    ctx.fillStyle = `rgba(${rp.color[0] | 0},${rp.color[1] | 0},${rp.color[2] | 0},${alpha.toFixed(3)})`;
    for (let q = 0; q < n; q++) {
      const a = (q / n) * TAU;
      const i = Math.floor(ci + Math.cos(a) * radius);
      const j = Math.floor(cj + Math.sin(a) * radius);
      const key = i * 65536 + j;
      if (seen.has(key) || i < 0 || j < 0 || i >= R.cols || j >= R.rows) continue;
      seen.add(key);
      ctx.fillText(rp.chars[q % rp.chars.length], i * R.cell + half, j * R.cell + half);
    }
  }
}

let last = 0;
function frame(now) {
  const dt = last ? clamp((now - last) / 1000, 0, 0.05) : 0.016;
  last = now;
  step(dt);
  render(dt);
  requestAnimationFrame(frame);
}

/* =========================================================================
   UI: greeting, clock, search, shortcuts
   ========================================================================= */

const $ = (id) => document.getElementById(id);

function updateClock() {
  const now = new Date();
  const h = now.getHours();
  const name = settings.name.trim();
  let greet;
  if (h < 5 || h >= 22) greet = name ? `Still up, ${name}?` : "Still up?";
  else {
    const part = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
    greet = name ? `${part}, ${name}` : part;
  }
  $("greeting").textContent = greet;

  const date = now.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  const time = now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", hour12: !settings.clock24 });
  $("clockDate").textContent = date;
  $("clockTime").textContent = time;
  placePixelClock();
}

function looksLikeUrl(text) {
  if (/\s/.test(text)) return false;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) return true;
  if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/.*)?$/i.test(text)) return true;
  return /^[^\s/]+\.[a-z]{2,}(:\d+)?(\/.*)?$/i.test(text);
}

// a typed address as a full URL: a scheme is kept, local addresses get http, the rest https
function toUrl(text) {
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) return text;
  const local = /^(localhost|127\.|\d{1,3}(\.\d{1,3}){3})/i.test(text);
  return `${local ? "http" : "https"}://${text}`;
}

// Settings > Search: where a search goes, and whose completions show under the search bar. "default"
// is the browser's own engine (chrome.search), which can't say which it is: its completions are
// then picked apart (suggestFrom).
const ENGINES = {
  google: {
    label: "Google",
    search: "https://www.google.com/search?q=%s",
    suggest: "https://suggestqueries.google.com/complete/search?client=chrome&q=%s",
  },
  brave: { label: "Brave", search: "https://search.brave.com/search?q=%s", suggest: "https://search.brave.com/api/suggest?q=%s" },
  duckduckgo: { label: "DuckDuckGo", search: "https://duckduckgo.com/?q=%s", suggest: "https://duckduckgo.com/ac/?type=list&q=%s" },
  bing: { label: "Bing", search: "https://www.bing.com/search?q=%s", suggest: "https://www.bing.com/osjson.aspx?query=%s" },
};

const suggestEngine = () => ENGINES[settings.engine] || ENGINES[settings.suggestFrom] || ENGINES.google;

function runSearch(text) {
  const engine = ENGINES[settings.engine];
  if (looksLikeUrl(text)) {
    window.location.href = toUrl(text);
  } else if (engine) {
    window.location.href = engine.search.replace("%s", encodeURIComponent(text));
  } else if (typeof chrome !== "undefined" && chrome.search && chrome.search.query) {
    chrome.search.query({ text, disposition: "CURRENT_TAB" });
  } else {
    window.location.href = `https://www.google.com/search?q=${encodeURIComponent(text)}`;
  }
}

/* ---------- search suggestions ---------- */

// Under the search bar: the shortcuts that match what's typed, then the search engine's completions
// of it (Settings > Search). Completions are cached for the life of the tab.

const MAX_SUGGESTIONS = 8;
const suggestCache = new Map(); // engine + query -> [{ kind: "search" | "url", text, url? }]
const suggestCacheKey = (q) => `${suggestEngine().label}:${q}`;
const cachedSuggestions = (q) => suggestCache.get(suggestCacheKey(q));

async function webSuggestions(q, signal) {
  const cacheKey = suggestCacheKey(q);
  if (suggestCache.has(cacheKey)) return suggestCache.get(cacheKey);
  const engine = suggestEngine();
  const u = new URL(engine.suggest.replace("%s", encodeURIComponent(q)));
  if (engine === ENGINES.google) u.searchParams.set("hl", navigator.language || "en");
  const data = await (await fetch(u, { signal, credentials: "omit" })).json();
  // most answer as OpenSearch does, [query, [completions]]; DuckDuckGo may list { phrase } instead
  const texts = Array.isArray(data) && Array.isArray(data[1]) ? data[1] : Array.isArray(data) ? data.map((d) => d && d.phrase) : [];
  const types = (Array.isArray(data) && data[4] && data[4]["google:suggesttype"]) || [];
  const list = [];
  texts.forEach((text, i) => {
    if (typeof text !== "string" || text.startsWith("=")) return; // Google's sums: answered by answers.js
    // a suggested site comes as an address; only http(s) ones are kept
    const url = types[i] === "NAVIGATION" && shortcutUrl(text);
    if (url) list.push({ kind: "url", text: text.replace(/^https?:\/\//, "").replace(/\/$/, ""), url });
    else list.push({ kind: "search", text });
  });
  if (suggestCache.size > 200) suggestCache.clear();
  suggestCache.set(cacheKey, list.slice(0, MAX_SUGGESTIONS));
  return suggestCache.get(cacheKey);
}

// shortcuts whose name, a word of it, or address starts with what's typed
function linkSuggestions(q) {
  const lower = q.toLowerCase();
  const starts = (text) => text.toLowerCase().split(/\s+/).some((w) => w.startsWith(lower)) || text.toLowerCase().startsWith(lower);
  return settings.links
    .filter((link) => starts(shortTitle(link)) || linkHost(link.url).startsWith(lower))
    .slice(0, 3)
    .map((link) => ({ kind: "link", text: shortTitle(link), url: link.url, hint: linkHost(link.url) }));
}

/* ---------- keywords ---------- */

// Settings > Search: a keyword typed on its own, then Tab, puts its site's address in the search bar

function keywordFor(text) {
  const key = normKey(text.trim());
  return key ? settings.keywords.find((w) => w.key === key) : undefined;
}

// with %s in its address, a keyword searches its site: %s is where the search goes
function isTemplate(url) {
  return url.includes("%s");
}

// where a keyword leads with nothing to search for: its address, or its search's site
function keywordHome(w) {
  if (!isTemplate(w.url)) return w.url;
  try {
    return `${new URL(w.url.replace(/%s/g, "")).origin}/`;
  } catch {
    return w.url;
  }
}

function siteSearchUrl(template, text) {
  return template.replace(/%s/g, encodeURIComponent(text));
}

// the row under the search bar while a keyword is typed, with a Tab key to say how to use it
function keywordItem(w) {
  const home = keywordHome(w);
  const text = isTemplate(w.url) ? `Search ${linkHost(home)}` : bareUrl(w.url);
  return { kind: "keyword", text, url: home, key: w.key };
}

// A site's colour, read off its icon, for the flash when a keyword is turned into its address:
// "r g b", bright enough to glow on the dark glass. Grey icons glow white.
const NEUTRAL_GLOW = "226 232 242";
const siteColors = new Map(); // icon address -> promise of "r g b"
const siteColorsNow = new Map(); // the same, once known

function vividRgb(r, g, b) {
  // to hue, saturation and lightness, and back with the lightness and saturation pulled into range
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2;
  const d = max - min;
  const sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  if (sat < 0.18) return NEUTRAL_GLOW;
  let h = 0;
  if (max === r / 255) h = ((g - b) / 255 / d + 6) % 6;
  else if (max === g / 255) h = (b - r) / 255 / d + 2;
  else h = (r - g) / 255 / d + 4;
  const S = Math.max(sat, 0.6);
  const L = Math.min(Math.max(l, 0.56), 0.68);
  const c = (1 - Math.abs(2 * L - 1)) * S;
  const x = c * (1 - Math.abs((h % 2) - 1));
  const [R, G, B] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h) % 6];
  const m = L - c / 2;
  return [R, G, B].map((v) => Math.round((v + m) * 255)).join(" ");
}

function siteColor(url) {
  const src = faviconUrl(url);
  if (!src) return Promise.resolve(NEUTRAL_GLOW);
  if (!siteColors.has(src)) {
    const done = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const n = 24;
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = n;
          const g = canvas.getContext("2d", { willReadFrequently: true });
          g.drawImage(img, 0, 0, n, n);
          const px = g.getImageData(0, 0, n, n).data;
          let r = 0;
          let gr = 0;
          let b = 0;
          let w = 0;
          for (let i = 0; i < px.length; i += 4) {
            if (px[i + 3] < 128) continue;
            const hi = Math.max(px[i], px[i + 1], px[i + 2]);
            const lo = Math.min(px[i], px[i + 1], px[i + 2]);
            const sat = hi ? (hi - lo) / hi : 0;
            const weight = 0.03 + sat * sat; // the colourful pixels make the colour
            r += px[i] * weight;
            gr += px[i + 1] * weight;
            b += px[i + 2] * weight;
            w += weight;
          }
          resolve(w ? vividRgb(r / w, gr / w, b / w) : NEUTRAL_GLOW);
        } catch {
          resolve(NEUTRAL_GLOW);
        }
      };
      img.onerror = () => resolve(NEUTRAL_GLOW);
      img.src = src;
    });
    siteColors.set(src, done);
    done.then((rgb) => siteColorsNow.set(src, rgb));
  }
  return siteColors.get(src);
}

/* ---------- open tabs, bookmarks and recently closed tabs ---------- */

// Under the search bar too (Settings > Search): open tabs to switch to, bookmarks, and before
// anything is typed, the tabs closed last, to reopen.

const hasTabs = typeof chrome !== "undefined" && !!(chrome.tabs && chrome.tabs.query);
const hasBookmarks = typeof chrome !== "undefined" && !!(chrome.bookmarks && chrome.bookmarks.getTree);
const hasSessions = typeof chrome !== "undefined" && !!(chrome.sessions && chrome.sessions.getRecentlyClosed);
const TAB_ROWS = 2;
const BOOKMARK_ROWS = 2;
const CLOSED_ROWS = 3;

// how well a title and address match what's typed: 2 at the start of a word or of the address,
// 1 anywhere (from three letters), 0 not at all
function textMatch(q, title, url) {
  const lower = q.toLowerCase();
  const plain = lower.replace(/^https?:\/\//, "").replace(/^www\./, "");
  const t = title.toLowerCase();
  const addr = bareUrl(url).toLowerCase();
  if (t.startsWith(lower) || t.split(/\s+/).some((w) => w.startsWith(lower)) || (plain && addr.startsWith(plain))) return 2;
  if (q.length >= 3 && (t.includes(lower) || (plain && addr.includes(plain)))) return 1;
  return 0;
}

const pageTitle = (title, url) => (title || "").trim() || bareUrl(url);

async function tabSuggestions(q, limit = TAB_ROWS) {
  const found = [];
  for (const t of await chrome.tabs.query({})) {
    if (!t.url || !/^https?:/i.test(t.url)) continue;
    const score = textMatch(q, t.title || "", t.url);
    if (score) found.push({ score, at: t.lastAccessed || 0, item: { kind: "tab", text: pageTitle(t.title, t.url), url: t.url, tabId: t.id, windowId: t.windowId } });
  }
  // the best match, then the tab used last
  found.sort((a, b) => b.score - a.score || b.at - a.at);
  return found.slice(0, limit).map((f) => f.item);
}

// the bookmarks are read once, like the history, and again only when they change
let bookmarkList = null;
let bookmarkLoad = null;

function loadBookmarks() {
  bookmarkLoad ||= chrome.bookmarks
    .getTree()
    .then((tree) => {
      const found = [];
      const walk = (node) => {
        if (node.url && /^https?:/i.test(node.url)) found.push({ title: node.title || "", url: node.url, added: node.dateAdded || 0 });
        for (const child of node.children || []) walk(child);
      };
      tree.forEach(walk);
      bookmarkList = found;
    })
    .catch(() => (bookmarkList = []));
  return bookmarkLoad;
}

async function bookmarkSuggestions(q, limit = BOOKMARK_ROWS) {
  await loadBookmarks();
  const found = [];
  for (const b of bookmarkList) {
    const score = textMatch(q, b.title, b.url);
    if (score) found.push({ score, added: b.added, item: { kind: "bookmark", text: pageTitle(b.title, b.url), url: b.url, hint: bareUrl(b.url) } });
  }
  found.sort((a, b) => b.score - a.score || b.added - a.added); // the newest first among equals
  return found.slice(0, limit).map((f) => f.item);
}

async function closedSuggestions() {
  const found = [];
  for (const s of await chrome.sessions.getRecentlyClosed({ maxResults: 10 })) {
    const t = s.tab; // a closed window is left out
    if (!t || !t.url || !/^https?:/i.test(t.url)) continue;
    found.push({ kind: "closed", text: pageTitle(t.title, t.url), url: t.url, sessionId: t.sessionId });
    if (found.length >= CLOSED_ROWS) break;
  }
  return found;
}

// this new tab is done with once another tab is brought up for it
async function closeThisTab(unless) {
  const self = await chrome.tabs.getCurrent();
  if (self && self.id !== unless) await chrome.tabs.remove(self.id);
}

async function switchToTab(item) {
  try {
    await chrome.tabs.update(item.tabId, { active: true });
    await chrome.windows.update(item.windowId, { focused: true });
    await closeThisTab(item.tabId);
  } catch {
    window.location.href = item.url; // the tab was closed meanwhile: its page opens here instead
  }
}

async function reopenTab(item) {
  try {
    await chrome.sessions.restore(item.sessionId);
    await closeThisTab();
  } catch {
    window.location.href = item.url;
  }
}

/* ---------- history suggestions ---------- */

// From the browser history (Settings > General): searches made before, with a clock, and pages
// visited before. With nothing typed yet, the most recent of them.

const hasHistory = typeof chrome !== "undefined" && !!(chrome.history && chrome.history.search);
const SEARCH_HOSTS = /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|ecosia\.org|search\.brave\.com)$/i;
const HISTORY_TYPED = 3; // rows from history while typing, to leave room for the others
const HISTORY_RECENT = 6; // rows from history before anything is typed
const HISTORY_DAYS = 90; // how far back the pages read up front go
const HISTORY_MAX = 2000;

// history.search only matches words of 3 letters or more, so "lo" finds nothing. The recent pages
// are read once, as the tab opens, and matched here instead: at once, from the first letter.
let historyIndex = null; // { pages, sites } once read
let historyLoad = null;

// an address without its scheme, "www." and closing slash, as the address bar shows it
function bareUrl(url) {
  return url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
}

function loadHistory() {
  historyLoad ||= chrome.history
    .search({ text: "", startTime: Date.now() - HISTORY_DAYS * 864e5, maxResults: HISTORY_MAX })
    .then((found) => {
      const pages = [];
      const sites = new Map(); // host -> the visits and typings of all its pages
      for (const h of found) {
        if (!/^https?:/i.test(h.url)) continue;
        let u;
        try {
          u = new URL(h.url);
        } catch {
          continue;
        }
        pages.push(h);
        const key = u.host.replace(/^www\./i, "").toLowerCase();
        const site = sites.get(key) || { key, url: `${u.protocol}//${u.host}/`, title: "", visits: 0, typed: 0 };
        site.visits += h.visitCount || 0;
        site.typed += h.typedCount || 0;
        if (u.pathname === "/" && !u.search) site.title = (h.title || "").trim();
        sites.set(key, site);
      }
      historyIndex = { pages, sites };
    })
    .catch(() => (historyIndex = { pages: [], sites: new Map() }));
  return historyLoad;
}

// what's typed, completed in place to a site or page as the address bar does: one that was typed
// in before or visited more than once, or a shortcut. Null when nothing fits.
function inlineCompletion(text) {
  const p = text.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "");
  if (!p || /\s/.test(p)) return null;
  const known = (c) => c.typed > 0 || c.visits > 1;
  const candidates = [];
  if (p.includes("/")) {
    // a path is typed: a page
    for (const h of settings.history && historyIndex ? historyIndex.pages : []) {
      const bare = bareUrl(h.url);
      const c = { key: bare, url: h.url, title: (h.title || "").trim(), visits: h.visitCount || 0, typed: h.typedCount || 0 };
      if (bare.toLowerCase().startsWith(p) && known(c)) candidates.push(c);
    }
  } else {
    const sites = new Map(settings.history && historyIndex ? historyIndex.sites : []);
    for (const link of settings.shortcuts ? settings.links : []) {
      try {
        const u = new URL(link.url);
        const key = u.host.replace(/^www\./i, "").toLowerCase();
        const site = sites.get(key) || { key, url: link.url, title: shortTitle(link), visits: 0, typed: 0 };
        sites.set(key, { ...site, typed: site.typed + 2 }); // a shortcut counts as typed in twice
      } catch {}
    }
    for (const site of sites.values()) if (site.key.startsWith(p) && known(site)) candidates.push(site);
  }
  if (!candidates.length) return null;
  const score = (c) => c.visits + 2 * c.typed;
  const best = candidates.reduce((a, b) => (score(b) > score(a) || (score(b) === score(a) && b.key.length < a.key.length) ? b : a));
  const fill = text + best.key.slice(p.length);
  return { kind: "history", text: best.key, url: best.url, hint: best.title, fill };
}

// what was searched for, if the address is a search engine's results page
function pastQuery(url) {
  try {
    const u = new URL(url);
    if (!SEARCH_HOSTS.test(u.hostname) || !/^\/(search)?$/.test(u.pathname)) return "";
    return (u.searchParams.get("q") || "").trim();
  } catch {
    return "";
  }
}

// one key per page or search, so the same one isn't listed twice
function suggestKey(item) {
  if (item.kind === "search") return `s:${item.text.toLowerCase()}`;
  if (item.kind === "calc") return `c:${item.text}`;
  if (item.kind === "command") return `x:${item.text}`;
  if (item.kind === "timer") return `t:${item.ms}`;
  return `u:${item.url.replace(/#.*$/, "").replace(/\/$/, "")}`;
}

async function historySuggestions(q, limit = q ? HISTORY_TYPED : HISTORY_RECENT) {
  const lower = q.toLowerCase();
  const plain = lower.replace(/^https?:\/\//, "").replace(/^www\./, ""); // to match addresses with
  await loadHistory();
  let found = historyIndex.pages;
  if (!q) {
    const since = Date.now() - 7 * 864e5;
    found = found.filter((h) => (h.lastVisitTime || 0) >= since);
  } else if (q.length >= 3) {
    // older pages than were read up front
    const more = await chrome.history.search({ text: q, startTime: 0, maxResults: 100 }).catch(() => []);
    found = [...found, ...more];
  }
  const starts = (text) => text.startsWith(lower) || text.split(/\s+/).some((w) => w.startsWith(lower));
  const seen = new Set();
  const scored = [];
  for (const h of found) {
    if (!/^https?:/i.test(h.url)) continue;
    const query = pastQuery(h.url);
    const title = (h.title || "").trim();
    const bare = bareUrl(h.url);
    // a page without a title shows its address, and then needs no hint
    const item = query
      ? { kind: "search", text: query, past: true }
      : { kind: "history", text: title || bare, url: h.url, hint: title ? bare : "" };
    const key = suggestKey(item);
    if (seen.has(key)) continue;
    let prefix = false;
    if (q) {
      // keep only what has the typed text in it; for one or two letters, at the start of a word
      const text = item.text.toLowerCase();
      const addr = bare.toLowerCase();
      prefix = starts(text) || (!query && !!plain && addr.startsWith(plain));
      const inside = query ? text.includes(lower) : text.includes(lower) || (!!plain && addr.includes(plain));
      if (!(q.length < 3 ? prefix : inside)) continue;
    }
    seen.add(key);
    // a prefix match first, then the often and the typed; ties stay most recent first
    scored.push({ item, score: (prefix ? 3 : 0) + Math.log2(1 + (h.visitCount || 0)) + (h.typedCount ? 1 : 0) });
  }
  if (q) scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}

/* ---------- a line under the search bar ---------- */

// says what a command or timer just did, for a moment
let noticeTimer = 0;
function notice(text) {
  const el = $("notice");
  el.textContent = text;
  el.hidden = false;
  el.classList.remove("show");
  void el.offsetWidth; // so the animation starts over
  el.classList.add("show");
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => (el.hidden = true), 2600);
}

/* ---------- the timer ---------- */

// A duration on its own in the search bar ("25m", "1h30m", "90s", "timer 25"), then Enter: a
// countdown above the clock on every new tab, and a notification when it's up (background.js, which
// shares these names)
const TIMER_KEY = "asciiNewtab.timer"; // { endsAt, total } in chrome.storage.local
const TIMER_ALARM = "asciiNewtab.timer";
const TIMER_MAX = 24 * 3600e3;
const TIMER_SHOWN_DONE = 10 * 60e3; // "Time's up" stays this long, unless dismissed
const hasAlarms = typeof chrome !== "undefined" && !!(chrome.alarms && chrome.alarms.create);
let timerState = null;
let timerTick = 0;
let timerRang = true; // the end was marked in this tab already (or it ended before the tab opened)

const TIME_UNITS = {
  h: 3600, hr: 3600, hrs: 3600, hour: 3600, hours: 3600, jam: 3600,
  m: 60, min: 60, mins: 60, minute: 60, minutes: 60, menit: 60,
  s: 1, sec: 1, secs: 1, second: 1, seconds: 1, detik: 1,
};

// ms, when the text is a duration and nothing else; null when it isn't
function parseDuration(text) {
  let t = text.trim().toLowerCase();
  const named = /^(timer|countdown|pomodoro)\b\s*/.exec(t);
  if (named) t = t.slice(named[0].length);
  if (!t) return null;
  if (named && /^\d+([.,]\d+)?$/.test(t)) t += "m"; // "timer 25" is minutes
  const part = /(\d+(?:[.,]\d+)?)\s*([a-z]+)\s*/y;
  let seconds = 0;
  let at = 0;
  while (at < t.length) {
    part.lastIndex = at;
    const m = part.exec(t);
    if (!m || !TIME_UNITS[m[2]]) return null;
    seconds += parseFloat(m[1].replace(",", ".")) * TIME_UNITS[m[2]];
    at = part.lastIndex;
  }
  const ms = Math.round(seconds) * 1000;
  return ms >= 1000 && ms <= TIMER_MAX ? ms : null;
}

// 1500000 → "25 min", 5400000 → "1 h 30 min", 45000 → "45 s"
function timerLabel(ms) {
  const s = Math.round(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = s % 60;
  const parts = [];
  if (h) parts.push(`${h} h`);
  if (m) parts.push(`${m} min`);
  if (rest || !parts.length) parts.push(`${rest} s`);
  return parts.join(" ");
}

// time left as a clock: 24:59, 1:02:03
function clockText(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, "0");
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function timerItem(q) {
  const ms = parseDuration(q);
  if (!ms) return null;
  const running = timerState && timerState.endsAt > Date.now();
  return { kind: "timer", ms, text: `Start a ${timerLabel(ms)} timer`, hint: running ? "Replaces the one running" : "Enter" };
}

function storeTimer() {
  if (!hasChromeStorage) return;
  if (timerState) chrome.storage.local.set({ [TIMER_KEY]: timerState });
  else chrome.storage.local.remove(TIMER_KEY);
}

function startTimer(ms) {
  timerState = { endsAt: Date.now() + ms, total: ms };
  timerRang = false;
  storeTimer();
  if (hasAlarms) chrome.alarms.create(TIMER_ALARM, { when: timerState.endsAt });
  chrome.notifications?.clear?.(TIMER_ALARM);
  renderTimer(true);
  notice(`Timer set for ${timerLabel(ms)}`);
}

function stopTimer() {
  timerState = null;
  storeTimer();
  if (hasAlarms) chrome.alarms.clear(TIMER_ALARM);
  renderTimer();
}

// the pill above the clock: a ring that empties and the time left, then "Time's up"
function renderTimer(fresh = false) {
  const el = $("timer");
  clearTimeout(timerTick);
  if (!timerState) {
    el.hidden = true;
    return;
  }
  const left = timerState.endsAt - Date.now();
  if (left <= -TIMER_SHOWN_DONE) return stopTimer();
  const done = left <= 0;
  if (el.hidden || fresh) {
    el.hidden = false;
    if (!reducedMotion.matches)
      el.animate(
        [
          { opacity: 0, scale: 0.8, translate: "0 6px" },
          { opacity: 1, scale: 1, translate: "0 0" },
        ],
        { duration: 420, easing: "cubic-bezier(0.2, 0.9, 0.25, 1.2)" },
      );
  }
  el.classList.toggle("done", done);
  $("timerText").textContent = done ? "Time's up" : clockText(left);
  $("timerLeft").style.strokeDashoffset = String(done ? 100 : 100 * (1 - left / timerState.total));
  el.setAttribute("aria-label", done ? "Timer: time's up" : `Timer: ${timerLabel(Math.ceil(left / 1000) * 1000)} left`);
  if (done && !timerRang) {
    timerRang = true;
    timesUp();
  }
  // next at the turn of the second, so the seconds tick evenly
  timerTick = setTimeout(() => renderTimer(), done ? 30e3 : (left % 1000) + 20);
}

// the countdown ends with this tab open: the pill rings out and the animals scatter from it
function timesUp() {
  const el = $("timer");
  const r = el.getBoundingClientRect();
  if (!reducedMotion.matches)
    el.animate([{ scale: 1 }, { scale: 1.16, offset: 0.3 }, { scale: 0.96, offset: 0.6 }, { scale: 1 }], { duration: 640, easing: "ease-out" });
  startleAround(r, { x: r.left + r.width / 2, y: r.top + r.height / 2 }, [255, 196, 92]);
}

async function loadTimer() {
  if (!hasChromeStorage) return;
  const { [TIMER_KEY]: saved } = await chrome.storage.local.get(TIMER_KEY);
  timerState = saved && saved.endsAt && saved.total ? saved : null;
  timerRang = !timerState || timerState.endsAt <= Date.now(); // ended before this tab: no fanfare
  renderTimer();
}

/* ---------- "@tabs", "@bookmarks", "@history": one place searched ---------- */

const SCOPES = [
  { key: "tabs", text: "Search open tabs", icon: "squares", has: () => hasTabs, find: (q) => tabSuggestions(q, MAX_SUGGESTIONS) },
  { key: "bookmarks", text: "Search bookmarks", icon: "star", has: () => hasBookmarks, find: (q) => bookmarkSuggestions(q, MAX_SUGGESTIONS) },
  { key: "history", text: "Search history", icon: "clock", has: () => hasHistory, find: (q) => historySuggestions(q, MAX_SUGGESTIONS) },
];

// "@tabs gmail" → { scope, q: "gmail" }; "@tabs" alone too
function scopeOf(text) {
  const m = /^@([a-z]+)(?:\s+(.*))?$/i.exec(text.trimStart());
  const scope = m && SCOPES.find((S) => S.key === m[1].toLowerCase() && S.has());
  return scope ? { scope, q: (m[2] || "").trim() } : null;
}

// "@" or "@bo": the places to pick from, each put in the box by Enter or Tab
function scopePicks(text) {
  const m = /^@([a-z]*)$/i.exec(text.trim());
  if (!m) return null;
  const start = m[1].toLowerCase();
  return SCOPES.filter((S) => S.has() && S.key.startsWith(start)).map((S) => ({ kind: "command", text: S.text, hint: `@${S.key}`, icon: S.icon, complete: `@${S.key} ` }));
}

/* ---------- the link you copied ---------- */

// read only as the list opens with nothing typed, and only kept for that list
async function clipboardLink() {
  let text = "";
  try {
    text = (await navigator.clipboard.readText()).trim();
  } catch {
    return null; // no permission, or the page isn't focused
  }
  if (!text || text.length > 2048) return null;
  const url = shortcutUrl(text);
  return url ? { kind: "clipboard", text: "Link you copied", url, hint: bareUrl(url) } : null;
}

/* ---------- workspaces: sites that open together ---------- */

const hasGroups = typeof chrome !== "undefined" && !!(chrome.tabs && chrome.tabs.group && chrome.tabGroups);
let renderWorkspaceList = () => {};

// every site in its own tab, this one taking the first; grouped under the workspace's name
async function openWorkspace(w) {
  if (!w.urls.length) return notice(`"${w.name}" has no sites yet`);
  if (!hasTabs) return (window.location.href = w.urls[0]);
  const me = await chrome.tabs.getCurrent();
  const ids = [me.id];
  for (const url of w.urls.slice(1)) {
    const tab = await chrome.tabs.create({ url, active: false, windowId: me.windowId, index: me.index + ids.length });
    ids.push(tab.id);
  }
  if (hasGroups && ids.length > 1) {
    try {
      const group = await chrome.tabs.group({ tabIds: ids });
      await chrome.tabGroups.update(group, { title: w.name, collapsed: false });
    } catch {
      /* the tabs open ungrouped */
    }
  }
  await chrome.tabs.update(me.id, { url: w.urls[0] });
}

// the sites open in this window, as a workspace called `name` (one of that name is replaced)
async function saveWorkspace(name) {
  name = name.trim().slice(0, 40);
  if (!name) return;
  const me = await chrome.tabs.getCurrent();
  const tabs = await chrome.tabs.query({ windowId: me.windowId });
  const urls = [...new Set(tabs.map((t) => t.url || "").filter((u) => /^https?:/i.test(u)))].slice(0, MAX_WORKSPACE_SITES);
  if (!urls.length) return notice("No sites open in this window to save");
  const same = settings.workspaces.find((w) => w.name.toLowerCase() === name.toLowerCase());
  if (same) same.urls = urls;
  else if (settings.workspaces.length >= MAX_WORKSPACES) return notice(`That's the most workspaces there can be (${MAX_WORKSPACES})`);
  else settings.workspaces.push({ id: newId(), name, urls });
  saveSettings();
  renderWorkspaceList();
  notice(`${same ? "Updated" : "Saved"} "${name}": ${urls.length} site${urls.length > 1 ? "s" : ""}`);
}

async function openTabCount() {
  if (!hasTabs) return 0;
  const me = await chrome.tabs.getCurrent().catch(() => null);
  const tabs = await chrome.tabs.query(me ? { windowId: me.windowId } : { currentWindow: true }).catch(() => []);
  return new Set(tabs.map((t) => t.url || "").filter((u) => /^https?:/i.test(u))).size;
}

/* ---------- commands: ">" in the search bar ---------- */

// the browser's own pages; chrome:// opens only through chrome.tabs (Brave takes it for brave://)
const BROWSER_PAGES = [
  { text: "Downloads", url: "chrome://downloads", icon: "download", keys: "files", top: 1 },
  { text: "History", url: "chrome://history", icon: "clock", keys: "browsing visited", top: 1 },
  { text: "Extensions", url: "chrome://extensions", icon: "puzzle", keys: "addons plugins", top: 1 },
  { text: "Bookmarks manager", url: "chrome://bookmarks", icon: "star", keys: "favorites" },
  { text: "Browser settings", url: "chrome://settings", icon: "external", keys: "preferences options" },
  { text: "Clear browsing data", url: "chrome://settings/clearBrowserData", icon: "trash", keys: "cache cookies delete" },
];

// an animal's little picture for its row, drawn once
const animalPictures = new Map();
function animalPicture(A) {
  if (!animalPictures.has(A.id)) animalPictures.set(A.id, portrait(A, 12, 3).toDataURL());
  const img = document.createElement("img");
  img.className = "sg-animal";
  img.src = animalPictures.get(A.id);
  img.alt = "";
  return img;
}

function toggleSetting(key, label) {
  settings[key] = !settings[key];
  saveSettings();
  onSettingChanged(key);
  syncTweaks();
  notice(`${label}: ${settings[key] ? "on" : "off"}`);
}

// tabs open on the same page as another, to close: the one in view, or used last, stays.
// Pinned tabs and this new tab are never closed.
function duplicateTabs(tabs) {
  const groups = new Map();
  for (const tab of tabs) {
    if (!/^https?:/i.test(tab.url || "")) continue;
    const key = tab.url.replace(/#.*$/, "").replace(/\/$/, "");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(tab);
  }
  const extra = [];
  for (const same of groups.values()) {
    if (same.length < 2) continue;
    same.sort((a, b) => b.pinned - a.pinned || b.active - a.active || (b.lastAccessed || 0) - (a.lastAccessed || 0));
    extra.push(...same.slice(1).filter((t) => !t.pinned));
  }
  return extra;
}

// Everything ">" can do, ranked by what's typed after it: every word has to start a word of the
// command (or of its keys). With nothing typed yet, the likely ones (`top`).
async function commandSuggestions(q) {
  const list = [];
  const add = (cmd) => list.push({ kind: "command", ...cmd });
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);

  if (timerState && timerState.endsAt > Date.now()) {
    const left = clockText(timerState.endsAt - Date.now());
    add({ text: "Stop the timer", hint: `${left} left`, keys: "cancel countdown", icon: "stop", top: 4, run: stopTimer });
  }
  for (const w of settings.workspaces) {
    const n = w.urls.length;
    add({ text: `Open ${w.name}`, hint: `${n} site${n === 1 ? "" : "s"}`, keys: "workspace space", icon: "rectangleStack", top: 2, run: () => openWorkspace(w) });
  }
  if (hasTabs) {
    if (words[0] === "save" && words.length > 1) {
      const name = q.trim().slice(4).trim();
      const n = await openTabCount();
      add({ text: `Save ${n} open site${n === 1 ? "" : "s"} as "${name}"`, hint: "Workspace", keys: `save workspace ${name.toLowerCase()}`, icon: "rectangleStack", run: () => saveWorkspace(name) });
    } else {
      add({ text: "Save open tabs as a workspace…", hint: "Type its name after save", keys: "workspace space", icon: "rectangleStack", complete: ">save " });
    }
  }
  add({ text: "Settings", keys: "preferences options customize", icon: "adjustments", top: 1, run: () => openSettings() });
  add({ text: "Guide", hint: "Everything this page can do", keys: "help features how", icon: "book", top: 1, run: () => openSettings("guide") });
  for (const T of TABS) if (T.id !== "guide") add({ text: `Settings: ${T.label}`, keys: "preferences", icon: T.icon, run: () => openSettings(T.id) });
  for (const min of [5, 25, 50]) {
    add({ text: `Timer: ${min} min`, keys: "countdown pomodoro focus", icon: "clock", top: min === 25 ? 1 : 0, run: () => startTimer(min * 60e3) });
  }
  ANIMALS.forEach((A, n) => {
    const hint = A.id === current ? "Showing now" : `Key ${(n + 1) % 10}`;
    add({ text: `Animal: ${A.label}`, hint, keys: "switch scene", picture: A, run: () => (switchAnimal(A.id), syncTweaks()) });
  });
  add({ text: "Random animal each new tab", hint: settings.random ? "On" : "Off", keys: "shuffle toggle", icon: "sparkles", run: () => toggleSetting("random", "Random animal") });
  // the scene, now: a show of fireworks, snow or rain switched on or off in this tab
  add({
    text: "Fireworks",
    hint: "A show, now",
    keys: "celebrate party new year",
    icon: "sparkles",
    run: () => {
      showUntil = simTime + 6;
      nextRocket = 0;
    },
  });
  const sceneToggle = (kind, on, off, keys) => {
    const now = kind === "snow" ? scene.snow > 0 : scene.rain > 0;
    add({
      text: now ? off : on,
      hint: "In this tab",
      keys,
      icon: kind === "snow" ? "snowflake" : "cloud",
      run: () => {
        overrides[kind] = !now;
        updateScene();
      },
    });
  };
  sceneToggle("snow", "Let it snow", "Stop the snow", "weather winter christmas");
  sceneToggle("rain", "Make it rain", "Stop the rain", "weather storm shower");
  add({
    text: settings.shortcuts ? "Hide shortcuts" : "Show shortcuts",
    keys: "tiles toggle",
    icon: "squares",
    run: () => toggleSetting("shortcuts", "Shortcuts"),
  });

  for (const L of LAYOUTS) {
    add({
      text: `Layout: ${L.label}`,
      hint: L.value === settings.layout ? "In use" : "",
      keys: "arrange look style theme",
      icon: "squares",
      run: () => {
        settings.layout = L.value;
        saveSettings();
        onSettingChanged("layout");
        syncTweaks();
      },
    });
  }

  if (hasTabs) {
    for (const page of BROWSER_PAGES) add({ ...page, hint: page.url.replace("chrome://", ""), run: () => chrome.tabs.update({ url: page.url }) });
    const me = await chrome.tabs.getCurrent().catch(() => null);
    const tabs = (await chrome.tabs.query({}).catch(() => [])).filter((t) => t.id !== me?.id);
    const extra = duplicateTabs(tabs);
    add({
      text: "Close duplicate tabs",
      hint: extra.length ? `${extra.length} open` : "None open",
      keys: "dedupe same clean",
      icon: "duplicate",
      top: extra.length ? 2 : 0,
      run: async () => {
        if (extra.length) await chrome.tabs.remove(extra.map((t) => t.id));
        notice(extra.length ? `Closed ${extra.length} duplicate tab${extra.length > 1 ? "s" : ""}` : "No duplicate tabs open");
      },
    });
    // tabs playing sound, or muted, to mute or unmute
    for (const tab of tabs) {
      const muted = !!tab.mutedInfo?.muted;
      if (!tab.audible && !muted) continue;
      const name = tab.title || bareUrl(tab.url || "");
      add({
        text: `${muted ? "Unmute" : "Mute"}: ${name}`,
        hint: linkHost(tab.url || ""),
        keys: `sound audio silence ${linkHost(tab.url || "")}`,
        icon: muted ? "speakerOff" : "speaker",
        top: muted ? 0 : 3,
        run: async () => {
          await chrome.tabs.update(tab.id, { muted: !muted });
          notice(`${muted ? "Unmuted" : "Muted"} ${linkHost(tab.url || "") || name}`);
        },
      });
    }
    // pinning needs the tab's name: "pin gmail"
    if (/^(un)?pin$/.test(words[0] || "")) {
      const rest = words.slice(1).join(" ");
      if (!rest) add({ text: "Pin a tab…", hint: "Type its name after pin", keys: "unpin", icon: "pin", complete: ">pin " });
      else {
        for (const tab of tabs.filter((t) => /^https?:/i.test(t.url || "") && textMatch(rest, t.title || "", t.url)).slice(0, 5)) {
          add({
            text: `${tab.pinned ? "Unpin" : "Pin"}: ${tab.title || bareUrl(tab.url)}`,
            hint: linkHost(tab.url),
            keys: `${(tab.title || "").toLowerCase()} ${linkHost(tab.url)}`,
            icon: "pin",
            run: async () => {
              await chrome.tabs.update(tab.id, { pinned: !tab.pinned });
              notice(`${tab.pinned ? "Unpinned" : "Pinned"} ${linkHost(tab.url)}`);
            },
          });
        }
      }
    }
  }

  const scored = [];
  list.forEach((item, i) => {
    let score = 0;
    if (!words.length) score = item.top || 0;
    else {
      const hay = `${item.text} ${item.keys || ""}`.toLowerCase().split(/[\s:·,.()\-–]+/).filter(Boolean);
      for (const w of words) {
        const at = hay.findIndex((h) => h.startsWith(w));
        if (at < 0) {
          score = 0;
          break;
        }
        score += at === 0 ? 3 : 1;
      }
    }
    if (score > 0) scored.push({ item, score, i });
  });
  scored.sort((a, b) => b.score - a.score || a.i - b.i);
  return scored.map((s) => s.item);
}

/* ---------- most visited sites, offered as shortcuts ---------- */

const hasTopSites = typeof chrome !== "undefined" && !!(chrome.topSites && chrome.topSites.get);
let topSitesLoad = null;
let topSitesAt = 0; // read again after a minute: the browser's list catches up with the history
let offering = false; // offers stay up in this tab once shown, so taking one leaves the others
let offerGen = 0;

function loadTopSites() {
  if (Date.now() - topSitesAt > 60e3) topSitesLoad = null;
  if (!topSitesLoad) topSitesAt = Date.now();
  topSitesLoad ??= chrome.topSites
    .get()
    .then((list) => list.filter((site) => /^https?:/i.test(site.url)))
    .catch(() => []);
  return topSitesLoad;
}

// a site's name for a tile: its title when short, else its address
function siteName(site) {
  const title = (site.title || "").trim();
  return title && title.length <= 18 ? title : linkHost(site.url);
}

// the most visited sites that aren't shortcuts yet
async function topSiteOffers(n) {
  if (!hasTopSites || n <= 0) return [];
  const have = new Set(settings.links.map((l) => bareUrl(l.url)));
  return (await loadTopSites()).filter((site) => !have.has(bareUrl(site.url))).slice(0, n);
}

// a see-through tile that adds the site, rather than opening it
function offerTile(site) {
  const name = siteName(site);
  const b = document.createElement("button");
  b.type = "button";
  b.className = "shortcut offer";
  b.title = `Add ${name} to your shortcuts`;
  b.setAttribute("aria-label", b.title);
  const plate = linkPlate({ id: "", title: name, url: site.url, icon: "auto", glyph: "", color: "" });
  const plus = document.createElement("span");
  plus.className = "offer-plus";
  plus.append(icon("plus", 10, 3));
  plate.append(plus);
  const label = document.createElement("span");
  label.className = "sc-label";
  label.textContent = name;
  b.append(plate, label);
  b.addEventListener("click", () => {
    addLink(site.url, name);
    notice(`Added ${name} to your shortcuts`);
  });
  return b;
}

// one row of the list; for a search, what Google adds to the typed text is in bold
function suggestionRow(item, i, typed) {
  const row = document.createElement("div");
  row.className = "suggest-item";
  row.id = `sg${i}`;
  row.dataset.i = i;
  row.setAttribute("role", "option");
  row.setAttribute("aria-selected", "false");
  const label = document.createElement("span");
  label.className = "sg-text";
  if (item.kind === "search") {
    row.append(icon(item.past ? "clock" : "magnifier", 16));
    if (typed && item.text.toLowerCase().startsWith(typed.toLowerCase())) {
      const rest = document.createElement("b");
      rest.textContent = item.text.slice(typed.length);
      label.append(item.text.slice(0, typed.length), rest);
    } else {
      label.textContent = item.text;
    }
    row.append(label);
    return row;
  }
  const hint = document.createElement("span");
  hint.className = "sg-hint";
  if (item.kind === "command" || item.kind === "timer") {
    row.classList.add("sg-cmd");
    row.append(item.picture ? animalPicture(item.picture) : icon(item.kind === "timer" ? "clock" : item.icon, 16));
    label.textContent = item.text;
    hint.textContent = item.hint || "";
    row.append(label);
    if (item.hint) row.append(hint);
    return row;
  }
  if (item.kind === "calc") {
    // the answer, with Enter to copy it
    row.classList.add("sg-calc");
    row.append(icon("calculator", 16));
    const answer = document.createElement("b");
    answer.textContent = item.text;
    label.append(answer);
    hint.textContent = "Enter to copy";
    row.append(label, hint);
    return row;
  }
  row.append(siteIcon(item.url));
  label.textContent = item.text;
  row.append(label);
  if (item.kind === "keyword") {
    hint.classList.add("sg-tab");
    const key = document.createElement("kbd");
    key.textContent = "Tab";
    hint.append(key);
  } else if (item.kind === "tab" || item.kind === "closed") {
    hint.classList.add("sg-badge");
    hint.textContent = item.kind === "tab" ? "Switch to tab" : "Reopen";
  } else if (item.kind === "bookmark") {
    hint.append(icon("star", 12, 1.8), item.hint);
  } else {
    hint.textContent = item.hint || "";
  }
  if (hint.childNodes.length) row.append(hint);
  return row;
}

let refreshSuggestions = () => {};
let quietFocus = false;

function setupComposer() {
  const form = $("composer");
  const input = $("query");
  const box = $("suggest");
  let typed = ""; // what was typed, before the arrow keys put a suggestion in its place
  let items = [];
  let active = -1; // the highlighted row; -1 is the typed text
  let pending = null;
  let timer = 0;
  let gen = 0; // bumped on every update, so a late answer for older text is dropped
  // what a keyword turned the box into: { key, value, url }, its address, opened as is by Enter; or
  // with `search` (its address with %s), a search of that site, the box empty for what to look for
  let pinned = null;
  const composer = form;
  const badge = $("composerSite");
  const placeholder = input.placeholder;

  // the bar wears the site's icon and colour while its address is in the box, or its search is on
  const syncPin = () => {
    const on = !!pinned && input.value.startsWith(pinned.value);
    composer.classList.toggle("pinned", on);
  };

  // back to the plain search box, with the keyword that was typed
  const unpin = () => {
    release();
    input.value = pinned.key;
    pinned = null;
    input.placeholder = placeholder;
    syncPin();
    update();
  };

  const fxLayer = $("composerFx");
  let rowsEnter = false; // the next list drawn comes in row by row (after a keyword's Tab)
  const spring = "cubic-bezier(0.2, 0.9, 0.25, 1)";
  const radiusOf = (el) => parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;

  // a ring that runs out `d` px from `host` (the bar or the chip) and fades. Its corners stay
  // concentric with the host's: at every moment its radius is the host's plus how far it has come.
  const ringOut = (host, r, d, { delay = 0, duration = 640, peak = 1 } = {}) => {
    const ring = document.createElement("span");
    ring.className = "fx-ring";
    host.append(ring);
    const at = (t, opacity) => ({ top: `${-d * t}px`, right: `${-d * t}px`, bottom: `${-d * t}px`, left: `${-d * t}px`, borderRadius: `${r + d * t}px`, opacity });
    ring
      .animate([at(0, 0), { ...at(0.12, peak), offset: 0.12 }, at(1, 0)], { duration, delay, easing: "cubic-bezier(0.15, 0.75, 0.3, 1)" })
      .finished.finally(() => ring.remove());
  };

  // A keyword hits the bar. The keyword as typed flies into the chip, which pops up with the site's
  // icon and sends a ring out; the bar dips and springs back while its colour sweeps in from the
  // chip, a band of light running ahead; two rings run out from the bar; the address (or the
  // site search's placeholder) slides in, and the suggestions come in row by row.
  const impact = (url, typedKey) => {
    const src = faviconUrl(url);
    const rgb = siteColorsNow.get(src) || NEUTRAL_GLOW;
    composer.style.setProperty("--site", rgb);
    siteColor(url).then((late) => {
      if (pinned && pinned.url === url) composer.style.setProperty("--site", late);
    });
    badge.replaceChildren(siteIcon(url));
    syncPin();
    if (reducedMotion.matches) return;
    rowsEnter = true;
    const R = radiusOf(composer);
    const lead = badge.parentElement;
    // the animals near the bar scatter as it lands, and the ground ripples out from the chip
    const chip = lead.getBoundingClientRect();
    setTimeout(
      () => startleAround(composer.getBoundingClientRect(), { x: chip.left + chip.width / 2, y: chip.top + chip.height / 2 }, rgb.split(" ").map(Number)),
      170,
    );

    // the typed keyword, from where it sat in the box into the chip
    if (typedKey) {
      const ghost = document.createElement("span");
      ghost.className = "fx-ghost";
      ghost.textContent = typedKey;
      const bar = composer.getBoundingClientRect();
      const from = input.getBoundingClientRect().left - bar.left;
      ghost.style.left = `${from}px`;
      composer.append(ghost);
      const chip = lead.getBoundingClientRect();
      const to = chip.left - bar.left + chip.width / 2 - from - ghost.offsetWidth / 2;
      ghost
        .animate(
          [
            { transform: "translateX(0) scale(1)", opacity: 1, filter: "blur(0)" },
            { transform: `translateX(${to}px) scale(0.35)`, opacity: 0, filter: "blur(3px)" },
          ],
          { duration: 230, easing: "cubic-bezier(0.5, 0, 0.75, 0.4)", fill: "backwards" },
        )
        .finished.finally(() => ghost.remove());
    }

    // the chip pops as the keyword lands in it, and rings out
    badge.animate(
      [
        { scale: 0.2, rotate: "-30deg", opacity: 0 },
        { scale: 1.2, rotate: "8deg", opacity: 1, offset: 0.5 },
        { scale: 0.95, rotate: "-2deg", offset: 0.78 },
        { scale: 1, rotate: "0deg", opacity: 1 },
      ],
      { duration: 560, delay: 150, easing: spring, fill: "backwards" },
    );
    ringOut(lead, radiusOf(badge), 9, { delay: 210, duration: 520 });

    // the bar takes the hit
    composer.animate(
      [{ scale: 1 }, { scale: 0.972, offset: 0.16 }, { scale: 1.014, offset: 0.48 }, { scale: 0.997, offset: 0.76 }, { scale: 1 }],
      { duration: 560, delay: 170, easing: "ease-out" },
    );

    // its colour sweeps in from the chip, concentric corners and all, a band of light ahead of it
    const g = 40; // how far the glow around the bar reaches, revealed with it
    composer.animate(
      { clipPath: [`inset(${-g}px 100% ${-g}px ${-g}px round ${R + g}px)`, `inset(${-g}px ${-g}px ${-g}px ${-g}px round ${R + g}px)`] },
      { duration: 620, delay: 190, easing: spring, pseudoElement: "::after", fill: "backwards" },
    );
    const sweep = document.createElement("span");
    sweep.className = "fx-sweep";
    fxLayer.append(sweep);
    const w = composer.offsetWidth;
    sweep
      .animate([{ translate: `${-0.4 * w}px 0`, opacity: 1 }, { translate: `${w}px 0`, opacity: 0.6 }], {
        duration: 720,
        delay: 190,
        easing: "cubic-bezier(0.3, 0.6, 0.3, 1)",
        fill: "backwards",
      })
      .finished.finally(() => sweep.remove());

    // and two rings run out from it
    ringOut(composer, R, 16, { delay: 200, duration: 640 });
    ringOut(composer, R, 34, { delay: 290, duration: 860, peak: 0.55 });

    // what's in the box now slides in after the keyword left it
    input.animate(
      [
        { opacity: 0, translate: "-10px 0", filter: "blur(5px)" },
        { opacity: 1, translate: "0 0", filter: "blur(0)" },
      ],
      { duration: 360, delay: 200, easing: spring, fill: "backwards" },
    );
  };

  // the way back: the chip drops out, the colour slides back into where it came from, the keyword
  // returns to the box
  const release = () => {
    if (reducedMotion.matches) return;
    const R = radiusOf(composer);
    const g = 40;
    badge.animate(
      [
        { scale: 1, rotate: "0deg", opacity: 1 },
        { scale: 0.3, rotate: "-25deg", opacity: 0 },
      ],
      { duration: 220, easing: "cubic-bezier(0.5, 0, 0.75, 0)" },
    );
    composer.animate(
      [
        { clipPath: `inset(${-g}px ${-g}px ${-g}px ${-g}px round ${R + g}px)`, opacity: 1 },
        { clipPath: `inset(${-g}px 100% ${-g}px ${-g}px round ${R + g}px)`, opacity: 1 },
      ],
      { duration: 300, easing: "cubic-bezier(0.5, 0, 0.75, 0)", pseudoElement: "::after" },
    );
    composer.animate([{ scale: 1 }, { scale: 0.988, offset: 0.4 }, { scale: 1 }], { duration: 300, easing: "ease-out" });
    input.animate(
      [
        { opacity: 0, translate: "-8px 0", filter: "blur(3px)" },
        { opacity: 1, translate: "0 0", filter: "blur(0)" },
      ],
      { duration: 260, delay: 60, easing: spring, fill: "backwards" },
    );
  };

  const close = () => {
    box.hidden = true;
    active = -1;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  };

  const show = (list, first) => {
    items = list.slice(0, MAX_SUGGESTIONS);
    const q = typed.trim();
    box.replaceChildren(...items.map((item, i) => suggestionRow(item, i, q)));
    box.hidden = !items.length || document.activeElement !== input;
    input.setAttribute("aria-expanded", String(!box.hidden));
    active = first && items[0] === first ? 0 : -1;
    for (const row of box.children) row.setAttribute("aria-selected", String(Number(row.dataset.i) === active));
    if (rowsEnter && items.length) {
      rowsEnter = false;
      [...box.children].forEach((row, i) =>
        row.animate(
          [
            { opacity: 0, translate: "0 -6px" },
            { opacity: 1, translate: "0 0" },
          ],
          { duration: 280, delay: 160 + i * 28, easing: spring, fill: "backwards" },
        ),
      );
    }
    if (active === 0) input.setAttribute("aria-activedescendant", "sg0");
    else input.removeAttribute("aria-activedescendant");
  };

  // ">" first: the commands, and only those
  const commanding = () => settings.commands && !pinned && input.value.trimStart().startsWith(">");
  // "@tabs" and the like: one place searched, its icon where the magnifier was
  const scopeIcon = $("composerScopeIcon");
  const syncCommanding = () => {
    composer.classList.toggle("commanding", commanding());
    const sc = !pinned && scopeOf(input.value);
    composer.classList.toggle("scoped", !!sc);
    if (sc) scopeIcon.setAttribute("d", ICONS[sc.scope.icon]);
  };

  // a keyword's site, a timer, the completed site or a sum's answer first, then open tabs,
  // shortcuts, bookmarks, history and the search engine's completions; before anything is typed,
  // closed tabs and recent history. Nothing is listed twice. Searching one site, only the engine's
  // completions, searched there.
  const update = (ev) => {
    // typing on at the end of the text completes it in place, as the address bar does
    const extend = ev?.type === "input" && ev.inputType === "insertText" && input.selectionStart === input.value.length;
    typed = input.value;
    clearTimeout(timer);
    pending?.abort();
    const q = typed.trim();
    const seq = ++gen;
    if (commanding()) {
      commandSuggestions(q.slice(1).trim()).then((list) => {
        if (seq === gen) show(list, list[0]); // the best match is picked, for Enter
      });
      return;
    }
    const scoped = !pinned && scopeOf(typed);
    if (scoped) {
      scoped.scope
        .find(scoped.q)
        .then((list) => seq === gen && show(list, list[0]))
        .catch(() => {});
      return;
    }
    const picks = !pinned && scopePicks(typed);
    if (picks && picks.length) return show(picks, picks[0]);
    const mode = !!pinned?.search;
    const links = q && !mode && settings.shortcuts ? linkSuggestions(q) : [];
    const kw = mode ? null : keywordFor(q);
    const kwItem = kw ? keywordItem(kw) : null;
    if (kw) siteColor(keywordHome(kw)); // read now, so the flash on Tab has it
    const answer = q && !mode && settings.calc && typeof quickAnswer === "function" ? quickAnswer(q) : null;
    const countdown = q && !mode && settings.timer ? timerItem(q) : null;
    let fill = null;
    let hist = [];
    let tabs = [];
    let marks = [];
    let closed = [];
    let clip = null;
    let web = q && settings.suggest ? cachedSuggestions(q) || [] : [];
    const complete = () => {
      if (!extend || mode || kw || countdown || fill || seq !== gen || input.value !== typed) return; // a keyword waits for Tab
      fill = inlineCompletion(typed);
      if (!fill) return;
      input.value = fill.fill;
      input.setSelectionRange(typed.length, fill.fill.length); // the added part, replaced by the next letter
    };
    const render = () => {
      if (seq !== gen || input.value !== (fill ? fill.fill : typed)) return;
      const seen = new Set();
      const list = [kwItem, countdown, fill, answer, clip, ...tabs, ...links, ...marks, ...closed, ...hist, ...web];
      show(
        list.filter((s) => s && !seen.has(suggestKey(s)) && seen.add(suggestKey(s))),
        countdown || fill || answer, // highlighted, so Enter takes it
      );
    };
    complete(); // at once when the history was read already, so the added part doesn't flicker
    // the browser answers in a few ms: wait for all of it, so no rows pop in above the others
    const asks = [];
    if (!mode) {
      if (settings.history && hasHistory) asks.push(historySuggestions(q).then((h) => (hist = h)));
      if (q && settings.tabs && hasTabs) asks.push(tabSuggestions(q).then((t) => (tabs = t)));
      if (q && settings.bookmarks && hasBookmarks) asks.push(bookmarkSuggestions(q).then((b) => (marks = b)));
      if (!q && settings.closedTabs && hasSessions) asks.push(closedSuggestions().then((c) => (closed = c)));
      if (!q && settings.pasteGo) asks.push(clipboardLink().then((c) => (clip = c)));
    }
    if (asks.length) {
      Promise.all(asks.map((a) => a.catch(() => {}))).then(() => {
        complete();
        render();
      });
    } else {
      render();
    }
    if (!q || !settings.suggest || cachedSuggestions(q)) return;
    timer = setTimeout(() => {
      pending = new AbortController();
      webSuggestions(q, pending.signal)
        .then((w) => {
          web = w;
          render();
        })
        .catch(() => {}); // offline or blocked: the shortcuts and history alone
    }, 120);
  };

  const select = (i) => {
    active = i;
    for (const row of box.children) row.setAttribute("aria-selected", String(Number(row.dataset.i) === i));
    const item = items[i];
    // what's typed stays as it is for commands, timers and a search of one place
    const stays = !item || item.kind === "command" || item.kind === "timer" || !!scopeOf(typed);
    input.value = stays ? typed : item.fill || (item.kind === "search" ? item.text : item.kind === "calc" ? item.value : item.url);
    if (item?.fill) input.setSelectionRange(typed.length, item.fill.length);
    if (item) input.setAttribute("aria-activedescendant", `sg${i}`);
    else input.removeAttribute("aria-activedescendant");
    syncPin();
  };

  // Enter on an answer copies it, and says so in its row
  const copyAnswer = (item) => {
    navigator.clipboard
      .writeText(item.value)
      .then(() => {
        const hint = box.querySelector(`[data-i="${items.indexOf(item)}"] .sg-hint`);
        if (hint) hint.textContent = "Copied";
      })
      .catch(() => {});
  };

  const go = (item) => {
    if (item.kind === "calc") return copyAnswer(item);
    if (item.complete) {
      // a command that needs more: it goes in the box, to type the rest
      input.value = item.complete;
      syncCommanding();
      update();
      return;
    }
    if (item.kind === "command" || item.kind === "timer") {
      close();
      input.value = typed = "";
      syncCommanding();
      Promise.resolve(item.kind === "timer" ? startTimer(item.ms) : item.run()).catch(() => notice("That didn't work"));
      return;
    }
    close();
    if (item.kind === "search") {
      if (pinned?.search) window.location.href = siteSearchUrl(pinned.search, item.text);
      else runSearch(item.text);
    } else if (item.kind === "tab") switchToTab(item);
    else if (item.kind === "closed") reopenTab(item);
    else window.location.href = item.url;
  };

  refreshSuggestions = update;
  input.addEventListener("input", (ev) => {
    update(ev);
    syncPin();
    syncCommanding();
    if (input.value) watchBar(composer.getBoundingClientRect());
  });
  input.addEventListener("focus", () => {
    // the cursor put there as the page opens: no list until asked for
    if (quietFocus) {
      quietFocus = false;
      typed = input.value;
    } else update();
  });
  // a click in the box that already has the cursor opens the list again
  input.addEventListener("pointerdown", () => {
    if (document.activeElement === input && box.hidden) update();
  });
  input.addEventListener("blur", close);
  input.addEventListener("keydown", (ev) => {
    if (ev.isComposing) return;
    // a keyword, then Tab: its address goes in the box, ready for Enter
    const kw = ev.key === "Tab" && !ev.shiftKey && !ev.altKey && !ev.ctrlKey && !ev.metaKey && keywordFor(input.value);
    if (kw) {
      ev.preventDefault();
      const home = keywordHome(kw);
      if (isTemplate(kw.url)) {
        pinned = { key: input.value.trim(), value: "", url: home, search: kw.url };
        input.placeholder = `Search ${linkHost(home)}`;
      } else {
        pinned = { key: input.value.trim(), value: bareUrl(kw.url), url: kw.url };
      }
      input.value = pinned.value;
      input.setSelectionRange(input.value.length, input.value.length);
      impact(home, pinned.key);
      update();
      return;
    }
    // Tab on "@" and the like, or on ">pin": what it stands for goes in the box
    if (ev.key === "Tab" && !ev.shiftKey && !ev.altKey && !ev.ctrlKey && !ev.metaKey && !box.hidden) {
      const item = items[active] || items[0];
      if (item?.complete) {
        ev.preventDefault();
        go(item);
        return;
      }
    }
    // Backspace right after, or in an empty site search: the keyword comes back, as it was typed
    const end = input.value.length;
    if (ev.key === "Backspace" && pinned && input.value === pinned.value && input.selectionStart === end && input.selectionEnd === end) {
      ev.preventDefault();
      unpin();
      return;
    }
    if (box.hidden) {
      // the list closed: Esc ends a site search, or leaves the search box; ↓ opens the list again
      if (ev.key === "Escape" && pinned?.search) unpin();
      else if (ev.key === "Escape") input.blur();
      else if (ev.key === "ArrowDown") update();
      else return;
      ev.preventDefault();
      return;
    }
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      const n = items.length + 1; // the rows and the typed text
      select(((active + 1 + (ev.key === "ArrowDown" ? 1 : n - 1)) % n) - 1);
    } else if (ev.key === "Escape") {
      ev.preventDefault();
      input.value = typed;
      close();
    }
  });
  // pressing a row mustn't take the focus from the search box, or the list would close first
  box.addEventListener("pointerdown", (ev) => ev.preventDefault());
  box.addEventListener("click", (ev) => {
    const row = ev.target.closest(".suggest-item");
    if (row) go(items[Number(row.dataset.i)]);
  });
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const item = !box.hidden && items[active];
    if (item) return go(item);
    const text = input.value.trim();
    if (commanding() || scopeOf(text) || /^@[a-z]*$/i.test(text)) {
      // nothing picked in a command or a search of one place: its first row, never a web search
      if (items[0] && !box.hidden) go(items[0]);
      return;
    }
    if (pinned?.search) {
      // searching one site: what's typed is searched there; nothing typed opens the site
      close();
      window.location.href = text ? siteSearchUrl(pinned.search, text) : pinned.url;
    } else if (pinned && text === pinned.value) {
      close();
      window.location.href = pinned.url;
    } else if (text) runSearch(text);
  });
}

function faviconUrl(pageUrl) {
  if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.getURL) {
    const u = new URL(chrome.runtime.getURL("/_favicon/"));
    u.searchParams.set("pageUrl", pageUrl);
    u.searchParams.set("size", "64");
    return u.toString();
  }
  return "";
}

function linkHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function shortTitle(link) {
  return (link.title || "").trim() || linkHost(link.url);
}

// user-perceived characters, so an emoji built from several code points counts once
function graphemes(text) {
  if (typeof Intl !== "undefined" && Intl.Segmenter) return Array.from(new Intl.Segmenter().segment(text), (s) => s.segment);
  return Array.from(text);
}

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const isLight = (hex) => {
  const [r, g, b] = hexRgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 160;
};

// Heroicons v2, 24px outline (MIT, heroicons.com)
const ICONS = {
  plus: "M12 4.5v15m7.5-7.5h-15",
  magnifier: "m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z",
  clock: "M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  star: "M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z",
  calculator: "M8.25 6.75h7.5M8.25 12h.008v.008H8.25V12Zm0 3h.008v.008H8.25V15Zm0 3h.008v.008H8.25V18Zm3.75-6h.008v.008H12V12Zm0 3h.008v.008H12V15Zm0 3h.008v.008H12V18Zm3.75-6h.008v.008h-.008V12Zm0 3h.008v.008h-.008V15Zm0 3h.008v.008h-.008V18ZM6.75 21h10.5a2.25 2.25 0 0 0 2.25-2.25V5.25A2.25 2.25 0 0 0 17.25 3H6.75A2.25 2.25 0 0 0 4.5 5.25v13.5A2.25 2.25 0 0 0 6.75 21Z",
  globe:
    "M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0 1 12 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 0 1 3 12c0-1.605.42-3.113 1.157-4.418",
  pencil: "m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125",
  trash:
    "m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0",
  photo:
    "m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z",
  bars: "M3.75 9h16.5m-16.5 6.75h16.5",
  user: "M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z",
  sparkles:
    "M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z",
  swatch:
    "M4.098 19.902a3.75 3.75 0 0 0 5.304 0l6.401-6.402M6.75 21A3.75 3.75 0 0 1 3 17.25V4.125C3 3.504 3.504 3 4.125 3h5.25c.621 0 1.125.504 1.125 1.125v4.072M6.75 21a3.75 3.75 0 0 0 3.75-3.75V8.197M6.75 21h13.125c.621 0 1.125-.504 1.125-1.125v-5.25c0-.621-.504-1.125-1.125-1.125h-4.072M10.5 8.197l2.88-2.88c.438-.439 1.15-.439 1.59 0l3.712 3.713c.44.44.44 1.152 0 1.59l-2.879 2.88M6.75 17.25h.008v.008H6.75v-.008Z",
  adjustments:
    "M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75",
  book: "M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25",
  download: "M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3",
  external: "M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25",
  puzzle:
    "M14.25 6.087c0-.355.186-.676.401-.959.221-.29.349-.634.349-1.003 0-1.036-1.007-1.875-2.25-1.875s-2.25.84-2.25 1.875c0 .369.128.713.349 1.003.215.283.401.604.401.959a.64.64 0 0 1-.657.643 48.39 48.39 0 0 1-4.163-.3c.186 1.613.293 3.25.315 4.907a.656.656 0 0 1-.658.663c-.355 0-.676-.186-.959-.401a1.647 1.647 0 0 0-1.003-.349c-1.036 0-1.875 1.007-1.875 2.25s.84 2.25 1.875 2.25c.369 0 .713-.128 1.003-.349.283-.215.604-.401.959-.401.31 0 .555.26.532.57a48.039 48.039 0 0 1-.642 5.056c1.518.19 3.058.309 4.616.354a.64.64 0 0 0 .657-.643c0-.355-.186-.676-.401-.959a1.647 1.647 0 0 1-.349-1.003c0-1.035 1.008-1.875 2.25-1.875 1.243 0 2.25.84 2.25 1.875 0 .369-.128.713-.349 1.003-.215.283-.4.604-.4.959 0 .333.277.599.61.58a48.1 48.1 0 0 0 5.427-.63 48.05 48.05 0 0 0 .582-4.717.532.532 0 0 0-.533-.57c-.355 0-.676.186-.959.401-.29.221-.634.349-1.003.349-1.035 0-1.875-1.007-1.875-2.25s.84-2.25 1.875-2.25c.37 0 .713.128 1.003.349.283.215.604.401.96.401a.656.656 0 0 0 .658-.663 48.422 48.422 0 0 0-.37-5.36c-1.886.342-3.81.574-5.766.689a.578.578 0 0 1-.61-.58Z",
  speaker:
    "M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z",
  speakerOff:
    "M17.25 9.75 19.5 12m0 0 2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6 4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z",
  duplicate:
    "M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75",
  pin: "M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z",
  stop: "M5.25 7.5A2.25 2.25 0 0 1 7.5 5.25h9a2.25 2.25 0 0 1 2.25 2.25v9a2.25 2.25 0 0 1-2.25 2.25h-9a2.25 2.25 0 0 1-2.25-2.25v-9Z",
  moon: "M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z",
  bolt: "m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z",
  chevron: "m8.25 4.5 7.5 7.5-7.5 7.5",
  rectangleStack:
    "M6 6.878V6a2.25 2.25 0 0 1 2.25-2.25h7.5A2.25 2.25 0 0 1 18 6v.878m-12 0c.235-.083.487-.128.75-.128h10.5c.263 0 .515.045.75.128m-12 0A2.25 2.25 0 0 0 4.5 9v.878m13.5-3A2.25 2.25 0 0 1 19.5 9v.878m0 0a2.246 2.246 0 0 0-.75-.128H5.25c-.263 0-.515.045-.75.128m15 0A2.25 2.25 0 0 1 21 12v6a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 18v-6c0-.98.626-1.813 1.5-2.122",
  cloud: "M2.25 15a4.5 4.5 0 0 0 4.5 4.5H18a3.75 3.75 0 0 0 1.332-7.257 3 3 0 0 0-3.758-3.848 5.25 5.25 0 0 0-10.233 2.33A4.502 4.502 0 0 0 2.25 15Z",
  snowflake: "M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5",
  link: "M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244",
  sun: "M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z",
  squares:
    "M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z",
};

function icon(name, size, strokeWidth = 2) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  const attrs = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor" };
  Object.assign(attrs, { "stroke-width": strokeWidth, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" });
  for (const k in attrs) svg.setAttribute(k, attrs[k]);
  const path = document.createElementNS(NS, "path");
  path.setAttribute("d", ICONS[name]);
  svg.append(path);
  return svg;
}

function textInput(placeholder, label) {
  const input = document.createElement("input");
  input.type = "text";
  input.placeholder = placeholder;
  input.spellcheck = false;
  if (label) input.setAttribute("aria-label", label);
  return input;
}

// a shortcut's address: http(s) only, so a typed javascript: or data: link never becomes one
function shortcutUrl(text) {
  if (!looksLikeUrl(text)) return "";
  try {
    const u = new URL(toUrl(text));
    return /^https?:$/.test(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
}

/* ---------- glass ---------- */

// The controls float on frosted glass: a blurred, tinted backdrop with a bright rim. Plain CSS
// backdrop-filter, so it stays cheap to draw over the moving scene.

// the look every glass surface shares; tiles take their tint and frost from the Shortcuts page
function applyGlass() {
  const root = document.documentElement.style;
  root.setProperty("--lg-rim", settings.glassRim);
  root.setProperty("--lg-frost", `${settings.glassFrost}px`);
  root.setProperty("--lg-tint", settings.glassTint);
  styleShortcuts();
}

/* ---------- shortcut tiles ---------- */

const SHAPES = [
  { value: "circle", label: "Circle" },
  { value: "squircle", label: "Squircle" },
  { value: "rounded", label: "Rounded" },
  { value: "square", label: "Square" },
  { value: "hexagon", label: "Hexagon" },
  { value: "diamond", label: "Diamond" },
  { value: "leaf", label: "Leaf" },
  { value: "blob", label: "Blob" },
  { value: "none", label: "No tile" },
];

// shown in the settings preview until you add shortcuts of your own
const SAMPLE_LINKS = [
  { id: "sample1", title: "Mail", url: "https://mail.google.com/", icon: "text", glyph: "✉️", color: "" },
  { id: "sample2", title: "GitHub", url: "https://github.com/", icon: "auto", glyph: "", color: "" },
  { id: "sample3", title: "Music", url: "https://music.youtube.com/", icon: "text", glyph: "🎧", color: "" },
  { id: "sample4", title: "Docs", url: "https://docs.google.com/", icon: "auto", glyph: "", color: "" },
];

// the tile's picture: an uploaded image, the site's own icon, or an emoji / short text
function linkPlate(link) {
  const plate = document.createElement("span");
  plate.className = "sc-plate";
  if (link.color) plate.style.setProperty("--tile-color", link.color);
  const glyph = (text) => {
    const span = document.createElement("span");
    span.className = "sc-glyph";
    span.dataset.len = Math.min(graphemes(text).length, 3);
    span.textContent = text;
    return span;
  };
  const initial = () => glyph((graphemes(shortTitle(link))[0] || "?").toUpperCase());
  const src = link.icon === "image" ? media[`link:${link.id}`] : link.icon === "auto" ? faviconUrl(link.url) : "";
  if (src) {
    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.draggable = false;
    img.addEventListener("error", () => img.replaceWith(initial()), { once: true });
    plate.append(img);
  } else {
    plate.append(link.icon === "text" && link.glyph.trim() ? glyph(link.glyph.trim()) : initial());
  }
  return plate;
}

function shortcutTile(link, preview = false) {
  const a = document.createElement(preview ? "span" : "a");
  a.className = "shortcut";
  if (!preview) {
    a.href = link.url;
    a.title = link.title.trim() ? `${link.title.trim()} · ${linkHost(link.url)}` : link.url;
  }
  const label = document.createElement("span");
  label.className = "sc-label";
  label.textContent = shortTitle(link);
  a.append(linkPlate(link), label);
  return a;
}

function addTile(preview = false) {
  const add = document.createElement(preview ? "span" : "button");
  add.className = "shortcut add";
  const plate = document.createElement("span");
  plate.className = "sc-plate";
  plate.append(icon("plus", 18));
  const label = document.createElement("span");
  label.className = "sc-label";
  label.textContent = settings.links.length ? "Add" : "Add shortcut";
  add.append(plate, label);
  return add;
}

// the CSS variables and data attributes the tiles read, set on every element that holds tiles
/* ---------- layouts ---------- */

// Ways to arrange the page. All but Classic place and size the shortcuts themselves: what's in `sc`
// stands in for those settings while the layout is on, and the settings themselves are left alone.
const LAYOUTS = [
  { value: "classic", label: "Classic", about: "Everything centred. The shortcuts go where you place them, in Shortcuts.", sc: {} },
  {
    value: "aligned",
    label: "Aligned",
    about: "The greeting, search bar and shortcuts share the same two edges.",
    sc: { scPos: "below", scX: 0, scY: 0, scCols: 10, scGap: 0, scSize: 56, scLabel: "below", scLabelWidth: 56 },
  },
  {
    value: "dock",
    label: "Dock",
    about: "The shortcuts in a glass dock at the bottom. A shortcut's name shows when you point at it.",
    sc: { scPos: "bottom", scX: 0, scY: 0, scCols: 24, scGap: 4, scShape: "none", scSize: 52, scIcon: 0.58, scOpacity: 1, scLabel: "tip", scLabelBg: false, scLabelWidth: 52 },
  },
  {
    value: "clock",
    label: "Pixel clock",
    about: "The time in large digits, made of the same cells as the animals, which pass behind it.",
    sc: { scPos: "below", scX: 0, scY: 0, scCols: 8, scGap: 4, scShape: "none", scSize: 34, scIcon: 0.76, scOpacity: 1, scLabel: "below", scLabelBg: false, scLabelWidth: 78 },
  },
  {
    value: "panel",
    label: "Panel",
    about: "The greeting, search bar and shortcuts together on one pane of glass.",
    sc: { scPos: "below", scX: 0, scY: 0, scCols: 8, scGap: 0, scShape: "none", scSize: 36, scIcon: 0.84, scLabel: "below", scLabelBg: false, scLabelWidth: 84 },
  },
  {
    value: "side",
    label: "Side",
    about: "A large greeting on the left, and the rest of the page left to the animals.",
    sc: { scPos: "below", scX: 0, scY: 0, scCols: 24, scGap: 8, scShape: "none", scSize: 18, scIcon: 1, scLabel: "right", scLabelBg: false, scLabelSize: 13, scLabelWidth: 130 },
  },
];
const layoutNow = () => LAYOUTS.find((L) => L.value === settings.layout) || LAYOUTS[0];
// the settings as the layout has them
const laidOut = () => ({ ...settings, ...layoutNow().sc });

function applyLayout() {
  document.documentElement.dataset.layout = settings.layout;
  $("shortcuts").classList.toggle("glass", settings.layout === "dock" || settings.layout === "clock");
  styleShortcuts();
  renderShortcuts();
  placePixelClock();
  findShelter();
}

// Aligned: the first and last tile of a row sit on the search bar's edges, so the gap depends on how
// many there are. More than fit in a row are shared out evenly; a few stay together in the middle.
function fitShortcuts() {
  if (settings.layout !== "aligned") return;
  const size = laidOut().scSize;
  const nav = $("shortcuts");
  const n = nav.children.length;
  if (!n) return;
  const room = $("composer").offsetWidth;
  const most = Math.max(1, Math.floor((room + 14) / (size + 14)));
  const cols = Math.ceil(n / Math.ceil(n / most));
  const gap = n < 5 ? Math.min(36, (room - cols * size) / Math.max(1, cols - 1)) : (room - cols * size) / Math.max(1, cols - 1);
  nav.style.setProperty("--fit", cols);
  nav.style.setProperty("--fit-gap", `${gap}px`);
}

function styleShortcuts() {
  const s = laidOut();
  const item = s.scLabel === "below" ? Math.max(s.scSize, s.scLabelWidth) : s.scLabel === "right" ? s.scSize + 10 + s.scLabelWidth : s.scSize;
  const vars = {
    "--sc-size": `${s.scSize}px`,
    "--sc-icon": `${Math.round(s.scSize * s.scIcon)}px`,
    "--sc-item": `${item}px`,
    "--sc-cols": s.scCols,
    "--sc-gap": `${s.scGap}px`,
    "--sc-x": `${s.scX}px`,
    "--sc-y": `${s.scY}px`,
    "--sc-bg": s.scBg,
    "--sc-alpha": `${Math.round(s.scBgAlpha * 100)}%`,
    "--sc-blur": `${s.scBlur}px`,
    "--sc-shadow": s.scShadow,
    "--sc-bw": `${s.scBorder}px`,
    "--sc-border": `color-mix(in srgb, ${s.scBorderColor} ${Math.round(s.scBorderAlpha * 100)}%, transparent)`,
    "--sc-opacity": s.scOpacity,
    "--sc-hover": s.scHover,
    "--sc-label-size": `${s.scLabelSize}px`,
    "--sc-label-w": `${s.scLabelWidth}px`,
    "--sc-label-color": s.scLabelColor,
  };
  for (const el of document.querySelectorAll(".sc-live")) {
    for (const k in vars) el.style.setProperty(k, vars[k]);
    Object.assign(el.dataset, { shape: s.scShape, label: s.scLabel, font: s.scFont, gray: s.scGray ? "1" : "0", labelBg: s.scLabelBg ? "1" : "0" });
  }
}

function renderShortcuts() {
  const box = $("links");
  box.hidden = !settings.shortcuts;
  box.dataset.pos = laidOut().scPos;
  if (box.hidden) closeLinkForm(false);
  const nav = $("shortcuts");
  nav.replaceChildren();
  for (const link of settings.links) {
    const item = document.createElement("div");
    item.className = "shortcut-item";
    item.dataset.id = link.id;
    item.append(shortcutTile(link));
    nav.append(item);
  }
  renderPreview();

  // with no shortcuts yet, the most visited sites, to add with a click
  const gen = ++offerGen;
  if (settings.shortcuts && settings.topSites && (offering || !settings.links.length)) {
    topSiteOffers(6 - settings.links.length).then((sites) => {
      if (gen !== offerGen || !sites.length) return;
      offering = true;
      const before = $("linkAdd")?.closest(".shortcut-item") || null;
      for (const site of sites) {
        const item = document.createElement("div");
        item.className = "shortcut-item";
        item.append(offerTile(site));
        nav.insertBefore(item, before);
      }
      fitShortcuts();
    });
  }

  if (settings.links.length >= MAX_LINKS || !settings.scAddTile) return fitShortcuts();
  const add = addTile();
  add.type = "button";
  add.id = "linkAdd";
  add.title = "Add shortcut";
  add.setAttribute("aria-label", "Add shortcut");
  add.setAttribute("aria-controls", "linkForm");
  add.setAttribute("aria-expanded", String(!$("linkForm").hidden));
  add.addEventListener("click", () => ($("linkForm").hidden ? openLinkForm() : closeLinkForm(false)));
  const item = document.createElement("div");
  item.className = "shortcut-item";
  item.append(add);
  nav.append(item);
  fitShortcuts();
}

// the tiles as they look right now, inside the settings dialog
function renderPreview() {
  const box = $("scPreview");
  if (!box) return;
  const nav = box.firstElementChild;
  nav.replaceChildren();
  const links = settings.links.length ? settings.links.slice(0, 8) : SAMPLE_LINKS;
  const tiles = links.map((link) => shortcutTile(link, true));
  if (settings.scAddTile && settings.links.length < MAX_LINKS) tiles.push(addTile(true));
  for (const tile of tiles) {
    const item = document.createElement("div");
    item.className = "shortcut-item";
    item.append(tile);
    nav.append(item);
  }
}

function addLink(url, title) {
  settings.links.push({ id: newId(), title, url, icon: "auto", glyph: "", color: "" });
  saveSettings();
  renderShortcuts();
  renderLinkList();
}

function removeLink(id) {
  settings.links = settings.links.filter((l) => l.id !== id);
  expanded.delete(id);
  if (media[`link:${id}`]) {
    delete media[`link:${id}`];
    saveMedia();
  }
  saveSettings();
  renderShortcuts();
  renderLinkList();
}

function openLinkForm() {
  const form = $("linkForm");
  form.reset();
  form.hidden = false;
  $("linkUrl").removeAttribute("aria-invalid");
  $("linkAdd")?.setAttribute("aria-expanded", "true");
  $("linkUrl").focus();
}

function closeLinkForm(focusBack) {
  const form = $("linkForm");
  if (form.hidden) return;
  form.hidden = true;
  const add = $("linkAdd");
  add?.setAttribute("aria-expanded", "false");
  if (focusBack) (add || $("shortcuts").querySelector(".shortcut-item:last-child .shortcut"))?.focus();
}

function setupLinks() {
  const form = $("linkForm");
  const url = $("linkUrl");
  url.addEventListener("input", () => url.removeAttribute("aria-invalid"));
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const href = shortcutUrl(url.value.trim());
    if (!href) {
      url.setAttribute("aria-invalid", "true");
      url.focus();
      return;
    }
    addLink(href, $("linkName").value.trim());
    closeLinkForm(true);
  });
  $("linkCancel").addEventListener("click", (ev) => closeLinkForm(ev.detail === 0));
  form.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape") return;
    ev.stopPropagation();
    closeLinkForm(true);
  });
  document.addEventListener("pointerdown", (ev) => {
    if (!ev.target.closest("#linkForm, #linkAdd")) closeLinkForm(false);
  });
}

// right-click on a tile (or a long press, or the context-menu key) opens a small menu
// with Edit and Delete; Shift + right-click still gets the browser's own menu
function setupShortcutMenu() {
  const menu = document.createElement("div");
  menu.className = "sc-menu glass";
  menu.id = "scMenu";
  menu.setAttribute("role", "menu");
  menu.hidden = true;
  document.body.append(menu);
  let opener = null;

  const close = (focusBack) => {
    if (menu.hidden) return;
    menu.hidden = true;
    if (focusBack) opener?.focus();
    opener = null;
  };

  const entry = (name, label, cls, run) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.tabIndex = -1;
    b.setAttribute("role", "menuitem");
    const text = document.createElement("span");
    text.textContent = label;
    b.append(icon(name, 15, 1.7), text);
    b.addEventListener("click", (ev) => {
      const id = menu.dataset.id;
      close(false);
      run(id, ev.detail === 0);
    });
    menu.append(b);
    return b;
  };
  const entries = [
    entry("pencil", "Edit", "", (id) => openSettings("shortcuts", id)),
    entry("trash", "Delete", "danger", (id, byKeyboard) => {
      removeLink(id);
      if (byKeyboard) $("linkAdd")?.focus();
    }),
  ];

  $("shortcuts").addEventListener("contextmenu", (ev) => {
    const item = ev.target.closest(".shortcut-item[data-id]");
    const link = item && settings.links.find((l) => l.id === item.dataset.id);
    if (!link || ev.shiftKey) return;
    ev.preventDefault();
    opener = item.querySelector(".shortcut");
    menu.dataset.id = link.id;
    menu.setAttribute("aria-label", shortTitle(link));
    menu.hidden = false;
    // at the pointer, or under the tile when the keyboard opened it; kept inside the window
    const r = opener.getBoundingClientRect();
    let x = ev.clientX;
    let y = ev.clientY;
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) {
      x = r.left;
      y = r.bottom + 6;
    }
    const w = menu.offsetWidth;
    const h = menu.offsetHeight;
    menu.style.left = `${clamp(x, 8, innerWidth - w - 8)}px`;
    menu.style.top = `${y + h > innerHeight - 8 ? Math.max(8, y - h) : y}px`;
    entries[0].focus();
  });

  menu.addEventListener("keydown", (ev) => {
    const i = entries.indexOf(document.activeElement);
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      const d = ev.key === "ArrowDown" ? 1 : -1;
      entries[(i + d + entries.length) % entries.length].focus();
    } else if (ev.key === "Escape" || ev.key === "Tab") {
      close(true);
    } else return;
    ev.preventDefault();
    ev.stopPropagation();
  });
  document.addEventListener("pointerdown", (ev) => {
    if (!menu.contains(ev.target)) close(false);
  });
  window.addEventListener("blur", () => close(false));
  let size = `${innerWidth}x${innerHeight}`;
  window.addEventListener("resize", () => {
    const now = `${innerWidth}x${innerHeight}`;
    if (now !== size) close(false);
    size = now;
  });
}

/* =========================================================================
   Portraits and the tab icon
   ========================================================================= */

// an animal drawn still: its sprite sampled onto a cells×cells grid of px-sized squares,
// cropped to its solid parts (wispy glyph parts become faint cells)
function portrait(A, cells, px) {
  const e = makeEntity(A, { x: 0, y: 0, z: 1, fade: 1 });
  e.pal = A.variants[0];
  e.phase = A.pose ?? 1.1;
  try {
    A.prep(e, 0.5, 4);
  } catch {
    /* the starting pose will do */
  }
  const ang = -Math.PI / 4 + (A.facing || 0);
  const cs = Math.cos(ang);
  const sn = Math.sin(ang);
  const at = (x, y) => A.sample(x * cs + y * sn, -x * sn + y * cs, e);

  const rad = A.radius * 1.6;
  const N = 96;
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (let j = 0; j < N; j++) {
    const y = ((j + 0.5) / N - 0.5) * 2 * rad;
    for (let i = 0; i < N; i++) {
      const x = ((i + 0.5) / N - 0.5) * 2 * rad;
      if (!at(x, y) || out.ch || out.a < 0.15) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  }
  if (x0 > x1) {
    x0 = y0 = -rad;
    x1 = y1 = rad;
  }
  const span = Math.max(x1 - x0, y1 - y0) * 1.1;
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;

  const c = document.createElement("canvas");
  c.width = c.height = cells * px;
  const g = c.getContext("2d");
  for (let j = 0; j < cells; j++) {
    for (let i = 0; i < cells; i++) {
      if (!at(mx + ((i + 0.5) / cells - 0.5) * span, my + ((j + 0.5) / cells - 0.5) * span)) continue;
      // soft parts (halos, glyphs) fall off faster and fade out towards the edge,
      // so they read as a glow rather than a block
      const soft = out.ch || out.a < 0.95;
      const edge = clamp((1 - Math.hypot(i + 0.5 - cells / 2, j + 0.5 - cells / 2) / (cells / 2)) * 2.2, 0, 1);
      const a = soft ? (out.ch ? out.a * 0.45 : out.a * out.a) * edge : out.a;
      if (a < 0.05) continue;
      const jit = 0.86 + 0.28 * hash2(i, j, 7);
      g.fillStyle = `rgba(${clamp(out.r * jit, 0, 255) | 0},${clamp(out.g * jit, 0, 255) | 0},${clamp(out.b * jit, 0, 255) | 0},${a})`;
      g.fillRect(i * px, j * px, px, px);
    }
  }
  return c;
}

// the tab icon for one of the tabIcon choices, as an image URL ("" when there is none yet)
function tabIconUrl(kind = settings.tabIcon) {
  if (kind === "image") return media.tab || "";
  if (kind !== "animal" && kind !== "emoji") return "icons/icon32.png";
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const badge = (color) => {
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(0, 0, 64, 64, 14);
    g.fill();
  };
  if (kind === "animal") {
    badge(`rgb(${BG.join(",")})`);
    g.drawImage(portrait(ANIMAL_BY_ID[current], 13, 4), 6, 6);
    return c.toDataURL("image/png");
  }
  const text = settings.tabEmoji.trim() || "?";
  if (settings.tabEmojiBg) badge(settings.tabEmojiColor);
  const n = graphemes(text).length;
  const room = settings.tabEmojiBg ? 50 : 62;
  let size = (settings.tabEmojiBg ? 40 : 54) * (n === 1 ? 1 : n === 2 ? 0.68 : 0.5);
  g.font = `600 ${size}px "Geist", system-ui, sans-serif`;
  let m = g.measureText(text);
  if (m.width > room) {
    size *= room / m.width;
    g.font = `600 ${size}px "Geist", system-ui, sans-serif`;
    m = g.measureText(text);
  }
  g.textAlign = "center";
  g.fillStyle = settings.tabEmojiBg && isLight(settings.tabEmojiColor) ? "#0b0d12" : "#ffffff";
  g.fillText(text, 32, 32 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  return c.toDataURL("image/png");
}

function updateTab() {
  document.title = settings.tabTitle.trim() || "New Tab";
  $("favicon").href = tabIconUrl() || "icons/icon32.png";
}

/* =========================================================================
   UI: settings dialog
   ========================================================================= */

const TABS = [
  { id: "general", label: "General", icon: "user", about: "Your greeting and clock, and how this page shows up in the tab strip." },
  { id: "search", label: "Search", icon: "magnifier", about: "Where searches go, what the search bar suggests as you type, keywords that take you to a site, and commands." },
  { id: "animals", label: "Animals", icon: "sparkles", about: "Pick the scene, how the animals move, and how they react when you tap." },
  { id: "look", label: "Look", icon: "swatch", about: "Size, depth and texture of the scene, and the glass the controls are made of." },
  { id: "shortcuts", label: "Shortcuts", icon: "squares", about: "Your sites: what the tiles look like and where they sit on the page." },
  { id: "guide", label: "Guide", icon: "book", about: "Everything this page can do, and how to get at it. Try any of it from here." },
];

// spots on the little screen in the Position picker, in % of its width and height
const POSITIONS = [
  { value: "top-left", label: "Top left", x: 10, y: 11, look: "c" },
  { value: "top", label: "Top", x: 50, y: 11, look: "h" },
  { value: "top-right", label: "Top right", x: 90, y: 11, look: "c" },
  { value: "left", label: "Left", x: 6, y: 50, look: "v" },
  { value: "above", label: "Above the search bar", x: 50, y: 39, look: "h" },
  { value: "below", label: "Below the search bar", x: 50, y: 63, look: "h" },
  { value: "right", label: "Right", x: 94, y: 50, look: "v" },
  { value: "bottom-left", label: "Bottom left", x: 10, y: 89, look: "c" },
  { value: "bottom", label: "Bottom", x: 50, y: 89, look: "h" },
  { value: "bottom-right", label: "Bottom right", x: 90, y: 89, look: "c" },
];

const TILE_SWATCHES = ["#10131b", "#ffffff", "#2563eb", "#0d9488", "#16a34a", "#f59e0b", "#e11d48", "#9333ea"];
const TEXT_SWATCHES = ["#e6eaf2", "#ffffff", "#9aa3b5", "#fde68a", "#93c5fd", "#0b0d12"];
const LINE_SWATCHES = ["#ffffff", "#000000", "#3287ff", "#f59e0b"];

const fmtPx = (v) => `${Math.round(v)}px`;
const fmtPct = (v) => `${Math.round(v * 100)}%`;
const fmt2 = (v) => v.toFixed(2);
const emojiTabIcon = () => settings.tabIcon === "emoji";
const hasTile = () => laidOut().scShape !== "none";
const labelShown = () => laidOut().scLabel !== "hidden";

// { tab } starts a page of the dialog, { section, about? } a group on it, the rest are controls;
// `hint` is a line under a switch, `when` shows a control only while it applies
const CONTROLS = [
  { tab: "general" },
  { section: "Greeting" },
  { key: "name", label: "Your name", type: "text", placeholder: "Shown in the greeting" },
  { key: "clock24", label: "24-hour clock", hint: "14:30 instead of 2:30 PM.", type: "switch" },
  { section: "Browser tab" },
  {
    key: "tabIcon",
    label: "Tab icon",
    type: "choice",
    look: "cards",
    wide: true,
    options: [
      { value: "default", label: "Default" },
      { value: "animal", label: "Current animal" },
      { value: "emoji", label: "Emoji or text" },
      { value: "image", label: "Your image" },
    ],
  },
  { key: "tabEmoji", label: "Emoji or text", type: "text", max: 3, placeholder: "🦋", when: emojiTabIcon },
  { key: "tabEmojiBg", label: "Badge behind it", type: "switch", when: emojiTabIcon },
  { key: "tabEmojiColor", label: "Badge colour", type: "color", swatches: TILE_SWATCHES, when: () => emojiTabIcon() && settings.tabEmojiBg },
  { key: "tabImage", label: "Image", type: "upload", when: () => settings.tabIcon === "image" },
  { key: "tabTitle", label: "Tab title", type: "text", placeholder: "New Tab" },
  {
    section: "Weather",
    about: "The weather where you are, next to the clock and in the scene: rain they shelter from, snow, storms, fog. Only the city's name goes to Open-Meteo, to look it up.",
  },
  { key: "weather", label: "Show the weather", hint: "Asked for every half hour while a new tab is open.", type: "switch" },
  { key: "weatherCity", label: "City", type: "weathercity", wide: true, placeholder: "e.g. Denpasar", when: () => settings.weather },
  {
    key: "weatherUnit",
    label: "Temperature",
    type: "choice",
    options: [
      { value: "c", label: "°C" },
      { value: "f", label: "°F" },
    ],
    when: () => settings.weather,
  },
  { section: "Backup", about: "Your settings, shortcuts, keywords and uploaded icons in one file: to keep, or to move to another browser." },
  { key: "backup", type: "backup", wide: true },

  { tab: "search" },
  { section: "Search bar" },
  {
    key: "focusSearch",
    label: "Cursor in the search bar",
    hint: "A new tab puts the cursor here instead of in the address bar, which then shows the extension's address.",
    type: "switch",
  },
  {
    key: "engine",
    label: "Search with",
    type: "choice",
    wide: true,
    options: [
      { value: "default", label: "Browser default" },
      ...Object.entries(ENGINES).map(([value, e]) => ({ value, label: e.label })),
    ],
  },
  {
    key: "suggestFrom",
    label: "Suggestions from",
    type: "choice",
    wide: true,
    options: Object.entries(ENGINES).map(([value, e]) => ({ value, label: e.label })),
    when: () => settings.engine === "default",
  },
  { section: "Suggestions", about: "What shows up under the search bar. All of it is read on this device, except the search engine's suggestions." },
  {
    key: "history",
    label: "Browser history",
    hint: "Past searches and visited pages, and sites completed as you type.",
    type: "switch",
  },
  { key: "tabs", label: "Open tabs", hint: "Tabs open in any window. Pick one to switch to it; this new tab then closes.", type: "switch" },
  { key: "bookmarks", label: "Bookmarks", hint: "Bookmarks whose name or address matches what you type.", type: "switch" },
  { key: "closedTabs", label: "Recently closed tabs", hint: "Before you type: the last tabs you closed, to reopen.", type: "switch" },
  {
    key: "calc",
    label: "Calculator and units",
    hint: "Sums like 12*8+5 or 20% of 350, and conversions like 5 km to mi. Enter copies the answer.",
    type: "switch",
  },
  {
    key: "pasteGo",
    label: "Link you copied",
    hint: "Before you type: the link on your clipboard, to open. The clipboard is read only then, and never kept.",
    type: "switch",
  },
  {
    key: "suggest",
    label: "Search engine suggestions",
    hint: "Completions of what you type, from the engine you search with. What you type is sent there for them.",
    type: "switch",
  },
  { section: "Commands", about: "Things to do, typed in the search bar." },
  {
    key: "commands",
    label: "Commands with >",
    hint: "Type > for things to do: open Downloads or Extensions, switch animal, close duplicate tabs, mute or pin a tab.",
    type: "switch",
  },
  {
    key: "timer",
    label: "Timers",
    hint: "Type a duration such as 25m or 1h30m and press Enter: a countdown above the clock, and a notification when it's up.",
    type: "switch",
  },
  {
    section: "Keywords",
    about:
      "Type a keyword on its own in the search bar and press Tab. With %s in its address, such as youtube.com/results?search_query=%s, you then search that site; without, its address goes in the box.",
  },
  { key: "keywords", type: "keywordlist", wide: true },

  { tab: "animals" },
  { section: "Scene" },
  { key: "animal", label: "Animal", type: "animal", wide: true },
  { key: "random", label: "Random animal each new tab", hint: "Never the same one twice in a row.", type: "switch" },
  { section: "Movement", about: "Direction and spread are kept for each animal." },
  { key: "density", label: "Density", type: "range", min: 0.2, max: 2.5, step: 0.05, fmt: fmt2 },
  { key: "speed", label: "Speed", type: "range", min: 0.1, max: 3, step: 0.05, fmt: fmt2 },
  { key: "direction", label: "Direction", type: "range", min: 0, max: 359, step: 1, tune: true, fmt: (v) => `${v | 0}°` },
  { key: "spread", label: "Spread", type: "range", min: 0, max: 1, step: 0.01, tune: true, fmt: fmt2 },
  { key: "sway", label: "Sway", type: "range", min: 0, max: 1, step: 0.01, fmt: fmt2 },
  { section: "Moods", about: "How the animals take what you do, and the time of day." },
  { key: "watchTyping", label: "Watch you type", hint: "They come over to the search bar while you type.", type: "switch" },
  { key: "startle", label: "Startle", hint: "They scatter when a keyword lands in the search bar or a timer runs out.", type: "switch" },
  {
    key: "sleep",
    label: "Sleep at night",
    hint: "From 10 pm they slow down and doze off, z's and all, and they're up again by 7. A tap or typing wakes them for a while.",
    type: "switch",
  },
  { section: "When you tap" },
  { key: "reach", label: "Tap reach", type: "range", min: 80, max: 480, step: 10, fmt: fmtPx },
  { key: "scare", label: "Startle strength", type: "range", min: 0, max: 2, step: 0.05, fmt: fmt2 },

  { tab: "look" },
  { section: "Layout" },
  { key: "layout", label: "Arrange the page", type: "layout", wide: true },
  { section: "Animals" },
  { key: "size", label: "Size", type: "range", min: 0.5, max: 2.2, step: 0.05, fmt: fmt2 },
  { key: "depth", label: "Depth", type: "range", min: 0, max: 1, step: 0.01, fmt: fmt2 },
  { section: "Texture" },
  { key: "cell", label: "Cell size", type: "range", min: 6, max: 16, step: 1, fmt: fmtPx },
  { key: "trails", label: "ASCII trails", hint: "Characters left behind as the animals move.", type: "switch" },
  { key: "bokeh", label: "Foreground blur", hint: "A few soft, out-of-focus animals close to the screen.", type: "switch" },
  { section: "Sky and seasons" },
  { key: "sky", label: "Sky follows the time of day", hint: "Dawn and dusk glow along the bottom, the day goes clear, the night deep blue.", type: "switch" },
  { key: "seasonal", label: "Seasons", hint: "Snow through December, and fireworks from New Year's Eve evening to New Year's Day.", type: "switch" },
  { section: "Glass" },
  { key: "glassRim", label: "Rim light", type: "range", min: 0, max: 1, step: 0.01, fmt: fmtPct },
  { key: "glassFrost", label: "Frost", type: "range", min: 0, max: 20, step: 0.5, fmt: (v) => `${v}px` },
  { key: "glassTint", label: "Tint", type: "range", min: 0, max: 0.9, step: 0.01, fmt: fmtPct },

  { tab: "shortcuts" },
  { section: "Preview" },
  { key: "scPreview", type: "preview", wide: true },
  { key: "shortcuts", label: "Show shortcuts", type: "switch" },
  { key: "scAddTile", label: "Show the + tile", hint: "A last tile for adding a site right from the page.", type: "switch" },
  {
    key: "topSites",
    label: "Offer your most visited sites",
    hint: "With no shortcuts yet, your most visited sites show as see-through tiles: click one to add it. They're listed below too.",
    type: "switch",
  },
  { section: "Your shortcuts" },
  { key: "links", type: "linklist", wide: true },
  {
    section: "Workspaces",
    about: "Sites that open together, each in its own tab, grouped under the workspace's name. Open one with > and its name, or save the tabs you have open.",
  },
  { key: "workspaces", type: "workspacelist", wide: true },
  { section: "Placement" },
  { key: "scLayoutNote", type: "layoutnote", wide: true, when: () => settings.layout !== "classic" },
  { key: "scPos", label: "Position", type: "position", wide: true },
  { key: "scX", label: "Nudge left / right", type: "range", min: -600, max: 600, step: 2, fmt: fmtPx },
  { key: "scY", label: "Nudge up / down", type: "range", min: -400, max: 400, step: 2, fmt: fmtPx },
  { key: "scCols", label: "Tiles per row", type: "range", min: 1, max: 12, step: 1, fmt: (v) => `${v | 0}` },
  { key: "scGap", label: "Spacing", type: "range", min: 0, max: 48, step: 1, fmt: fmtPx },
  { section: "Tile" },
  { key: "scShape", label: "Shape", type: "choice", look: "shapes", wide: true, options: SHAPES },
  { key: "scSize", label: "Tile size", type: "range", min: 28, max: 96, step: 1, fmt: fmtPx },
  { key: "scIcon", label: "Icon size", type: "range", min: 0.25, max: 0.95, step: 0.01, fmt: fmtPct },
  { key: "scBg", label: "Tile colour", type: "color", swatches: TILE_SWATCHES, when: hasTile },
  { key: "scBgAlpha", label: "Tile tint", type: "range", min: 0, max: 1, step: 0.01, fmt: fmtPct, when: hasTile },
  { key: "scBlur", label: "Frost", type: "range", min: 0, max: 30, step: 1, fmt: fmtPx, when: hasTile },
  { key: "scShadow", label: "Shadow", type: "range", min: 0, max: 1, step: 0.01, fmt: fmtPct, when: hasTile },
  { key: "scBorder", label: "Border width", type: "range", min: 0, max: 4, step: 0.5, fmt: (v) => `${v}px`, when: hasTile },
  { key: "scBorderAlpha", label: "Border opacity", type: "range", min: 0, max: 1, step: 0.01, fmt: fmtPct, when: hasTile },
  { key: "scBorderColor", label: "Border colour", type: "color", swatches: LINE_SWATCHES, when: hasTile },
  { key: "scOpacity", label: "Opacity until hovered", type: "range", min: 0.1, max: 1, step: 0.01, fmt: fmtPct },
  { key: "scGray", label: "Grey icons until hovered", hint: "Icons get their colour back under the pointer.", type: "switch" },
  { key: "scHover", label: "Grow on hover", type: "range", min: 1, max: 1.3, step: 0.01, fmt: (v) => (v > 1 ? `+${Math.round((v - 1) * 100)}%` : "Off") },
  { section: "Label" },
  {
    key: "scLabel",
    label: "Label",
    type: "choice",
    options: [
      { value: "below", label: "Below" },
      { value: "right", label: "Beside" },
      { value: "hidden", label: "Hidden" },
    ],
  },
  {
    key: "scFont",
    label: "Font",
    type: "choice",
    options: [
      { value: "sans", label: "Sans" },
      { value: "mono", label: "Mono" },
    ],
    when: labelShown,
  },
  { key: "scLabelSize", label: "Text size", type: "range", min: 9, max: 18, step: 0.5, fmt: (v) => `${v}px`, when: labelShown },
  { key: "scLabelWidth", label: "Max width", type: "range", min: 40, max: 200, step: 2, fmt: fmtPx, when: labelShown },
  { key: "scLabelColor", label: "Text colour", type: "color", swatches: TEXT_SWATCHES, when: labelShown },
  { key: "scLabelBg", label: "Backing behind the text", type: "switch", when: labelShown },

  { tab: "guide" },
  { key: "guide", type: "guide" },
];

// kept by Reset: who you are, which animal, your shortcuts and your keywords
const NO_RESET = new Set(["name", "animal", "random", "links", "keywords", "backup", "workspaces", "weatherCity"]);

const controls = []; // { c, row, paint }
let activeTab = TABS[0].id;

function getValue(c) {
  return c.tune ? settings.tune[current][c.key] : settings[c.key];
}

function setValue(c, v) {
  if (c.tune) settings.tune[current][c.key] = v;
  else settings[c.key] = v;
  saveSettings();
  onSettingChanged(c.key);
}

let cityTimer = 0;
function onSettingChanged(key) {
  if (key === "density" || key === "bokeh") syncPopulation();
  if (key === "cell") resize();
  if (key === "name" || key === "clock24") updateClock();
  if (key === "shortcuts" || key === "scPos" || key === "scAddTile" || key === "topSites") renderShortcuts();
  if (key === "topSites") renderLinkList();
  if (key === "commands" || key === "timer") refreshSuggestions();
  if (key === "weather") loadWeather();
  if (key === "weatherCity") {
    clearTimeout(cityTimer);
    cityTimer = setTimeout(() => loadWeather(), 900); // once the name is typed
  }
  if (key === "weatherUnit") {
    renderWeather();
    paintControl("weatherCity");
  }
  if (key === "sky") paintSky(true);
  if (key === "seasonal") updateScene();
  if (/^sc[A-Z]/.test(key)) styleShortcuts();
  if (key === "layout") {
    applyLayout();
    paintControl("scLayoutNote");
  }
  if (/^glass[A-Z]/.test(key)) applyGlass();
  if (/^tab[A-Z]/.test(key)) {
    updateTab();
    paintControl("tabIcon");
  }
  refreshRows();
}

function refreshRows() {
  const taken = layoutNow().sc; // the layout decides these
  for (const { c, row } of controls) if (c.when || /^sc[A-Z]/.test(c.key)) row.hidden = c.key in taken || !!(c.when && !c.when());
}

function paintControl(key) {
  controls.find((x) => x.c.key === key)?.paint();
}

function syncTweaks() {
  refreshRows();
  for (const { paint } of controls) paint();
}

// buttons that behave as one radio group: arrow keys move and pick, only the picked one is tabbable
function radioGroup(group, buttons, values, get, set) {
  group.setAttribute("role", "radiogroup");
  const paint = () => {
    const v = get();
    const k = Math.max(0, values.indexOf(v));
    buttons.forEach((b, i) => {
      b.setAttribute("aria-checked", String(values[i] === v));
      b.tabIndex = i === k ? 0 : -1;
    });
  };
  buttons.forEach((b, i) => {
    b.type = "button";
    b.setAttribute("role", "radio");
    b.addEventListener("click", () => {
      set(values[i]);
      paint();
    });
    b.addEventListener("keydown", (ev) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
      if (!d) return;
      ev.preventDefault();
      const n = (i + d + buttons.length) % buttons.length;
      set(values[n]);
      paint();
      buttons[n].focus();
    });
  });
  return paint;
}

function colorField(id, get, set, swatches = []) {
  const wrap = document.createElement("div");
  wrap.className = "color-field";
  const chips = swatches.map((hex) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch";
    b.style.setProperty("--c", hex);
    b.title = hex;
    b.setAttribute("aria-label", `Colour ${hex}`);
    b.addEventListener("click", () => {
      set(hex);
      paint();
    });
    wrap.append(b);
    return b;
  });
  const input = document.createElement("input");
  input.type = "color";
  if (id) input.id = id;
  input.title = "Any colour";
  input.addEventListener("input", () => {
    set(input.value);
    paint();
  });
  wrap.append(input);
  const paint = () => {
    const v = (get() || "#000000").toLowerCase();
    input.value = v;
    chips.forEach((b, i) => b.setAttribute("aria-pressed", String(swatches[i] === v)));
  };
  return { el: wrap, paint };
}

function choiceField(c, labelId) {
  const group = document.createElement("div");
  group.className = `seg ${c.look || ""}`;
  group.setAttribute("aria-labelledby", labelId);
  const values = c.options.map((o) => o.value);
  const thumbs = [];
  const buttons = c.options.map((o) => {
    const b = document.createElement("button");
    b.className = "seg-opt";
    if (c.look === "shapes") {
      // each swatch is its own little tile scope, so it shows its shape rather than the chosen one
      const demo = document.createElement("span");
      demo.className = "shape-demo sc-scope";
      demo.dataset.shape = o.value;
      const plate = document.createElement("span");
      plate.className = "sc-plate";
      demo.append(plate);
      b.append(demo);
    } else if (c.look === "cards") {
      const thumb = document.createElement("span");
      thumb.className = "seg-thumb";
      thumbs.push(thumb);
      b.append(thumb);
    }
    const text = document.createElement("span");
    text.textContent = o.label;
    b.append(text);
    group.append(b);
    return b;
  });
  const paintRadios = radioGroup(group, buttons, values, () => getValue(c), (v) => setValue(c, v));
  const paint = () => {
    paintRadios();
    thumbs.forEach((thumb, i) => {
      const src = tabIconUrl(values[i]);
      if (!src) return thumb.replaceChildren(icon("photo", 20, 1.5));
      const img = document.createElement("img");
      img.src = src;
      img.alt = "";
      thumb.replaceChildren(img);
    });
  };
  return { el: group, paint };
}

// each layout as a small drawing of the page: [kind, x, y, width, height] in % of it
const LAYOUT_ART = {
  classic: [["line", 36, 27, 28, 3], ["text", 32, 35, 36, 6], ["bar", 22, 48, 56, 11], ...[17, 29, 41, 53, 65, 77].map((x) => ["tile", x, 66, 6, 10])],
  aligned: [["text", 22, 32, 24, 6], ["line", 58, 34, 20, 3], ["bar", 22, 44, 56, 11], ...[22, 32, 42, 52, 62, 72].map((x) => ["tile", x, 62, 6, 10])],
  dock: [["text", 28, 34, 44, 8], ["bar", 22, 48, 56, 11], ["bar", 28, 80, 44, 14], ...[31, 38, 45, 52, 59, 66].map((x) => ["tile", x, 83.5, 4, 7])],
  clock: [["dots", 28, 18, 44, 26], ["line", 38, 50, 24, 3], ["bar", 28, 58, 44, 10], ...[34, 41, 48, 55, 62].map((x) => ["tile", x, 75, 4, 6])],
  panel: [["pane", 18, 20, 64, 62], ["text", 23, 28, 26, 5], ["bar", 21, 40, 58, 12], ...[25, 35, 45, 55, 65, 74].map((x) => ["tile", x, 62, 4, 7])],
  side: [["line", 8, 26, 20, 3], ["text", 8, 34, 36, 9], ["bar", 8, 50, 42, 10], ["tile", 8, 66, 12, 7], ["tile", 22, 66, 12, 7], ["tile", 36, 66, 12, 7]],
};

function layoutField(c, labelId) {
  const wrap = document.createElement("div");
  wrap.className = "layout-field";
  const group = document.createElement("div");
  group.className = "layout-cards";
  group.setAttribute("aria-labelledby", labelId);
  const buttons = LAYOUTS.map((L) => {
    const b = document.createElement("button");
    b.className = "layout-card";
    const art = document.createElement("span");
    art.className = "layout-art";
    for (const [kind, x, y, w, h] of LAYOUT_ART[L.value]) {
      const part = document.createElement("span");
      part.className = `la-${kind}`;
      Object.assign(part.style, { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` });
      art.append(part);
    }
    const name = document.createElement("span");
    name.textContent = L.label;
    b.append(art, name);
    group.append(b);
    return b;
  });
  const about = document.createElement("p");
  about.className = "control-hint";
  about.setAttribute("aria-live", "polite");
  const paintRadios = radioGroup(group, buttons, LAYOUTS.map((L) => L.value), () => getValue(c), (v) => {
    setValue(c, v);
    paint();
  });
  const paint = () => {
    paintRadios();
    about.textContent = layoutNow().about;
  };
  wrap.append(group, about);
  return { el: wrap, paint };
}

function positionField(c, labelId) {
  const wrap = document.createElement("div");
  wrap.className = "pos-field";
  const screen = document.createElement("div");
  screen.className = "pos-screen";
  screen.setAttribute("aria-labelledby", labelId);
  const greet = document.createElement("span");
  greet.className = "pos-greet";
  const bar = document.createElement("span");
  bar.className = "pos-bar";
  screen.append(greet, bar);
  const buttons = POSITIONS.map((P) => {
    const b = document.createElement("button");
    b.className = `pos-spot ${P.look}`;
    b.style.left = `${P.x}%`;
    b.style.top = `${P.y}%`;
    b.title = P.label;
    b.setAttribute("aria-label", P.label);
    screen.append(b);
    return b;
  });
  const caption = document.createElement("p");
  caption.className = "pos-caption";
  wrap.append(screen, caption);
  const values = POSITIONS.map((P) => P.value);
  // a new spot starts without the old nudge, which was measured from somewhere else
  const set = (v) => {
    settings.scX = settings.scY = 0;
    setValue(c, v);
    paintControl("scX");
    paintControl("scY");
  };
  const paintRadios = radioGroup(screen, buttons, values, () => getValue(c), set);
  const paint = () => {
    paintRadios();
    const P = POSITIONS.find((p) => p.value === getValue(c));
    caption.textContent = `${P ? P.label : ""}. Fine-tune it with the nudge sliders.`;
  };
  return { el: wrap, paint };
}

function animalField(labelId) {
  const grid = document.createElement("div");
  grid.className = "animal-grid";
  grid.setAttribute("aria-labelledby", labelId);
  const buttons = ANIMALS.map((A, n) => {
    const b = document.createElement("button");
    b.className = "animal-card";
    b.style.setProperty("--swatch", `rgb(${A.swatch.join(",")})`);
    const pic = portrait(A, 18, 4);
    pic.className = "animal-pic";
    pic.setAttribute("aria-hidden", "true");
    const name = document.createElement("span");
    name.textContent = A.label;
    const key = document.createElement("kbd");
    key.textContent = (n + 1) % 10;
    b.append(pic, name, key);
    grid.append(b);
    return b;
  });
  const set = (id) => {
    switchAnimal(id);
    syncTweaks(); // direction and spread are kept per animal
  };
  return { el: grid, paint: radioGroup(grid, buttons, ANIMALS.map((A) => A.id), () => current, set) };
}

function tabImageField() {
  const wrap = document.createElement("div");
  wrap.className = "upload-field";
  const thumb = document.createElement("span");
  thumb.className = "upload-thumb";
  const pick = document.createElement("button");
  pick.type = "button";
  pick.className = "pill";
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "pill";
  clear.textContent = "Remove";
  wrap.append(thumb, pick, clear);
  const changed = () => {
    saveMedia();
    updateTab();
    paint();
    paintControl("tabIcon");
  };
  pick.addEventListener("click", () =>
    pickImage((url) => {
      media.tab = url;
      changed();
    }),
  );
  clear.addEventListener("click", () => {
    delete media.tab;
    changed();
  });
  const paint = () => {
    if (media.tab) {
      const img = document.createElement("img");
      img.src = media.tab;
      img.alt = "";
      thumb.replaceChildren(img);
    } else thumb.replaceChildren(icon("photo", 18, 1.5));
    pick.textContent = media.tab ? "Replace image" : "Upload image";
    clear.hidden = !media.tab;
  };
  return { el: wrap, paint };
}

function buildControl(c) {
  const row = document.createElement("div");
  row.className = `control ${c.type}` + (c.wide ? " wide" : "");
  const id = `tw-${c.key}`;
  // inputs get a <label for>, radio groups and the like are named through aria-labelledby
  const addLabel = (forInput) => {
    const el = document.createElement(forInput ? "label" : "span");
    el.className = "control-label";
    el.textContent = c.label;
    if (forInput) el.htmlFor = id;
    else el.id = `${id}-label`;
    row.append(el);
  };
  let paint = () => {};
  let field = null;

  if (c.type === "range") {
    addLabel(true);
    const o = document.createElement("output");
    o.htmlFor = id;
    const input = document.createElement("input");
    Object.assign(input, { type: "range", id, min: c.min, max: c.max, step: c.step });
    input.addEventListener("input", () => {
      setValue(c, parseFloat(input.value));
      paint();
    });
    row.append(o, input);
    paint = () => {
      const v = getValue(c);
      input.value = v;
      o.textContent = c.fmt(v);
      input.style.setProperty("--p", `${((v - c.min) / (c.max - c.min)) * 100}%`);
    };
  } else if (c.type === "switch") {
    // a whole line each: the label and its hint on the left, the switch on the right
    row.classList.add("wide");
    addLabel(true);
    if (c.hint) {
      const hint = document.createElement("p");
      hint.className = "control-hint";
      hint.id = `${id}-hint`;
      hint.textContent = c.hint;
      row.append(hint);
    }
    const b = document.createElement("button");
    if (c.hint) b.setAttribute("aria-describedby", `${id}-hint`);
    b.type = "button";
    b.id = id;
    b.className = "toggle";
    b.setAttribute("role", "switch");
    b.addEventListener("click", () => {
      setValue(c, !getValue(c));
      paint();
    });
    row.append(b);
    paint = () => b.setAttribute("aria-checked", String(!!getValue(c)));
  } else if (c.type === "text") {
    addLabel(true);
    const input = textInput(c.placeholder || "");
    input.id = id;
    input.maxLength = 40;
    input.addEventListener("input", () => {
      const g = graphemes(input.value);
      if (c.max && g.length > c.max) input.value = g.slice(0, c.max).join("");
      setValue(c, input.value);
    });
    row.append(input);
    paint = () => {
      if (document.activeElement !== input) input.value = getValue(c);
    };
  } else if (c.type === "color") {
    addLabel(true);
    field = colorField(id, () => getValue(c), (v) => setValue(c, v), c.swatches);
  } else if (c.type === "choice") {
    addLabel(false);
    field = choiceField(c, `${id}-label`);
  } else if (c.type === "position") {
    addLabel(false);
    field = positionField(c, `${id}-label`);
  } else if (c.type === "layout") {
    addLabel(false);
    field = layoutField(c, `${id}-label`);
  } else if (c.type === "layoutnote") {
    const note = document.createElement("p");
    note.className = "control-hint";
    row.append(note);
    paint = () => (note.textContent = `The ${layoutNow().label} layout places and sizes the shortcuts itself. To do it by hand, choose Classic in Look.`);
  } else if (c.type === "animal") {
    addLabel(false);
    field = animalField(`${id}-label`);
  } else if (c.type === "upload") {
    addLabel(false);
    field = tabImageField();
  } else if (c.type === "linklist") {
    buildLinkEditor(row);
  } else if (c.type === "keywordlist") {
    buildKeywordEditor(row);
  } else if (c.type === "workspacelist") {
    buildWorkspaceEditor(row);
  } else if (c.type === "weathercity") {
    // the city, and under it what was found there
    addLabel(true);
    const input = textInput(c.placeholder || "");
    input.id = id;
    input.maxLength = 60;
    const status = document.createElement("p");
    status.className = "control-hint weather-status";
    status.id = `${id}-status`;
    status.setAttribute("aria-live", "polite");
    input.setAttribute("aria-describedby", status.id);
    input.addEventListener("input", () => setValue(c, input.value));
    row.append(input, status);
    paint = () => {
      if (document.activeElement !== input) input.value = getValue(c);
      status.textContent = weatherSummary();
    };
  } else if (c.type === "backup") {
    buildBackup(row);
  } else if (c.type === "preview") {
    const box = document.createElement("div");
    box.className = "sc-preview sc-scope sc-live";
    box.id = "scPreview";
    box.setAttribute("aria-hidden", "true");
    const nav = document.createElement("div");
    nav.className = "shortcuts";
    box.append(nav);
    row.append(box);
  }

  if (field) {
    row.append(field.el);
    paint = field.paint;
  }
  controls.push({ c, row, paint });
  return row;
}

/* ---------- the shortcut list editor ---------- */

let renderLinkList = () => {};
const expanded = new Set(); // ids of shortcuts whose icon options are open

function buildLinkEditor(row) {
  const list = document.createElement("ul");
  list.className = "link-list sc-scope sc-live";
  list.id = "linkList";
  list.setAttribute("aria-label", "Your shortcuts");
  const empty = document.createElement("p");
  empty.className = "link-empty";
  empty.textContent = "No shortcuts yet. Add your first one below.";

  const form = document.createElement("form");
  form.className = "link-new";
  form.autocomplete = "off";
  const url = textInput("Address, e.g. github.com", "Address");
  const name = textInput("Name (optional)", "Name");
  name.maxLength = 40;
  const submit = document.createElement("button");
  submit.type = "submit";
  submit.className = "pill primary";
  submit.textContent = "Add shortcut";
  form.append(url, name, submit);
  url.addEventListener("input", () => url.removeAttribute("aria-invalid"));
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const href = shortcutUrl(url.value.trim());
    if (!href) {
      url.setAttribute("aria-invalid", "true");
      url.focus();
      return;
    }
    addLink(href, name.value.trim());
    form.reset();
    url.focus();
  });
  // the most visited sites that aren't shortcuts yet, one click each
  const offers = document.createElement("div");
  offers.className = "link-offers";
  offers.hidden = true;
  const offersLabel = document.createElement("p");
  offersLabel.className = "link-offers-label";
  offersLabel.textContent = "Your most visited sites";
  const offerChips = document.createElement("div");
  offerChips.className = "link-offer-chips";
  offers.append(offersLabel, offerChips);
  let chipsGen = 0;
  const renderOffers = async () => {
    const gen = ++chipsGen;
    const room = MAX_LINKS - settings.links.length;
    const sites = settings.topSites ? await topSiteOffers(Math.min(8, room)) : [];
    if (gen !== chipsGen) return;
    offerChips.replaceChildren(
      ...sites.map((site) => {
        const name = siteName(site);
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pill link-offer";
        b.title = `Add ${name} (${bareUrl(site.url)})`;
        b.append(siteIcon(site.url), name, icon("plus", 12, 2.4));
        b.addEventListener("click", () => addLink(site.url, name));
        return b;
      }),
    );
    offers.hidden = !sites.length;
  };

  row.append(list, empty, form, offers);

  // drag a row by its grip; the list reorders live and is saved on drop
  let dragId = null;
  list.addEventListener("dragover", (ev) => {
    if (!dragId) return;
    ev.preventDefault();
    const dragging = list.querySelector(".dragging");
    const next = [...list.querySelectorAll(".link-row:not(.dragging)")].find((el) => {
      const r = el.getBoundingClientRect();
      return ev.clientY < r.top + r.height / 2;
    });
    if (next) list.insertBefore(dragging, next);
    else list.append(dragging);
  });
  list.addEventListener("drop", (ev) => ev.preventDefault());

  const commitOrder = () => {
    const order = [...list.children].map((li) => li.dataset.id);
    settings.links.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    saveSettings();
    renderShortcuts();
  };

  const move = (id, d) => {
    const i = settings.links.findIndex((l) => l.id === id);
    const j = i + d;
    if (i < 0 || j < 0 || j >= settings.links.length) return;
    [settings.links[i], settings.links[j]] = [settings.links[j], settings.links[i]];
    saveSettings();
    renderShortcuts();
    renderLinkList();
    list.querySelector(`[data-id="${CSS.escape(id)}"] .grip`)?.focus();
  };

  function linkRow(link) {
    const li = document.createElement("li");
    li.className = "link-row";
    li.dataset.id = link.id;
    const name = shortTitle(link);
    const changed = () => {
      saveSettings();
      renderShortcuts();
      face.replaceChildren(linkPlate(link));
    };

    const grip = document.createElement("button");
    grip.type = "button";
    grip.className = "grip";
    grip.title = "Drag to reorder, or use the arrow keys";
    grip.setAttribute("aria-label", `Move ${name}`);
    grip.append(icon("bars", 16, 1.8));
    grip.addEventListener("pointerdown", () => (li.draggable = true));
    grip.addEventListener("pointerup", () => (li.draggable = false));
    grip.addEventListener("keydown", (ev) => {
      const d = ev.key === "ArrowUp" ? -1 : ev.key === "ArrowDown" ? 1 : 0;
      if (!d) return;
      ev.preventDefault();
      move(link.id, d);
    });
    li.addEventListener("dragstart", (ev) => {
      dragId = link.id;
      li.classList.add("dragging");
      ev.dataTransfer.effectAllowed = "move";
      ev.dataTransfer.setData("text/plain", link.url);
    });
    li.addEventListener("dragend", () => {
      li.draggable = false;
      li.classList.remove("dragging");
      dragId = null;
      commitOrder();
    });

    const face = document.createElement("button");
    face.type = "button";
    face.className = "link-face";
    face.title = "Icon and colour";
    face.setAttribute("aria-label", `Icon and colour for ${name}`);
    face.setAttribute("aria-expanded", String(expanded.has(link.id)));
    face.setAttribute("aria-controls", `more-${link.id}`);
    face.append(linkPlate(link));

    const title = textInput(linkHost(link.url), "Name");
    title.className = "link-title";
    title.maxLength = 40;
    title.value = link.title;
    title.addEventListener("input", () => {
      link.title = title.value;
      changed();
    });

    const address = textInput("Address", "Address");
    address.className = "link-url";
    address.value = link.url;
    address.addEventListener("input", () => address.removeAttribute("aria-invalid"));
    address.addEventListener("change", () => {
      const href = shortcutUrl(address.value.trim());
      if (!href) {
        address.setAttribute("aria-invalid", "true");
        return;
      }
      link.url = address.value = href;
      title.placeholder = linkHost(href);
      changed();
    });

    const del = document.createElement("button");
    del.type = "button";
    del.className = "pill icon danger";
    del.title = "Remove";
    del.setAttribute("aria-label", `Remove ${name}`);
    del.append(icon("trash", 14, 1.7));
    del.addEventListener("click", (ev) => {
      removeLink(link.id);
      if (ev.detail === 0) url.focus();
    });

    const main = document.createElement("div");
    main.className = "link-main";
    main.append(grip, face, title, address, del);

    // icon and colour options, folded away under the tile preview
    const more = document.createElement("div");
    more.className = "link-more";
    more.id = `more-${link.id}`;
    more.hidden = !expanded.has(link.id);
    face.addEventListener("click", () => {
      const open = more.hidden;
      more.hidden = !open;
      face.setAttribute("aria-expanded", String(open));
      if (open) expanded.add(link.id);
      else expanded.delete(link.id);
    });

    const kindLabel = document.createElement("span");
    kindLabel.className = "control-label";
    kindLabel.id = `kind-${link.id}`;
    kindLabel.textContent = "Icon";
    const kinds = document.createElement("div");
    kinds.className = "seg";
    kinds.setAttribute("aria-labelledby", kindLabel.id);
    const KINDS = [
      { value: "auto", label: "Site icon" },
      { value: "text", label: "Emoji or text" },
      { value: "image", label: "Image" },
    ];
    const kindButtons = KINDS.map((k) => {
      const b = document.createElement("button");
      b.className = "seg-opt";
      b.textContent = k.label;
      kinds.append(b);
      return b;
    });

    const glyph = textInput("🔥 or AB", "Emoji or text");
    glyph.className = "link-glyph";
    glyph.value = link.glyph;
    glyph.addEventListener("input", () => {
      const g = graphemes(glyph.value);
      if (g.length > 3) glyph.value = g.slice(0, 3).join("");
      link.glyph = glyph.value;
      changed();
    });

    const upload = document.createElement("button");
    upload.type = "button";
    upload.className = "pill";
    const pick = () =>
      pickImage((data) => {
        media[`link:${link.id}`] = data;
        saveMedia();
        changed();
        syncMore();
      });
    upload.addEventListener("click", pick);

    radioGroup(kinds, kindButtons, KINDS.map((k) => k.value), () => link.icon, (v) => {
      link.icon = v;
      changed();
      syncMore();
      if (v === "image" && !media[`link:${link.id}`]) pick();
    })();

    const colorLabel = document.createElement("span");
    colorLabel.className = "control-label";
    colorLabel.textContent = "Tile colour";
    const color = colorField("", () => link.color || settings.scBg, (v) => {
      link.color = v;
      changed();
      syncMore();
    }, TILE_SWATCHES);
    color.el.setAttribute("aria-label", `Tile colour for ${name}`);
    const clearColor = document.createElement("button");
    clearColor.type = "button";
    clearColor.className = "pill";
    clearColor.textContent = "Use default";
    clearColor.addEventListener("click", () => {
      link.color = "";
      changed();
      syncMore();
    });

    const line1 = document.createElement("div");
    line1.className = "link-more-line";
    line1.append(kindLabel, kinds, glyph, upload);
    const line2 = document.createElement("div");
    line2.className = "link-more-line";
    line2.append(colorLabel, color.el, clearColor);
    more.append(line1, line2);

    function syncMore() {
      glyph.hidden = link.icon !== "text";
      upload.hidden = link.icon !== "image";
      upload.textContent = media[`link:${link.id}`] ? "Replace image" : "Upload image";
      clearColor.hidden = !link.color;
      color.paint();
    }
    syncMore();

    li.append(main, more);
    return li;
  }

  renderLinkList = () => {
    list.replaceChildren(...settings.links.map(linkRow));
    empty.hidden = settings.links.length > 0;
    const full = settings.links.length >= MAX_LINKS;
    url.disabled = name.disabled = submit.disabled = full;
    url.placeholder = full ? `That's the most there can be (${MAX_LINKS})` : "Address, e.g. github.com";
    renderOffers();
  };
  renderLinkList();
}

/* ---------- the workspace editor ---------- */

// a workspace's sites, one address per line: http(s) only, each once
function parseSites(text) {
  const urls = text
    .split(/\n+/)
    .map((line) => shortcutUrl(line.trim()))
    .filter(Boolean);
  return [...new Set(urls)].slice(0, MAX_WORKSPACE_SITES);
}

function buildWorkspaceEditor(row) {
  const list = document.createElement("ul");
  list.className = "ws-list";
  list.setAttribute("aria-label", "Your workspaces");
  const empty = document.createElement("p");
  empty.className = "link-empty";
  empty.textContent = "No workspaces yet. Name one and save the tabs you have open, or start an empty one.";

  const form = document.createElement("form");
  form.className = "ws-new";
  form.autocomplete = "off";
  const name = textInput("Name, e.g. Work", "Workspace name");
  name.maxLength = 40;
  const save = document.createElement("button");
  save.type = "submit";
  save.className = "pill primary";
  save.textContent = "Save open tabs";
  const blank = document.createElement("button");
  blank.type = "button";
  blank.className = "pill";
  blank.textContent = "Empty";
  form.append(name, save, blank);
  const nextName = () => name.value.trim() || `Workspace ${settings.workspaces.length + 1}`;
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    await saveWorkspace(nextName());
    form.reset();
  });
  blank.addEventListener("click", () => {
    if (settings.workspaces.length >= MAX_WORKSPACES) return;
    const w = { id: newId(), name: nextName(), urls: [] };
    settings.workspaces.push(w);
    saveSettings();
    renderWorkspaceList();
    form.reset();
    list.querySelector(`[data-id="${w.id}"] textarea`)?.focus();
  });
  if (!hasTabs) save.hidden = true;
  row.append(list, empty, form);

  function wsRow(w) {
    const li = document.createElement("li");
    li.className = "ws-row";
    li.dataset.id = w.id;
    const head = document.createElement("div");
    head.className = "ws-head";
    const glyph = icon("rectangleStack", 16, 1.7);
    const title = textInput("Name", "Workspace name");
    title.className = "ws-name";
    title.maxLength = 40;
    title.value = w.name;
    title.addEventListener("input", () => {
      w.name = title.value.trim() || "Workspace";
      saveSettings();
    });
    const count = document.createElement("span");
    count.className = "ws-count";
    const open = document.createElement("button");
    open.type = "button";
    open.className = "pill";
    open.textContent = "Open";
    open.addEventListener("click", () => {
      closeSettings();
      openWorkspace(w);
    });
    const del = document.createElement("button");
    del.type = "button";
    del.className = "pill icon danger";
    del.setAttribute("aria-label", `Delete ${w.name}`);
    del.title = "Delete";
    del.append(icon("trash", 14, 1.7));
    del.addEventListener("click", () => {
      settings.workspaces = settings.workspaces.filter((x) => x.id !== w.id);
      saveSettings();
      renderWorkspaceList();
    });
    head.append(glyph, title, count, open, del);

    const sites = document.createElement("textarea");
    sites.className = "ws-sites";
    sites.spellcheck = false;
    sites.placeholder = "One address per line, e.g. mail.google.com";
    sites.setAttribute("aria-label", `Sites in ${w.name}`);
    sites.value = w.urls.join("\n");
    const fit = () => (sites.rows = clamp(sites.value.split("\n").length, 2, 8));
    const paintCount = () => {
      const n = w.urls.length;
      count.textContent = `${n} site${n === 1 ? "" : "s"}`;
      open.disabled = !n;
    };
    sites.addEventListener("input", fit);
    // read on leaving the box: what isn't an address is left out
    sites.addEventListener("change", () => {
      w.urls = parseSites(sites.value);
      sites.value = w.urls.join("\n");
      fit();
      paintCount();
      saveSettings();
    });
    fit();
    paintCount();
    li.append(head, sites);
    return li;
  }

  renderWorkspaceList = () => {
    list.replaceChildren(...settings.workspaces.map(wsRow));
    empty.hidden = settings.workspaces.length > 0;
    const full = settings.workspaces.length >= MAX_WORKSPACES;
    name.disabled = save.disabled = blank.disabled = full;
    name.placeholder = full ? `That's the most there can be (${MAX_WORKSPACES})` : "Name, e.g. Work";
  };
  renderWorkspaceList();
}

/* ---------- the keyword list editor ---------- */

let renderKeywordList = () => {};

// a site's icon, or a globe where there's none to ask for
function siteIcon(url) {
  const src = faviconUrl(url);
  if (!src) return icon("globe", 16);
  const img = document.createElement("img");
  img.src = src;
  img.alt = "";
  img.width = img.height = 16;
  return img;
}

function buildKeywordEditor(row) {
  const list = document.createElement("ul");
  list.className = "kw-list";
  list.setAttribute("aria-label", "Your keywords");
  const empty = document.createElement("p");
  empty.className = "link-empty";
  empty.textContent = "No keywords yet. Add your first one below.";
  const error = document.createElement("p");
  error.className = "kw-error";
  error.setAttribute("role", "alert");
  error.hidden = true;

  const fail = (input, message) => {
    input.setAttribute("aria-invalid", "true");
    error.textContent = message;
    error.hidden = false;
  };
  const clear = (input) => {
    input.removeAttribute("aria-invalid");
    error.hidden = true;
  };
  const BAD_URL = "That isn't a web address. Try something like youtube.com.";
  // what's wrong with a keyword, if anything; `self` is the entry being renamed
  const keyProblem = (key, self) => {
    if (!key) return "Type a keyword, such as yt.";
    if (settings.keywords.some((w) => w.key === key && w !== self)) return `"${key}" is a keyword already.`;
    return "";
  };
  // a keyword is one word: spaces never get in
  const keyInput = (placeholder, label) => {
    const input = textInput(placeholder, label);
    input.className = "kw-key";
    input.maxLength = MAX_KEY_LENGTH;
    input.addEventListener("input", () => {
      if (/\s/.test(input.value)) input.value = input.value.replace(/\s+/g, "");
      clear(input);
    });
    return input;
  };

  const form = document.createElement("form");
  form.className = "kw-new";
  form.autocomplete = "off";
  const key = keyInput("Keyword, e.g. yt", "New keyword");
  const url = textInput("Address, or a search with %s", "Address for the new keyword");
  url.addEventListener("input", () => clear(url));
  const submit = document.createElement("button");
  submit.type = "submit";
  submit.className = "pill primary";
  submit.textContent = "Add keyword";
  form.append(key, url, submit);
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const k = normKey(key.value);
    const problem = keyProblem(k);
    if (problem) {
      fail(key, problem);
      key.focus();
      return;
    }
    const href = shortcutUrl(url.value.trim());
    if (!href) {
      fail(url, BAD_URL);
      url.focus();
      return;
    }
    settings.keywords.push({ id: newId(), key: k, url: href });
    saveSettings();
    renderKeywordList();
    form.reset();
    key.focus();
  });
  row.append(list, empty, form, error);

  function keywordRow(w) {
    const li = document.createElement("li");
    li.className = "kw-row";
    const face = document.createElement("span");
    face.className = "kw-icon";
    face.append(siteIcon(keywordHome(w)));

    const k = keyInput("Keyword", `Keyword for ${bareUrl(w.url)}`);
    k.value = w.key;
    k.addEventListener("change", () => {
      const next = normKey(k.value);
      const problem = keyProblem(next, w);
      if (problem) return fail(k, problem);
      w.key = k.value = next;
      address.setAttribute("aria-label", `Address for ${next}`);
      saveSettings();
    });

    const arrow = document.createElement("span");
    arrow.className = "kw-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "→";

    // shown without https:// and www., and kept exactly as saved until it's edited
    const address = textInput("Address", `Address for ${w.key}`);
    address.className = "kw-url";
    address.value = bareUrl(w.url);
    address.addEventListener("input", () => clear(address));
    address.addEventListener("change", () => {
      const text = address.value.trim();
      if (text === bareUrl(w.url)) return;
      const href = shortcutUrl(text);
      if (!href) return fail(address, BAD_URL);
      w.url = href;
      address.value = bareUrl(href);
      face.replaceChildren(siteIcon(keywordHome(w)));
      saveSettings();
    });

    const del = document.createElement("button");
    del.type = "button";
    del.className = "pill icon danger";
    del.title = "Remove";
    del.setAttribute("aria-label", `Remove the keyword ${w.key}`);
    del.append(icon("trash", 14, 1.7));
    del.addEventListener("click", (ev) => {
      settings.keywords = settings.keywords.filter((x) => x !== w);
      saveSettings();
      renderKeywordList();
      error.hidden = true;
      if (ev.detail === 0) key.focus(); // from the keyboard: the button is gone, the new keyword box isn't
    });

    li.append(face, k, arrow, address, del);
    return li;
  }

  renderKeywordList = () => {
    list.replaceChildren(...settings.keywords.map(keywordRow));
    empty.hidden = settings.keywords.length > 0;
    const full = settings.keywords.length >= MAX_KEYWORDS;
    key.disabled = url.disabled = submit.disabled = full;
    url.placeholder = full ? `That's the most there can be (${MAX_KEYWORDS})` : "Address, or a search with %s";
  };
  renderKeywordList();
}

/* ---------- backup ---------- */

// One JSON file with the settings and the uploaded images, which live apart (chrome.storage.local).
// An import goes through mergeSettings like any save, so a file can't bring in what a save couldn't.

const BACKUP_APP = "satwa";
const OLD_BACKUP_APP = "ascii-animals-newtab"; // files exported before the new name still import
const MAX_IMAGE = 2_000_000; // characters of one uploaded image's data URL

function exportBackup() {
  const data = { app: BACKUP_APP, version: 1, exportedAt: new Date().toISOString(), settings, media };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `satwa-settings-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

async function readBackup(file) {
  let data = null;
  try {
    data = JSON.parse(await file.text());
  } catch {
    /* not JSON */
  }
  if (!data || ![BACKUP_APP, OLD_BACKUP_APP].includes(data.app) || !data.settings || typeof data.settings !== "object") {
    throw new Error("That file isn't a backup of these settings.");
  }
  const images = {};
  for (const [k, v] of Object.entries(data.media && typeof data.media === "object" ? data.media : {})) {
    const ok = (k === "tab" || k.startsWith("link:")) && typeof v === "string" && v.startsWith("data:image/") && v.length < MAX_IMAGE;
    if (ok) images[k] = v;
  }
  return { settings: mergeSettings(data.settings), media: images };
}

// new settings and images in place of the ones shown: everything that shows them is redrawn
function adoptSettings(next, nextMedia) {
  const prevAnimal = settings.animal;
  const prevCell = settings.cell;
  settings = next;
  if (nextMedia) media = nextMedia;
  mirrorFocusSetting();
  if (settings.cell !== prevCell) resize();
  if (!settings.random && settings.animal !== prevAnimal) showAnimal(settings.animal);
  syncPopulation();
  updateClock();
  updateTab();
  applyGlass();
  applyLayout();
  renderLinkList();
  renderKeywordList();
  renderWorkspaceList();
  updateScene();
  loadWeather();
  syncTweaks();
}

function buildBackup(row) {
  const wrap = document.createElement("div");
  wrap.className = "backup";
  const save = document.createElement("button");
  save.type = "button";
  save.className = "pill";
  save.textContent = "Export to a file";
  const load = document.createElement("button");
  load.type = "button";
  load.className = "pill";
  load.textContent = "Import a file…";
  const file = document.createElement("input");
  file.type = "file";
  file.accept = "application/json,.json";
  file.hidden = true;
  const status = document.createElement("p");
  status.className = "backup-status";
  status.setAttribute("role", "status");
  const undo = document.createElement("button");
  undo.type = "button";
  undo.className = "pill";
  undo.textContent = "Undo";
  undo.hidden = true;
  wrap.append(save, load, file, status, undo);
  row.append(wrap);

  let before = null; // what an import replaced, for Undo
  const say = (text, bad = false) => {
    status.textContent = text;
    status.classList.toggle("bad", bad);
  };
  save.addEventListener("click", () => {
    exportBackup();
    say("Saved to your downloads.");
    undo.hidden = true;
  });
  load.addEventListener("click", () => file.click());
  file.addEventListener("change", async () => {
    const picked = file.files[0];
    file.value = "";
    if (!picked) return;
    try {
      const next = await readBackup(picked);
      before = { settings: structuredClone(settings), media: structuredClone(media) };
      adoptSettings(next.settings, next.media);
      saveSettings();
      saveMedia();
      say(`Imported ${picked.name}.`);
      undo.hidden = false;
    } catch (err) {
      say(err.message, true);
      undo.hidden = true;
    }
  });
  undo.addEventListener("click", () => {
    if (!before) return;
    adoptSettings(before.settings, before.media);
    saveSettings();
    saveMedia();
    before = null;
    undo.hidden = true;
    say("Your settings are back as they were.");
  });
}

/* ---------- the dialog itself ---------- */

/* ---------- the guide ---------- */

// Settings > Guide: one card per thing this page can do. `keys` are shown as keys to press (a plain
// string between them is just text), `try` goes in the search bar, `tab` opens that page of Settings.
const MOD = () => (MAC ? "⌘" : "Ctrl");
const GUIDE = [
  {
    icon: "magnifier",
    title: "Search, or go to a site",
    text: "Search the web or type an address. Sites you've been to are completed as you type, as the address bar does; Enter takes the completion.",
    keys: () => [["/"], "or", [MOD(), "K"]],
    tab: "search",
  },
  {
    icon: "star",
    title: "Tabs, bookmarks and history",
    text: "What you type also finds your open tabs (pick one to switch to it), bookmarks and history. Before you type, the tabs you closed last are there to reopen.",
    keys: () => [["↑"], ["↓"], "then", ["Enter"]],
    tab: "search",
  },
  {
    icon: "bolt",
    title: "Keywords",
    text: "Type a keyword such as yt, then Tab, to search that site from here. Add your own in Search; with %s in the address the keyword searches, without it opens the site.",
    keys: () => [["yt"], ["Tab"]],
    try: "yt",
    tab: "search",
  },
  {
    icon: "chevron",
    title: "Commands",
    text: "Start with > for things to do: open Downloads or Extensions, switch animal, close duplicate tabs, mute a tab that's playing, or pin one (>pin and its name).",
    keys: () => [[">"]],
    try: ">",
    tab: "search",
  },
  {
    icon: "magnifier",
    title: "Search one place",
    text: "Start with @tabs, @bookmarks or @history, then what you're looking for: only that place is searched, with room for more of it. Type @ to pick one.",
    keys: () => [["@"], ["Tab"]],
    try: "@",
    tab: "search",
  },
  {
    icon: "rectangleStack",
    title: "Workspaces",
    text: "Sites that open together, each in its own tab and grouped under one name. Save the tabs you have open with >save and a name, then open them all with > and that name.",
    keys: () => [[">save"], "then", [">"]],
    try: ">save ",
    tab: "shortcuts",
  },
  {
    icon: "link",
    title: "Link you copied",
    text: "Copy a link anywhere, open a new tab, and it's the first thing under the search bar. Enter, or a click, opens it.",
    tab: "search",
  },
  {
    icon: "clock",
    title: "Timer",
    text: "Type a duration such as 25m, 1h30m or 90s and press Enter. The countdown shows above the clock on every new tab, and a notification tells you when time's up.",
    keys: () => [["25m"], ["Enter"]],
    try: "25m",
    tab: "search",
  },
  {
    icon: "calculator",
    title: "Calculator and units",
    text: "Sums like 12*8+5 or 20% of 350, and conversions like 5 km to mi or 100 f to c. The answer is the first row; Enter copies it.",
    try: "5 km to mi",
    tab: "search",
  },
  {
    icon: "globe",
    title: "Search engine",
    text: "Search with Google, Brave, DuckDuckGo or Bing instead of the browser's default, with suggestions from the same engine.",
    tab: "search",
  },
  {
    icon: "sparkles",
    title: "Animals",
    text: "Click empty space to startle them, or to feed the koi. Number keys switch animal; or get a random one with each new tab.",
    keys: () => [["1"], "–", ["9"], ["0"]],
    tab: "animals",
  },
  {
    icon: "sun",
    title: "Sky and seasons",
    text: "The background follows the day: a glow at dawn and dusk, deep blue at night. Snow falls through December, and fireworks go up at New Year. >fireworks or >snow any time.",
    keys: () => [[">fireworks"]],
    try: ">fireworks",
    tab: "look",
  },
  {
    icon: "cloud",
    title: "Weather",
    text: "Name your city in General to see the weather by the clock, and in the scene: rain the animals shelter from under the search bar, snow, storms with lightning, grey skies.",
    tab: "general",
  },
  {
    icon: "moon",
    title: "Moods",
    text: "They come over to watch while you type, scatter when a keyword lands or a timer ends, and doze off late at night. A tap or typing wakes them.",
    tab: "animals",
  },
  {
    icon: "squares",
    title: "Shortcuts",
    text: "Add sites with the + tile. Right-click a tile to edit or remove it; drag rows in Shortcuts to reorder. With none yet, your most visited sites are offered.",
    tab: "shortcuts",
  },
  {
    icon: "swatch",
    title: "Layouts",
    text: "Six ways to arrange the page, in Look: Classic, Aligned, Dock, Pixel clock, Panel and Side. Try them from here with >layout.",
    keys: () => [[">layout"]],
    try: ">layout",
    tab: "look",
  },
  {
    icon: "swatch",
    title: "Look",
    text: "The size, depth and texture of the scene, and the glass the controls are made of. Hold to peek, at the top of Settings, shows the page as you change it.",
    tab: "look",
  },
  {
    icon: "download",
    title: "Backup",
    text: "Your settings, shortcuts, keywords and icons in one file: export it to keep, and import it here or in another browser.",
    tab: "general",
  },
];

const GUIDE_KEYS = () => [
  [[["/"], "or", [MOD(), "K"]], "Search"],
  [[["↑"], ["↓"]], "Pick a suggestion; Enter opens it"],
  [[["Tab"]], "Use the keyword you typed"],
  [[["Backspace"]], "Back from a keyword's site"],
  [[["Esc"]], "Close the list, then leave the search box"],
  [[[">"]], "Commands"],
  [[["@"]], "Search only your tabs, bookmarks or history"],
  [[["1"], "–", ["9"], ["0"]], "Switch animal"],
  [[["?"]], "This guide"],
];

// keys to press, as <kbd>s, with words in between
function keyRow(parts) {
  const line = document.createElement("span");
  line.className = "guide-keys";
  for (const part of parts) {
    if (typeof part === "string") {
      const word = document.createElement("span");
      word.textContent = part;
      line.append(word);
      continue;
    }
    for (const k of part) {
      const kbd = document.createElement("kbd");
      kbd.textContent = k;
      line.append(kbd);
    }
  }
  return line;
}

// close Settings and put `text` in the search bar, as if typed
function tryInSearch(text) {
  const dialog = $("tweaks");
  if (dialog.open) {
    dialog.addEventListener("close", () => tryInSearch(text), { once: true });
    closeSettings();
    return;
  }
  const input = $("query");
  input.focus();
  input.value = text;
  input.setSelectionRange(text.length, text.length);
  input.dispatchEvent(new Event("input"));
}

function buildGuide() {
  const wrap = document.createElement("div");
  wrap.className = "guide";
  const cards = document.createElement("div");
  cards.className = "guide-cards";
  for (const g of GUIDE) {
    const card = document.createElement("article");
    card.className = "guide-card";
    const chip = document.createElement("span");
    chip.className = "guide-icon";
    chip.append(icon(g.icon, 18, 1.7));
    const h = document.createElement("h3");
    h.textContent = g.title;
    const p = document.createElement("p");
    p.textContent = g.text;
    const foot = document.createElement("div");
    foot.className = "guide-foot";
    if (g.keys) foot.append(keyRow(g.keys()));
    const actions = document.createElement("span");
    actions.className = "guide-actions";
    if (g.try) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pill primary";
      b.textContent = "Try it";
      b.title = `Put "${g.try}" in the search bar`;
      b.addEventListener("click", () => tryInSearch(g.try));
      actions.append(b);
    }
    if (g.tab) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pill";
      b.textContent = TABS.find((T) => T.id === g.tab).label;
      b.title = `Open the ${b.textContent} settings`;
      b.append(icon("chevron", 10, 2.6));
      b.addEventListener("click", () => selectTab(g.tab));
      actions.append(b);
    }
    foot.append(actions);
    card.append(chip, h, p, foot);
    cards.append(card);
  }

  const keys = document.createElement("section");
  keys.className = "group guide-table";
  const kh = document.createElement("h3");
  kh.textContent = "Keys";
  const dl = document.createElement("dl");
  for (const [parts, what] of GUIDE_KEYS()) {
    const dt = document.createElement("dt");
    dt.append(keyRow(parts));
    const dd = document.createElement("dd");
    dd.textContent = what;
    dl.append(dt, dd);
  }
  keys.append(kh, dl);
  wrap.append(cards, keys);
  return wrap;
}

function buildTweaks() {
  const nav = $("tweaksNav");
  const body = $("tweaksBody");
  let panel = null;
  let grid = null;
  for (const c of CONTROLS) {
    if (c.tab) {
      const T = TABS.find((t) => t.id === c.tab);
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "tab";
      tab.id = `tab-${T.id}`;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", `panel-${T.id}`);
      const label = document.createElement("span");
      label.textContent = T.label;
      tab.append(icon(T.icon, 18, 1.6), label);
      tab.addEventListener("click", () => selectTab(T.id));
      nav.append(tab);

      panel = document.createElement("section");
      panel.className = "tab-panel";
      panel.id = `panel-${T.id}`;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", tab.id);
      const h = document.createElement("h2");
      h.textContent = T.label;
      const about = document.createElement("p");
      about.className = "about";
      about.textContent = T.about;
      panel.append(h, about);
      body.append(panel);
      continue;
    }
    if (c.section) {
      const group = document.createElement("section");
      group.className = "group";
      const h = document.createElement("h3");
      h.textContent = c.section;
      group.append(h);
      if (c.about) {
        const about = document.createElement("p");
        about.className = "group-about";
        about.textContent = c.about;
        group.append(about);
      }
      grid = document.createElement("div");
      grid.className = "group-grid";
      group.append(grid);
      panel.append(group);
      continue;
    }
    if (c.type === "guide") {
      panel.append(buildGuide());
      continue;
    }
    grid.append(buildControl(c));
  }

  nav.addEventListener("keydown", (ev) => {
    const tabs = [...nav.querySelectorAll(".tab")];
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[ev.key];
    const n = d ? (i + d + tabs.length) % tabs.length : ev.key === "Home" ? 0 : ev.key === "End" ? tabs.length - 1 : -1;
    if (n < 0) return;
    ev.preventDefault();
    selectTab(TABS[n].id);
    tabs[n].focus();
  });

  const dialog = $("tweaks");
  const toggle = $("tweaksToggle");
  toggle.addEventListener("click", () => (dialog.open ? closeSettings() : openSettings()));
  $("tweaksClose").addEventListener("click", closeSettings);
  $("tweaksReset").addEventListener("click", () => resetTab(activeTab));
  dialog.addEventListener("cancel", (ev) => {
    ev.preventDefault();
    closeSettings();
  });
  dialog.addEventListener("close", () => toggle.setAttribute("aria-expanded", "false"));
  // a click on the dimmed page around the dialog closes it
  let downOutside = false;
  dialog.addEventListener("pointerdown", (ev) => (downOutside = ev.target === dialog));
  dialog.addEventListener("click", (ev) => {
    if (ev.target === dialog && downOutside) closeSettings();
  });

  // hold to fade the dialog out and see the page behind it
  const peek = $("tweaksPeek");
  const setPeek = (on) => dialog.classList.toggle("peek", on);
  peek.addEventListener("pointerdown", (ev) => {
    peek.setPointerCapture(ev.pointerId);
    setPeek(true);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) peek.addEventListener(type, () => setPeek(false));
  peek.addEventListener("keydown", (ev) => {
    if (ev.key !== " " && ev.key !== "Enter") return;
    ev.preventDefault();
    setPeek(true);
  });
  peek.addEventListener("keyup", (ev) => {
    if (ev.key === " " || ev.key === "Enter") setPeek(false);
  });

  selectTab(activeTab);
}

function selectTab(id) {
  activeTab = id;
  for (const T of TABS) {
    const on = T.id === id;
    const tab = $(`tab-${T.id}`);
    tab.setAttribute("aria-selected", String(on));
    tab.tabIndex = on ? 0 : -1;
    tab.autofocus = on;
    $(`panel-${T.id}`).hidden = !on;
  }
  const reset = $("tweaksReset");
  reset.hidden = id === "guide"; // nothing there to reset
  reset.textContent = "Reset";
  reset.title = `Put the ${TABS.find((T) => T.id === id).label} settings back to their defaults`;
  $("tweaksBody").scrollTop = 0;
}

function openSettings(tab, linkId) {
  const dialog = $("tweaks");
  if (tab) selectTab(tab);
  if (!dialog.open) {
    syncTweaks();
    renderLinkList(); // and the most visited sites offered under it, as they are now
    dialog.showModal();
    $("tweaksToggle").setAttribute("aria-expanded", "true");
  }
  if (linkId) {
    expanded.add(linkId);
    renderLinkList();
    const row = $("linkList").querySelector(`[data-id="${CSS.escape(linkId)}"]`);
    row?.scrollIntoView({ block: "center" });
    row?.querySelector(".link-title")?.focus();
  }
}

function closeSettings() {
  const dialog = $("tweaks");
  if (!dialog.open || dialog.classList.contains("closing")) return;
  dialog.classList.add("closing");
  setTimeout(
    () => {
      dialog.classList.remove("closing", "peek");
      dialog.close();
    },
    reducedMotion.matches ? 0 : 140,
  );
}

function resetTab(id) {
  const fresh = defaultTune()[current];
  let inTab = false;
  for (const c of CONTROLS) {
    if (c.tab) {
      inTab = c.tab === id;
      continue;
    }
    if (!inTab || !c.key || NO_RESET.has(c.key)) continue;
    if (c.tune) settings.tune[current][c.key] = fresh[c.key];
    else if (c.key in DEFAULTS) settings[c.key] = structuredClone(DEFAULTS[c.key]);
  }
  saveSettings();
  resize();
  syncPopulation();
  updateClock();
  updateTab();
  applyGlass();
  renderShortcuts();
  syncTweaks();
}

/* =========================================================================
   Boot
   ========================================================================= */

const LAST_SHOWN_KEY = "asciiNewtab.lastShown";

function rememberShown(id) {
  try {
    localStorage.setItem(LAST_SHOWN_KEY, id);
  } catch {
    /* best effort */
  }
}

function chooseAnimalForThisTab() {
  if (!settings.random) return settings.animal;
  let lastShown = null;
  try {
    lastShown = localStorage.getItem(LAST_SHOWN_KEY);
  } catch {
    lastShown = null;
  }
  // never show the same animal twice in a row
  return pick(ANIMALS.filter((a) => a.id !== lastShown)).id;
}

const MAC = /Mac|iPhone|iPad/i.test(navigator.userAgentData?.platform || navigator.platform || "");

// ⌘K on a Mac, Ctrl+K elsewhere
function isSearchKey(ev) {
  const mod = MAC ? ev.metaKey && !ev.ctrlKey : ev.ctrlKey && !ev.metaKey;
  return mod && !ev.altKey && !ev.shiftKey && (ev.code === "KeyK" || (ev.key || "").toLowerCase() === "k");
}

// put the cursor in the search box, its text selected, and show the list; Settings closes first
function openSearch() {
  const dialog = $("tweaks");
  if (dialog.open) {
    dialog.addEventListener("close", openSearch, { once: true });
    closeSettings();
    return;
  }
  const input = $("query");
  if (document.activeElement === input) refreshSuggestions();
  else input.focus();
  input.select();
}

function isTyping(el) {
  return el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
}

async function boot() {
  await Promise.all([loadSettings(), loadMedia()]);
  mirrorFocusSetting();
  try {
    await Promise.all([document.fonts.load('600 12px "Geist Mono"'), document.fonts.load('450 16px "Geist"')]);
  } catch {
    /* fall back to system fonts */
  }

  current = chooseAnimalForThisTab();
  rememberShown(current);
  resize();
  syncPopulation(true);

  buildTweaks();
  syncTweaks();
  setupComposer();
  setupLinks();
  setupShortcutMenu();
  applyGlass();
  applyLayout();
  updateTab();
  updateClock();
  setInterval(updateClock, 1000);
  loadTimer();
  $("timerStop").addEventListener("click", stopTimer);
  updateScene();
  setInterval(updateScene, 30e3); // the sky moves on, seasons turn
  loadWeather();
  setInterval(() => loadWeather(), 10 * 60e3); // asked again once what was kept is half an hour old

  window.addEventListener("resize", () => {
    resize();
    fitShortcuts();
    syncPopulation();
  });

  // taps on empty space feed or startle the animals
  window.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0 || !ev.isPrimary) return;
    if (ev.target.closest(".glass, .tweaks, a, button, input, label")) return;
    if (document.activeElement && isTyping(document.activeElement)) document.activeElement.blur();
    tap(ev.clientX * R.dpr, ev.clientY * R.dpr);
  });

  window.addEventListener("pointermove", (ev) => {
    pointer.x = ev.clientX * R.dpr;
    pointer.y = ev.clientY * R.dpr;
    pointer.active = true;
  });
  document.addEventListener("pointerleave", () => (pointer.active = false));
  window.addEventListener("blur", () => (pointer.active = false));

  for (const k of document.querySelectorAll(".mod-key")) {
    k.textContent = MAC ? "⌘" : "Ctrl";
    k.classList.toggle("glyph", MAC);
  }
  $("query").setAttribute("aria-keyshortcuts", MAC ? "Meta+K" : "Control+K");
  // reloaded by focus.js, so this tab has the focus to give: the search box takes it
  if (settings.focusSearch && new URLSearchParams(location.search).has("focus")) {
    quietFocus = true; // cleared by the focus event, which may wait until the window has focus
    $("query").focus();
  }
  if (hasHistory) {
    // the reloaded page is a visit like any other: kept out of the history, as a new tab is
    if (location.search) chrome.history.deleteUrl({ url: location.href }).catch(() => {});
    // read now, so the first letter typed already finds it
    if (settings.history) loadHistory();
  }
  if (hasBookmarks) {
    if (settings.bookmarks) loadBookmarks();
    const reread = () => (bookmarkLoad = null);
    for (const e of ["onCreated", "onRemoved", "onChanged", "onMoved"]) chrome.bookmarks[e]?.addListener(reread);
  }

  document.addEventListener("keydown", (ev) => {
    // works from anywhere, Settings included
    if (isSearchKey(ev) && !ev.isComposing) {
      ev.preventDefault();
      openSearch();
      return;
    }
    if (isTyping(document.activeElement) || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === "/") {
      ev.preventDefault();
      $("query").focus();
      return;
    }
    if (ev.key === "?") {
      ev.preventDefault();
      openSettings("guide");
      return;
    }
    const n = ev.key === "0" ? 10 : parseInt(ev.key, 10);
    if (n >= 1 && n <= ANIMALS.length) {
      switchAnimal(ANIMALS[n - 1].id);
      syncTweaks();
    }
  });

  if (hasChromeStorage) {
    // keep multiple open new tabs in step
    chrome.storage.onChanged.addListener((changes, area) => {
      // a timer started or stopped in another tab
      if (area === "local" && changes[TIMER_KEY]) {
        const next = changes[TIMER_KEY].newValue || null;
        if (JSON.stringify(next) !== JSON.stringify(timerState)) {
          const fresh = !!next && next.endsAt !== timerState?.endsAt;
          timerState = next;
          if (fresh) timerRang = false;
          renderTimer(fresh);
        }
      }
      if (area === "local" && changes[MEDIA_KEY]) {
        const next = changes[MEDIA_KEY].newValue || {};
        if (JSON.stringify(next) !== JSON.stringify(media)) {
          media = next;
          renderShortcuts();
          renderLinkList();
          updateTab();
          syncTweaks();
        }
      }
      // what another tab found out about the weather
      if (area === "local" && changes[WEATHER_KEY] && settings.weather) loadWeather();
      if (!changes[STORAGE_KEY]) return;
      const next = changes[STORAGE_KEY].newValue;
      // our own writes come back here too, as does the second copy of each write (sync and local)
      if (!next || (next.savedAt || 0) <= (settings.savedAt || 0)) return;
      adoptSettings(mergeSettings(next));
    });
  }

  requestAnimationFrame(frame);
}

if (!window.focusRedirect) boot(); // focus.js is replacing this page
