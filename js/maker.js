// 3D maker: people add solids and holes, and Manifold (manifold-3d) joins them into one watertight print file.
// Nothing is uploaded. The whole design is packed into the link inside the message they send.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

const PHONE = "917710807348", MAX = 250, LIMIT = 60;                 // MAX = biggest print in mm, LIMIT = shapes in one design
const $ = id => document.getElementById(id), T = window.T || (s => s);
const TINTS = [["FrostGuard red", "#e2465c"], ["Pink", "#f472a8"], ["White", "#f3f4f2"], ["Black", "#26282b"], ["Blue", "#2456c8"], ["Sky blue", "#7cc4f0"], ["Green", "#1f8a4c"], ["Mint", "#a6e3c8"], ["Yellow", "#f6c90e"], ["Orange", "#f47521"]];
const PARTS = [["Door sensor with magnet", "Tells if a door is open"], ["Buzzer", "For alarms and beeps"], ["Keypad", "16 keys"], ["Main screen", "Two lines of text"], ["Small status screen", "For text and small pictures"], ["LED matrix", "64 red lights"], ["ESP32 board", "The brain, with WiFi"], ["Jumper wires, male to male", "One set, pins on both ends"], ["Jumper wires, male to female", "One set, a pin and a socket"], ["Jumper wires, female to female", "One set, sockets on both ends"]];
const KINDS = {
  box: ["Box", [40, 40, 20], "M4 9l11-5 11 5v12l-11 5-11-5z"], round: ["Rounded box", [50, 40, 20], "M9 5h12a5 5 0 015 5v10a5 5 0 01-5 5H9a5 5 0 01-5-5V10a5 5 0 015-5z"],
  cyl: ["Cylinder", [30, 30, 30], "M4 8c0-6 22-6 22 0v14c0 6-22 6-22 0z"], tube: ["Tube", [30, 30, 30], "M15 3a12 12 0 100 24 12 12 0 000-24zm0 6a6 6 0 110 12 6 6 0 010-12z"],
  cone: ["Cone", [30, 30, 35], "M15 3l11 20c-2 5-20 5-22 0z"], ball: ["Ball", [30, 30, 30], "M15 3a12 12 0 100 24 12 12 0 000-24z"],
  wedge: ["Wedge", [40, 30, 25], "M4 25V5l22 20z"], prism: ["Polygon", [30, 30, 20], "M9 4h12l6 11-6 11H9L3 15z"],
  star: ["Star", [40, 40, 8], "M15 2l4 9 9 1-7 6 2 10-8-5-8 5 2-10-7-6 9-1z"], ring: ["Ring", [40, 40, 8], "M15 6c-7 0-12 4-12 9s5 9 12 9 12-4 12-9-5-9-12-9zm0 5c4 0 7 2 7 4s-3 4-7 4-7-2-7-4 3-4 7-4z"],
  heart: ["Heart", [40, 38, 8], "M15 26C-4 14 5 1 15 9c10-8 19 5 0 17z"], text: ["Text", [50, 12, 4], "M5 5h20v6h-3l-1-3h-4v14l3 1v2h-10v-2l3-1V8H9l-1 3H5z"], draw: ["Draw", [50, 50, 8], "M4 22L20 6l5 5L9 26l-6 1z"]
};
const S = (t, s, p, more) => ({ t, s, p, r: [0, 0, 0], ...more });
const STARTS = [
  ["Name tag", () => [S("round", [70, 24, 3], [0, 0, 1.5], { c: 6 }), S("cyl", [5, 5, 10], [-29, 0, 2], { h: 1 }), S("text", [44, 11, 3], [4, 0, 4], { x: "NAME" })]],
  ["Phone stand", () => [S("round", [80, 90, 6], [0, 0, 3], { c: 8 }), S("box", [80, 6, 95], [0, 20, 44], { r: [-20, 0, 0] }), S("box", [80, 6, 16], [0, -26, 8])]],
  ["Open box", () => [S("round", [80, 60, 35], [0, 0, 17.5], { c: 6 }), S("round", [75, 55, 35], [0, 0, 20], { c: 4, h: 1 })]],
  ["Wall hook", () => [S("round", [30, 60, 5], [0, 0, 2.5], { c: 5 }), S("cyl", [5, 5, 12], [0, 20, 3], { h: 1 }), S("box", [14, 6, 30], [0, -18, 18]), S("box", [14, 16, 6], [0, -13, 33])]]
];

// ---------- the design: a list of shapes, millimetres, z is up ----------
let parts = [], pick = -1, tint = 0, undo = [], redo = [], saved = "[]";
const clamp = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
const r2 = v => Math.round(v * 100) / 100 || 0;
// a design can come from a link, so every value is checked
function clean(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, LIMIT).filter(a => a && Object.hasOwn(KINDS, a.t)).map(a => {
    const three = (v, lo, hi, d) => [0, 1, 2].map(i => r2(clamp(Array.isArray(v) ? v[i] : d[i], lo, hi, d[i])));
    const o = { t: a.t, s: three(a.s, .5, 400, KINDS[a.t][1]), p: three(a.p, -500, 500, [0, 0, 0]), r: three(a.r, -360, 360, [0, 0, 0]) };
    if (a.h) o.h = 1; if (a.m) o.m = 1;
    if (a.t === "round") o.c = r2(clamp(a.c, 0, 120, 5));
    if (a.t === "tube") o.w = r2(clamp(a.w, .8, 100, 4));
    if (a.t === "prism" || a.t === "star") o.n = Math.round(clamp(a.n, 3, 24, a.t === "star" ? 5 : 6));
    if (a.t === "text") o.x = String(a.x ?? "TEXT").slice(0, 24) || "TEXT";
    if (a.t === "draw") o.d = (Array.isArray(a.d) ? a.d : []).slice(0, 400).map(v => Math.round(clamp(v, 0, 999, 0)));
    return o;
  }).filter(o => o.t !== "draw" || (o.d.length >= 6 && o.d.length % 2 === 0));
}

// ---------- solid modelling ----------
let M, CS, font, bin = [];
const k = x => (bin.push(x), x), sweep = () => { bin.forEach(x => x.delete()); bin = []; };
const around = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2, i));
const flat = (pts, rule = "NonZero") => k(k(new CS(pts, rule)).extrude(1));
function outline(text) {
  const out = [];
  for (const s of font.generateShapes(text, 10)) { const { shape, holes } = s.extractPoints(6); for (const c of [shape, ...holes]) out.push(c.map(p => [p.x, p.y])); }
  return out;
}
function raw(a) {
  const [w, d] = a.s;
  switch (a.t) {
    case "round": { const c = Math.min(a.c, w / 2 - .05, d / 2 - .05); return c < .1 ? k(M.cube([1, 1, 1])) : k(k(k(CS.square([w - 2 * c, d - 2 * c], true)).offset(c, "Round", 2, 48)).extrude(1)); }
    case "cyl": return k(M.cylinder(1, 1, 1, 72));
    case "tube": { const t = Math.min(a.w, w / 2 - .2, d / 2 - .2); return k(k(k(k(CS.circle(.5, 72)).scale([w, d])).subtract(k(k(CS.circle(.5, 72)).scale([w - 2 * t, d - 2 * t])))).extrude(1)); }
    case "cone": return k(M.cylinder(1, 1, 0, 72));
    case "ball": return k(M.sphere(1, 64));
    case "wedge": return k(flat([[[0, 0], [1, 0], [0, 1]]]).rotate([90, 0, 0]));
    case "prism": return flat([around(a.n, t => [Math.cos(t), Math.sin(t)])]);
    case "star": return flat([around(a.n * 2, (t, i) => { const q = i % 2 ? .45 : 1; return [Math.sin(t) * q, Math.cos(t) * q]; })]);
    case "ring": return k(k(k(CS.circle(4, 32)).translate([16, 0])).revolve(72));
    case "heart": return flat([around(72, t => [16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)])]);
    case "text": return flat(outline(a.x), "EvenOdd");
    case "draw": { const p = []; for (let i = 0; i < a.d.length; i += 2) p.push([a.d[i], 999 - a.d[i + 1]]); return flat([p]); }
    default: return k(M.cube([1, 1, 1]));
  }
}
// every shape is made exactly as big as its size says, with its middle at 0
function base(a) {
  const m = raw(a), b = m.boundingBox(), z = [0, 1, 2].map(i => b.max[i] - b.min[i]);
  if (m.isEmpty() || !z.every(v => v > 1e-6 && Number.isFinite(v))) throw Error("empty shape");
  const out = k(k(m.translate([0, 1, 2].map(i => -(b.max[i] + b.min[i]) / 2))).scale(z.map((v, i) => a.s[i] / v)));
  return a.m ? k(out.mirror([1, 0, 0])) : out;
}
const place = a => new THREE.Matrix4().compose(new THREE.Vector3(...a.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...a.r.map(THREE.MathUtils.degToRad))), new THREE.Vector3(1, 1, 1));
function build(list, mats) {
  const solid = [], hole = [];
  list.forEach((a, i) => (a.h ? hole : solid).push(k(base(a).transform((mats?.[i] || place(a)).toArray()))));
  if (!solid.length) return null;
  const all = k(M.union(solid));
  return hole.length ? k(all.subtract(k(M.union(hole)))) : all;
}
function geometry(m, smooth = true) {
  const { numProp, vertProperties: v, triVerts: t } = m.getMesh(), g = new THREE.BufferGeometry(), p = new Float32Array(v.length / numProp * 3);
  for (let i = 0; i < p.length / 3; i++) for (let j = 0; j < 3; j++) p[i * 3 + j] = v[i * numProp + j];
  g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(t), 1));
  return smooth ? toCreasedNormals(g, .6) : g;
}

// ---------- the 3D view ----------
const canvas = $("view"), stage = canvas.parentElement;
THREE.Object3D.DEFAULT_UP.set(0, 0, 1);
let gl;
try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { $("wait").textContent = T("The 3D view can't start in this browser. Try Chrome on a phone or computer."); throw Error("no WebGL"); }
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 1, 4000), orbit = new OrbitControls(cam, canvas), grip = new TransformControls(cam, canvas);
cam.position.set(110, -170, 130); orbit.target.set(0, 0, 12); orbit.maxDistance = 1200; orbit.minDistance = 15; orbit.update();
scene.add(new THREE.HemisphereLight(0xffffff, 0x554433, 1.7));
const sun = new THREE.DirectionalLight(0xffffff, 2); cam.add(sun); sun.position.set(-60, 90, 40); scene.add(cam);
const grid = new THREE.GridHelper(MAX, 25, 0xffa23e, 0x44443e); grid.rotation.x = Math.PI / 2; grid.position.z = -.05; scene.add(grid);
const result = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ roughness: .55, metalness: .02 })); scene.add(result);
const holeSkin = new THREE.MeshBasicMaterial({ color: 0xffa23e, transparent: true, opacity: .2, depthWrite: false }), ghost = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
const line = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 });
const group = new THREE.Group(); scene.add(group); scene.add(grip.getHelper());
grip.setTranslationSnap(1); grip.setRotationSnap(Math.PI / 12); grip.setSize(.85);
let dirty = false; const paint = () => { if (!dirty) { dirty = true; requestAnimationFrame(() => { dirty = false; gl.render(scene, cam); }); } };
orbit.addEventListener("change", paint); grip.addEventListener("change", paint);
new ResizeObserver(() => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); paint(); }).observe(stage);

let info = null;                                                       // size, volume and pieces of the finished part
const forms = new Map();                                               // shape geometry kept between redraws
function skin(a) {
  const key = JSON.stringify([a.t, a.s, a.c, a.w, a.n, a.x, a.d, a.m]);
  if (!forms.has(key)) { if (forms.size > 150) { forms.forEach(g => g.dispose()); forms.clear(); } forms.set(key, geometry(base(a), false)); }
  return forms.get(key);
}
function refresh(mats) {
  const m = build(parts, mats), old = result.geometry; info = null;
  result.visible = !!m && !m.isEmpty();
  if (result.visible) {
    result.geometry = geometry(m); old.dispose();
    const b = m.boundingBox();
    info = { size: [0, 1, 2].map(i => b.max[i] - b.min[i]), min: b.min, max: b.max, cm3: m.volume() / 1000 };
    if (!mats) info.pieces = pieces(m);
  }
}
// decompose gives back an array, so its pieces are freed one by one
const pieces = m => { const l = m.decompose(); const n = l.length; l.forEach(x => x.delete()); return n; };
function facts() {
  $("facts").textContent = info ? `${info.size.map(v => r2(v).toFixed(1)).join(" × ")} mm` : "";
  $("warn").textContent = !info ? (parts.length ? T("Add a solid shape. Holes alone can't be printed.") : "")
    : info.size.some(v => v > MAX) ? T(`Too big to print. Keep each side under ${MAX} mm.`)
    : info.pieces > 1 ? T(`This is ${info.pieces} separate pieces. Move them together to join them.`) : "";
}
function redraw(first) {
  grip.detach(); group.clear();
  try {
    refresh();
    parts.forEach((a, i) => {
      const o = new THREE.Mesh(skin(a), a.h ? holeSkin : ghost); o.userData.i = i;
      o.applyMatrix4(place(a));
      if (i === pick) o.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 30), line));
      group.add(o); if (i === pick) grip.attach(o);
    });
  } catch (e) {
    console.warn(e); sweep();
    if (!first && saved !== JSON.stringify(parts)) { parts = JSON.parse(saved); pick = Math.min(pick, parts.length - 1); redraw(true); panel(); $("warn").textContent = T("That shape couldn't be made, so we put it back."); return; }
  }
  sweep(); facts(); paint();
}
function store() { try { localStorage.setItem("fgsite.design", JSON.stringify({ parts, tint })); } catch {} }
function commit() {                                                    // call after every change
  parts = clean(parts); const now = JSON.stringify(parts);
  if (now !== saved) { undo.push(saved); if (undo.length > 80) undo.shift(); redo = []; }
  const was = saved; redraw(); 
  if (JSON.stringify(parts) === now) saved = now; else if (was !== now) undo.pop();
  store(); panel();
}
function step(from, to) { if (!from.length) return; to.push(saved); saved = from.pop(); parts = JSON.parse(saved); pick = Math.min(pick, parts.length - 1); redraw(); store(); panel(); }
const select = i => { pick = i; redraw(); panel(); };

// ---------- dragging the handles ----------
let lastBuild = 0, slow = 0;
function readGrip(done) {
  const o = grip.object; if (!o) return;
  const a = parts[pick];
  for (const x of "xyz") o.scale[x] = Math.max(.02, Math.abs(o.scale[x]));
  o.updateMatrix();
  a.p = o.position.toArray().map(r2); a.r = [o.rotation.x, o.rotation.y, o.rotation.z].map(v => r2(THREE.MathUtils.radToDeg(v)));
  if (done) { a.s = a.s.map((v, i) => r2(v * o.scale.toArray()[i])); commit(); return; }
  numbers(o.scale.toArray());
  const now = performance.now();
  if (now - lastBuild < Math.max(30, slow * 3)) return;                // big designs rebuild less often while dragging
  try { refresh(group.children.map(c => (c.updateMatrix(), c.matrix))); facts(); } catch { } sweep(); slow = performance.now() - now; lastBuild = performance.now();
}
grip.addEventListener("dragging-changed", e => { orbit.enabled = !e.value; if (!e.value) readGrip(true); });
grip.addEventListener("objectChange", () => { if (grip.dragging) readGrip(false); });
const ray = new THREE.Raycaster(); let down = null;
canvas.addEventListener("pointerdown", e => { down = grip.axis ? null : [e.clientX, e.clientY]; });
canvas.addEventListener("pointerup", e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  const b = canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam);
  const hit = ray.intersectObjects(group.children, false)[0], i = hit ? hit.object.userData.i : -1;
  if (i !== pick) select(i);
});
function mode(m) { grip.setMode(m); grip.setSpace(m === "translate" ? "world" : "local"); document.querySelectorAll("[data-mode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === m)); paint(); }
document.querySelectorAll("[data-mode]").forEach(b => b.onclick = () => mode(b.dataset.mode));

// ---------- side panel ----------
const row = (id, key, lo, hi) => {
  $(id).replaceChildren(...["X", "Y", "Z"].map((n, i) => {
    const l = document.createElement("label"), f = document.createElement("input"); f.type = "number"; f.step = "any"; f.min = lo; f.max = hi; f.setAttribute("aria-label", `${T($(id).previousElementSibling.textContent)} ${n}`);
    f.onchange = () => { const a = parts[pick]; if (!a) return; a[key][i] = clamp(f.value, lo, hi, a[key][i]); commit(); };
    l.append(n, f); return l;
  }));
};
row("size", "s", .5, 400); row("pos", "p", -500, 500); row("rot", "r", -360, 360);
function numbers(scale = [1, 1, 1]) {
  const a = parts[pick]; if (!a) return;
  [["size", a.s.map((v, i) => v * scale[i])], ["pos", a.p], ["rot", a.r]].forEach(([id, v]) => $(id).querySelectorAll("input").forEach((f, i) => f.value = r2(v[i])));
}
function panel() {
  const a = parts[pick];
  $("none").hidden = !!parts.length; $("edit").hidden = !a;
  $("list").replaceChildren(...parts.map((p, i) => { const b = document.createElement("button"); b.textContent = `${i + 1} ${T(KINDS[p.t][0])}`; b.className = p.h ? "hole" : ""; b.setAttribute("aria-pressed", i === pick); b.onclick = () => select(i === pick ? -1 : i); return b; }));
  $("undo").disabled = !undo.length; $("redo").disabled = !redo.length; $("save").disabled = !info; $("openSend").disabled = $("openSend3").disabled = !info;
  if (!a) return;
  numbers(); $("asSolid").setAttribute("aria-pressed", !a.h); $("asHole").setAttribute("aria-pressed", !!a.h);
  $("textBox").hidden = a.t !== "text"; $("text").value = a.x || ""; $("wallBox").hidden = a.t !== "tube"; $("wall").value = a.w || "";
  $("cornerBox").hidden = a.t !== "round"; $("corner").value = a.c ?? ""; $("sidesBox").hidden = !a.n; $("sides").value = a.n || ""; $("sidesName").textContent = T(a.t === "star" ? "Points" : "Sides");
}
const change = f => () => { if (parts[pick]) { f(parts[pick]); commit(); } };
$("asSolid").onclick = change(a => { delete a.h; }); $("asHole").onclick = change(a => { a.h = 1; });
$("wall").onchange = change(a => { a.w = $("wall").value; }); $("corner").onchange = change(a => { a.c = $("corner").value; }); $("sides").onchange = change(a => { a.n = $("sides").value; });
const wide = (x, high) => { try { const p = outline(x).flat(), s = i => Math.max(...p.map(q => q[i])) - Math.min(...p.map(q => q[i])); return p.length ? r2(Math.min(400, high * s(0) / s(1))) : 0; } catch { return 0; } };
$("text").onchange = change(a => {
  const x = $("text").value.trim(), w = x && wide(x, a.s[1]);
  // the 3D letters only cover English and similar alphabets
  if (!w || [...x].some(c => c !== " " && !font.data.glyphs[c])) { $("warn").textContent = ""; setTimeout(() => $("warn").textContent = T("3D text works with English letters and numbers. Use Draw for other writing.")); return; }
  a.x = x; a.s[0] = w;
});
$("drop").onclick = change(a => { const b = new THREE.Box3().setFromObject(group.children[pick], true); a.p[2] -= b.min.z; });
$("centre").onclick = change(a => { a.p[0] = a.p[1] = 0; });
$("flip").onclick = change(a => { if (a.m) delete a.m; else a.m = 1; });
const copy = () => { const a = parts[pick]; if (!a || parts.length >= LIMIT) return; const c = structuredClone(a); c.p[0] += 10; c.p[1] += 10; parts.push(c); pick = parts.length - 1; commit(); };
const remove = () => { if (!parts[pick]) return; parts.splice(pick, 1); pick = -1; commit(); };
$("copy").onclick = copy; $("del").onclick = remove; $("undo").onclick = () => step(undo, redo); $("redo").onclick = () => step(redo, undo); $("edit").onsubmit = e => { e.preventDefault(); document.activeElement.blur(); };
function look() {
  const c = info ? new THREE.Vector3(...[0, 1, 2].map(i => (info.min[i] + info.max[i]) / 2)) : new THREE.Vector3(0, 0, 12), r = info ? Math.max(40, Math.hypot(...info.size) / 2) : 70;
  const dir = cam.position.clone().sub(orbit.target).normalize(); orbit.target.copy(c); cam.position.copy(c).addScaledVector(dir, r * 3.1 / Math.min(1, cam.aspect)); orbit.update(); paint();
}
$("fit").onclick = look;
function add(t, more = {}) {
  if (parts.length >= LIMIT) { $("warn").textContent = T(`A design can have up to ${LIMIT} shapes.`); return; }
  const s = [...KINDS[t][1]], a = { t, s, r: [0, 0, 0], ...more }; if (t === "text") { a.x = "TEXT"; s[0] = wide("TEXT", s[1]) || s[0]; }
  a.p = [0, 0, s[2] / 2 + (t === "text" && info ? info.max[2] : 0)];     // text starts on top of the design
  parts.push(a); pick = parts.length - 1; commit(); if (parts.length === 1) look();
}
addEventListener("keydown", e => {
  if (e.target.closest("input,textarea,select,dialog") || !M) return;
  const key = e.key.toLowerCase(), cmd = e.ctrlKey || e.metaKey, a = parts[pick];
  if (cmd && key === "z") { e.preventDefault(); e.shiftKey ? step(redo, undo) : step(undo, redo); }
  else if (cmd && key === "y") { e.preventDefault(); step(redo, undo); }
  else if (cmd && key === "d" && a) { e.preventDefault(); copy(); }
  else if ((key === "delete" || key === "backspace") && a) { e.preventDefault(); remove(); }
  else if (key === "escape" && a) select(-1);
  else if (key.startsWith("arrow") && a && document.activeElement === canvas) { e.preventDefault(); const n = e.shiftKey ? 10 : 1, [i, d] = { arrowleft: [0, -n], arrowright: [0, n], arrowup: [1, n], arrowdown: [1, -n] }[key]; a.p[i] += d; commit(); }
});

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
function stl() {
  const m = build(parts), b = m.boundingBox(), { numProp, vertProperties: v, triVerts: t } = m.getMesh(), n = t.length / 3, out = new DataView(new ArrayBuffer(84 + n * 50)); sweep();
  const mid = [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, b.min[2]];      // sits on the plate, in the middle
  out.setUint32(80, n, true);
  for (let i = 0; i < n; i++) {
    const c = [0, 1, 2].map(j => [0, 1, 2].map(x => v[t[i * 3 + j] * numProp + x] - mid[x])), u = c[1].map((q, x) => q - c[0][x]), w = c[2].map((q, x) => q - c[0][x]);
    const nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], len = Math.hypot(...nn) || 1;
    [...nn.map(q => q / len), ...c.flat()].forEach((q, j) => out.setFloat32(84 + i * 50 + j * 4, q, true));
  }
  return new File([out.buffer], "frostguard-design.stl", { type: "model/stl" });
}
$("save").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(stl()); a.download = "frostguard-design.stl"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); };
const through = async (bytes, s) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(s)).arrayBuffer());
async function pack() {
  const z = await through(new TextEncoder().encode(JSON.stringify({ p: parts, c: tint })), new CompressionStream("deflate-raw"));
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
let print = true;                                                    // false = parts only, even if a design is open
function openSend(withPrint) {
  print = withPrint && !!info; const w = wanted(), p = print;
  if (p && !fits()) { facts(); stage.scrollIntoView({ block: "center" }); return; }
  $("printBits").hidden = !p; field.copies.disabled = !p; $("colour").value = tint; $("sendSay").textContent = "";
  $("sendWhat").textContent = [p ? `${T("Your 3D design")}: ${$("facts").textContent}` : "", ...w.map(([n, c]) => `${T(n)} × ${c}`)].filter(Boolean).join(", ") || T("Choose how many parts you need first.");
  form.querySelectorAll("[data-way]").forEach(b => b.disabled = !p && !w.length);
  $("shareBtn").hidden = !(p && navigator.canShare && navigator.canShare({ files: [new File(["x"], "a.stl", { type: "model/stl" })] }));
  $("sendBox").showModal();
}
$("openSend").onclick = $("openSend3").onclick = () => openSend(true); $("openSend2").onclick = () => openSend(false);
// the message is in English so the team can read every order
async function message() {
  const w = wanted(), l = ["Hi FrostGuard, please send me a price."];
  if (print) l.push("", `3D print: ${Math.floor(clamp(field.copies.value, 1, 100, 1))} x, ${TINTS[$("colour").value][0]}, ${$("facts").textContent}${info.pieces > 1 ? `, ${info.pieces} pieces` : ""}`, `Design: ${location.origin}${location.pathname}#d=${await pack()}`);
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
    if (way === "share") { await navigator.share({ files: [stl()], text }); return; }
    const url = way === "wa" ? `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}` : `sms:+${PHONE}?body=${encodeURIComponent(text)}`;
    if (url.length > 7000) { tab?.close(); $("sendSay").textContent = T("This design is too detailed for a message link. Download the print file and send it to 77108 07348 on WhatsApp."); return; }
    if (tab) { tab.opener = null; tab.location = url; } else location.href = url;
  } catch (err) { if (err.name !== "AbortError") { tab?.close(); $("sendSay").textContent = T("That didn't open. Download the print file and send it to 77108 07348 on WhatsApp."); } }
};

// ---------- start ----------
function setTint(i) { tint = i; result.material.color.set(TINTS[i][1]); $("tints").querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-pressed", j === i)); store(); paint(); }
$("tints").replaceChildren(...TINTS.map(([n, c], i) => { const b = document.createElement("button"); b.style.setProperty("--c", c); b.setAttribute("aria-label", T(n)); b.title = T(n); b.onclick = () => setTint(i); return b; }));
$("shapes").replaceChildren(...Object.entries(KINDS).map(([t, [n, , d]]) => { const b = document.createElement("button"); b.innerHTML = `<svg viewBox="0 0 30 30" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/></svg>`; b.append(T(n)); b.disabled = true; b.onclick = () => { if (t === "draw") { pts = []; $("padSay").textContent = ""; ink(); $("drawBox").showModal(); } else add(t); }; return b; }));
$("starts").replaceChildren(...[["Blank", () => []], ...STARTS].map(([n, f]) => { const b = document.createElement("button"); b.textContent = T(n); b.disabled = true; b.onclick = () => { parts = f(); pick = -1; commit(); look(); }; return b; }));
panel(); mode("translate");
async function open3D() {
  let mine = {}; try { mine = JSON.parse(localStorage.getItem("fgsite.design")) || {}; } catch {}
  parts = clean(mine.parts); tint = Math.round(clamp(mine.tint, 0, TINTS.length - 1, 0));
  let bad = false; const link = location.hash.match(/^#d=([\w-]+)$/);
  if (link) {
    try { const d = await unpack(link[1]); if (parts.length) undo.push(JSON.stringify(parts)); parts = d.parts; tint = d.tint; } catch { bad = true; }   // Undo brings back what was here before
    history.replaceState(null, "", location.pathname + location.search);
  }
  saved = JSON.stringify(parts); pick = -1; setTint(tint); redraw(); panel(); look();
  if (bad) $("warn").textContent = T("This design link is broken. Ask for it to be sent again.");
}
try {
  const CDN = "https://cdn.jsdelivr.net/npm/";
  const [wasm, f] = await Promise.all([import(CDN + "manifold-3d@3.0.1/manifold.js").then(m => m.default()), new FontLoader().loadAsync(CDN + "three@0.170.0/examples/fonts/helvetiker_bold.typeface.json")]);
  wasm.setup(); M = wasm.Manifold; CS = wasm.CrossSection; font = f;
  await open3D(); $("wait").hidden = true;
  document.querySelectorAll("#shapes button,#starts button").forEach(b => b.disabled = false);
  addEventListener("hashchange", () => { if (location.hash.startsWith("#d=")) open3D(); });
} catch (e) { console.error(e); $("wait").textContent = T("The 3D tools couldn't load. Check your internet and refresh the page."); }
