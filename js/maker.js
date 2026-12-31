// 3D maker: people add solids, holes and files, and Manifold (manifold-3d) joins them into one watertight print file.
// Nothing is uploaded. A design is packed into the link inside the message, or sent as a file when it is too big for one.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

const PHONE = "917710807348", MAX = 250, LIMIT = 100;                // MAX = biggest print in mm, LIMIT = shapes in one design
const $ = id => document.getElementById(id), T = window.T || (s => s), all = q => [...document.querySelectorAll(q)];
const TINTS = [["FrostGuard red", "#e2465c"], ["Pink", "#f472a8"], ["White", "#f3f4f2"], ["Black", "#26282b"], ["Blue", "#2456c8"], ["Sky blue", "#7cc4f0"], ["Green", "#1f8a4c"], ["Mint", "#a6e3c8"], ["Yellow", "#f6c90e"], ["Orange", "#f47521"]];
const PARTS = [["Door sensor with magnet", "Tells if a door is open"], ["Buzzer", "For alarms and beeps"], ["Keypad", "16 keys"], ["LCD screen, 16×2", "Two lines of text"], ["OLED screen, 1.3 inch", "For text and small pictures"], ["Screen, 3.5 inch", "Bigger, for menus and pictures"], ["LED matrix", "64 red lights"], ["ESP32 board", "The brain, with WiFi"], ["Jumper wires, male to male", "One set, pins on both ends"], ["Jumper wires, male to female", "One set, a pin and a socket"], ["Jumper wires, female to female", "One set, sockets on both ends"]];
const KINDS = {
  box: ["Box", [40, 40, 20], "M4 9l11-5 11 5v12l-11 5-11-5z"], round: ["Rounded box", [50, 40, 20], "M9 5h12a5 5 0 015 5v10a5 5 0 01-5 5H9a5 5 0 01-5-5V10a5 5 0 015-5z"],
  cyl: ["Cylinder", [30, 30, 30], "M4 8c0-6 22-6 22 0v14c0 6-22 6-22 0z"], tube: ["Tube", [30, 30, 30], "M15 3a12 12 0 100 24 12 12 0 000-24zm0 6a6 6 0 110 12 6 6 0 010-12z"],
  cone: ["Cone", [30, 30, 35], "M15 3l11 20c-2 5-20 5-22 0z"], ball: ["Ball", [30, 30, 30], "M15 3a12 12 0 100 24 12 12 0 000-24z"],
  wedge: ["Wedge", [40, 30, 25], "M4 25V5l22 20z"], prism: ["Polygon", [30, 30, 20], "M9 4h12l6 11-6 11H9L3 15z"],
  pyr: ["Pyramid", [35, 35, 30], "M15 3l13 19-13 5-13-5z"], dome: ["Half ball", [36, 36, 18], "M3 22a12 13 0 0124 0z"], roof: ["Roof", [40, 30, 22], "M15 5l12 19H3z"],
  soft: ["Soft box", [40, 40, 25], "M10 3h10a7 7 0 017 7v10a7 7 0 01-7 7H10a7 7 0 01-7-7V10a7 7 0 017-7z"], gear: ["Gear", [40, 40, 8], "M13 2h4l1 4 3 1 4-2 2 3-3 3 1 3 3 1v4l-4 1-1 3 1 3-3 2-3-3h-4l-3 3-3-2 1-3-2-3-4-1v-4l4-1 1-3-3-3 3-3 4 2 2-1zm2 9a4 4 0 100 8 4 4 0 000-8z"],
  arrow: ["Arrow", [45, 30, 8], "M3 11h13V5l11 10-11 10v-6H3z"], plus: ["Plus", [36, 36, 8], "M11 3h8v8h8v8h-8v8h-8v-8H3v-8h8z"],
  star: ["Star", [40, 40, 8], "M15 2l4 9 9 1-7 6 2 10-8-5-8 5 2-10-7-6 9-1z"], ring: ["Ring", [40, 40, 8], "M15 6c-7 0-12 4-12 9s5 9 12 9 12-4 12-9-5-9-12-9zm0 5c4 0 7 2 7 4s-3 4-7 4-7-2-7-4 3-4 7-4z"],
  heart: ["Heart", [40, 38, 8], "M15 26C-4 14 5 1 15 9c10-8 19 5 0 17z"], text: ["Text", [50, 12, 4], "M5 5h20v6h-3l-1-3h-4v14l3 1v2h-10v-2l3-1V8H9l-1 3H5z"], draw: ["Draw", [50, 50, 8], "M4 22L20 6l5 5L9 26l-6 1z"],
  thread: ["Screw thread", [7.7, 7.7, 15], "M10 3h10v3l-10 3v3l10-3v4l-10 3v3l10-3v4l-10 3v4h10v-3H8V3z"]
};
const S = (t, s, p, more) => ({ t, s, p, r: [0, 0, 0], ...more });
const STARTS = [
  ["Name tag", () => [S("round", [70, 24, 3], [0, 0, 1.5], { c: 6 }), S("cyl", [5, 5, 10], [-29, 0, 2], { h: 1 }), S("text", [44, 11, 3], [4, 0, 4], { x: "NAME" })]],
  ["Phone stand", () => [S("round", [80, 90, 6], [0, 0, 3], { c: 8 }), S("box", [80, 6, 95], [0, 20, 46.5], { r: [-20, 0, 0] }), S("box", [80, 6, 16], [0, -26, 8])]],
  ["Open box", () => [S("round", [80, 60, 35], [0, 0, 17.5], { c: 6 }), S("round", [75, 55, 35], [0, 0, 20], { c: 4, h: 1 })]],
  ["Wall hook", () => [S("round", [30, 60, 5], [0, 0, 2.5], { c: 5 }), S("cyl", [5, 5, 12], [0, 20, 3], { h: 1 }), S("box", [14, 6, 30], [0, -18, 18]), S("box", [14, 16, 6], [0, -13, 33])]],
  ["Cable clip", () => [S("round", [40, 16, 3], [0, 0, 1.5], { c: 4 }), S("tube", [13, 13, 16], [8, 0, 8.5], { r: [90, 0, 0], w: 2.4 }), S("box", [5, 20, 8], [8, 0, 15], { h: 1 }), S("cyl", [4.2, 4.2, 12], [-12, 0, 1.5], { h: 1 })]],
  ["Plant pot", () => [S("prism", [80, 80, 75], [0, 0, 37.5], { n: 40, tp: 130, e: 1, u: 2.4 }), S("cyl", [8, 8, 12], [0, 0, 0], { h: 1 })]],
  ["Keyring", () => [S("cyl", [36, 36, 3], [0, 0, 1.5]), S("cyl", [5, 5, 12], [0, 13.5, 1.5], { h: 1 }), S("text", [14, 11, 2.5], [0, -3, 4], { x: "HI" })]],
  ["Drawer divider", () => [S("box", [160, 2.4, 50], [0, 0, 25]), S("box", [2.4, 100, 50], [0, 0, 25])]],
  ["Pen holder", () => [S("prism", [80, 69.28, 100], [0, 0, 50], { n: 6, e: 1, u: 2.4 })]],
  ["M8 thumb screw", () => [S("thread", [7.7, 7.7, 14.7], [-3.6, 0, 3.575], { r: [0, 90, 0] }), S("cyl", [16, 16, 7], [7.2, 0, 3.575], { r: [0, 90, 0] }), S("box", [40, 20, 10], [0, 0, -5], { h: 1 }), S("box", [40, 20, 10], [0, 0, 12.15], { h: 1 })]]
];
// ready-made holes with a little room around the metal: [name, shapes inside, from the bottom]
const HOLES = [
  ["M3 screw", [S("cyl", [3.4, 3.4, 20], [0, 0, 0]), S("cyl", [6.5, 6.5, 3.5], [0, 0, 8.25])]], ["M4 screw", [S("cyl", [4.5, 4.5, 20], [0, 0, 0]), S("cyl", [8.4, 8.4, 4.5], [0, 0, 7.75])]],
  ["M8 thread", [S("thread", [8.3, 8.3, 14], [0, 0, 0])]], ["M8 screw", [S("cyl", [8.8, 8.8, 30], [0, 0, 0])]],
  ["M3 nut", [S("prism", [6.7, 5.8, 2.8], [0, 0, 0], { n: 6 })], 1], ["M4 nut", [S("prism", [8.4, 7.27, 3.6], [0, 0, 0], { n: 6 })], 1]
];

// ---------- the design: a list of shapes, millimetres, z is up ----------
// g rounded top and bottom edges, e hollow (1 open top, 2 open bottom, 3 both, 4 closed), u wall when hollow
// t kind, s size, p position, r turn, h hole, m mirrored, v hidden, l locked, q own colour, k shapes inside a group, id added file
let parts = [], sel = [], tint = 0, undo = [], redo = [], saved = "[]", clip = null, lastCopy = null;
const files = new Map();                                             // id -> { v, t } triangles of added files
const clamp = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
const r2 = v => Math.round(v * 100) / 100 || 0, r4 = v => Math.round(v * 1e4) / 1e4 || 0;
const count = l => l.reduce((n, a) => n + (a.k ? count(a.k) : 1), 0), only = () => sel.length === 1 ? parts[sel[0]] : null;
const hasFile = l => l.some(a => a.t === "mesh" || (a.k && hasFile(a.k)));
const FLAT = ["box", "round", "cyl", "prism", "star", "heart", "gear", "arrow", "plus", "draw", "text"];
// ways a shape can be hollow: a cone has no flat top to open, a ball has no flat side at all
const ways = t => t === "tube" || t === "thread" ? [] : ["ball", "ring"].includes(t) ? [4] : ["cone", "pyr", "roof", "wedge", "dome"].includes(t) ? [2, 4] : [1, 2, 3, 4];
const canEdge = a => FLAT.includes(a.t) && a.t !== "text" && !a.tw && !a.tp;
const TWIST = ["prism", "star", "heart", "gear", "arrow", "plus", "draw"];
// a design can come from a link, so every value is checked
function clean(list, depth = 0, left = { n: LIMIT }) {
  if (!Array.isArray(list) || depth > 6) return [];
  const out = [];
  for (const a of list) {
    if (!a || typeof a !== "object" || left.n <= 0) continue;
    const group = a.t === "group", mesh = a.t === "mesh";
    if (!group && !mesh && !(typeof a.t === "string" && Object.hasOwn(KINDS, a.t))) continue;
    if (mesh && !files.has(a.id)) continue;
    const def = group || mesh ? [20, 20, 20] : KINDS[a.t][1], three = (v, lo, hi, d) => [0, 1, 2].map(i => r4(clamp(Array.isArray(v) ? v[i] : d[i], lo, hi, d[i])));
    const o = { t: a.t, s: three(a.s, .1, 600, def), p: three(a.p, -1000, 1000, [0, 0, 0]), r: three(a.r, -360, 360, [0, 0, 0]) };
    for (const f of ["h", "m", "v", "l"]) if (a[f]) o[f] = 1;
    if (ways(a.t).includes(a.e)) { o.e = a.e; o.u = r2(clamp(a.u, .8, 100, 2)); }
    if (Number.isInteger(a.q) && a.q >= 0 && a.q < TINTS.length) o.q = a.q;
    if (group && a.x) o.x = String(a.x).slice(0, 40);
    if (group) { o.k = clean(a.k, depth + 1, left); if (!o.k.length) continue; out.push(o); continue; }
    left.n--;
    if (mesh) { o.id = a.id; o.x = String(a.x ?? "").slice(0, 40); }
    if (a.t === "round" || a.t === "soft") o.c = r2(clamp(a.c, 0, 120, 5));
    if (a.t === "tube") o.w = r2(clamp(a.w, .8, 100, 4));
    if (a.t === "thread") o.pt = r2(clamp(a.pt, Math.max(.5, o.s[2] / 80), Math.max(.5, Math.min(10, o.s[2], Math.min(o.s[0], o.s[1]) / 2)), 1.25));
    if (["prism", "star", "gear"].includes(a.t)) o.n = Math.round(clamp(a.n, 3, 40, { prism: 6, star: 5, gear: 12 }[a.t]));
    if (a.t === "text") { o.x = String(a.x ?? "TEXT").slice(0, 24) || "TEXT"; const f = Math.round(clamp(a.f, 0, 2, 0)); if (f) o.f = f; }
    if (a.t === "draw") { o.d = (Array.isArray(a.d) ? a.d : []).slice(0, 400).map(v => Math.round(clamp(v, 0, 999, 0))); if (o.d.length < 6 || o.d.length % 2) continue; }
    if (TWIST.includes(a.t)) { const w = r2(clamp(a.tw, -720, 720, 0)), e = r2(clamp(a.tp, 5, 300, 100)); if (w) o.tw = w; if (e !== 100) o.tp = e; }
    if (a.g && canEdge(o)) { const g = r2(clamp(a.g, 0, 100, 0)); if (g) o.g = g; }
    out.push(o);
  }
  return out;
}

// ---------- solid modelling ----------
let W, M, CS, fonts = [], bin = [], owner = new Map();
const k = x => (bin.push(x), x), sweep = () => { bin.forEach(x => x.delete()); bin = []; if (spaces.size > 40) { spaces.forEach(x => x.delete()); spaces.clear(); } }, solidFiles = new Map();
const around = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2, i));
const flat = (pts, a = {}, rule = "NonZero") => { const e = (a.tp || 100) / 100; return k(k(new CS(pts, rule)).extrude(1, a.tw ? Math.ceil(Math.abs(a.tw) / 6) : 0, a.tw || 0, [e, e])); };
function outline(text, f = 0) {
  const out = [];
  for (const s of fonts[f].generateShapes(text, 10)) { const { shape, holes } = s.extractPoints(6); for (const c of [shape, ...holes]) out.push(c.map(p => [p.x, p.y])); }
  return out;
}
const toMesh = ({ v, t }) => new W.Mesh({ numProp: 3, vertProperties: v, triVerts: t });
function raw(a) {
  const [w, d, h] = a.s;
  switch (a.t) {
    case "round": { const c = Math.min(a.c, w / 2 - .05, d / 2 - .05); return c < .1 ? k(M.cube([1, 1, 1])) : k(k(k(CS.square([w - 2 * c, d - 2 * c], true)).offset(c, "Round", 2, 48)).extrude(1)); }
    case "soft": { const c = Math.min(a.c, w / 2 - .05, d / 2 - .05, h / 2 - .05); if (c < .1) return k(M.cube([1, 1, 1])); const b = k(M.sphere(c, 32)), l = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) l.push(k(b.translate([x * (w / 2 - c), y * (d / 2 - c), z * (h / 2 - c)]))); return k(M.hull(l)); }
    case "cyl": return k(M.cylinder(1, 1, 1, 72));
    case "tube": { const t = Math.min(a.w, w / 2 - .2, d / 2 - .2); if (t <= 0) throw Error("wall"); return k(k(k(k(CS.circle(.5, 72)).scale([w, d])).subtract(k(k(CS.circle(.5, 72)).scale([w - 2 * t, d - 2 * t])))).extrude(1)); }
    case "thread": {                                                    // a screw outline twisted upwards, right-handed
      const N = 24, D = 1.2 * a.pt / Math.min(w, d), turns = h / a.pt, p = around(N, (t, i) => { const f = Math.abs(i / N * 2 - 1), q = 1 - D * clamp((f - .125) / .625, 0, 1); return [Math.cos(t) * q, Math.sin(t) * q]; });
      return k(k(new CS([p], "NonZero")).extrude(h, Math.ceil(turns * 12), turns * 360));
    }
    case "cone": return k(M.cylinder(1, 1, 0, 72));
    case "pyr": return k(k(M.cylinder(1, 1, 0, 4)).rotate([0, 0, 45]));
    case "ball": return k(M.sphere(1, 64));
    case "dome": return k(k(M.sphere(1, 64)).trimByPlane([0, 0, 1], 0));
    case "wedge": return k(flat([[[0, 0], [1, 0], [0, 1]]]).rotate([90, 0, 0]));
    case "roof": return k(flat([[[0, 0], [1, 0], [.5, 1]]]).rotate([90, 0, 0]));
    case "prism": return flat([around(a.n, t => [Math.cos(t), Math.sin(t)])], a);
    case "star": return flat([around(a.n * 2, (t, i) => { const q = i % 2 ? .45 : 1; return [Math.sin(t) * q, Math.cos(t) * q]; })], a);
    case "gear": { const p = []; for (let i = 0; i < a.n; i++) for (const [o, q] of [[-.27, .8], [-.15, 1], [.15, 1], [.27, .8]]) { const t = (i + o) / a.n * Math.PI * 2; p.push([Math.cos(t) * q, Math.sin(t) * q]); } return flat([p, around(40, t => [Math.cos(t) * .22, Math.sin(t) * .22])], a, "EvenOdd"); }
    case "arrow": return flat([[[0, -1], [3, -1], [3, -2.2], [6, 0], [3, 2.2], [3, 1], [0, 1]]], a);
    case "plus": return flat([[[1, 0], [2, 0], [2, 1], [3, 1], [3, 2], [2, 2], [2, 3], [1, 3], [1, 2], [0, 2], [0, 1], [1, 1]]], a);
    case "ring": return k(k(k(CS.circle(4, 32)).translate([16, 0])).revolve(72));
    case "heart": return flat([around(72, t => [16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)])], a);
    case "text": return flat(outline(a.x, a.f), {}, "EvenOdd");
    case "draw": { const p = []; for (let i = 0; i < a.d.length; i += 2) p.push([a.d[i], 999 - a.d[i + 1]]); return flat([p], a); }
    case "mesh": if (!solidFiles.has(a.id)) solidFiles.set(a.id, new M(toMesh(files.get(a.id)))); return solidFiles.get(a.id);
    case "group": { const m = join(a.k, null, a.q) || join(a.k.map(c => ({ ...c, h: 0 })), null, a.q); if (!m) throw Error("empty group"); return m; }
    default: return k(M.cube([1, 1, 1]));
  }
}
// ---------- hollow shapes: the space inside, w mm from every wall ----------
const slab = (c, from, to) => k(k(c.extrude(to - from)).translate([0, 0, from]));
// an outline from z0 to z1 with its bottom and top edges rounded by g0 and g1
function profile(a, c, z0, z1, g0, g1) {
  const at = v => k(c.offset(-v, "Miter", 10)), fit = g => { g = Math.min(g, (z1 - z0) / 2 - .05); while (g > .05 && at(g).isEmpty()) g *= .8; return g > .05 ? g : 0; }, l = [], convex = ["box", "round", "cyl", "prism"].includes(a.t);
  g0 = fit(g0); g1 = fit(g1); if (!g0 && !g1) return slab(c, z0, z1);
  if (!convex) l.push(slab(c, z0 + g0 - (g0 ? .001 : 0), z1 - g1 + (g1 ? .001 : 0)));
  for (const [g, z, s] of [[g0, z0 + g0, -1], [g1, z1 - g1, 1]]) {
    const put = (o, p, q) => l.push(s > 0 ? slab(o, z + p, z + q) : slab(o, z - q, z - p));
    if (convex) for (let i = 0; i <= (g ? 12 : 0); i++) { const q = i / 12 * Math.PI / 2; put(at(g * (1 - Math.cos(q))), g * Math.sin(q) - .002, g * Math.sin(q)); }
    else if (g) { const n = Math.min(30, Math.ceil(g / .15)); for (let i = 0; i < n; i++) put(at(g * (1 - Math.sqrt(1 - ((i + .5) / n) ** 2))), g * i / n - .001, g * (i + 1) / n); }
  }
  return k(convex ? M.hull(l) : M.union(l));
}
const opens = a => [a.e === 2 || a.e === 3, a.e === 1 || a.e === 3];       // an open end keeps a straight rim
function soften(a, m) {
  const key = "g" + JSON.stringify({ ...a, p: 0, r: 0, h: 0, v: 0, l: 0, q: 0, m: 0, u: 0 }); if (spaces.has(key)) return spaces.get(key);
  const [low, up] = opens(a), s = profile(a, k(m.slice(0)), -a.s[2] / 2, a.s[2] / 2, low ? 0 : a.g, up ? 0 : a.g).translate([0, 0, 0]); spaces.set(key, s); return s;
}
const spaces = new Map(); let thick = false, shut = false;
function space(a, m) {
  const key = JSON.stringify({ ...a, p: 0, r: 0, h: 0, v: 0, l: 0, q: 0, m: 0 });
  if (!spaces.has(key)) { shut = false; const s = carve(a, m).translate([0, 0, 0]); s.shut = shut; spaces.set(key, s); }
  return spaces.get(key);
}
function carve(a, m) {
  let [low, up] = opens(a);
  const w = a.u, h = a.s[2], z0 = -h / 2 + (low ? 0 : w), z1 = h / 2 - (up ? 0 : w);
  const inset = c => k(k(c.offset(-w, "Round", 2, 32)).simplify(.003)), none = k(M.cube([0, 0, 0]));
  if (z1 - z0 < .05) return none;
  if (FLAT.includes(a.t) && !a.tw && !a.tp) { const c = inset(k(m.slice(0))), g = Math.max(0, (a.g || 0) - w); return c.isEmpty() ? none : profile(a, c, z0 - (low ? 1 : 0), z1 + (up ? 1 : 0), low ? 0 : g, up ? 0 : g); }
  if (a.t === "ball" || a.t === "dome") {
    const dome = a.t === "dome", r = [a.s[0] / 2 - w, a.s[1] / 2 - w, (dome ? h : h / 2) - w]; if (Math.min(...r) < .05) return none;
    const b = k(k(k(M.sphere(1, 64)).scale(r)).translate([0, 0, dome ? -h / 2 : 0])); return dome ? k(b.trimByPlane([0, 0, 1], z0 - (low ? 1 : 0))) : b;
  }
  if (ways(a.t).length === 2) {                                       // flat-sided shapes: move every face inwards
    const g = m.getMesh(), n = g.numProp, v = g.vertProperties, t = g.triVerts, seen = new Set(); let out = low ? k(M.union([m, slab(k(m.slice(-h / 2 + 1e-3)), -h / 2 - 1, -h / 2 + 1e-3)])) : m;
    for (let i = 0; i < t.length; i += 3) {
      const [A, B, C] = [0, 1, 2].map(j => new THREE.Vector3(v[t[i + j] * n], v[t[i + j] * n + 1], v[t[i + j] * n + 2])), f = B.sub(A).cross(C.sub(A)); if (f.length() < 1e-7) continue; f.normalize();
      const d = f.dot(A), id = [...f.toArray(), d].map(x => x.toFixed(3)).join(); if (seen.has(id) || (low && f.z < -.999)) continue; seen.add(id);
      out = k(out.trimByPlane(f.toArray().map(x => -x), w - d)); if (out.isEmpty()) break;
    }
    return out;
  }
  // anything else (files, groups, twisted shapes): thin layers, each inset from the layers within one wall above and below
  const N = Math.min(90, Math.max(12, Math.ceil(h / .3))), dz = h / N, reach = Math.ceil(w / dz - 1e-6), cut = Array.from({ length: N }, (_, i) => k(m.slice(-h / 2 + (i + .5) * dz))), out = [];
  const tiny = c => { c = inset(c); if (c.isEmpty()) return true; const b = c.bounds(); return Math.min(b.max[0] - b.min[0], b.max[1] - b.min[1]) < 2; };   // a rounded end leaves only a pinhole, so keep it closed
  if (up && tiny(cut[N - 1])) { up = false; shut = true; } if (low && tiny(cut[0])) { low = false; shut = true; }
  for (let i = low ? 0 : reach; i < (up ? N : N - reach); i++) {
    let c = cut[i]; for (let j = Math.max(0, i - reach); j <= Math.min(N - 1, i + reach); j++) if (j !== i) c = k(c.intersect(cut[j]));
    c = inset(c); if (c.isEmpty()) continue; const z = -h / 2 + i * dz; out.push(slab(c, z - (i ? 0 : 1), z + dz + (i < N - 1 ? .01 : 1)));
  }
  return out.length ? k(M.union(out)) : none;
}
// every shape is made exactly as big as its size says, with its middle at 0
function base(a, colour) {
  const m = raw(a), b = m.boundingBox(), z = [0, 1, 2].map(i => b.max[i] - b.min[i]);
  if (m.isEmpty() || !z.every(v => v > 1e-6 && Number.isFinite(v))) throw Error("empty shape");
  let out = k(k(m.translate([0, 1, 2].map(i => -(b.max[i] + b.min[i]) / 2))).scale(z.map((v, i) => a.s[i] / v)));
  if (a.g && canEdge(a)) out = soften(a, out);
  if (a.e) { const s = space(a, out); if (s.isEmpty()) thick = true; else { sealed ||= s.shut; out = k(out.subtract(s)); } }
  if (a.m) out = k(out.mirror([1, 0, 0]));
  if (a.t !== "group") { out = k(out.asOriginal()); owner.set(out.originalID(), a.h ? colour : colour ?? a.q); }
  return out;
}
const ONE = new THREE.Vector3(1, 1, 1);
const place = a => new THREE.Matrix4().compose(new THREE.Vector3(...a.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...a.r.map(THREE.MathUtils.degToRad))), ONE);
function pose(a, m) {
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); const e = new THREE.Euler().setFromQuaternion(q);
  a.p = p.toArray().map(r4); a.r = [e.x, e.y, e.z].map(v => r4(THREE.MathUtils.radToDeg(v))); return s.toArray();
}
function join(list, mats, colour) {
  const solid = [], hole = [];
  list.forEach((a, i) => { if (!a.v) (a.h ? hole : solid).push(k(base(a, colour).transform((mats?.[i] || place(a)).toArray()))); });
  if (!solid.length) return null;
  const m = k(M.union(solid));
  return hole.length ? k(m.subtract(k(M.union(hole)))) : m;
}
function geometry(m, finish = true) {
  const mesh = m.getMesh(), { numProp, vertProperties: v, triVerts: t } = mesh, g = new THREE.BufferGeometry(), p = new Float32Array(v.length / numProp * 3);
  for (let i = 0; i < p.length / 3; i++) for (let j = 0; j < 3; j++) p[i * 3 + j] = v[i * numProp + j];
  g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(t), 1));
  if (!finish) return g;
  let out; if (t.length < 240000) out = toCreasedNormals(g, .6); else { out = g.toNonIndexed(); out.computeVertexNormals(); }
  const c = new Float32Array(t.length * 3), run = mesh.runIndex, id = mesh.runOriginalID, x = new THREE.Color();
  for (let r = 0; r < id.length; r++) { x.set(TINTS[owner.get(id[r]) ?? tint][1]); for (let i = run[r]; i < run[r + 1]; i++) c.set([x.r, x.g, x.b], i * 3); }
  out.setAttribute("color", new THREE.BufferAttribute(c, 3)); return out;
}
const pieces = m => { const l = m.decompose(), n = l.filter(x => x.volume() > 0).length; l.forEach(x => x.delete()); return n; };

// ---------- the 3D view ----------
const canvas = $("view"), stage = canvas.parentElement;
THREE.Object3D.DEFAULT_UP.set(0, 0, 1);
let gl;
try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { $("wait").textContent = T("The 3D view can't start in this browser. Try Chrome on a phone or computer."); throw Error("no WebGL"); }
const scene = new THREE.Scene(), deep = new THREE.PerspectiveCamera(40, 1, 1, 5000), level = new THREE.OrthographicCamera(-1, 1, 1, -1, -3000, 5000);
let cam = deep; const orbit = new OrbitControls(cam, canvas), grip = new TransformControls(cam, canvas);
deep.position.set(110, -170, 130); orbit.target.set(0, 0, 12); orbit.maxDistance = 1500; orbit.minDistance = 10; orbit.update();
scene.add(new THREE.HemisphereLight(0xffffff, 0x554433, 1.7));
for (const c of [deep, level]) { const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(-60, 90, 40); c.add(sun); scene.add(c); c.userData.sun = sun; }
level.userData.sun.visible = false;
const floor = new THREE.Group(), grid = new THREE.GridHelper(MAX, 25, 0xffa23e, 0x44443e); grid.rotation.x = Math.PI / 2; grid.position.z = -.05; floor.add(grid); scene.add(floor);
const result = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ roughness: .55, metalness: .02, vertexColors: true })); scene.add(result);
const half = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); gl.localClippingEnabled = true;   // cuts the view in half to see inside
const holeSkin = new THREE.MeshBasicMaterial({ color: 0xffa23e, transparent: true, opacity: .2, depthWrite: false }), ghost = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
const line = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 });
const group = new THREE.Group(), pivot = new THREE.Object3D(); scene.add(group, pivot, grip.getHelper()); grip.setSize(.85);
let dirty = false; const paint = () => { if (!dirty) { dirty = true; requestAnimationFrame(() => { dirty = false; gl.render(scene, cam); }); } };
orbit.addEventListener("change", paint); grip.addEventListener("change", paint);
function lens() { const a = stage.clientWidth / stage.clientHeight || 1, h = level.userData.h || 100; deep.aspect = a; deep.updateProjectionMatrix(); Object.assign(level, { left: -h * a, right: h * a, top: h, bottom: -h }); level.updateProjectionMatrix(); }
new ResizeObserver(() => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.setSize(w, h, false); lens(); paint(); }).observe(stage);

let sealed = false, info = null;                                                       // size and pieces of the finished part
const forms = new Map();                                               // shape geometry kept between redraws
function skin(a) {
  const key = JSON.stringify({ ...a, p: 0, r: 0, h: 0, v: 0, l: 0, q: 0 });
  if (!forms.has(key)) { if (forms.size > 150) { forms.forEach(g => g.dispose()); forms.clear(); } forms.set(key, geometry(base(a), false)); }
  return forms.get(key);
}
function refresh(mats) {
  owner.clear(); thick = sealed = false; const m = join(parts, mats), old = result.geometry; info = null;
  result.visible = !!m && !m.isEmpty();
  if (result.visible) {
    result.geometry = geometry(m); old.dispose();
    const b = m.boundingBox();
    half.constant = (b.min[1] + b.max[1]) / -2;
    info = { size: [0, 1, 2].map(i => b.max[i] - b.min[i]), min: b.min, max: b.max };
    if (!mats) { info.pieces = pieces(m); const v = m.volume(), skin = Math.min(v, m.surfaceArea()); info.solid = v * .00124; info.grams = (skin + (v - skin) * .15) * .00124; }   // PLA with 1 mm walls and 15% fill
  }
}
const say = t => { $("warn").textContent = t; };
function facts() {
  $("facts").textContent = info ? `${info.size.map(v => r2(v).toFixed(1)).join(" × ")} mm` : "";
  $("grams").textContent = info?.grams ? T(`About ${Math.max(1, Math.round(info.grams))} g of plastic`) : "";
  say(!info ? (parts.length ? T("Add a solid shape. Holes alone can't be printed.") : "")
    : info.size.some(v => v > MAX) ? T(`Too big to print. Keep each side under ${MAX} mm.`)
    : thick ? T("The wall is too thick, so there is no space inside. Try a thinner wall or a bigger shape.")
    : sealed ? T("There is no flat end to open there, so it stays closed. Cut it open with a hole.")
    : info.pieces > 1 && set?.l[set.at][0] !== "Bars and screws" ? T(`This is ${info.pieces} separate pieces. Move them together to join them.`) : "");
}
const bounds = l => { const b = new THREE.Box3(); l.forEach(i => { const o = group.children[i]; o.updateMatrixWorld(true); b.union(new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position.clone().applyMatrix4(o.matrixWorld))); }); return b; };
let start = [], start0 = null;                                         // poses when a drag begins
function hold() {
  grip.detach(); if (!sel.length || sel.some(i => parts[i].l || parts[i].v) || tool) return;
  const a = only();
  if (a) place(a).decompose(pivot.position, pivot.quaternion, pivot.scale); else { bounds(sel).getCenter(pivot.position); pivot.quaternion.identity(); }
  pivot.scale.copy(ONE); pivot.updateMatrixWorld(true); start0 = pivot.matrix.clone().invert(); start = sel.map(i => place(parts[i])); grip.attach(pivot);
}
function redraw(again) {
  $("checkList").replaceChildren();
  grip.detach(); group.clear();
  try {
    refresh();
    parts.forEach((a, i) => {
      const o = new THREE.Mesh(skin(a), a.h ? holeSkin : ghost); o.userData.i = i; o.visible = !a.v; o.applyMatrix4(place(a));
      if (sel.includes(i)) {
        const big = o.geometry.index.count > 60000; let e = o.geometry;
        if (big) { e.computeBoundingBox(); const z = e.boundingBox.getSize(new THREE.Vector3()); e = new THREE.BoxGeometry(...z.toArray()); }
        o.add(new THREE.LineSegments(new THREE.EdgesGeometry(e, 30), line));
      }
      group.add(o);
    });
    hold();
  } catch (e) {
    console.warn(e); sweep();
    if (!again && saved !== JSON.stringify(parts)) { parts = JSON.parse(saved); sel = sel.filter(i => i < parts.length); redraw(true); panel(); say(T("That shape couldn't be made, so we put it back.")); return false; }
  }
  sweep(); facts(); paint(); return true;
}
let set = null;                                                        // { at, l: [[name, shapes]] } when the design is one piece of a case
function store() { if (set) set.l[set.at][1] = parts; try { localStorage.setItem("fgsite.design", JSON.stringify({ parts, tint, set })); } catch {} }
function commit() {                                                    // call after every change
  parts = clean(parts); sel = sel.filter(i => i < parts.length); const now = JSON.stringify(parts), was = saved;
  if (redraw() && now !== was) { undo.push(was); if (undo.length > 80) undo.shift(); redo = []; saved = now; }
  store(); const w = $("warn").textContent; panel(); say(w);
}
function step(from, to) { if (!from.length) return; to.push(saved); saved = from.pop(); parts = JSON.parse(saved); sel = sel.filter(i => i < parts.length); redraw(); store(); panel(); }
const select = l => { sel = [...new Set(l)].filter(i => parts[i]); redraw(); panel(); };
const toggle = i => select(sel.includes(i) ? sel.filter(x => x !== i) : [...sel, i]);

// ---------- dragging the handles ----------
let lastBuild = 0, slow = 0;
function drag(done) {
  if (!start.length) return;
  const many = sel.length > 1;
  for (const x of "xyz") pivot.scale[x] = Math.max(.02, Math.abs(pivot.scale[x]));
  if (many) { const s = pivot.scale.toArray(), f = s.reduce((a, b) => Math.abs(b - 1) > Math.abs(a - 1) ? b : a, 1); pivot.scale.setScalar(f); }   // several shapes keep their proportions
  pivot.updateMatrix(); const f = pivot.scale.toArray(), change = pivot.matrix.clone().multiply(start0), mats = parts.map(place);
  sel.forEach((i, n) => { mats[i] = many ? change.clone().multiply(start[n]) : pivot.matrix.clone(); });
  if (done) { sel.forEach(i => { const a = parts[i]; pose(a, mats[i]); a.s = a.s.map((v, j) => r4(v * f[j])); }); start = []; ghost.opacity = 0; commit(); return; }
  sel.forEach(i => mats[i].decompose(group.children[i].position, group.children[i].quaternion, group.children[i].scale));
  if (!many) { const a = only(), c = structuredClone(a); pose(c, mats[sel[0]]); numbers(c, f); }
  if (slow > 150) { ghost.opacity = .35; paint(); return; }            // very big designs join again only when you let go
  const now = performance.now(); if (now - lastBuild < Math.max(30, slow * 3)) return;
  try { refresh(mats); facts(); } catch {} sweep(); lastBuild = performance.now(); slow = lastBuild - now;
}
grip.addEventListener("dragging-changed", e => { orbit.enabled = !e.value; if (!e.value) drag(true); });
grip.addEventListener("objectChange", () => { if (grip.dragging) drag(false); });
function mode(m) { grip.setMode(m); grip.setSpace(m === "translate" ? "world" : "local"); all("[data-mode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === m)); paint(); }
all("[data-mode]").forEach(b => b.onclick = () => mode(b.dataset.mode));
const snap = () => { const v = +$("snap").value; grip.setTranslationSnap(v || null); grip.setRotationSnap(v ? Math.PI / 12 : null); }; $("snap").onchange = snap; snap();

// ---------- tapping: select, ruler, workplane ----------
let tool = null, marks = []; const ray = new THREE.Raycaster(), rule = new THREE.Group(); scene.add(rule); let down = null;
function setTool(t) { tool = tool === t ? null : t; marks = []; rule.clear(); $("ruler").setAttribute("aria-pressed", tool === "ruler"); $("plane").setAttribute("aria-pressed", tool === "plane" || floor.userData.on === true); hold(); facts();
  if (tool === "ruler") say(T("Tap two points to measure between them.")); if (tool === "plane") say(T("Tap a face to build on it. Tap the empty plate to go back.")); paint(); }
$("ruler").onclick = () => setTool("ruler"); $("plane").onclick = () => setTool("plane");
function aim(e) { const b = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); }
canvas.addEventListener("pointerdown", e => { down = grip.axis && !tool ? null : [e.clientX, e.clientY]; });
canvas.addEventListener("pointerup", e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  aim(e); const face = result.visible ? ray.intersectObject(result, false)[0] : null;
  if (tool === "ruler") {
    const p = face?.point || ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), new THREE.Vector3()); if (!p) return;
    if (marks.length === 2) { marks = []; rule.clear(); } marks.push(p.clone());
    const dot = new THREE.Mesh(new THREE.SphereGeometry(Math.max(.6, cam.position.distanceTo(orbit.target) / 160), 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false })); dot.position.copy(p); rule.add(dot);
    if (marks.length === 2) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(marks), new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false })); l.renderOrder = 9; rule.add(l); say(T(`Distance: ${marks[0].distanceTo(marks[1]).toFixed(1)} mm`)); }
    paint(); return;
  }
  if (tool === "plane") {
    floor.userData.on = !!face; if (face) { floor.position.copy(face.point); floor.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), face.face.normal.clone().normalize()); } else { floor.position.set(0, 0, 0); floor.quaternion.identity(); }
    setTool("plane"); return;
  }
  const hit = ray.intersectObjects(group.children.filter(o => o.visible), false)[0], i = hit ? hit.object.userData.i : -1;
  if (e.shiftKey || $("several").checked) { if (i >= 0) toggle(i); } else if (i < 0 ? sel.length : !(sel.length === 1 && sel[0] === i)) select(i < 0 ? [] : [i]);
});

// ---------- views ----------
function look(dir) {
  const c = info ? new THREE.Vector3(...[0, 1, 2].map(i => (info.min[i] + info.max[i]) / 2)) : new THREE.Vector3(0, 0, 12), r = info ? Math.max(30, Math.hypot(...info.size) / 2) : 70;
  if (dir) floor.visible = dir.z > -.5; dir = dir || cam.position.clone().sub(orbit.target).normalize(); orbit.target.copy(c); cam.position.copy(c).addScaledVector(dir, r * 3.1 / Math.min(1, deep.aspect));
  level.userData.h = r * 1.25 / Math.min(1, deep.aspect); level.zoom = 1; lens(); orbit.update(); paint();
}
const VIEWS = { home: [.45, -.72, .53], top: [0, -.001, 1], front: [0, -1, 0], side: [1, 0, 0], face: [.05, .4, -1] };
all("[data-view]").forEach(b => b.onclick = () => look(new THREE.Vector3(...VIEWS[b.dataset.view]).normalize())); $("fit").onclick = () => look();
$("flatView").onclick = () => { const to = cam === deep ? level : deep; to.position.copy(cam.position); to.quaternion.copy(cam.quaternion); cam.userData.sun.visible = false; to.userData.sun.visible = true; cam = to; orbit.object = grip.camera = cam; $("flatView").setAttribute("aria-pressed", cam === level); look(); };

$("inside").onclick = () => { const on = !result.material.clippingPlanes?.length; result.material.clippingPlanes = on ? [half] : []; result.material.side = on ? THREE.DoubleSide : THREE.FrontSide; result.material.needsUpdate = true; $("inside").setAttribute("aria-pressed", on); paint(); };

// ---------- side panel ----------
const row = (id, key, lo, hi) => {
  const name = $(id).previousElementSibling.textContent;
  $(id).replaceChildren(...["X", "Y", "Z"].map((n, i) => {
    const l = document.createElement("label"), f = document.createElement("input"); f.type = "number"; f.step = "any"; f.min = lo; f.max = hi; f.setAttribute("aria-label", `${name} ${n}`);
    f.onchange = () => { const a = only(); if (!a) return; a[key][i] = clamp(f.value, lo, hi, a[key][i]); commit(); };
    l.append(n, f); return l;
  }));
};
row("size", "s", .1, 600); row("pos", "p", -1000, 1000); row("rot", "r", -360, 360);
function numbers(a, f = [1, 1, 1]) { [["size", a.s.map((v, i) => v * f[i])], ["pos", a.p], ["rot", a.r]].forEach(([id, v]) => $(id).querySelectorAll("input").forEach((x, i) => x.value = r2(v[i]))); }
const title = a => a.t === "group" ? T(a.x || "Group") : a.t === "mesh" ? a.x || T("File") : a.t === "text" ? a.x : T(KINDS[a.t][0]);
function panel() {
  const a = only(), some = sel.length > 0, locked = sel.some(i => parts[i].l);
  $("none").hidden = !!parts.length; $("edit").hidden = !a || !!a.l; $("alignBox").hidden = sel.length < 2 || locked;
  $("list").replaceChildren(...parts.map((p, i) => { const b = document.createElement("button"); b.textContent = `${i + 1} ${title(p)}${p.l ? " 🔒" : ""}`; b.className = (p.h ? "hole " : "") + (p.v ? "off" : ""); b.setAttribute("aria-pressed", sel.includes(i)); b.onclick = e => e.shiftKey || $("several").checked ? toggle(i) : select(sel.length === 1 && sel[0] === i ? [] : [i]); return b; }));
  const on = (id, ok) => { $(id).disabled = !ok; };
  on("undo", undo.length); on("redo", redo.length); on("save", info); on("check", info); on("keep", parts.length); on("openSend", info); on("openSend3", info); on("all", parts.length); on("copy", some); on("clip", some); on("paste", clip); on("hide", some); on("lock", some); on("del", some && !locked);
  on("group", sel.length > 1 && !locked); on("ungroup", !locked && sel.some(i => parts[i].k)); $("showHidden").hidden = !parts.some(p => p.v); $("lock").textContent = T(locked ? "Unlock" : "Lock"); $("many").hidden = parts.length < 2;
  if (!a) return;
  numbers(a); $("asSolid").setAttribute("aria-pressed", !a.h); $("asHole").setAttribute("aria-pressed", !!a.h);
  const show = (id, ok) => { $(id).hidden = !ok; };
  show("textBox", a.t === "text"); show("fontBox", a.t === "text"); show("wallBox", a.t === "tube"); show("pitchBox", a.t === "thread"); $("pitch").value = a.pt || ""; show("cornerBox", "c" in a); show("sidesBox", a.n); show("twistBox", TWIST.includes(a.t));
  const w = ways(a.t); show("hollowBox", w.length); show("shellBox", a.e);
  $("hollow").replaceChildren(new Option(T("Filled"), 0), ...w.map(i => new Option(T(["", "Hollow, open top", "Hollow, open bottom", "Hollow, open both ends", "Hollow, closed"][i]), i))); $("hollow").value = a.e || 0; $("shell").value = a.u || "";
  if (a.t === "text") { $("text").value = a.x; $("font").value = a.f || 0; } $("wall").value = a.w || ""; $("corner").value = a.c ?? ""; $("sides").value = a.n || ""; $("twist").value = a.tw || 0; $("taper").value = a.tp || 100; $("own").value = a.q ?? ""; show("edgeBox", canEdge(a)); $("edge").value = a.g || 0;
  $("sidesName").textContent = T(a.t === "star" ? "Points" : a.t === "gear" ? "Teeth" : "Sides");
}
const change = f => () => { const a = only(); if (a && !a.l) { f(a); commit(); } }, each = f => () => { const l = sel.filter(i => !parts[i].l); if (l.length) { l.forEach(i => f(parts[i], i)); commit(); } };
$("asSolid").onclick = change(a => { delete a.h; }); $("asHole").onclick = change(a => { a.h = 1; });
for (const [id, key] of [["wall", "w"], ["corner", "c"], ["sides", "n"], ["twist", "tw"], ["taper", "tp"], ["edge", "g"], ["pitch", "pt"]]) $(id).onchange = change(a => { a[key] = $(id).value; });
$("hollow").onchange = change(a => { a.e = +$("hollow").value; if (!a.e) { delete a.e; delete a.u; } }); $("shell").onchange = change(a => { a.u = $("shell").value; });
$("own").replaceChildren(new Option(T("Same as the design"), ""), ...TINTS.map(([n], i) => new Option(T(n), i))); $("own").onchange = change(a => { if ($("own").value === "") delete a.q; else a.q = +$("own").value; });
const wide = (x, high, f) => { try { const p = outline(x, f).flat(), s = i => Math.max(...p.map(q => q[i])) - Math.min(...p.map(q => q[i])); return p.length ? r2(Math.min(400, high * s(0) / s(1))) : 0; } catch { return 0; } };
const retext = change(a => {
  const x = $("text").value.trim(), f = +$("font").value, w = x && wide(x, a.s[1], f);
  // the 3D letters only cover English and similar alphabets
  if (!w || [...x].some(c => c !== " " && !fonts[f].data.glyphs[c])) { setTimeout(() => say(T("3D text works with English letters and numbers. Use Draw for other writing."))); return; }
  a.x = x; a.f = f; a.s[0] = w;
});
$("text").onchange = $("font").onchange = retext;
const drop = each((a, i) => { a.p[2] -= bounds([i]).min.z; }); $("drop").onclick = drop; $("centre").onclick = change(a => { a.p[0] = a.p[1] = 0; });
// a mirror on Y or Z is the X mirror plus half a turn
all("[data-flip]").forEach(b => b.onclick = change(a => { const x = b.dataset.flip, m = place(a); if (x === "y") m.multiply(new THREE.Matrix4().makeRotationZ(Math.PI)); if (x === "z") m.multiply(new THREE.Matrix4().makeRotationY(Math.PI)); pose(a, m); if (a.m) delete a.m; else a.m = 1; }));
$("align").replaceChildren(...["X", "Y", "Z"].flatMap((n, x) => [Object.assign(document.createElement("span"), { textContent: n }), ...[["Left", "Middle", "Right"], ["Near", "Middle", "Far"], ["Bottom", "Middle", "Top"]][x].map((w, j) => {
  const b = document.createElement("button"), ax = "xyz"[x], at = q => [q.min[ax], (q.min[ax] + q.max[ax]) / 2, q.max[ax]][j]; b.textContent = T(w); b.setAttribute("aria-label", `${n} ${T(w)}`);
  b.onclick = () => { const to = at(bounds(sel)); sel.map(i => [i, at(bounds([i]))]).forEach(([i, v]) => { parts[i].p[x] = r4(parts[i].p[x] + to - v); }); commit(); }; return b;
})]));
const room = n => { if (count(parts) + n <= LIMIT) return true; say(T(`A design can have up to ${LIMIT} shapes.`)); return false; };
// duplicating the copies again repeats the move, turn and resize made since the last copy
function copy() {
  if (!sel.length || !room(count(sel.map(i => parts[i])))) return;
  const again = lastCopy && lastCopy.sel.join() === sel.join() && lastCopy.from.every((_, n) => parts[sel[n]]?.t === lastCopy.from[n].t), from = sel.map(i => structuredClone(parts[i]));
  const made = from.map((a, n) => {
    const c = structuredClone(a); delete c.l;
    if (again) { const o = lastCopy.from[n]; pose(c, place(a).multiply(place(o).invert()).multiply(place(a))); c.s = a.s.map((v, j) => clamp(v * v / o.s[j], .1, 600, v)); } else { c.p[0] += 10; c.p[1] += 10; } return c;
  });
  sel = made.map((_, n) => parts.length + n); parts.push(...made); lastCopy = { sel: [...sel], from }; commit();
}
const remove = () => { if (!sel.length || sel.some(i => parts[i].l)) return; parts = parts.filter((_, i) => !sel.includes(i)); sel = []; commit(); };
const grab = () => { if (sel.length) { clip = sel.map(i => structuredClone(parts[i])); panel(); } };
const paste = () => { if (!clip || !room(count(clip))) return; const l = structuredClone(clip); l.forEach(a => { a.p[0] += 10; a.p[1] -= 10; delete a.l; }); clip = structuredClone(l); sel = l.map((_, n) => parts.length + n); parts.push(...l); commit(); };
function bundle() {
  const l = sel.filter(i => !parts[i].v); if (l.length < 2 || l.some(i => parts[i].l)) return;
  const inside = l.map(i => structuredClone(parts[i])), holes = inside.every(a => a.h); let b;
  try { const m = holes ? join(inside.map(a => ({ ...a, h: 0 }))) : join(inside); if (!m || m.isEmpty()) throw Error("empty"); b = m.boundingBox(); } catch { sweep(); say(T("These can't be grouped, because nothing solid would be left.")); return; } sweep();
  const mid = [0, 1, 2].map(i => (b.min[i] + b.max[i]) / 2); inside.forEach(a => { a.p = a.p.map((v, i) => r4(v - mid[i])); });
  const g = { t: "group", s: [0, 1, 2].map(i => r4(b.max[i] - b.min[i])), p: mid.map(r4), r: [0, 0, 0], k: inside }; if (holes) g.h = 1;
  parts = parts.filter((_, i) => !l.includes(i)); parts.push(g); sel = [parts.length - 1]; commit();
}
function unbundle() {
  if (sel.some(i => parts[i].l)) return; const out = [], fresh = []; let uneven = false;
  parts.forEach((a, i) => {
    if (!sel.includes(i) || !a.k) { if (sel.includes(i)) fresh.push(out.length); out.push(a); return; }
    const m = join(a.k) || join(a.k.map(c => ({ ...c, h: 0 }))), b = m.boundingBox(), mid = new THREE.Vector3(...[0, 1, 2].map(j => (b.min[j] + b.max[j]) / 2)), f = [0, 1, 2].map(j => a.s[j] / (b.max[j] - b.min[j])); sweep();
    const F = new THREE.Matrix4().makeScale(-1, 1, 1), world = place(a), even = Math.max(...f) / Math.min(...f) < 1.001;
    a.k.forEach(c => {
      c = structuredClone(c); const pos = new THREE.Vector3(...c.p).sub(mid).multiply(new THREE.Vector3(...f)); let q = place({ ...c, p: pos.toArray() });
      if (a.m) { q = F.clone().multiply(q).multiply(F); if (c.m) delete c.m; else c.m = 1; }
      if (!even) { const e = new THREE.Matrix4().extractRotation(place(c)).elements; if (e.some((v, n) => n % 4 < 3 && n < 12 && Math.abs(v) > .001 && Math.abs(Math.abs(v) - 1) > .001)) uneven = true; }
      // the stretch follows the child's own axes, which is exact unless it sits at an angle
      const r = new THREE.Matrix4().extractRotation(place(c)).elements; c.s = c.s.map((v, j) => v * Math.hypot(r[j * 4] * f[0], r[j * 4 + 1] * f[1], r[j * 4 + 2] * f[2]));
      pose(c, world.clone().multiply(q)); if (a.h) c.h = 1; if (a.q !== undefined) c.q = a.q; fresh.push(out.length); out.push(c);
    });
  });
  parts = out; sel = fresh; commit(); if (uneven) say(T("This group was stretched unevenly, so check the angled shapes."));
}
$("copy").onclick = copy; $("del").onclick = remove; $("clip").onclick = grab; $("paste").onclick = paste; $("group").onclick = bundle; $("ungroup").onclick = unbundle; $("all").onclick = () => select(parts.map((_, i) => i));
$("hide").onclick = () => { sel.forEach(i => { parts[i].v = 1; }); sel = []; commit(); }; $("showHidden").onclick = () => { parts.forEach(a => delete a.v); commit(); };
$("lock").onclick = () => { const on = sel.some(i => parts[i].l); sel.forEach(i => { if (on) delete parts[i].l; else parts[i].l = 1; }); commit(); };
$("undo").onclick = () => step(undo, redo); $("redo").onclick = () => step(redo, undo); $("edit").onsubmit = e => { e.preventDefault(); document.activeElement.blur(); };
// new shapes land on the workplane
function put(a) {
  const m = new THREE.Matrix4().makeTranslation(0, 0, a.s[2] / 2 + (a.t === "text" && info && !floor.userData.on ? info.max[2] : 0)); floor.updateMatrix(); pose(a, floor.matrix.clone().multiply(m));
  parts.push(a); sel = [parts.length - 1]; commit(); if (parts.length === 1) look();
}
function add(t, more = {}) { if (!room(1)) return; const a = { t, s: [...KINDS[t][1]], r: [0, 0, 0], ...more }; if (t === "text") { a.x = "TEXT"; a.s[0] = wide("TEXT", a.s[1], 0) || a.s[0]; } put(a); }
function addHole([name, inside, under]) {
  if (!room(inside.length)) return; const hit = sel.length ? bounds(sel) : info ? new THREE.Box3(new THREE.Vector3(...info.min), new THREE.Vector3(...info.max)) : new THREE.Box3(new THREE.Vector3(), new THREE.Vector3()), c = hit.getCenter(new THREE.Vector3());
  const h = Math.max(...inside.map(a => a.s[2])), w = i => Math.max(...inside.map(a => a.s[i]));      // pokes out 0.2 mm so the cut is clean
  parts.push({ t: "group", x: name, h: 1, s: [w(0), w(1), h], p: [c.x, c.y, under ? hit.min.z + h / 2 - .2 : hit.max.z - h / 2 + .2].map(r4), r: [0, 0, 0], k: structuredClone(inside) }); sel = [parts.length - 1]; commit();
}
// ---------- electronics case, made by js/case.js ----------
const PIECES = ["Case", "Lid", "Bars and screws"], CASE = { lcd: "LCD screen, 16×2", oled: "OLED screen, 1.3 inch", touch: "Screen, 3.5 inch", keypad: "Keypad", matrix: "LED matrix", buzzer: "Buzzer", esp: "ESP32 board", wires: "Door sensor with magnet" };
const leave = () => { set = null; floor.visible = true; setBar(); };
function setBar() {
  $("setBar").hidden = !set; if (set) $("setBar").replaceChildren(...set.l.map(([n], i) => { const b = document.createElement("button"); b.textContent = T(n); b.setAttribute("aria-pressed", i === set.at); b.onclick = () => openPiece(i); return b; }));
  if (set?.at === 0) { const b = document.createElement("button"); b.textContent = T("See the front"); b.onclick = () => look(new THREE.Vector3(...VIEWS.face).normalize()); $("setBar").append(b); }   // it prints face down
}
function openPiece(i) {
  if (set.at !== i) set.l[set.at][1] = parts; set.at = i; parts = clean(set.l[i][1]); sel = []; undo = []; redo = []; saved = JSON.stringify(parts);
  floor.userData.on = false; floor.position.set(0, 0, 0); floor.quaternion.identity(); redraw(); store(); panel(); look(new THREE.Vector3(...VIEWS.home).normalize()); setBar();
}
const ticks = $("caseTicks"); ticks.replaceChildren(...Object.entries(CASE).map(([id, n]) => { const l = document.createElement("label"), c = document.createElement("input"); l.className = "check"; c.type = "checkbox"; c.value = id; l.append(c, T(n)); return l; }));
// a FrostGuard style has fixed places, so only its own parts can be ticked
function dress(style, fill) { const l = fgCase.styleParts(style); $("caseStyle").value = l ? style : ""; ticks.querySelectorAll("input").forEach(c => { c.disabled = !!l && !l.includes(c.value); c.parentElement.classList.toggle("dim", c.disabled); if (c.disabled) c.checked = false; else if (l && fill) c.checked = true; }); }
$("caseStyle").onchange = () => { $("caseHeard").textContent = ""; dress($("caseStyle").value, true); };
const ticked = () => [...ticks.querySelectorAll(":checked")].map(c => c.value);
$("caseWords").placeholder = T($("caseWords").placeholder);
$("openCase").onclick = () => { $("caseSay").textContent = $("caseHeard").textContent = ""; $("caseBox").showModal(); };
$("caseRead").onclick = () => {
  const r = fgCase.read($("caseWords").value); $("caseSay").textContent = "";
  if (!r.parts.length) { $("caseHeard").textContent = T("We couldn't find a part we know in that. Tick the parts you want below."); return; }
  dress(r.style, false); ticks.querySelectorAll("input").forEach(c => { c.checked = !c.disabled && r.parts.includes(c.value); }); $("caseLid").checked = r.lid; if (r.name) $("caseName").value = r.name;
  $("caseHeard").textContent = `${T("We chose")}: ${ticked().map(p => T(CASE[p])).join(", ")}. ${T("Change anything below, then build it.")}`;
};
$("caseForm").onsubmit = e => {
  e.preventDefault(); if (!M) return; const chosen = ticked(), name = $("caseName").value.trim(), no = t => { $("caseSay").textContent = T(t); };
  if (!chosen.length) return no("Tick at least one part."); if (name && [...name].some(c => c !== " " && !fonts[0].data.glyphs[c])) return no("3D text works with English letters and numbers.");
  const l = fgCase.build({ parts: chosen, name, style: $("caseStyle").value, lid: $("caseLid").checked }, (x, high) => wide(x, high, 0)); if (!l) return no("Those parts don't fit in one case we can print. Try fewer parts.");
  if (parts.length && !set && !confirm(T("This replaces the design on the plate. Save it first if you want to keep it."))) return;
  set = { at: 0, l }; openPiece(0); if ($("caseOrder").checked) all("[data-part]").forEach(f => { if (chosen.some(c => CASE[c] === f.dataset.part)) f.value = Math.max(1, f.value); }); $("caseBox").close(); stage.scrollIntoView({ block: "center" });
};
$("holes").replaceChildren(...HOLES.map(x => { const b = document.createElement("button"); b.textContent = T(x[0]); b.disabled = true; b.onclick = () => addHole(x); return b; }));

// ---------- print check ----------
const CHECK = {
  hang: "Some pieces hang in the air. Move them down or join them to the rest.", spot: "It only touches the plate at a tiny spot. Turn it so a flat side is down.", tip: "It could tip over while printing. Turn it, or make the bottom wider.",
  thin: "Some walls are thinner than 0.8 mm and could break or not print. Make them thicker.", lean: "Some parts lean out over nothing, so we'd print them with supports. They leave small marks.", shut: "There's a closed space inside. We can't put supports in there, so its roof could sag."
};
function inspect() {
  const plain = l => l.map(a => a.k ? { ...a, k: plain(a.k) } : a.t === "thread" ? { ...a, t: "cyl" } : a), m = join(plain(parts)); if (!m) return []; const b = m.boundingBox(), out = [], c = k(m.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2, -b.min[2]])), l = c.decompose().map(k);
  if (l.some(x => x.volume() > 0 && x.boundingBox().min[2] > .2)) out.push("hang");
  const g = c.getMesh(), n = g.numProp, v = g.vertProperties, t = g.triVerts, com = [0, 0]; let vol = 0, lean = 0;
  for (let i = 0; i < t.length; i += 3) {
    const [A, B, C] = [0, 1, 2].map(j => { const o = t[i + j] * n; return [v[o], v[o + 1], v[o + 2]]; }), u = A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0]);
    vol += u; for (const x of [0, 1]) com[x] += u * (A[x] + B[x] + C[x]) / 4;
    const p = B.map((q, x) => q - A[x]), q = C.map((w, x) => w - A[x]), f = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], len = Math.hypot(...f);
    if (f[2] < -.72 * len && Math.min(A[2], B[2], C[2]) > .3) lean += len / 2;
  }
  const foot = k(c.slice(.1)); if (foot.area() < Math.min(20, k(c.project()).area() * .1)) out.push("spot");
  else if (k(k(foot.hull()).intersect(k(k(CS.square([.02, .02], true)).translate(com.map(x => x / vol))))).isEmpty()) out.push("tip");
  // a wall is thin when shrinking and growing a slice makes it disappear, in two slices next to each other
  const thin = [[0, 0, 0], [0, -90, 0], [90, 0, 0]].some(r => {
    const d = k(c.rotate(r)), e = d.boundingBox(), z = e.max[2] - e.min[2], N = Math.min(40, Math.max(3, Math.floor(z / 1.5))); let before = null;
    for (let i = 0; i < N; i++) {
      const s = k(d.slice(e.min[2] + (i + .5) * z / N)), rest = k(s.subtract(k(k(s.offset(-.39, "Miter", 10)).offset(.41, "Miter", 10))));
      if (before && !rest.isEmpty() && k(rest.intersect(before)).decompose().map(k).some(x => x.area() > 1)) return true; before = rest;
    }
  });
  if (thin) out.push("thin"); if (l.some(x => x.volume() < 0)) out.push("shut"); if (lean > 25) out.push("lean"); return out;
}
function check() { try { return info ? inspect() : []; } catch (e) { console.warn(e); return []; } finally { sweep(); } }
$("check").onclick = () => {
  if (!info) return; if (!info.size.every(v => v <= MAX)) { facts(); return; } const l = check();
  $("checkList").replaceChildren(...(l.length ? l.map(c => CHECK[c]) : ["Looks good to print."]).map((x, i) => { const e = document.createElement("li"); e.textContent = T(x); e.className = !l.length ? "good" : ["lean", "shut"].includes(l[i]) ? "" : "fix"; return e; }));
};

// ---------- my designs: kept in this browser ----------
let mine = []; try { mine = JSON.parse(localStorage.getItem("fgsite.mine")) || []; } catch {} if (!Array.isArray(mine)) mine = [];
function shelve(l) { try { localStorage.setItem("fgsite.mine", JSON.stringify(l)); } catch { return false; } mine = l; showMine(); return true; }
function showMine() {
  $("mine").replaceChildren(...mine.map(d => {
    const r = document.createElement("div"), o = document.createElement("button"), x = document.createElement("button"), i = new Image(), s = document.createElement("span"); r.className = "saved3"; i.alt = ""; if (/^data:image\//.test(d.pic)) i.src = d.pic; s.textContent = d.name; o.append(i, s);
    o.onclick = async () => { if (!M) return; await fetchFiles(d.parts); leave(); parts = structuredClone(d.parts); sel = []; tint = Math.round(clamp(d.tint, 0, TINTS.length - 1, 0)); commit(); setTint(tint); look(); };
    x.textContent = "×"; x.setAttribute("aria-label", `${T("Delete")} ${d.name}`); x.onclick = () => { if (confirm(`${T("Delete this saved design?")} ${d.name}`)) shelve(mine.filter(q => q !== d)); }; r.append(o, x); return r;
  }));
}
function picture() {
  const shown = [group.visible, floor.visible], h = grip.getHelper(), on = h.visible; group.visible = floor.visible = h.visible = false; gl.render(scene, cam);
  const c = document.createElement("canvas"), n = Math.min(canvas.width, canvas.height); c.width = c.height = 96; const x = c.getContext("2d"); x.fillStyle = "#141412"; x.fillRect(0, 0, 96, 96); x.drawImage(canvas, (canvas.width - n) / 2, (canvas.height - n) / 2, n, n, 0, 0, 96, 96);
  [group.visible, floor.visible] = shown; h.visible = on; paint(); return c.toDataURL("image/jpeg", .7);
}
$("keep").onclick = () => { $("keepSay").textContent = ""; $("keepName").value = ""; $("keepBox").showModal(); };
$("keepForm").onsubmit = e => {
  e.preventDefault(); const name = $("keepName").value.trim(); if (!name) return; const others = mine.filter(d => d.name !== name);
  if (others.length >= 30) { $("keepSay").textContent = T("You can keep up to 30 designs. Delete one first."); return; }
  if (shelve([{ name, parts: JSON.parse(saved), tint, pic: picture() }, ...others])) $("keepBox").close(); else $("keepSay").textContent = T("This browser couldn't save it. Download the file instead.");
};
showMine();
addEventListener("keydown", e => {
  if (e.target.closest("input,textarea,select,dialog") || !M) return;
  const key = e.key.toLowerCase(), cmd = e.ctrlKey || e.metaKey, run = f => { e.preventDefault(); f(); };
  if (cmd) { const f = { z: () => e.shiftKey ? step(redo, undo) : step(undo, redo), y: () => step(redo, undo), d: copy, g: () => e.shiftKey ? unbundle() : bundle(), c: grab, x: () => { grab(); remove(); }, v: paste, a: () => select(parts.map((_, i) => i)) }[key]; if (f && !(key === "c" && String(getSelection()))) run(f); return; }
  if (key === "delete" || key === "backspace") { if (sel.length) run(remove); } else if (key === "escape") { if (tool) setTool(tool); else if (sel.length) select([]); } else if (key === "d" && sel.length) run(drop); else if (key === "f") run(() => look());
  else if (key.startsWith("arrow") && sel.length && document.activeElement === canvas) run(() => { const n = (+$("snap").value || 1) * (e.shiftKey ? 10 : 1), [i, d] = { arrowleft: [0, -n], arrowright: [0, n], arrowup: [1, n], arrowdown: [1, -n] }[key]; each(a => { a.p[i] += d; })(); });
});

// ---------- files people add ----------
const shelf = () => new Promise((ok, no) => { const r = indexedDB.open("fgsite", 1); r.onupgradeneeded = () => r.result.createObjectStore("files"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const kept = async (way, f) => { const d = await shelf(); try { return await new Promise((ok, no) => { const r = f(d.transaction("files", way).objectStore("files")); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); } finally { d.close(); } };
// joins corners that touch, then lets Manifold check that the surface is closed
function weld(pos, reach) {
  const at = new Map(), v = [], t = [], ids = []; let vol = 0;
  for (let i = 0; i < pos.length; i += 3) { const key = `${Math.round(pos[i] / reach)},${Math.round(pos[i + 1] / reach)},${Math.round(pos[i + 2] / reach)}`; let n = at.get(key); if (n === undefined) { n = v.length / 3; at.set(key, n); v.push(pos[i], pos[i + 1], pos[i + 2]); } ids.push(n); }
  for (let i = 0; i < ids.length; i += 3) { const [a, b, c] = [ids[i], ids[i + 1], ids[i + 2]]; if (a === b || b === c || a === c) continue; t.push(a, b, c); const p = n => [v[n * 3], v[n * 3 + 1], v[n * 3 + 2]], [A, B, C] = [p(a), p(b), p(c)]; vol += A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0]); }
  if (vol < 0) for (let i = 0; i < t.length; i += 3) [t[i], t[i + 1]] = [t[i + 1], t[i]];
  return { v: new Float32Array(v), t: new Uint32Array(t) };
}
async function readFile(file) {
  const kind = file.name.split(".").pop().toLowerCase(), list = []; let scale = 1, root = null;
  if (file.size > 40e6) throw Error("big");
  if (kind === "stl") { const { STLLoader } = await import("three/addons/loaders/STLLoader.js"); list.push(new STLLoader().parse(await file.arrayBuffer())); }
  else if (kind === "obj") { const { OBJLoader } = await import("three/addons/loaders/OBJLoader.js"); root = new OBJLoader().parse(await file.text()); }
  else if (kind === "glb") {
    const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js"), safe = new THREE.LoadingManager(); safe.setURLModifier(u => /^(blob:|data:)/.test(u) ? u : "data:,");   // a file must not fetch things from the internet
    root = (await new GLTFLoader(safe).parseAsync(await file.arrayBuffer(), "")).scene; root.rotation.set(Math.PI / 2, 0, 0); scale = 1000;                                            // GLB is in metres with Y up
  } else if (kind === "svg") {
    const { SVGLoader } = await import("three/addons/loaders/SVGLoader.js"), rings = [];
    for (const p of new SVGLoader().parse(await file.text()).paths) for (const s of SVGLoader.createShapes(p)) { const { shape, holes } = s.extractPoints(8); if (shape.length > 2) rings.push([shape, ...holes].map(c => c.map(q => [q.x, -q.y]))); }
    if (!rings.length) throw Error("empty");
    const m = k(k(CS.union(rings.map(r => k(new CS(r, "EvenOdd"))))).extrude(1)), b = m.boundingBox(), w = Math.max(b.max[0] - b.min[0], b.max[1] - b.min[1]); return { solids: [m], bad: 0, size: [(b.max[0] - b.min[0]) / w * 60, (b.max[1] - b.min[1]) / w * 60, 5] };
  } else throw Error("type");
  if (root) { root.updateMatrixWorld(true); root.traverse(o => { if (o.isMesh) list.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); }); }
  const solids = []; let bad = 0, tris = 0;
  for (let g of list) {
    if (g.index) g = g.toNonIndexed(); const pos = g.attributes.position; if (!pos || pos.count < 12) continue; tris += pos.count / 3; if (tris > 400000) throw Error("big");
    const p = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) { p[i * 3] = pos.getX(i) * scale; p[i * 3 + 1] = pos.getY(i) * scale; p[i * 3 + 2] = pos.getZ(i) * scale; }
    if (!p.every(Number.isFinite)) { bad++; continue; }
    const z = new THREE.Box3().setFromArray(p).getSize(new THREE.Vector3()).length(); let made = null;
    for (const reach of [1e-6, 1e-5, 1e-4]) { try { const m = k(new M(toMesh(weld(p, z * reach || 1)))); if (!m.isEmpty() && m.volume() > 0) { made = m; break; } } catch {} }
    if (made) solids.push(made); else bad++;
  }
  return { solids, bad };
}
async function addFile(file) {
  if (!file || !room(1)) return;
  $("wait").textContent = T("Opening your file..."); $("wait").hidden = false; await new Promise(r => setTimeout(r, 30));
  let note = "";
  try {
    const { solids, bad, size } = await readFile(file); if (!solids.length) throw Error(bad ? "open" : "empty");
    const m = k(M.union(solids)), b = m.boundingBox(), mesh = m.getMesh(), n = mesh.numProp, v = new Float32Array(mesh.vertProperties.length / n * 3);
    for (let i = 0; i < v.length / 3; i++) for (let j = 0; j < 3; j++) v[i * 3 + j] = mesh.vertProperties[i * n + j];
    const data = { v, t: new Uint32Array(mesh.triVerts) }, id = crypto.randomUUID(); sweep();
    let s = size || [0, 1, 2].map(i => b.max[i] - b.min[i]); const big = Math.max(...s);
    if (big > MAX || big < 1) { s = s.map(x => x * 100 / big); note = T(big > MAX ? "Your file was too big to print, so we made it smaller. Check the size." : "Your file was tiny, so we made it bigger. Check the size."); }
    if (Math.min(...s) < .1) throw Error("empty");
    files.set(id, data); kept("readwrite", d => d.put(data, id)).catch(() => {});
    put({ t: "mesh", id, x: file.name.replace(/\.\w+$/, "").slice(0, 40), s: s.map(r4), r: [0, 0, 0] }); look();
    if (bad) note = T(`${bad} parts of this file had gaps, so we left them out.`);
  } catch (e) {
    sweep(); console.warn(e);
    note = T({ big: "This file is too big. Use one under 40 MB and 400,000 triangles.", type: "Use an STL, GLB, OBJ or SVG file.", open: "This file has gaps in its surface, so it can't be edited here. Send it to 77108 07348 on WhatsApp and we'll check it." }[e.message] || "We couldn't read that file. Try saving it again as STL.");
  }
  $("wait").hidden = true; if (note) say(note);
}
$("addFile").onclick = () => $("file").click(); $("file").onchange = () => { addFile($("file").files[0]); $("file").value = ""; };
stage.addEventListener("dragover", e => { e.preventDefault(); stage.classList.add("over"); }); stage.addEventListener("dragleave", () => stage.classList.remove("over"));
stage.addEventListener("drop", e => { e.preventDefault(); stage.classList.remove("over"); if (M) addFile(e.dataTransfer.files[0]); });

// ---------- draw a shape ----------
const pad = $("pad"), pen = pad.getContext("2d"); let pts = [], drawing = false;
function ink() {
  pen.clearRect(0, 0, 480, 480); pen.strokeStyle = "#2c2c28"; pen.lineWidth = 1; pen.beginPath();
  for (let i = 48; i < 480; i += 48) { pen.moveTo(i, 0); pen.lineTo(i, 480); pen.moveTo(0, i); pen.lineTo(480, i); } pen.stroke();
  if (!pts.length) return;
  pen.beginPath(); pts.forEach(([x, y], i) => pen[i ? "lineTo" : "moveTo"](x, y)); pen.closePath(); pen.fillStyle = "rgba(255,162,62,.3)"; pen.fill(); pen.strokeStyle = "#ffa23e"; pen.lineWidth = 3; pen.stroke();
  pen.fillStyle = "#fff"; if (pts.length < 60) pts.forEach(([x, y]) => { pen.beginPath(); pen.arc(x, y, 4, 0, 7); pen.fill(); });
}
const at = e => { const b = pad.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top].map((v, i) => clamp(v / (i ? b.height : b.width) * 480, 0, 479, 0)); };
pad.onpointerdown = e => { pad.setPointerCapture(e.pointerId); drawing = true; if (pts.length < 200) pts.push(at(e)); $("padSay").textContent = ""; ink(); };
pad.onpointermove = e => { if (!drawing || pts.length >= 200) return; const p = at(e), q = pts[pts.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 9) { pts.push(p); ink(); } };
pad.onpointerup = pad.onpointercancel = () => drawing = false;
$("padBack").onclick = () => { pts.pop(); ink(); }; $("padClear").onclick = () => { pts = []; ink(); };
$("padDone").onclick = () => {
  const s = i => Math.max(...pts.map(p => p[i])) - Math.min(...pts.map(p => p[i]));
  let area = 0; pts.forEach(([x, y], i) => { const [a, b] = pts[(i + 1) % pts.length]; area += x * b - a * y; });
  if (pts.length < 3 || s(0) < 10 || s(1) < 10 || Math.abs(area) < 200) { $("padSay").textContent = T("Draw a bigger shape with at least 3 corners."); return; }
  add("draw", { s: [r2(s(0) / 8), r2(s(1) / 8), 8], d: pts.flatMap(p => p.map(v => Math.round(v / 480 * 999))) }); $("drawBox").close();
};
document.querySelectorAll("dialog [data-close]").forEach(b => b.onclick = () => b.closest("dialog").close());

// ---------- print file and link ----------
function triangles() {
  const m = join(parts), b = m.boundingBox(), { numProp, vertProperties: v, triVerts: t } = m.getMesh(); sweep();
  const mid = [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, b.min[2]];      // sits on the plate, in the middle
  return { t, at: (i, x) => v[i * numProp + x] - mid[x], points: v.length / numProp };
}
function stl() {
  const { t, at } = triangles(), n = t.length / 3, out = new DataView(new ArrayBuffer(84 + n * 50)); out.setUint32(80, n, true);
  for (let i = 0; i < n; i++) {
    const c = [0, 1, 2].map(j => [0, 1, 2].map(x => at(t[i * 3 + j], x))), u = c[1].map((q, x) => q - c[0][x]), w = c[2].map((q, x) => q - c[0][x]);
    const nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], len = Math.hypot(...nn) || 1;
    [...nn.map(q => q / len), ...c.flat()].forEach((q, j) => out.setFloat32(84 + i * 50 + j * 4, q, true));
  }
  return new File([out.buffer], "frostguard-design.stl", { type: "model/stl" });
}
// every piece of a case as its own print file
function prints() {
  if (!set) return [stl()]; const now = parts, l = set.l.map(([n, p]) => { parts = clean(p); return new File([stl()], `frostguard-${n.toLowerCase().replace(/ /g, "-")}.stl`, { type: "model/stl" }); }); parts = now; return l;
}
function obj() {
  const { t, at, points } = triangles(), l = ["# FrostGuard 3D maker, millimetres"]; for (let i = 0; i < points; i++) l.push(`v ${[0, 1, 2].map(x => +at(i, x).toFixed(5)).join(" ")}`);
  for (let i = 0; i < t.length; i += 3) l.push(`f ${t[i] + 1} ${t[i + 1] + 1} ${t[i + 2] + 1}`); return new File([l.join("\n")], "frostguard-design.obj", { type: "model/obj" });
}
async function glb() {
  const { GLTFExporter } = await import("three/addons/exporters/GLTFExporter.js"), o = new THREE.Mesh(result.geometry, result.material), g = new THREE.Group(); o.rotation.x = -Math.PI / 2; g.scale.setScalar(.001); g.add(o); g.updateMatrixWorld(true);
  return new File([await new GLTFExporter().parseAsync(g, { binary: true })], "frostguard-design.glb", { type: "model/gltf-binary" });
}
function download(f) { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }
$("save").onclick = async () => download(await { stl, obj, glb }[$("format").value]());
const through = async (bytes, s) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(s)).arrayBuffer());
async function pack(list = parts) {
  const z = await through(new TextEncoder().encode(JSON.stringify({ p: list, c: tint })), new CompressionStream("deflate-raw"));
  return btoa(String.fromCharCode(...z)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function unpack(s) {
  if (s.length > 20000) throw Error("too long");
  const z = Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)), o = JSON.parse(new TextDecoder().decode(await through(z, new DecompressionStream("deflate-raw"))));
  return { parts: clean(o.p), tint: Math.round(clamp(o.c, 0, TINTS.length - 1, 0)) };
}

// ---------- parts and sending ----------
$("partList").replaceChildren(...PARTS.map(([n, w]) => {
  const d = document.createElement("label"), t = document.createElement("span"), b = document.createElement("b"), s = document.createElement("small"), f = document.createElement("input");
  d.className = "part"; b.textContent = T(n); s.textContent = T(w); t.append(b, s); f.type = "number"; f.min = 0; f.max = 50; f.value = 0; f.dataset.part = n; d.append(t, f); return d;
}));
const wanted = () => [...document.querySelectorAll("[data-part]")].map(f => [f.dataset.part, Math.floor(clamp(f.value, 0, 50, 0))]).filter(x => x[1]);
const fits = () => info && info.size.every(v => v <= MAX);
const form = $("sendForm"), field = form.elements;
$("colour").replaceChildren(...TINTS.map(([n], i) => new Option(T(n), i)));
let ticket = "", found = [], bulky = false, print = true;                                                    // false = parts only, even if a design is open
async function openSend(withPrint) {
  print = withPrint && !!info; const w = wanted(), p = print;
  if (p && !fits()) { facts(); stage.scrollIntoView({ block: "center" }); return; }
  $("printBits").hidden = !p; field.copies.disabled = !p; $("colour").value = tint; $("sendSay").textContent = "";
  $("sendWhat").textContent = [p ? set ? `${T("Your case")}: ${set.l.map(x => T(x[0])).join(" + ")}` : `${T("Your 3D design")}: ${$("facts").textContent}` : "", ...w.map(([n, c]) => `${T(n)} × ${c}`)].filter(Boolean).join(", ") || T("Choose how many parts you need first.");
  form.querySelectorAll("[data-way]").forEach(b => b.disabled = !p && !w.length);
  $("shareBtn").hidden = !(p && navigator.canShare && navigator.canShare({ files: [new File(["x"], "a.stl", { type: "model/stl" })] }));
  bulky = p && (hasFile(parts) || (await links()).join("").length > 5000); $("fileNote").hidden = !bulky;
  found = p ? check() : []; const bad = found.filter(c => !["lean", "shut"].includes(c)); $("sendCheck").textContent = bad.map(c => T(CHECK[c])).join(" "); $("sendCheck").hidden = !bad.length;
  ticket = "FG-" + [...crypto.getRandomValues(new Uint8Array(5))].map(x => "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"[x % 32]).join("");
  $("sendBox").showModal();
}
$("openSend").onclick = $("openSend3").onclick = () => openSend(true); $("openSend2").onclick = () => openSend(false);
const used = l => l.filter(a => !a.v && !a.h).flatMap(a => a.q !== undefined ? [a.q] : a.k ? used(a.k) : []);
const colours = () => { const l = [...new Set(used(parts))].filter(i => i !== +$("colour").value); return l.length ? `, with ${l.map(i => TINTS[i][0]).join(" and ")}` : ""; };
const links = async () => { const b = `${location.origin}${location.pathname}#d=`; return set ? Promise.all(set.l.map(async ([n, l]) => `${n}: ${b}${await pack(l)}`)) : [`Design: ${b}${await pack()}`]; };
// the message is in English so the team can read every order
async function message() {
  const w = wanted(), l = ["Hi FrostGuard, please send me a price.", `Request ${ticket}`];
  if (print && set) l.push("", `3D print: ${Math.floor(clamp(field.copies.value, 1, 100, 1))} x electronics case, ${TINTS[$("colour").value][0]}, ${set.l.length} files`, ...(bulky ? ["I'm attaching the print files."] : await links()));
  else if (print) l.push("", `3D print: ${Math.floor(clamp(field.copies.value, 1, 100, 1))} x, ${TINTS[$("colour").value][0]}, ${$("facts").textContent}${info.pieces > 1 ? `, ${info.pieces} pieces` : ""}${colours()}`, `Weight: about ${Math.max(1, Math.round(info.grams))} g each (${Math.max(1, Math.round(info.solid))} g if solid)`, ...(found.length ? [`Print check: ${found.map(c => ({ hang: "pieces in the air", spot: "tiny contact with the plate", tip: "could tip over", thin: "walls under 0.8 mm", lean: "needs supports", shut: "closed space inside" })[c]).join(", ")}`] : []), bulky ? "Design: I'm attaching the file frostguard-design.stl" : (await links())[0]);
  if (w.length) l.push("", "Parts:", ...w.map(([n, c]) => `- ${n} x ${c}`));
  l.push("", `Name: ${field.name.value.trim()}`); if (field.notes.value.trim()) l.push(`Notes: ${field.notes.value.trim()}`);
  return l.join("\n");
}
form.onsubmit = async e => {
  e.preventDefault(); const way = e.submitter?.dataset.way || "wa"; field.name.value = field.name.value.trim(); if (!form.reportValidity()) return;
  if (print) setTint(+$("colour").value);
  // the window has to open straight from the tap, or phones block it
  const tab = way === "wa" ? window.open("", "_blank") : null;
  try {
    const text = await message();
    if (way === "share") { await navigator.share({ files: prints(), text }); return; }
    const url = way === "wa" ? `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}` : `sms:+${PHONE}?body=${encodeURIComponent(text)}`;
    if (bulky && way !== "share") for (const f of prints()) download(f);
    if (tab) { tab.opener = null; tab.location = url; } else location.href = url;
  } catch (err) { if (err.name !== "AbortError") { tab?.close(); $("sendSay").textContent = T("That didn't open. Download the print file and send it to 77108 07348 on WhatsApp."); } }
};

// ---------- start ----------
function setTint(i) { tint = i; $("tints").querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-pressed", j === i)); store(); if (M) { redraw(); } }
$("tints").replaceChildren(...TINTS.map(([n, c], i) => { const b = document.createElement("button"); b.style.setProperty("--c", c); b.setAttribute("aria-label", T(n)); b.title = T(n); b.onclick = () => setTint(i); return b; }));
$("shapes").replaceChildren(...Object.entries(KINDS).map(([t, [n, , d]]) => { const b = document.createElement("button"); b.innerHTML = `<svg viewBox="0 0 30 30" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/></svg>`; b.append(T(n)); b.disabled = true; b.onclick = () => { if (t === "draw") { pts = []; $("padSay").textContent = ""; ink(); $("drawBox").showModal(); } else add(t); }; return b; }));
$("starts").replaceChildren(...[["Blank", () => []], ...STARTS].map(([n, f]) => { const b = document.createElement("button"); b.textContent = T(n); b.disabled = true; b.onclick = () => { leave(); parts = f(); sel = []; floor.userData.on = false; floor.position.set(0, 0, 0); floor.quaternion.identity(); commit(); look(); }; return b; }));
panel(); mode("translate");
const ids = (l, d = 0) => Array.isArray(l) && d < 7 ? l.flatMap(a => a?.t === "mesh" ? [a.id] : a?.k ? ids(a.k, d + 1) : []) : [];
async function fetchFiles(l) { for (const id of new Set(ids(l))) if (!files.has(id)) try { const f = await kept("readonly", d => d.get(id)); if (f) files.set(id, f); } catch {} }
async function open3D() {
  let mine = {}; try { mine = JSON.parse(localStorage.getItem("fgsite.design")) || {}; } catch {}
  await fetchFiles(mine.parts);
  parts = clean(mine.parts); leave(); if (Array.isArray(mine.set?.l) && mine.set.l.length < 5 && mine.set.l[mine.set.at] && mine.set.l.every(x => Array.isArray(x) && PIECES.includes(x[0]))) set = { at: mine.set.at, l: mine.set.l.map(([n, l]) => [n, clean(l)]) }; setBar(); tint = Math.round(clamp(mine.tint, 0, TINTS.length - 1, 0));
  let bad = false; const link = location.hash.match(/^#d=([\w-]+)$/);
  if (link) {
    try { const d = await unpack(link[1]); if (parts.length) undo.push(JSON.stringify(parts)); parts = d.parts; tint = d.tint; leave(); } catch { bad = true; }   // Undo brings back what was here before
    history.replaceState(null, "", location.pathname + location.search);
  }
  saved = JSON.stringify(parts); sel = []; setTint(tint); redraw(); panel(); look();
  if (bad) $("warn").textContent = T("This design link is broken. Ask for it to be sent again.");
}
try {
  const CDN = "https://cdn.jsdelivr.net/npm/";
  const [wasm, f] = await Promise.all([import(CDN + "manifold-3d@3.0.1/manifold.js").then(m => m.default()), Promise.all(["helvetiker_bold", "optimer_bold", "gentilis_bold"].map(n => new FontLoader().loadAsync(`${CDN}three@0.170.0/examples/fonts/${n}.typeface.json`)))]);
  wasm.setup(); W = wasm; M = wasm.Manifold; CS = wasm.CrossSection; fonts = f;
  await open3D(); $("wait").hidden = true;
  all("#shapes button,#starts button,#holes button,#addFile,#openCase").forEach(b => b.disabled = false);
  const byLink = () => { const m = location.hash.match(/^#case(?:-(homes|stores))?$/); if (m) { $("openCase").click(); if (m[1]) dress(m[1], true); } }; byLink();
  addEventListener("hashchange", () => { byLink(); if (location.hash.startsWith("#d=")) open3D(); });
} catch (e) { console.error(e); $("wait").textContent = T("The 3D tools couldn't load. Check your internet and refresh the page."); }
