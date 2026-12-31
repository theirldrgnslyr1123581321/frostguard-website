// Case builder: turns a list of components into a printable case, lid, clamp bars and thumb screws, as shape lists for js/maker.js.
// Millimetres. The case prints front face down, so the front view is mirrored left to right. Openings, posts and threads follow the FrostGuard case.
(() => {
  const S = (t, s, p, more) => ({ t, s, p, r: [0, 0, 0], ...more }), WALL = 3, DEEP = 35, TOP = 17;
  const thread = (x, y, top, long) => S("thread", [8.3, 8.3, long], [x, y, top - long / 2 + .3], { pt: 1.25, h: 1 });
  const post = (x, y, top) => [S("cyl", [14, 14, top - WALL + .5], [x, y, (top + WALL - .5) / 2]), thread(x, y, top, Math.min(top - WALL, 15))];
  const peg = (x, y, seat, pin, wide) => [S("cyl", [4.8, 4.8, seat - WALL + .5], [x, y, (seat + WALL - .5) / 2]), S("cyl", [wide, wide, pin - WALL], [x, y, (pin + WALL) / 2])];
  const window_ = (w, h, x, y) => S("box", [w, h, 10], [x, y, 0], { h: 1 }), four = (a, b, f) => [[-a, -b], [a, -b], [-a, b], [a, b]].flatMap(([x, y]) => f(x, y));
  // Every size below is copied from the FrostGuard CAD (v1 = homes, v2 = stores). Change the CAD first, then copy it here.
  const window_c = (w, h, x, y) => S("round", [w, h, 10], [x, y, -1.5], { c: 1, h: 1 }), box_ = (w, d, x, y, z0, z1, more) => S("box", [w, d, z1 - z0], [x, y, (z0 + z1) / 2], more);
  // w, h = room each one needs behind the front; at(x, y) = its shapes; bars = clamp bars that hold it; screws
  const PARTS = {
    touch: { w: 129, h: 62, screws: 3, bars: 1, at: (x, y) => [window_c(80.9, 51.56, x, y), ...[-1, 1].flatMap(i => [S("box", [2.83, 53.56, 2], [x + i * 40.743, y, .293], { r: [0, i * 45, 0], h: 1 }), S("box", [82.9, 2.83, 2], [x, y + i * 26.073, .293], { r: [-i * 45, 0, 0], h: 1 })]),
      ...[[56.5, 0], [-56.5, 22.6], [-56.5, -22.6]].flatMap(([a, b]) => post(x + a, y + b, TOP)), ...four(46, 24.75, (a, b) => peg(x + a, y + b, 7.7, 9.2, 2.5))] },
    lcd: { w: 88, h: 69, screws: 4, bars: 2, at: (x, y) => [S("box", [72.7, 25.7, 10], [x, y, -1.5], { h: 1 }), ...four(36, 26.5, (a, b) => post(x + a, y + b, TOP)), ...four(37.5, 15.5, (a, b) => peg(x + a, y + b, 7, 8.5, 1.5))] },
    keypad: { w: 72, h: 96, at: (x, y) => [window_c(24, 10, x, y - 41)] },
    oled: { w: 43, h: 65, screws: 2, bars: 1, at: (x, y) => [{ t: "group", x: "Screen fence", s: [41, 37.8, 3], p: [x, y, 3.5], r: [0, 0, 0], k: [S("box", [41, 37.8, 3], [0, 0, 0]), S("box", [37.4, 34.4, 9], [0, 0, 0], { h: 1 }), S("box", [29, 4, 9], [0, -18.4, 0], { h: 1 })] },
      ...[-1, 1].flatMap(i => [box_(4.5, 3, x + i * 16.75, y - 16.5, 2, 4.8), box_(10, 5, x + i * 13.5, y + 15.5, 2, 4.8)]), window_c(34, 23, x, y - .5), ...post(x + 14, y + 24.6, TOP), ...post(x, y - 24.6, TOP)] },
    matrix: { w: 54, h: 40, at: (x, y) => [window_(32.8, 32.8, x, y)] },
    buzzer: { w: 22, h: 22, at: (x, y) => [[0, 0], ...[0, 1, 2, 3, 4, 5].map(i => [5 * Math.cos(i * Math.PI / 3), 5 * Math.sin(i * Math.PI / 3)])].map(([a, b]) => S("cyl", [2.4, 2.4, 10], [x + a, y + b, 0], { h: 1 })) }
  };
  const SIDE = { esp: 14, wires: 10 };                                    // openings in the side walls: the board's on the left seen from the front, the sensor wires' on the right
  // rows of parts; small ones stack in a column when there is room under the last one
  function rows(ids, most) {
    const out = [], G = 3; let row = null;
    for (const id of ids) {
      const { w, h } = PARTS[id], col = row?.cols.at(-1);
      if (col && w <= col.w + 12 && col.h + G + h <= row.h && row.w + Math.max(0, w - col.w) <= most) { row.w += Math.max(0, w - col.w); col.w = Math.max(col.w, w); col.l.push([id, col.h + G]); col.h += G + h; continue; }
      if (!row || row.w + G + w > most) out.push(row = { w: -G, h: 0, cols: [] });
      row.w += G + w; row.h = Math.max(row.h, h); row.cols.push({ w, h, l: [[id, 0]] });
    }
    return out;
  }
  function plan(ids) {
    let best = null;
    for (let most = 60; most <= 238; most += 4) {
      const r = rows(ids, most), w = Math.max(50, ...r.map(x => x.w)), h = Math.max(24, r.reduce((n, x) => n + x.h + 3, -3)), W = w + 12, H = h + 38, cost = W * H * (1 + Math.max(0, W / H - 1.4, H / W - 1.5));
      if (W <= 250 && H <= 250 && (!best || cost < best.cost)) best = { r, W, H, h, cost };
    }
    return best;
  }
  // The two FrostGuard units, the same as the CAD. x, y are from the middle of the case as it lies on the print bed (front down), so x is mirrored seen from the front.
  // put: [part, x, y, turned]; keys and matrix = their wire holes (both are stuck on the front); lid = its screws; low = how far down each lid post goes; side = the side openings [y, z]
  const STYLES = {
    homes: { W: 150, H: 200, put: [["lcd", 0, 46], ["keypad", 23, -73], ["oled", -33, -23], ["matrix", -60, -73]], side: [5.5, 17.5], lid: [[54, -78], [-54, -78], [54, 40], [-54, 40]], low: [2, 17, 2, 2], back: [130, 185, 1, -.5], plate: [118, 168, -3],
      cut: [S("soft", [138.5, 190, 28], [-2.25, 0, 16], { c: 14, h: 1 }), S("soft", [130, 150, 34], [3, 0, 18], { c: 17, h: 1 }), S("round", [114, 154.5, 20], [0, 10.25, 37.1], { c: 3, h: 1 })] },
    stores: { W: 190, H: 210, put: [["lcd", 31.6, 50], ["keypad", 31.6, -64], ["touch", -42.4, 22.5, 1], ["matrix", -75, -46]], side: [-27, 19], lid: [[71, -84], [-71, -84], [31.5, 80.5], [-76, 83]], low: [2, 2, 2, 2], back: [174, 197, 0, 0], plate: [158, 178, 0],
      cut: [S("soft", [178.5, 200, 28], [0, 0, 16], { c: 14, h: 1 }), S("round", [168.5, 147, 20], [.25, -.5, 35.1], { c: 3, h: 1 }), S("round", [91, 39, 20], [-22, 74.5, 35.1], { c: 3, h: 1 }), S("round", [45, 39, 20], [62, 74.5, 35.1], { c: 3, h: 1 })] }
  };
  const turned = (l, x, y) => l.map(a => ({ ...a, s: [a.s[1], a.s[0], a.s[2]], p: [x - a.p[1], y + a.p[0], a.p[2]] }));
  const shell = (q, sides) => [{ t: "group", x: "Case", s: [q.W, q.H, DEEP], p: [0, 0, DEEP / 2], r: [0, 0, 0], k: [S("soft", [q.W, q.H, DEEP], [0, 0, DEEP / 2], { c: 17.5 }), ...q.cut, ...sides] }, S("round", [q.plate[0], q.plate[1], 2.1], [q.plate[2], 0, 1.95], { c: 3.7 })];
  // a lid post: its top is a little below the back, with a shallow ring round the thread
  const lidPost = (x, y, low) => [box_(14, 14, x, y, low, 34.1, { t: "cyl" }), box_(8.3, 8.3, x, y, 19.6, 33.9, { t: "thread", pt: 1.25, h: 1 }), box_(9.2, 9.2, x, y, 33.6, 36, { t: "cyl", h: 1 })];
  const lidPlate = q => { const [w, h, x, y] = q.back; return [S("soft", [w, h, 10], [x, y, 5], { c: 5 }), ...q.lid.flatMap(([a, b]) => [S("cyl", [9.2, 9.2, 30], [a, b, 5], { h: 1 }), box_(14, 14, a, b, 5.5, 12, { t: "cyl", h: 1 })])]; };
  // clamp bars, lying on their back to print, with their feet up
  const disc = (x, y) => [S("cyl", [14, 14, 4], [x, y, 2]), S("cyl", [8.8, 8.8, 12], [x, y, 2], { h: 1 })];
  const slot = (x0, y0, x1, y1, w) => S("round", [Math.hypot(x1 - x0, y1 - y0) + w, w, 4], [(x0 + x1) / 2, (y0 + y1) / 2, 2], { c: w / 2, r: [0, 0, Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI] });
  const BARS = {
    lcd: { l: 67, d: 14, at: (x, y) => [...disc(x - 26.5, y), ...disc(x + 26.5, y), box_(53, 8.5, x, y + 2.75, 0, 4), ...[-15.5, 15.5].map(a => box_(5, 5, x + a, y + 1.5, 3.5, 12.7))] },
    touch: { l: 127, d: 59.2, at: (x, y) => [[56.5, 0], [-56.5, 22.6], [-56.5, -22.6]].flatMap(([a, b]) => disc(x + a, y + b)).concat([1, -1].flatMap(i => [slot(x - 56.5, y + i * 22.6, x + 52, y + i * 22.6, 8.5), slot(x + 52, y + i * 22.6, x + 56.5, y + i * 17, 8.5), ...[-40, 40].map(a => box_(5, 5, x + a, y + i * 22.6, 3.5, 12))]), slot(x + 56.5, y - 17, x + 56.5, y + 17, 8.5)) },
    oled: { l: 63.2, d: 39, at: (x, Y, y = Y - 1.5) => [slot(x - 24.6, y, x + 24.6, y + 14, 14), S("cyl", [8.8, 8.8, 12], [x - 24.6, y, 2], { h: 1 }), S("cyl", [8.8, 8.8, 12], [x + 24.6, y + 14, 2], { h: 1 }), S("round", [31, 36, 4], [x, y, 2], { c: 3 }), S("round", [24, 18, 12], [x + 2, y, 2], { c: 2, h: 1 }), ...[-16.3, 16.3].map(b => box_(31, 3, x, y + b, 3.5, 15.3))] }
  };
  // the two CAD screws, lying on their flat side to print (the same shapes as in js/ready.js)
  const caseScrew = (long, turns, head) => (x, y) => [S("thread", [7.7, 7.7, turns - .5], [turns / 2 + .75 - long, 0, 3.3], { pt: 1.25, r: [0, 90, 0] }), S("cyl", [6, 6, 1.2], [.6 - long, 0, 3.3], { r: [0, 90, 0] }), S("cyl", [7.7, 7.7, long - turns + .6], [(turns - long) / 2 + .2, 0, 3.3], { r: [0, 90, 0] }), ...head].map(a => ({ ...a, p: [a.p[0] + x, a.p[1] + y, a.p[2]] }));
  const screenScrew = caseScrew(14.5, 13, [S("round", [7, 16, 6.6], [3.5, 0, 3.3], { c: 1.5 })]), lidScrew = caseScrew(19.5, 14, [S("cyl", [13, 13, 4], [2, 0, 3.3], { r: [0, 90, 0] }), S("box", [3, 2.6, 30], [3.3, 0, 5], { h: 1 })]);
  function cadScrews(n, lids, y) {
    const all = [...Array(n).fill(screenScrew), ...Array(lids).fill(lidScrew)], per = 6, out = [];
    all.forEach((f, i) => out.push(...f((i % per - (per - 1) / 2) * 28 + 4, y - Math.floor(i / per) * 19)));
    const deep = Math.ceil(all.length / per); return [...out, S("box", [per * 28 + 10, deep * 19 + 4, 10], [0, y - (deep - 1) * 9.5, -5], { h: 1 })];
  }
  // thumb screws lie on their side, cut flat below and above so they print strong and without supports
  function screws(n, y) {
    const out = [], per = 7, step = 27;
    for (let r = 0; r * per < n; r++) {
      const c = Math.min(per, n - r * per), Y = y - r * 18;
      for (let i = 0; i < c; i++) { const x = (i - (c - 1) / 2) * step; out.push(S("thread", [7.7, 7.7, 14.7], [x - 3.6, Y, 3.575], { pt: 1.25, r: [0, 90, 0] }), S("cyl", [16, 16, 7], [x + 7.2, Y, 3.575], { r: [0, 90, 0] })); }
      for (const z of [-5, 12.15]) out.push(S("box", [c * step + 6, 17.5, 10], [0, Y, z], { h: 1 }));
    }
    return out;
  }
  // spec: { parts: [ids], name, lid }, wide(text, high) = how wide the 3D text comes out. Gives [[name, shapes]] or null when it can't fit.
  function build(spec, wide) {
    const style = Object.hasOwn(STYLES, spec.style || "") ? STYLES[spec.style] : null, ids = Object.keys(PARTS).filter(k => spec.parts.includes(k) && (!style || style.put.some(q => q[0] === k))), p = style ? { ...style, r: [], h: 0 } : plan(ids); if (!p) return null;
    const { W, H, h } = p, r1 = v => Math.round(v * 100) / 100, sides = Object.keys(SIDE).flatMap((k, i) => !spec.parts.includes(k) ? [] : [S("box", style ? [20, 15, 15] : [14, SIDE[k], 9], [(i ? -1 : 1) * W / 2, style ? style.side[0] : 0, style ? style.side[1] : 24], { h: 1 })]),
      box = style ? shell(style, sides) : [S("round", [W, H, DEEP], [0, 0, DEEP / 2], { c: 10, e: 1, u: WALL, g: 4 })]; let y = h / 2;
    for (const row of p.r) {
      let x = -row.w / 2;
      for (const c of row.cols) { for (const [id, down] of c.l) { const q = PARTS[id]; box.push(...q.at(-(x + c.w / 2), y - (row.h - c.h) / 2 - down - q.h / 2)); } x += c.w + 3; }
      y -= row.h + 3;
    }
    if (style) for (const [id, x, y, t] of style.put) if (ids.includes(id)) box.push(...(id === "matrix" ? [S("round", [12, 12, 10], [x, y, 4], { c: 1, h: 1 })] : id === "keypad" ? [window_c(24, 10, x, y)] : t ? turned(PARTS[id].at(0, 0), x, y) : PARTS[id].at(x, y)));
    const X = W / 2 - 11, Y = H / 2 - 11, spots = four(X, Y, (a, b) => [[a, b]]); if (spec.lid) box.push(...(style ? style.lid.flatMap(([a, b], i) => lidPost(a, b, style.low[i])) : spots.flatMap(([a, b]) => post(a, b, DEEP))));
    if (!style) box.push(...sides);
    if (spec.name) { let high = 9, w = wide(spec.name, high); if (w > W - 48) { high *= (W - 48) / w; w = W - 48; } if (w > 0) box.push(S("text", [w, high, 2], [0, H / 2 - (style ? 23 : 11), -.2], { x: spec.name, h: 1, m: 1 })); }
    const out = [["Case", box]];
    if (spec.lid) out.push(["Lid", style ? lidPlate(style) : [S("round", [W, H, WALL], [0, 0, WALL / 2], { c: 10 }), ...spots.map(([a, b]) => S("cyl", [8.8, 8.8, 12], [a, b, 1.5], { h: 1 }))]]);
    const bars = ids.filter(k => BARS[k]).flatMap(k => Array(PARTS[k].bars).fill(k)), held = ids.reduce((s, k) => s + (PARTS[k].screws || 0), 0), n = held + (spec.lid ? 4 : 0);
    if (n) { const small = []; let at = 0; for (const k of bars) { const b = BARS[k]; small.push(...b.at(0, at - b.d / 2)); at -= b.d + 4; } small.push(...(style ? cadScrews(held, spec.lid ? 4 : 0, at - 9) : screws(n + 1, at - 9))); out.push(["Bars and screws", small]); }
    for (const [, l] of out) for (const a of l.flatMap(a => a.k ? [a, ...a.k] : a)) { a.s = a.s.map(r1); a.p = a.p.map(r1); }
    return out;
  }
  // plain words to parts, in English, Hindi and Gujarati
  const WORDS = {
    lcd: /\blcd\b|16\s*[x×]\s*2|two lines?|एलसीडी|એલસીડી/i, oled: /\boled\b|1\.3|small (screen|display)|ओलेड|छोटी स्क्रीन|ઓલેડ|નાની સ્ક્રીન/i, touch: /touch|3\.5|(big|bigger|large) (screen|display)|\btft\b|टच|बड़ी स्क्रीन|ટચ|મોટી સ્ક્રીન/i,
    keypad: /key\s?pad|\bkeys\b|number pad|कीपैड|કીપેડ/i, matrix: /matrix|led (light|grid|panel)|मैट्रिक्स|મેટ્રિક્સ/i, buzzer: /buzz|beep|speaker|sound|\balarm|बज़र|अलार्म|બઝર|એલાર્મ/i,
    esp: /esp\s?-?32|\busb\b|board|wi-?fi|arduino|बोर्ड|બોર્ડ/i, wires: /sensor|wires?\b|cable|सेंसर|तार|સેન્સર|વાયર/i
  };
  function read(text) {
    const no = [], t = String(text).slice(0, 400).replace(/\b(?:no|without|don'?t (?:want|need|add)|remove)\s+(?:an?\s+|any\s+|the\s+)?([^,.;]+?)(?=$|[,.;]|\b(?:and|but|with)\b)/gi, (_, x) => { no.push(x); return " "; });
    const parts = Object.keys(WORDS).filter(k => WORDS[k].test(t) && !no.some(x => WORDS[k].test(x))), q = t.match(/["“']([^"”']{1,16})["”']/) || t.match(/\b(?:named|called|name is)\s+([\w-]{1,16})/i);
    if (!parts.some(k => PARTS[k]) && /\b(screen|display)\b|स्क्रीन|સ્ક્રીન/i.test(t)) parts.unshift("lcd");
    const style = /\bv\s?2\b|for stores?\b|store style/i.test(t) ? "stores" : /\bv\s?1\b|for homes?\b|home style|like (a |the |your )?frost\s?guard/i.test(t) ? "homes" : "";
    if (style && !parts.length) parts.push(...[...STYLES[style].put.map(p => p[0]), ...Object.keys(SIDE)].filter(k => !no.some(x => WORDS[k].test(x))));
    return { style, parts, name: q ? q[1].trim() : "", lid: !no.some(x => /\blid\b|\bcover\b|ढक्कन|ઢાંકણ/i.test(x)) };
  }
  window.fgCase = { build, read, styleParts: s => STYLES[s] ? [...STYLES[s].put.map(p => p[0]), ...Object.keys(SIDE)] : null, PARTS: [...Object.keys(PARTS), ...Object.keys(SIDE)] };
})();
