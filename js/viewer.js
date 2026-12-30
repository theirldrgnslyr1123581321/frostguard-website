// View-only 3D model: turn it, spread the parts out, watch it being built, try it, or preview a colour.
// It only changes what the visitor sees. The panel itself (screens, keys, doors) is in js/panel.js.
(() => {
const files = {};
document.querySelectorAll(".unit3d").forEach(canvas => {
  const box = canvas.parentElement, stage = box.parentElement;
  const gl = canvas.getContext("webgl", { antialias: true, alpha: true });
  if (!gl) { stage.classList.add("failed"); return; }

  // Where the screens and keys sit on each model: left, bottom, right, top, height, part group
  const TOUCH = canvas.dataset.model === "2";
  const PLACES = TOUCH
    ? { lcd: [-.7041, .3942, -.0096, .6302, .1635, 1], small: [.1261, -.0917, .6039, .625, .1302, 2], keys: [-.6494, -.439, -.0643, .1464, .1754, 5], matrix: [.1217, -.5411, .4234, -.2393, .2785, 6] }
    : { lcd: [-.3562, .3388, .3558, .5809, .1672, 1], small: [.16, -.37, .4998, -.1398, .1353, 2], keys: [-.5303, -.3949, .0699, .205, .1791, 5], matrix: [-.0047, -.8346, .305, -.5252, .2852, 6] };

  // Part groups:   0 case, 1 LCD, 2 OLED or touch screen, 3 clamps, 4 clamp screws, 5 keypad, 6 matrix, 7 lid, 8 lid screws
  const AWAY = [0, -.5, -.5, -.85, -1.2, .4, .75, -1.75, -2.2];
  const BACK = Math.PI + .6, FRONT = -.6;
  const STEPS = [
    { add: [0], yaw: FRONT, title: "Print the case", text: "The case, lid, clamps and screws are all 3D printed." },
    { add: [1, 2], yaw: BACK, title: "Fit the screens", text: "Both screens go in from the back and line up with their windows." },
    { add: [3], yaw: BACK, title: "Add the clamps", text: "Printed bars sit behind the screens to hold them flat." },
    { add: [4], yaw: BACK, title: "Turn in the screws", text: "The clamp screws have wide heads, so you can turn them by hand." },
    { add: [5], yaw: FRONT, title: "Stick on the keypad", text: "It has a sticky back. Its cable goes in through the slot below." },
    { add: [6], yaw: FRONT, title: "Mount the LED matrix", text: "Thick double-sided tape holds it on the front, next to its wire hole." },
    { add: [], yaw: BACK, title: "Connect the wires", text: "The ESP32, buzzer and door sensors connect at this point. They aren't drawn in this model." },
    { add: [7, 8], yaw: BACK, title: "Close the lid", text: "Four printed screws hold it on. A coin turns them." }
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
  const panel = window.fgPanel(TOUCH, (name, picture) => {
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
    bExpand.setAttribute("aria-pressed", spread); bExpand.textContent = spread ? "Close it up" : "Expand";
    bBuild.setAttribute("aria-pressed", build); bBuild.textContent = build ? "Stop" : "Build mode";
    stepBox.hidden = !build;
    if (bTry) {
      const trying = mode === "try";
      bTry.setAttribute("aria-pressed", trying); bTry.textContent = trying ? "Stop trying" : "Try it"; tryBox.hidden = !trying;
      q(".hint").textContent = trying ? "Press the keys" + (TOUCH ? " and the touch screen" : "") : "Drag to turn it";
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
    q(".count").textContent = `Step ${i + 1} of ${STEPS.length}`;
    q(".steps h3").textContent = s.title; q(".steps .what").textContent = s.text;
    q(".bar").style.transform = `scaleX(${(i + 1) / STEPS.length})`;
    wake();
    timer = setTimeout(next, calm.matches ? 2500 : STEP_MS);
  }
  function next() {
    if (!visible) { timer = setTimeout(next, 500); return; }        // waits while it is scrolled out of view
    if (step < STEPS.length - 1) { playStep(step + 1); return; }
    done = true; face(FRONT); camGoal.zoom = 1.18; wake();
    q(".count").textContent = "Finished"; q(".steps h3").textContent = "FrostGuard is built"; q(".steps .what").textContent = "Drag to look around it.";
    bBuild.textContent = "Play again"; bBuild.setAttribute("aria-pressed", false);
  }
  // ---------- Try it ----------
  let inside = false;
  function paintTry() {
    const s = panel.state;
    q("[data-do=fr]").textContent = s.open[0] ? "Close fridge" : "Open fridge"; q("[data-do=fr]").setAttribute("aria-pressed", !!s.open[0]);
    q("[data-do=fz]").textContent = s.open[1] ? "Close freezer" : "Open freezer"; q("[data-do=fz]").setAttribute("aria-pressed", !!s.open[1]);
    q("[data-do=sound]").textContent = s.sound ? "Sound: on" : "Sound: off"; q("[data-do=sound]").setAttribute("aria-pressed", s.sound);
    q("[data-do=inside]").textContent = inside ? "Close the lid" : "Look inside"; q("[data-do=inside]").setAttribute("aria-pressed", inside);
    if (q(".try .say").textContent !== s.say) q(".try .say").textContent = s.say;
  }
  function look() {
    inside = !inside; goal[7] = goal[8] = inside ? 1 : 0; face(inside ? BACK : -.12); camGoal.zoom = inside ? 1.45 : .97; camGoal.shift = inside ? .5 : 0;
    paintTry(); wake();
  }
  if (bExpand) { bExpand.onclick = () => setMode("spread"); bBuild.onclick = () => setMode("build"); }
  if (bTry) {
    bTry.onclick = () => setMode("try");
    panel.onchange = paintTry; panel.seen = () => visible;
    tryBox.addEventListener("click", e => {
      const what = e.target.dataset.do; if (!what) return;
      if (what === "inside") look(); else { if (inside && what !== "sound") look(); panel.act(what); }
    });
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

  (files[TOUCH] = files[TOUCH] || fetch(TOUCH ? "img/unit2.bin?v=1" : "img/unit.bin?v=3").then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })).then(b => {
    const [n, m] = new Uint32Array(b, 0, 2); let o = 8;
    const put = (target, view) => { gl.bindBuffer(target, gl.createBuffer()); gl.bufferData(target, view, gl.STATIC_DRAW); };
    const attr = (name, size, type) => { const l = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, type, true, 0, 0); };
    put(gl.ARRAY_BUFFER, new Int16Array(b, o, n * 3)); attr("pos", 3, gl.SHORT); o += n * 6;
    put(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(b, o, m)); o += m * 2;
    put(gl.ARRAY_BUFFER, new Int8Array(b, o, n * 3)); attr("nor", 3, gl.BYTE); o += n * 3;
    put(gl.ARRAY_BUFFER, new Uint8Array(b, o, n * 4)); attr("col", 4, gl.UNSIGNED_BYTE);
    gl.enable(gl.DEPTH_TEST); count = m; wake();
  }).catch(() => stage.classList.add("failed"));
});
})();
