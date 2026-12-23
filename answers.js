"use strict";

/* Quick answers for the search bar: sums ("12*8+5", "20% of 350", "sqrt(2)^2") and unit conversions
   ("5 km to mi", "100 f in c", "2 jam ke menit"). Parsed here, never eval'd: an extension page may
   not run text as code. quickAnswer(text) gives { kind: "calc", text, value } for the row under
   the search bar, where `value` is what Enter copies, or null when the text isn't one. */

// each unit's size in its group's base unit; temperature is converted on its own
const UNIT_GROUPS = {
  length: { m: 1, mm: 0.001, cm: 0.01, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 },
  mass: { g: 1, mg: 0.001, kg: 1000, t: 1e6, oz: 28.349523125, lb: 453.59237 },
  volume: { l: 1, ml: 0.001, gal: 3.785411784, qt: 0.946352946, pt: 0.473176473, cup: 0.2365882365, "fl oz": 0.0295735295625 },
  time: { s: 1, ms: 0.001, min: 60, h: 3600, d: 86400, wk: 604800 },
  speed: { "m/s": 1, "km/h": 1 / 3.6, mph: 0.44704, kn: 0.514444 },
  data: { B: 1, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, KiB: 1024, MiB: 1024 ** 2, GiB: 1024 ** 3, TiB: 1024 ** 4 },
  temperature: { "°C": 0, "°F": 0, K: 0 },
};

// the names a unit goes by, English and Indonesian, matched in lower case without spaces or "°"
const UNIT_NAMES = {
  m: "m meter meters metre metres",
  mm: "mm millimeter millimeters millimetre millimetres milimeter",
  cm: "cm centimeter centimeters centimetre centimetres sentimeter senti",
  km: "km kms kilometer kilometers kilometre kilometres",
  in: "in inch inches inci",
  ft: "ft foot feet kaki",
  yd: "yd yard yards",
  mi: "mi mile miles mil",
  g: "g gr gram grams",
  mg: "mg milligram milligrams miligram",
  kg: "kg kgs kilo kilos kilogram kilograms",
  t: "t ton tons tonne tonnes",
  oz: "oz ounce ounces ons",
  lb: "lb lbs pound pounds",
  l: "l ltr liter liters litre litres",
  ml: "ml milliliter milliliters millilitre millilitres mililiter",
  gal: "gal gallon gallons galon",
  qt: "qt quart quarts",
  pt: "pt pint pints",
  cup: "cup cups",
  "fl oz": "floz fluidounce fluidounces",
  s: "s sec secs second seconds detik",
  ms: "ms millisecond milliseconds milidetik",
  min: "min mins minute minutes menit",
  h: "h hr hrs hour hours jam",
  d: "d day days hari",
  wk: "wk week weeks minggu",
  "m/s": "m/s mps meterpersecond",
  "km/h": "km/h kmh kph km/jam kmperhour",
  mph: "mph mileperhour milesperhour",
  kn: "kn knot knots",
  B: "b byte bytes",
  KB: "kb kilobyte kilobytes",
  MB: "mb megabyte megabytes",
  GB: "gb gigabyte gigabytes",
  TB: "tb terabyte terabytes",
  KiB: "kib kibibyte kibibytes",
  MiB: "mib mebibyte mebibytes",
  GiB: "gib gibibyte gibibytes",
  TiB: "tib tebibyte tebibytes",
  "°C": "c celsius celcius centigrade",
  "°F": "f fahrenheit",
  K: "k kelvin",
};

const UNIT_BY_NAME = new Map();
for (const [group, units] of Object.entries(UNIT_GROUPS)) {
  for (const id of Object.keys(units)) {
    for (const name of UNIT_NAMES[id].split(" ")) UNIT_BY_NAME.set(name, { id, group, size: units[id] });
  }
}

function unitOf(text) {
  return UNIT_BY_NAME.get(text.toLowerCase().replace(/°|\s+/g, "").replace(/\.$/, "")) || null;
}

function convertTemperature(x, from, to) {
  const c = from === "°C" ? x : from === "°F" ? ((x - 32) * 5) / 9 : x - 273.15;
  return to === "°C" ? c : to === "°F" ? (c * 9) / 5 + 32 : c + 273.15;
}

// a number as the row shows it: grouped, without trailing noise, in e-notation when huge or tiny
function displayNumber(n, digits) {
  const v = parseFloat(n.toPrecision(digits));
  if (v !== 0 && (Math.abs(v) >= 1e15 || Math.abs(v) < 1e-6)) return v.toExponential(Math.min(digits, 8) - 1).replace(/\.?0+e/, "e");
  return v.toLocaleString("en-US", { maximumFractionDigits: 10 });
}

// a number as it's copied: plain, so it pastes into anything
function plainNumber(n, digits) {
  return String(parseFloat(n.toPrecision(digits)));
}

const NUMBER = "-?(?:\\d+(?:\\.\\d*)?|\\.\\d+)";
const CONVERSION = new RegExp(`^(${NUMBER})\\s*(.+?)\\s+(?:to|in|into|as|ke|jadi)\\s+(.+)$`, "i");

function convertUnits(text) {
  const m = CONVERSION.exec(text);
  if (!m) return null;
  const from = unitOf(m[2]);
  const to = unitOf(m[3]);
  if (!from || !to || from.group !== to.group) return null;
  const x = parseFloat(m[1]);
  const v = from.group === "temperature" ? convertTemperature(x, from.id, to.id) : (x * from.size) / to.size;
  if (!Number.isFinite(v)) return null;
  return { kind: "calc", text: `${displayNumber(x, 12)} ${from.id} = ${displayNumber(v, 6)} ${to.id}`, value: plainNumber(v, 6) };
}

/* ---------- sums ---------- */

const FUNCTIONS = {
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  abs: Math.abs,
  round: Math.round,
  floor: Math.floor,
  ceil: Math.ceil,
  ln: Math.log,
  log: Math.log10,
  exp: Math.exp,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
};
const CONSTANTS = { pi: Math.PI, "π": Math.PI, e: Math.E };

function tokenize(text) {
  const re = /\s*(?:(\d+(?:\.\d*)?|\.\d+)(?:e([+-]?\d+))?|([a-zπ]+)|(\*\*|[-+*/^%()×÷x]))/iy;
  const tokens = [];
  let pos = 0;
  while (pos < text.length) {
    re.lastIndex = pos;
    const m = re.exec(text);
    if (!m) return null;
    pos = re.lastIndex;
    if (m[1] !== undefined) tokens.push({ num: parseFloat(m[1] + (m[2] ? `e${m[2]}` : "")) });
    else if (m[3] !== undefined && m[3].toLowerCase() !== "x") tokens.push({ id: m[3].toLowerCase() });
    else {
      const op = m[4] || m[3];
      tokens.push({ op: { "×": "*", x: "*", X: "*", "÷": "/", "**": "^" }[op] || op });
    }
  }
  return tokens;
}

// + - on terms, * / on powers, ^ (right to left), then a sign, a closing %, a number, (…), pi, sqrt(…)
function evaluate(tokens) {
  let k = 0;
  let ops = 0; // operators and functions met: a number on its own is no sum
  const at = (op) => tokens[k] && tokens[k].op === op;
  const fail = () => {
    throw new Error("not a sum");
  };
  const expr = () => {
    let v = term();
    while (at("+") || at("-")) {
      const op = tokens[k++].op;
      ops++;
      const r = term();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  };
  const term = () => {
    let v = unary();
    while (at("*") || at("/")) {
      const op = tokens[k++].op;
      ops++;
      const r = unary();
      v = op === "*" ? v * r : v / r;
    }
    return v;
  };
  const unary = () => {
    if (at("-")) {
      k++;
      return -unary();
    }
    if (at("+")) {
      k++;
      return unary();
    }
    return power();
  };
  const power = () => {
    const base = postfix();
    if (!at("^")) return base;
    k++;
    ops++;
    return base ** unary();
  };
  const postfix = () => {
    let v = primary();
    while (at("%")) {
      k++;
      ops++;
      v /= 100;
    }
    return v;
  };
  // a ) still open at the end closes itself
  const closeParen = () => {
    if (at(")")) k++;
    else if (k < tokens.length) fail();
  };
  const primary = () => {
    const tok = tokens[k++];
    if (!tok) fail();
    if (tok.num !== undefined) return tok.num;
    if (tok.op === "(") {
      const v = expr();
      closeParen();
      return v;
    }
    if (tok.id in CONSTANTS) return CONSTANTS[tok.id];
    if (tok.id in FUNCTIONS && at("(")) {
      k++;
      const v = expr();
      closeParen();
      ops++;
      return FUNCTIONS[tok.id](v);
    }
    return fail();
  };
  const v = expr();
  if (k !== tokens.length) fail();
  return { v, ops };
}

function calculate(text) {
  const tokens = tokenize(text.replace(/%\s*of\b/gi, "%*"));
  if (!tokens || !tokens.length) return null;
  try {
    const { v, ops } = evaluate(tokens);
    if (!ops || !Number.isFinite(v)) return null;
    return { kind: "calc", text: `= ${displayNumber(v, 12)}`, value: plainNumber(v, 12) };
  } catch {
    return null;
  }
}

function quickAnswer(text) {
  const t = text.trim();
  if (!t || t.length > 120) return null;
  return convertUnits(t) || calculate(t);
}

if (typeof module !== "undefined") module.exports = { quickAnswer }; // for tests under Node
