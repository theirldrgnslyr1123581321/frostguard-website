// View-only 3D model: turn it, spread the parts out, watch it being built, try it, or preview a colour.
// It only changes what the visitor sees. The panel itself (screens, keys, doors) comes first.
(() => {
// The panel in "Try it": what the screens, keypad and LED matrix show. A demo of FrostGuard, not its real firmware.
const fgPanel = (TOUCH, upload) => {
  const MX = {
    tick: [0x01, 0x03, 0x06, 0x8C, 0xD8, 0x70, 0x20, 0], alert: [0x18, 0x18, 0x18, 0x18, 0x18, 0, 0x18, 0x18],
    FR: [0x7E, 0x60, 0x60, 0x7C, 0x60, 0x60, 0x60, 0], FZ: [0x7E, 0x06, 0x0C, 0x18, 0x30, 0x60, 0x7E, 0], blank: [0, 0, 0, 0, 0, 0, 0, 0]
  };
  const DIGIT = [[7,5,5,5,7],[2,6,2,2,7],[7,1,7,4,7],[7,1,7,1,7],[5,5,7,1,1],[7,4,7,1,7],[7,4,7,5,7],[7,1,1,1,1],[7,5,7,5,7],[7,5,7,1,7]];
  function countdown(left, limit) {
    const n = Math.min(99, Math.ceil(left)), f = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let r = 0; r < 5; r++) f[r] = (n >= 10 ? DIGIT[Math.floor(n / 10)][r] << 5 : 0) | DIGIT[n % 10][r] << (n >= 10 ? 1 : 3);
    f[7] = (0xFF << (8 - Math.min(8, Math.ceil(left * 8 / limit)))) & 0xFF;
    return f;
  }
  const KEYS = ["123A", "456B", "789C", "*0#D"], NAMES = ["Fridge", "Freezer"], TAGS = ["FR", "FZ"];
  const PICKS = TOUCH ? ["Milk", "Curd", "Paneer", "Eggs", "Butter", "Cheese", "Cream", "Lassi"] : ["Milk", "Curd", "Paneer", "Eggs", "Bread", "Butter", "Cheese", "Ghee"];
  const LIST = TOUCH ? "Restock list" : "Shopping list";
  const MENU = ["Quick add", LIST, "Away mode", "Info"], BRIGHT = [1, .6, .3], BRIGHTNAME = ["High", "Medium", "Low"];
  const SIZE = { lcd: [512, 174], small: TOUCH ? [320, 480] : [256, 173], keys: [256, 256], matrix: [256, 256] };
  const s = { open: [0, 0], limit: [5, 5], muted: false, sound: false, page: "home", sel: 0, buf: "", list: ["Milk", "Eggs"], opens: 0, away: false, oled: 0, bright: 0, say: "", msg: "" };
  const api = { state: s, picks: PICKS, listName: LIST, onchange() {}, seen: () => true };
  let timer = 0, note = "", noteUntil = 0, ring = 0;
  const pens = {}, drawn = {};
  for (const k in SIZE) { const c = document.createElement("canvas"); [c.width, c.height] = SIZE[k]; pens[k] = c.getContext("2d"); }

  const secs = i => s.open[i] ? (performance.now() - s.open[i]) / 1000 : 0;
  const late = i => s.open[i] && secs(i) >= s.limit[i];
  const ringing = () => late(0) || late(1), any = () => s.open[0] || s.open[1];
  const clock = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const flash = t => { note = t; noteUntil = performance.now() + 1500; };

  // ---------- drawing ----------
  const text = (g, t, x, y, size, color, align = "left", face = "600 @px 'Space Grotesk',Arial,sans-serif") => { g.font = face.replace("@", size); g.fillStyle = color; g.textAlign = align; g.textBaseline = "middle"; g.fillText(t, x, y); };
  const BIG = "400 @px Anton,Impact,sans-serif";
  const box = (g, x, y, w, h, r, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.fill(); };
  function lcdLines() {
    const door = i => !s.open[i] ? `${TAGS[i]}:closed${i ? "" : "  " + clock()}` : `${TAGS[i]}:OPEN ${Math.floor(secs(i))}/${s.limit[i]}s`;
    if (performance.now() < noteUntil) return [note, ""];
    if (s.page === "limit") return [`Set ${TAGS[s.sel]} limit`, `Sec:${s.buf}_  #=OK`];
    if (s.page === "menu") return ["MENU  A/B move", `${s.sel + 1} ${s.sel === 2 ? "Away: " + (s.away ? "ON" : "off") : MENU[s.sel]}`];
    if (s.page === "picks") return ["1-8 = add item", "*=back"];
    if (s.page === "list") return [LIST, "*=back"];
    if (s.page === "info") return ["FrostGuard demo", "*=back"];
    if (s.msg && !any()) return ["MSG  key=clear", s.msg];
    return [door(0), door(1)];
  }
  const draw = {
    lcd(g, w, h) {
      g.fillStyle = "#9bc53d"; g.fillRect(0, 0, w, h);
      lcdLines().forEach((l, r) => [...l.slice(0, 16)].forEach((ch, i) => text(g, ch, 32 + i * 30, h * (r ? .7 : .3), 46, "#1c2a08", "center", "700 @px 'Courier New',monospace")));
    },
    small(g, w, h) { if (TOUCH) return touch(g, w, h); g.save(); g.fillStyle = "#05070b"; g.fillRect(0, 0, w, h); g.scale(1, .87); oled(g, w, h); g.restore(); },   // the case covers the bottom edge
    keys(g, w, h) { g.clearRect(0, 0, w, h); KEYS.forEach((row, r) => [...row].forEach((k, c) => text(g, k, w * (c + .5) / 4, h * (r + .5) / 4 - 1, 34, "ABCD*#".includes(k) ? "#c0332b" : "#1d3f77", "center"))); },
    matrix(g, w, h) {
      const i = s.open[0] && s.open[1] ? (secs(0) - s.limit[0] >= secs(1) - s.limit[1] ? 0 : 1) : s.open[0] ? 0 : 1, t = performance.now();
      const f = !any() ? MX.tick : ringing() ? (s.muted || t % 600 < 350 ? MX.alert : MX.blank) : secs(i) % 3 < .8 ? MX[TAGS[i]] : countdown(s.limit[i] - secs(i), s.limit[i]);
      g.fillStyle = "#1b1c1f"; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        const on = f[r] >> (7 - c) & 1; g.globalAlpha = on ? BRIGHT[s.bright] : 1; g.fillStyle = on ? "#ff3b2a" : "#3c3f45";
        g.beginPath(); g.arc((c + .5) * w / 8, (r + .5) * h / 8, 12.5, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }
  };
  function oled(g, w, h) {
    const W = "#eaf6ff", mid = w / 2;
    g.fillStyle = "#05070b"; g.fillRect(0, 0, w, h);
    const lines = (title, rows) => { box(g, 0, 0, w, 32, 1, W); text(g, title, 8, 17, 21, "#05070b"); rows.forEach((r, i) => text(g, r, 10, 52 + i * 29, 21, W)); };
    if (s.page === "picks") { PICKS.forEach((p, i) => text(g, `${i + 1} ${p}`, i > 3 ? 134 : 8, 24 + i % 4 * 42, 24, W)); return; }
    if (s.page === "menu") return lines("MENU", MENU.map((m, i) => (i === s.sel ? "> " : "   ") + `${i + 1} ${m}`));
    if (s.page === "list") return lines(LIST.toUpperCase(), s.list.length ? s.list.slice(-4) : ["empty"]);
    if (s.page === "info") return lines("INFO", ["This is a demo", `Opened ${s.opens} times`]);
    if (s.page === "limit") { text(g, NAMES[s.sel], mid, 34, 26, W, "center"); text(g, (s.buf || "_") + " s", mid, 100, 72, W, "center", BIG); return; }
    if (ringing()) {
      const i = late(0) ? 0 : 1, inv = !s.muted && performance.now() % 800 < 400;
      if (inv) { g.fillStyle = W; g.fillRect(0, 0, w, h); }
      const c = inv ? "#05070b" : W; text(g, `${NAMES[i].toUpperCase()} OPEN`, mid, 32, 28, c, "center"); text(g, Math.floor(secs(i)) + "s", mid, 94, 70, c, "center", BIG); text(g, s.muted ? "muted" : "press C to mute", mid, 154, 20, c, "center"); return;
    }
    if (any()) { const i = s.open[0] ? 0 : 1; text(g, `${NAMES[i]} open`, mid, 34, 26, W, "center"); text(g, Math.max(0, Math.ceil(s.limit[i] - secs(i))) + "", mid, 100, 80, W, "center", BIG); return; }
    if (s.oled === 1) return lines("TODAY", [`Doors opened: ${s.opens}`, `Away mode: ${s.away ? "on" : "off"}`]);
    if (s.oled === 2) return lines(LIST.toUpperCase(), s.list.length ? s.list.slice(-4) : ["empty"]);
    text(g, clock(), mid, 78, 84, W, "center", BIG); text(g, "Doors closed", mid, 150, 22, W, "center");
  }
  const TOP = 74, ROW = 84;                                          // touch screen layout, also used to find what was tapped
  function touch(g, w, h) {
    g.fillStyle = "#0b0b0b"; g.fillRect(0, 0, w, h);
    text(g, "FROSTGUARD", w / 2, 40, 42, "#ffa23e", "center", BIG);
    const row = (i, l, r, color) => { box(g, 14, TOP + i * ROW, w - 28, ROW - 10, 16, color); text(g, l, 32, TOP + i * ROW + 38, 27, "#fff"); text(g, r, w - 32, TOP + i * ROW + 38, 25, "#fff", "right"); };
    const btn = (i, l, color) => { box(g, i ? w / 2 + 6 : 14, h - 82, w / 2 - 20, 66, 16, color); text(g, l, i ? w * .75 - 4 : w * .25 + 4, h - 48, 26, "#fff", "center"); };
    if (s.page === "menu") {
      row(0, "Sound", s.sound ? "On" : "Off", "#2b2b29"); row(1, "Alarm after", s.limit[0] + " s", "#2b2b29"); row(2, "Lights", BRIGHTNAME[s.bright], "#2b2b29");
      btn(0, "Back", "#3a3a37"); btn(1, "Test", "#b86a12"); return;
    }
    [0, 1].forEach(i => row(i, NAMES[i], s.open[i] ? "Open" : "Closed", s.open[i] ? "#d8372b" : "#1f8a5a"));
    const i = secs(0) >= secs(1) ? 0 : 1, y = TOP + ROW * 2;
    if (s.page === "list" || s.page === "picks") { text(g, LIST, w / 2, y + 20, 26, "#ffa23e", "center"); (s.list.length ? s.list.slice(-3) : ["empty"]).forEach((t, k) => text(g, t, w / 2, y + 54 + k * 30, 24, "#f4f4ee", "center")); }
    else { text(g, any() ? Math.floor(secs(i)) + "" : clock(), w / 2, y + 58, 88, ringing() ? "#ff5a4a" : "#f4f4ee", "center", BIG); text(g, ringing() ? "Close the door!" : any() ? "seconds open" : `Opened ${s.opens} times`, w / 2, y + 122, 24, "#a3a39b", "center"); }
    btn(0, s.muted ? "Muted" : "Mute", ringing() && !s.muted ? "#d8372b" : "#3a3a37"); btn(1, "Menu", "#3a3a37");
  }
  function paint() {
    for (const k in SIZE) {
      const [w, h] = SIZE[k], g = pens[k], blink = ringing() ? Math.floor(performance.now() / 100) : 0;
      const sign = k === "keys" ? "keys" : JSON.stringify([s.msg, s.page, s.sel, s.buf, s.list, s.opens, s.away, s.oled, s.bright, s.muted, s.sound, s.limit, clock(), Math.floor(secs(0) * 5), Math.floor(secs(1) * 5), blink, performance.now() < noteUntil && note]);
      if (drawn[k] === sign) continue;
      drawn[k] = sign; draw[k](g, w, h); upload(k, g.canvas);
    }
  }

  // ---------- sound ----------
  let audio = null;
  function beep(f = 2000, len = .12, force) {
    if (!s.sound && !force) return;
    audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
    const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime;
    o.type = "square"; o.frequency.value = f; v.gain.setValueAtTime(.05, t); v.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(v).connect(audio.destination); o.start(t); o.stop(t + len);
  }

  // ---------- what happens ----------
  function refresh() {
    const names = [0, 1].filter(i => s.open[i]).map(i => NAMES[i]).join(" and ");
    s.say = !names ? "Both doors are closed. Open one to start the timer." : ringing() ? (s.muted ? `${names} still open. The alarm is muted until the door closes.` : `Close the door! ${names} open too long.`)
      : `${names} open. The alarm starts after ${s.limit[s.open[0] ? 0 : 1]} seconds.`;
    paint(); api.onchange();
  }
  function door(i) {
    s.open[i] = s.open[i] ? 0 : performance.now();
    if (s.open[i]) { s.opens++; s.muted = false; beep(1200, .08); } else beep(900, .1);
    if (!any()) s.muted = false;
    refresh();
  }
  const mute = () => { if (ringing()) s.muted = true; };
  const home = () => { s.page = "home"; s.buf = ""; };
  function pickMenu(n) {
    if (n === 0) s.page = "picks"; else if (n === 1) s.page = "list"; else if (n === 2) { s.away = !s.away; flash(`Away mode ${s.away ? "ON" : "off"}`); home(); } else if (n === 3) s.page = "info";
  }
  api.change = f => { f(s); refresh(); };                            // used by the phone in "Try the app"
  api.key = k => {
    if (s.msg && !any()) { s.msg = ""; beep(1600, .03); refresh(); return; }   // the first key press clears a message
    const n = "1234567890".indexOf(k); beep(1600, .03);
    if (k === "C") mute();
    else if (s.page === "limit") {
      if (n >= 0 && s.buf.length < 2) s.buf += k;
      else if (k === "*") s.buf ? s.buf = s.buf.slice(0, -1) : home();
      else if (k === "#") { const v = +s.buf; if (v >= 5) { s.limit[s.sel] = v; flash("Limit saved"); home(); } else { flash("Use 5 to 99 sec"); s.buf = ""; } }
    }
    else if (k === "D") { s.page = "menu"; s.sel = 0; }
    else if (k === "*") home();
    else if (s.page === "menu") { if (k === "A") s.sel = (s.sel + 3) % 4; else if (k === "B") s.sel = (s.sel + 1) % 4; else if (k === "#") pickMenu(s.sel); else if (n >= 0 && n < 4) pickMenu(n); }
    else if (s.page === "picks") { if (n >= 0 && n < 8) { s.list.push(PICKS[n]); flash(`Added ${PICKS[n]}`); s.page = "list"; } }
    else if (s.page === "home") {
      if (k === "A" || k === "B") { s.page = "limit"; s.sel = k === "A" ? 0 : 1; s.buf = ""; }
      else if (k === "0") s.page = "picks";
      else if (k === "#") TOUCH ? s.page = "list" : s.oled = (s.oled + 1) % 3;
    }
    refresh();
  };
  api.press = (name, u, v) => {
    if (name === "keys") return api.key(KEYS[Math.min(3, Math.floor(v * 4))][Math.min(3, Math.floor(u * 4))]);
    if (name !== "small" || !TOUCH) return;
    const y = v * 480, r = Math.floor((y - TOP) / ROW), low = y > 480 - 90, left = u < .5, menu = s.page === "menu";
    if (low) { if (menu) left ? home() : beep(2000, .3, true); else left ? mute() : (s.page = "menu", s.sel = 0); beep(1600, .03); }
    else if (menu && r === 0) { s.sound = !s.sound; beep(1600, .03); }
    else if (menu && r === 1) s.limit = s.limit[0] === 5 ? [20, 20] : [5, 5];
    else if (menu && r === 2) s.bright = (s.bright + 1) % 3;
    else if (!menu && (r === 0 || r === 1) && y >= TOP) return door(r);
    refresh();
  };
  api.act = what => {
    if (what === "fr" || what === "fz") return door(what === "fr" ? 0 : 1);
    if (what === "sound") { s.sound = !s.sound; beep(1600, .05); } else if (what === "mute") mute(); else if (what === "menu") { s.page = s.page === "menu" ? "home" : "menu"; s.sel = 0; }
    refresh();
  };
  api.run = on => {
    clearInterval(timer);
    Object.assign(s, { open: [0, 0], limit: [5, 5], muted: false, sound: false, page: "home", buf: "", opens: 0, oled: 0, bright: 0, away: false, msg: "", list: ["Milk", "Eggs"] }); noteUntil = 0;
    if (on) timer = setInterval(() => {
      if (!api.seen()) return;                                       // quiet while it is scrolled out of view
      if (ringing() && !s.muted && performance.now() - ring > 1000) { ring = performance.now(); beep(); }
      refresh();
    }, 100);
    refresh();
  };
  // the pictures need the site's fonts; draw now, and again when they are ready
  setTimeout(paint);
  if (document.fonts) Promise.all(["400 40px Anton", "600 20px 'Space Grotesk'"].map(f => document.fonts.load(f))).then(() => { for (const k in drawn) delete drawn[k]; paint(); }).catch(() => {});
  setInterval(() => { if (!any()) paint(); }, 20000);                // keeps the clock right
  return api;
};

// ================= the 3D models =================
const files = {};
document.querySelectorAll(".unit3d").forEach(canvas => {
  try { show3d(canvas); } catch (e) { console.error(e); canvas.closest(".stage").classList.add("failed"); }   // shows the message instead of an empty box
});
function show3d(canvas) {
  const box = canvas.parentElement, stage = box.parentElement;
  canvas.addEventListener("webglcontextlost", () => stage.classList.add("failed"));
  const gl = canvas.getContext("webgl", { antialias: true, alpha: true });
  if (!gl) { stage.classList.add("failed"); return; }

  // Where the screens and keys sit on each model: left, bottom, right, top, height, part group
  const TOUCH = canvas.dataset.model === "2";
  const PLACES = TOUCH
    ? { lcd: [-.64, .3609, .0382, .5914, .1596, 1], small: [.1709, -.113, .6371, .5863, .1271, 2], keys: [-.5864, -.4522, -.0153, .1193, .1711, 5], matrix: [.1668, -.5523, .462, -.2571, .2719, 6] }
    : { lcd: [-.3562, .3388, .3558, .5809, .1672, 1], small: [.16, -.37, .4998, -.1398, .1353, 2], keys: [-.5303, -.3949, .0699, .205, .1791, 5], matrix: [-.0047, -.8346, .305, -.5252, .2852, 6] };

  // Part groups:   0 case, 1 LCD, 2 OLED or touch screen, 3 clamps, 4 clamp screws, 5 keypad, 6 matrix, 7 lid, 8 lid screws
  const AWAY = [0, -.5, -.5, -.85, -1.2, .4, .75, -1.75, -2.2];
  const BACK = Math.PI + .6, FRONT = -.6;
  const STEPS = [
    { add: [0], yaw: FRONT, title: "Print the case", text: "The case, lid, clamps and screws are all 3D printed." },
    { add: [1, 2], yaw: BACK, title: "Fit the screens", text: "Both screens go in from the back and line up with their windows." },
    { add: [3], yaw: BACK, title: "Add the clamps", text: "Printed bars sit behind the screens to hold them flat." },
    { add: [4], yaw: BACK, title: "Turn in the screws", text: "The clamp screws have tall grips, so you can turn them by hand." },
    { add: [5], yaw: FRONT, title: "Stick on the keypad", text: "It has a sticky back. Its cable goes in through the slot below." },
    { add: [6], yaw: FRONT, title: "Mount the LED matrix", text: "Thick double-sided tape holds it on the front, next to its wire hole." },
    { add: [], yaw: BACK, title: "Connect the wires", text: "The ESP32, buzzer and door sensors connect at this point. They aren't drawn in this model." },
    { add: [7, 8], yaw: BACK, title: "Close the lid", text: "Four printed screws hold it on. You can turn them with your fingers." }
  ];

  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, `
    attribute vec3 pos; attribute vec3 nor; attribute vec4 col;
    uniform mat4 proj; uniform mat3 rot; uniform float dist; uniform float shift; uniform vec2 part[9]; uniform vec4 tint[9];
    varying vec3 n; varying vec4 c; varying vec3 v;
    void main(){
      float k = floor(col.a * 255. + .5), g = floor(k / 2. + .01);
      vec2 s = part[int(g)];
      vec3 p = rot * (pos + vec3(0., 0., s.x + shift));
      n = rot * nor; vec4 t = tint[int(g)]; c = vec4(mix(col.rgb, t.rgb, t.a), k - 2. * g); v = vec3(p.xy, p.z - dist);
      gl_Position = s.y > .5 ? proj * vec4(v, 1.) : vec4(2., 2., 2., 1.);
    }`));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `
    precision mediump float; varying vec3 n; varying vec4 c; varying vec3 v;
    void main(){
      vec3 N = normalize(n), E = normalize(-v);
      vec3 key = normalize(vec3(-.45, .7, .75)), fill = normalize(vec3(.9, .1, .45));
      float d = max(dot(N, key), 0.) * .72 + max(dot(N, fill), 0.) * .22 + .24;
      float s = pow(max(dot(N, normalize(key + E)), 0.), 38.) * .28;
      float rim = pow(1. - max(dot(N, E), 0.), 3.) * .22;
      vec3 k = c.rgb * d + s + rim * vec3(1., .72, .45);
      gl_FragColor = vec4(mix(k, c.rgb * 1.15, c.a), 1.);
    }`));
  ["pos", "nor", "col"].forEach((k, i) => gl.bindAttribLocation(prog, i, k));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { stage.classList.add("failed"); return; }
  gl.useProgram(prog);
  const U = k => gl.getUniformLocation(prog, k), uProj = U("proj"), uRot = U("rot"), uDist = U("dist"), uShift = U("shift"), uPart = U("part[0]"), uTint = U("tint[0]");

  // the screens, key letters and LED matrix are small pictures laid on the model
  const flat = gl.createProgram();
  gl.attachShader(flat, shader(gl.VERTEX_SHADER, `
    attribute vec2 at; uniform mat4 proj; uniform mat3 rot; uniform float dist; uniform vec4 rect; uniform float z; varying vec2 uv;
    void main(){ uv = at; gl_Position = proj * vec4(rot * vec3(mix(rect.xy, rect.zw, at), z) - vec3(0., 0., dist), 1.); }`));
  gl.attachShader(flat, shader(gl.FRAGMENT_SHADER, "precision mediump float; varying vec2 uv; uniform sampler2D pic; void main(){ gl_FragColor = texture2D(pic, uv); }"));
  gl.bindAttribLocation(flat, 3, "at"); gl.linkProgram(flat);
  const F = k => gl.getUniformLocation(flat, k), fProj = F("proj"), fRot = F("rot"), fDist = F("dist"), fRect = F("rect"), fZ = F("z");
  const corners = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 0, 0);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const pics = Object.entries(PLACES).map(([name, p]) => {
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    return { name, rect: p.slice(0, 4), z: p[4], group: p[5], tex };
  });
  const panel = fgPanel(TOUCH, (name, picture) => {
    gl.bindTexture(gl.TEXTURE_2D, pics.find(p => p.name === name).tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture); wake();
  });
  const tint = new Float32Array(36);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let count = 0, yaw = +canvas.dataset.yaw || 0, pitch = 0.16, visible = false, held = false, spin = !calm.matches, last = 0, frame = 0;
  let mode = "whole", step = 0, turnTo = null, pitchTo = null;
  const at = AWAY.map(() => 0), goal = AWAY.map(() => 0), show = AWAY.map(() => 1);   // at: 0 is in place, 1 is spread out
  let eye = null;                                                   // how the model was last drawn, to find what was pressed
  const cam = { zoom: 1, shift: 0 }, camGoal = { zoom: 1, shift: 0 };

  const picZ = p => p.z + AWAY[p.group] * at[p.group] + cam.shift;
  // which screen or key is under the pointer? Returns its name and where it was hit (0 to 1, from the top left)
  function under(e) {
    if (!eye) return null;
    const r = canvas.getBoundingClientRect(), { M, dist, f, a } = eye;
    const v = [((e.clientX - r.left) / r.width * 2 - 1) * a / f, (1 - (e.clientY - r.top) / r.height * 2) / f, -1];
    const back = (x, y, z) => [0, 3, 6].map(i => M[i] * x + M[i + 1] * y + M[i + 2] * z), o = back(0, 0, dist), d = back(...v);
    let best = null;
    pics.forEach(p => {
      const z = picZ(p), t = (z - o[2]) / d[2], [x0, y0, x1, y1] = p.rect;
      if (o[2] <= z || t <= 0) return;
      const u = (o[0] + d[0] * t - x0) / (x1 - x0), w = (y1 - o[1] - d[1] * t) / (y1 - y0);
      if (u >= 0 && u <= 1 && w >= 0 && w <= 1 && (!best || t < best.t)) best = { name: p.name, u, w, t };
    });
    return best;
  }

  function draw() {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const f = 3.2, a = w / h, near = 1, far = 24, dist = Math.max(3.9, 3.1 / a) * cam.zoom;
    const P = [f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
    const M = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
    eye = { M, dist, f, a };
    gl.useProgram(prog); gl.uniformMatrix4fv(uProj, false, P); gl.uniformMatrix3fv(uRot, false, M); gl.uniform4fv(uTint, tint);
    gl.uniform1f(uDist, dist); gl.uniform1f(uShift, cam.shift);
    gl.uniform2fv(uPart, AWAY.flatMap((z, i) => [z * at[i], show[i]]));
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    gl.useProgram(flat); gl.enable(gl.BLEND);
    gl.uniformMatrix4fv(fProj, false, P); gl.uniformMatrix3fv(fRot, false, M); gl.uniform1f(fDist, dist);
    pics.forEach(p => {
      const z = picZ(p);
      if (!show[p.group] || M[8] * dist <= z) return;               // hidden, or seen from behind
      gl.bindTexture(gl.TEXTURE_2D, p.tex); gl.uniform4fv(fRect, p.rect); gl.uniform1f(fZ, z); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
    gl.disable(gl.BLEND);
  }
  function tick(t) {
    frame = 0;
    if (!visible || !count) return;
    const dt = Math.min(50, t - last), e = calm.matches ? 1 : 1 - Math.exp(-dt / (mode === "build" ? 90 : 230)); last = t;
    let moving = false;
    const near = (now, to) => { if (Math.abs(to - now) < .002) return to; moving = true; return now + (to - now) * e; };
    at.forEach((v, i) => at[i] = near(v, goal[i]));
    cam.zoom = near(cam.zoom, camGoal.zoom); cam.shift = near(cam.shift, camGoal.shift);
    if (turnTo !== null) { yaw = near(yaw, turnTo); if (yaw === turnTo) turnTo = null; }
    if (pitchTo !== null) { pitch = near(pitch, pitchTo); if (pitch === pitchTo) pitchTo = null; }
    const turning = spin && !held && mode !== "build" && mode !== "try";
    if (turning) yaw += dt * 0.00035;
    draw();
    if (moving || turning) frame = requestAnimationFrame(tick);
  }
  const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  const face = y => { turnTo = y + Math.round((yaw - y) / (2 * Math.PI)) * 2 * Math.PI; };

  // ---------- Expand and Build mode ----------
  const q = s => stage.querySelector(s), bExpand = q("[data-expand]"), bBuild = q("[data-build]"), bTry = q("[data-try]"), stepBox = q(".steps"), tryBox = q(".try");
  let timer = 0, done = false;
  function setMode(m) {
    clearTimeout(timer);
    mode = mode === m && !done ? "whole" : m; done = false;
    const spread = mode === "spread", build = mode === "build";
    bExpand.setAttribute("aria-pressed", spread); bExpand.textContent = T(spread ? "Close it up" : "Expand");
    bBuild.setAttribute("aria-pressed", build); bBuild.textContent = T(build ? "Stop" : "Build mode");
    stepBox.hidden = !build;
    if (bTry) {
      const trying = mode === "try";
      bTry.setAttribute("aria-pressed", trying); bTry.textContent = T(trying ? "Stop trying" : "Try it"); tryBox.hidden = !trying;
      q(".hint").textContent = T(trying ? "Press the keys" + (TOUCH ? " and the touch screen" : "") : "Drag to turn it");
      inside = false; panel.run(trying); paintTry();
    }
    camGoal.zoom = spread ? 1.55 : build ? 1.25 : 1; camGoal.shift = spread ? .72 : 0;
    if (build) { playStep(0); return; }
    show.fill(1); goal.fill(spread ? 1 : 0);
    if (spread) { spin = false; face(-1); }
    if (mode === "try") { spin = false; face(-.12); pitchTo = .06; camGoal.zoom = .97; }
    wake();
  }
  // Build mode plays by itself: the view turns while the new parts slide into place
  const STEP_MS = 600;                                              // time between steps
  function playStep(i) {
    step = i;
    const s = STEPS[i], placed = STEPS.slice(0, i).flatMap(x => x.add);
    AWAY.forEach((_, g) => {
      const fresh = s.add.includes(g);
      show[g] = fresh || placed.includes(g) ? 1 : 0;
      at[g] = fresh && !calm.matches ? 1 : 0; goal[g] = 0;
    });
    if (!held) face(s.yaw);
    q(".count").textContent = T(`Step ${i + 1} of ${STEPS.length}`);
    q(".steps h3").textContent = T(s.title); q(".steps .what").textContent = T(s.text);
    q(".bar").style.transform = `scaleX(${(i + 1) / STEPS.length})`;
    wake();
    timer = setTimeout(next, calm.matches ? 2500 : STEP_MS);
  }
  function next() {
    if (!visible) { timer = setTimeout(next, 500); return; }        // waits while it is scrolled out of view
    if (step < STEPS.length - 1) { playStep(step + 1); return; }
    done = true; face(FRONT); camGoal.zoom = 1.18; wake();
    q(".count").textContent = T("Finished"); q(".steps h3").textContent = T("FrostGuard is built"); q(".steps .what").textContent = T("Drag to look around it.");
    bBuild.textContent = T("Play again"); bBuild.setAttribute("aria-pressed", false);
  }
  // ---------- Try it ----------
  let inside = false;
  function paintTry() {
    const s = panel.state;
    q("[data-do=fr]").textContent = T(s.open[0] ? "Close fridge" : "Open fridge"); q("[data-do=fr]").setAttribute("aria-pressed", !!s.open[0]);
    q("[data-do=fz]").textContent = T(s.open[1] ? "Close freezer" : "Open freezer"); q("[data-do=fz]").setAttribute("aria-pressed", !!s.open[1]);
    q("[data-do=sound]").textContent = T(s.sound ? "Sound: on" : "Sound: off"); q("[data-do=sound]").setAttribute("aria-pressed", s.sound);
    q("[data-do=inside]").textContent = T(inside ? "Close the lid" : "Look inside"); q("[data-do=inside]").setAttribute("aria-pressed", inside);
    const say = T(s.say); if (q(".try .say").textContent !== say) q(".try .say").textContent = say;
  }
  function look() {
    inside = !inside; goal[7] = goal[8] = inside ? 1 : 0; face(inside ? BACK : -.12); camGoal.zoom = inside ? 1.45 : .97; camGoal.shift = inside ? .5 : 0;
    paintTry(); wake();
  }
  if (bExpand) { bExpand.onclick = () => setMode("spread"); bBuild.onclick = () => setMode("build"); }
  if (tryBox) {
    if (bTry) bTry.onclick = () => setMode("try");
    panel.onchange = () => { paintTry(); if (panel.onpaint) panel.onpaint(); }; panel.seen = () => visible;
    tryBox.addEventListener("click", e => {
      const what = e.target.dataset.do; if (!what) return;
      if (what === "inside") look(); else { if (inside && what !== "sound") look(); panel.act(what); }
    });
  }

  // "Try the app": always in Try it mode, and it keeps running while the phone beside it is on screen
  if ("live" in stage.dataset) {
    let near = false;
    new IntersectionObserver(es => near = es[es.length - 1].isIntersecting).observe(stage.parentElement);
    mode = "try"; spin = false; yaw = -.12; pitch = .06; cam.zoom = camGoal.zoom = .97;
    panel.seen = () => near; stage.fgPanel = panel; panel.run(true);
  }

  // ---------- colours: only the printed parts change ----------
  stage.querySelectorAll("[data-tint]").forEach(b => b.onclick = () => {
    const hex = b.dataset.tint, rgb = hex ? [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) : [0, 0, 0];
    [[0, 1], [3, .84], [4, .92], [7, .9], [8, .92]].forEach(([g, k]) => tint.set([...rgb.map(x => x * k), hex ? 1 : 0], g * 4));
    stage.querySelectorAll("[data-tint]").forEach(x => x.setAttribute("aria-pressed", x === b));
    q(".tintname").textContent = b.getAttribute("aria-label"); wake();
  });

  // ---------- turning by hand ----------
  let px = 0, py = 0, moved = 0;
  canvas.addEventListener("pointerdown", e => { held = true; spin = false; turnTo = pitchTo = null; moved = 0; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", e => {
    if (!held) { if (mode === "try") { const p = under(e); canvas.style.cursor = p && (p.name === "keys" || (TOUCH && p.name === "small")) ? "pointer" : ""; } return; }
    moved += Math.abs(e.clientX - px) + Math.abs(e.clientY - py);
    if (mode === "try" && moved < 8) { px = e.clientX; py = e.clientY; return; }
    yaw += (e.clientX - px) * 0.01; pitch = Math.max(-1.2, Math.min(1.2, pitch + (e.clientY - py) * 0.008));
    px = e.clientX; py = e.clientY; wake();
  });
  canvas.addEventListener("pointerup", e => {
    if (held && mode === "try" && moved < 8 && !inside) { const p = under(e); if (p) panel.press(p.name, p.u, p.w); }
    held = false;
  });
  canvas.addEventListener("pointercancel", () => held = false);
  canvas.addEventListener("keydown", e => {
    const d = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key];
    if (!d) { if (mode === "try" && /^[0-9a-d*#]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) panel.key(e.key.toUpperCase()); return; }
    e.preventDefault(); spin = false; turnTo = pitchTo = null; yaw += d[0]; pitch = Math.max(-1.2, Math.min(1.2, pitch + d[1])); wake();
  });
  new ResizeObserver(wake).observe(canvas);
  new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; if (visible) wake(); }).observe(canvas);

  (files[TOUCH] = files[TOUCH] || fetch(TOUCH ? "img/unit2.bin?v=2" : "img/unit.bin?v=4").then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })).then(b => {
    const [n, m] = new Uint32Array(b, 0, 2); let o = 8;
    const put = (target, view) => { gl.bindBuffer(target, gl.createBuffer()); gl.bufferData(target, view, gl.STATIC_DRAW); };
    const attr = (name, size, type) => { const l = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, type, true, 0, 0); };
    put(gl.ARRAY_BUFFER, new Int16Array(b, o, n * 3)); attr("pos", 3, gl.SHORT); o += n * 6;
    put(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(b, o, m)); o += m * 2;
    put(gl.ARRAY_BUFFER, new Int8Array(b, o, n * 3)); attr("nor", 3, gl.BYTE); o += n * 3;
    put(gl.ARRAY_BUFFER, new Uint8Array(b, o, n * 4)); attr("col", 4, gl.UNSIGNED_BYTE);
    gl.enable(gl.DEPTH_TEST); count = m; wake();
  }).catch(() => stage.classList.add("failed"));
}
})();
