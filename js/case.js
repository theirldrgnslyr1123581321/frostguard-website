// Case builder: turns a list of components into a printable case, lid, clamp bars and thumb screws, as shape lists for js/maker.js.
// Millimetres. The case prints front face down, so the front view is mirrored left to right. Openings, posts and threads follow the FrostGuard case.
(() => {
  const S = (t, s, p, more) => ({ t, s, p, r: [0, 0, 0], ...more }), WALL = 3, DEEP = 35, TOP = 17;
  const thread = (x, y, top, long) => S("thread", [8.3, 8.3, long], [x, y, top - long / 2 + .3], { pt: 1.25, h: 1 });
  const post = (x, y, top) => [S("cyl", [14, 14, top - WALL + .5], [x, y, (top + WALL - .5) / 2]), thread(x, y, top, Math.min(top - WALL, 15))];
  const peg = (x, y, seat, pin, wide) => [S("cyl", [4.8, 4.8, seat - WALL + .5], [x, y, (seat + WALL - .5) / 2]), S("cyl", [wide, wide, pin - WALL], [x, y, (pin + WALL) / 2])];
  const window_ = (w, h, x, y) => S("box", [w, h, 10], [x, y, 0], { h: 1 }), four = (a, b, f) => [[-a, -b], [a, -b], [-a, b], [a, b]].flatMap(([x, y]) => f(x, y));
  // w, h = room each one needs behind the front; at(x, y) = its shapes; bars = clamp bars that hold it; screws
  const PARTS = {
    touch: { w: 129, h: 62, screws: 4, bars: 2, at: (x, y) => [window_(79.4, 52.2, x, y), ...four(56.5, 22.6, (a, b) => post(x + a, y + b, TOP)), ...four(46, 24.75, (a, b) => peg(x + a, y + b, 7.4, 9.2, 2.4))] },
    lcd: { w: 88, h: 69, screws: 4, bars: 2, at: (x, y) => [window_(72.7, 25.7, x, y), ...four(36, 26.5, (a, b) => post(x + a, y + b, TOP)), ...four(37.5, 15.5, (a, b) => peg(x + a, y + b, 6.7, 8.5, 1.8))] },
    keypad: { w: 72, h: 96, at: (x, y) => [window_(24, 10, x, y - 41)] },
    oled: { w: 43, h: 65, screws: 2, bars: 1, at: (x, y) => [S("box", [41, 38, 3], [x, y, 3.5]), S("box", [37.4, 35, 10], [x, y, 8], { h: 1 }), window_(34, 23, x, y), ...post(x, y - 24.6, TOP), ...post(x, y + 24.6, TOP)] },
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
  // two fixed layouts with fully rounded sides, like the FrostGuard units. Seen from the front: [part, x, y, turned]; lid = where its screws go; side = height of the side openings.
  // The LED matrix is taped on the front, as on the real units, so it only gets a 12 mm hole for its wires
  const STYLES = {
    homes: { W: 150, H: 200, put: [["lcd", 0, 46], ["keypad", -23, -32], ["oled", 33, -23.5], ["matrix", 60, -62], ["buzzer", -49, -60]], side: 5.5, lid: [[-53, 78], [53, 78], [-53, -78], [53, -78]] },
    stores: { W: 188, H: 206, put: [["lcd", -35, 52.5], ["keypad", -35, -20.5], ["touch", 41, 26, 1], ["matrix", 75, -46], ["buzzer", 0, -80]], side: -27, lid: [[-35, 81], [41, 81], [-72, -81], [72, -81]] }
  };
  const turned = (l, x, y) => l.map(a => ({ ...a, s: [a.s[1], a.s[0], a.s[2]], p: [x - a.p[1], y + a.p[0], a.p[2]] }));
  // smooth outside, the same curve 3 mm further in, and an opening at the back
  const shell = (W, H) => ({ t: "group", x: "Case", s: [W, H, DEEP], p: [0, 0, DEEP / 2], r: [0, 0, 0], k: [S("round", [W, H, DEEP], [0, 0, DEEP / 2], { c: 22, g: 15 }), S("round", [W - 6, H - 6, DEEP - 6], [0, 0, DEEP / 2], { c: 19, g: 12, h: 1 }), S("round", [W - 34, H - 34, 20], [0, 0, DEEP], { c: 8, h: 1 })] });
  const plate = (l, x, y, holes, feet) => [S("box", [l, 14, 4], [x, y, 2]), ...holes.map(a => S("cyl", [8.8, 8.8, 12], [x + a, y, 2], { h: 1 })), ...feet];
  const BARS = {
    lcd: { l: 67, d: 14, at: (x, y) => plate(67, x, y, [-26.5, 26.5], [...[-15.5, 15.5].map(a => S("box", [5, 5, 9.2], [x + a, y - 1.5, 8.1])), S("box", [36, 6, 12], [x, y + 4.6, 2], { h: 1 })]) },
    touch: { l: 127, d: 14, at: (x, y) => plate(127, x, y, [-56.5, 56.5], [-40, 40].map(a => S("box", [5, 5, 8.5], [x + a, y, 7.75]))) },
    oled: { l: 63.2, d: 36, at: (x, y) => [...plate(63.2, x, y, [-24.6, 24.6], []), S("box", [31, 36, 4], [x, y, 2]), S("box", [24, 18, 12], [x - 2, y, 2], { h: 1 }), ...[-16.3, 16.3].map(b => S("box", [31, 3, 11.8], [x, y + b, 9.4]))] }
  };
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
    const { W, H, h } = p, r1 = v => Math.round(v * 100) / 100, box = [style ? shell(W, H) : S("round", [W, H, DEEP], [0, 0, DEEP / 2], { c: 10, e: 1, u: WALL, g: 4 })]; let y = h / 2;
    for (const row of p.r) {
      let x = -row.w / 2;
      for (const c of row.cols) { for (const [id, down] of c.l) { const q = PARTS[id]; box.push(...q.at(-(x + c.w / 2), y - (row.h - c.h) / 2 - down - q.h / 2)); } x += c.w + 3; }
      y -= row.h + 3;
    }
    if (style) for (const [id, x, y, t] of style.put) if (ids.includes(id)) box.push(...(id === "matrix" ? [window_(12, 12, -x, y)] : t ? turned(PARTS[id].at(0, 0), -x, y) : PARTS[id].at(-x, y)));
    const X = W / 2 - 11, Y = H / 2 - 11, spots = style ? style.lid.map(([x, y]) => [-x, y]) : four(X, Y, (a, b) => [[a, b]]); if (spec.lid) box.push(...spots.flatMap(([a, b]) => post(a, b, DEEP)));
    Object.keys(SIDE).forEach((k, i) => { if (spec.parts.includes(k)) box.push(S("box", style ? [14, 15, 15] : [14, SIDE[k], 9], [(i ? -1 : 1) * W / 2, style ? style.side : 0, style ? 18.5 : 24], { h: 1 })); });
    if (spec.name) { let high = 9, w = wide(spec.name, high); if (w > W - 48) { high *= (W - 48) / w; w = W - 48; } if (w > 0) box.push(S("text", [w, high, 2], [0, H / 2 - (style ? 23 : 11), -.2], { x: spec.name, h: 1, m: 1 })); }
    const out = [["Case", box]];
    if (spec.lid) out.push(["Lid", [style ? S("round", [W - 12, H - 12, WALL], [0, 0, WALL / 2], { c: 16, g: 1 }) : S("round", [W, H, WALL], [0, 0, WALL / 2], { c: 10 }), ...spots.map(([a, b]) => S("cyl", [8.8, 8.8, 12], [a, b, 1.5], { h: 1 }))]]);
    const bars = ids.filter(k => BARS[k]).flatMap(k => Array(PARTS[k].bars).fill(k)), n = ids.reduce((s, k) => s + (PARTS[k].screws || 0), 0) + (spec.lid ? 4 : 0);
    if (n) { const small = []; let at = 0; for (const k of bars) { const b = BARS[k]; small.push(...b.at(0, at - b.d / 2)); at -= b.d + 4; } small.push(...screws(n + 1, at - 9)); out.push(["Bars and screws", small]); }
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
