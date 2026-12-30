// The panel in "Try it": what the screens, keypad and LED matrix show. A demo of FrostGuard, not its real firmware.
window.fgPanel = (TOUCH, upload) => {
  const { MX, countdown } = window.fgMatrix;
  const KEYS = ["123A", "456B", "789C", "*0#D"], NAMES = ["Fridge", "Freezer"], TAGS = ["FR", "FZ"];
  const PICKS = TOUCH ? ["Milk", "Curd", "Paneer", "Eggs", "Butter", "Cheese", "Cream", "Lassi"] : ["Milk", "Curd", "Paneer", "Eggs", "Bread", "Butter", "Cheese", "Ghee"];
  const LIST = TOUCH ? "Restock list" : "Shopping list";
  const MENU = ["Quick add", LIST, "Away mode", "Info"], BRIGHT = [1, .6, .3], BRIGHTNAME = ["High", "Medium", "Low"];
  const SIZE = { lcd: [512, 174], small: TOUCH ? [320, 480] : [256, 173], keys: [256, 256], matrix: [256, 256] };
  const s = { open: [0, 0], limit: [5, 5], muted: false, sound: false, page: "home", sel: 0, buf: "", list: ["Milk", "Eggs"], opens: 0, away: false, oled: 0, bright: 0, say: "" };
  const api = { state: s, onchange() {}, seen: () => true };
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
      const sign = k === "keys" ? "keys" : JSON.stringify([s.page, s.sel, s.buf, s.list, s.opens, s.away, s.oled, s.bright, s.muted, s.sound, s.limit, clock(), Math.floor(secs(0) * 5), Math.floor(secs(1) * 5), blink, performance.now() < noteUntil && note]);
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
  api.key = k => {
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
    Object.assign(s, { open: [0, 0], limit: [5, 5], muted: false, sound: false, page: "home", buf: "", opens: 0, oled: 0, bright: 0, away: false, list: ["Milk", "Eggs"] }); noteUntil = 0;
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
