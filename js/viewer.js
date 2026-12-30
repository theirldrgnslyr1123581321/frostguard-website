// View-only 3D model: turn it, spread the parts out, or watch it being built. Nothing can be edited or measured.
document.querySelectorAll(".unit3d").forEach(canvas => {
  const box = canvas.parentElement, stage = box.parentElement;
  const gl = canvas.getContext("webgl", { antialias: true, alpha: true });
  if (!gl) { stage.classList.add("failed"); return; }

  // Part groups:   0 case, 1 LCD, 2 OLED, 3 clamps, 4 clamp screws, 5 keypad, 6 matrix, 7 lid, 8 lid screws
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
    uniform mat4 proj; uniform mat3 rot; uniform float dist; uniform float shift; uniform vec2 part[9];
    varying vec3 n; varying vec4 c; varying vec3 v;
    void main(){
      float k = floor(col.a * 255. + .5), g = floor(k / 2. + .01);
      vec2 s = part[int(g)];
      vec3 p = rot * (pos + vec3(0., 0., s.x + shift));
      n = rot * nor; c = vec4(col.rgb, k - 2. * g); v = vec3(p.xy, p.z - dist);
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
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { stage.classList.add("failed"); return; }
  gl.useProgram(prog);
  const U = k => gl.getUniformLocation(prog, k), uProj = U("proj"), uRot = U("rot"), uDist = U("dist"), uShift = U("shift"), uPart = U("part[0]");

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let count = 0, yaw = +canvas.dataset.yaw || 0, pitch = 0.16, visible = false, held = false, spin = !calm.matches, last = 0, frame = 0;
  let mode = "whole", step = 0, turnTo = null;
  const at = AWAY.map(() => 0), goal = AWAY.map(() => 0), show = AWAY.map(() => 1);   // at: 0 is in place, 1 is spread out
  const cam = { zoom: 1, shift: 0 }, camGoal = { zoom: 1, shift: 0 };

  function draw() {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const f = 3.2, a = w / h, near = 1, far = 24, dist = Math.max(3.9, 3.1 / a) * cam.zoom;
    gl.uniformMatrix4fv(uProj, false, [f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
    gl.uniformMatrix3fv(uRot, false, [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);
    gl.uniform1f(uDist, dist); gl.uniform1f(uShift, cam.shift);
    gl.uniform2fv(uPart, AWAY.flatMap((z, i) => [z * at[i], show[i]]));
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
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
    const turning = spin && !held && mode !== "build";
    if (turning) yaw += dt * 0.00035;
    draw();
    if (moving || turning) frame = requestAnimationFrame(tick);
  }
  const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  const face = y => { turnTo = y + Math.round((yaw - y) / (2 * Math.PI)) * 2 * Math.PI; };

  // ---------- Expand and Build mode ----------
  const q = s => stage.querySelector(s), bExpand = q("[data-expand]"), bBuild = q("[data-build]"), panel = q(".steps");
  let timer = 0, done = false;
  function setMode(m) {
    clearTimeout(timer);
    mode = mode === m && !done ? "whole" : m; done = false;
    const spread = mode === "spread", build = mode === "build";
    bExpand.setAttribute("aria-pressed", spread); bExpand.textContent = spread ? "Close it up" : "Expand";
    bBuild.setAttribute("aria-pressed", build); bBuild.textContent = build ? "Stop" : "Build mode";
    panel.hidden = !build;
    camGoal.zoom = spread ? 1.55 : build ? 1.25 : 1; camGoal.shift = spread ? .72 : 0;
    if (build) { playStep(0); return; }
    show.fill(1); goal.fill(spread ? 1 : 0);
    if (spread) { spin = false; face(-1); }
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
  if (bExpand) { bExpand.onclick = () => setMode("spread"); bBuild.onclick = () => setMode("build"); }

  // ---------- turning by hand ----------
  let px = 0, py = 0;
  canvas.addEventListener("pointerdown", e => { held = true; spin = false; turnTo = null; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", e => {
    if (!held) return;
    yaw += (e.clientX - px) * 0.01; pitch = Math.max(-1.2, Math.min(1.2, pitch + (e.clientY - py) * 0.008));
    px = e.clientX; py = e.clientY; wake();
  });
  ["pointerup", "pointercancel"].forEach(k => canvas.addEventListener(k, () => held = false));
  canvas.addEventListener("keydown", e => {
    const d = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key];
    if (!d) return;
    e.preventDefault(); spin = false; turnTo = null; yaw += d[0]; pitch = Math.max(-1.2, Math.min(1.2, pitch + d[1])); wake();
  });
  new ResizeObserver(wake).observe(canvas);
  new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; if (visible) wake(); }).observe(canvas);

  (window.unitFile = window.unitFile || fetch("img/unit.bin?v=2").then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })).then(b => {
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
