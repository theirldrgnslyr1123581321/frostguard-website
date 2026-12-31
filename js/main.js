(() => {
  // ---------- SHOP: where each order goes ----------
  // Orders are typed on this site and sent to these Google Forms, which fill the two orders sheets.
  // The numbers are the forms' own question IDs. If a question is deleted, added or made required in Google Forms, update this too.
  // price = rupees for one unit, care = rupees a month for each unit on the FrostGuard Care plan.
  const ORDER = {
    home: { title: "FrostGuard for Homes", price: 5200, care: 199, form: "1FAIpQLSc4DYhaByHdVAAYeIc-lwBWHVQ6PGzcCxyqwFFHfEpviHDQEw",
      ask: { name: 1528704812, phone: 947756620, email: 584465497, units: 1088549450, colour: 1151115766, address: 78435670, city: 113905201, pin: 245254385, notes: 719251053 } },
    store: { title: "FrostGuard for Stores", price: 6000, care: 299, form: "1FAIpQLSeyg7G0wSvELljS26WhmufJnVchdjSrirzYv_46vxW7Zip_8w",
      ask: { store: 1811738998, name: 1436074635, phone: 163328720, email: 1023300582, units: 1305012520, colour: 1952482797, address: 1181073900, city: 890073766, pin: 894202870, notes: 649095662 } }
  };

  const $ = id => document.getElementById(id);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let ticket = ""; const box = $("order");
  if (box) {
    const form = box.querySelector("form"), field = form.elements, send = $("orderSend"), say = $("orderSay");
    let kind = "home", only = false, busy = false;                  // only = the Care plan without a new unit
    const total = () => {
      const n = field.units.valueAsNumber, units = n >= 1 && n <= 50 ? Math.floor(n) : 1, rupees = x => "₹" + x.toLocaleString("en-IN");
      $("orderTotal").textContent = rupees(ORDER[kind].price * units);
      $("careTotal").textContent = rupees(ORDER[kind].care * units); $("careLine").hidden = !field.care.checked;
    };
    document.querySelectorAll("[data-order]").forEach(b => b.onclick = () => {
      const store = b.dataset.order === "store";
      kind = b.dataset.order; only = "only" in b.dataset;
      $("orderTitle").textContent = T(only ? `FrostGuard Care for ${store ? "Stores" : "Homes"}` : ORDER[kind].title);
      box.querySelectorAll("[data-store],[data-unit]").forEach(e => e.hidden = (!store && "store" in e.dataset) || (only && "unit" in e.dataset));
      field.store.disabled = !store;
      $("askName").textContent = T(store ? "Contact person" : "Full name"); $("askAddress").textContent = T(store ? "Store address" : only ? "Home address" : "Delivery address");
      field.care.checked = only || "care" in b.dataset; $("careAsk").textContent = T(`Add FrostGuard Care, ₹${ORDER[kind].care} a month for each unit`);
      const stage = b.closest(".stage") || document.querySelector(`.stage [data-order=${kind}]`).closest(".stage");
      field.colour.value = stage.querySelector("[data-tint][aria-pressed=true]").dataset.name;   // the colour they picked on the model
      form.hidden = false; $("orderDone").hidden = true; say.textContent = ""; total(); box.showModal();
      ticket = "FG-" + [...crypto.getRandomValues(new Uint8Array(5))].map(x => "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"[x % 32]).join("");   // kept when a failed order is sent again
    });
    box.querySelectorAll("[data-close]").forEach(b => b.onclick = () => box.close());
    field.units.oninput = field.care.onchange = total;
    form.onsubmit = async e => {
      e.preventDefault(); if (busy) return;
      // spaces alone don't count as an answer
      for (const f of form.querySelectorAll("input:not([type=number]),textarea")) { f.value = f.value.trim(); if (!f.checkValidity()) { f.reportValidity(); return; } }
      const { ask, form: id } = ORDER[kind], body = new URLSearchParams();
      for (const k in ask) if (field[k].value) body.append("entry." + ask[k], field[k].value);
      // the Google Forms have no question for the order number or the plan, so they go at the start of the notes
      body.set("entry." + ask.notes, `[Order ${ticket}] ${field.notes.value}`.trim());
      if (field.care.checked) body.set("entry." + ask.notes, `[Order ${ticket}] [${only ? "CARE PLAN ONLY, NO NEW UNIT (ignore the colour)" : "FrostGuard Care: YES"}, ₹${ORDER[kind].care}/month per unit] ${field.notes.value}`.trim());
      busy = send.disabled = true; send.textContent = T("Sending..."); say.textContent = "";
      // The order goes to the team's sheet, which answers when it's saved, and to the Google Form as a backup.
      // Google doesn't let a website read a form's reply, so that one can only tell that the order left.
      const v = k => field[k].value, sheet = fgOrders.ask({ do: "order", number: ticket, kind, only, care: field.care.checked, units: field.units.valueAsNumber, colour: v("colour"), store: v("store"), name: v("name"), phone: v("phone"), email: v("email"), address: v("address"), city: v("city"), pin: v("pin"), notes: v("notes") }).then(r => r.ok === true).catch(() => false);
      const backup = fetch(`https://docs.google.com/forms/d/e/${id}/formResponse`, { method: "POST", mode: "no-cors", body, signal: AbortSignal.timeout && AbortSignal.timeout(20000) }).then(() => true).catch(() => false);
      const saved = await sheet, left = await backup;
      if (saved || left) {
        $("orderSaved").hidden = !saved; $("orderTrack").href = "track.html#" + ticket;
        form.reset(); form.hidden = true; $("orderNo").textContent = ticket; $("orderDone").hidden = false; $("orderDone").focus();
      } else say.textContent = T("Your order wasn't confirmed as sent. Check your internet and try again, or call 77108 07348.");
      busy = send.disabled = false; send.textContent = T("Send order");
    };
  }

  // ---------- the two apps ----------
  // Each app opens with the visitor's own Device ID, so it connects straight to their unit.
  const APPS = { home: ["FrostGuard Home", "index.html"], store: ["FrostGuard Store", "store.html"] };
  const appBox = $("openApp");
  if (appBox) {
    const form = appBox.querySelector("form"), id = form.elements.id;
    const openApp = k => {
      const [name, page] = APPS[k]; if (appBox.open) appBox.close();
      $("appTitle").textContent = name; form.action = "https://theirldrgnslyr1123581321.github.io/fridge-os/" + page; appBox.showModal();
    };
    document.querySelectorAll("button[data-app]").forEach(b => b.onclick = () => openApp(b.dataset.app));
    // the QR codes lead to #app-home and #app-store
    const scanned = () => { const m = location.hash.match(/^#app-(home|store)$/); if (m) { $("apps").scrollIntoView({ behavior: "instant" }); openApp(m[1]); } };
    scanned(); addEventListener("hashchange", scanned);
    id.oninput = () => id.setCustomValidity(id.value.trim().length < 3 ? T("Enter the Device ID from your FrostGuard") : "");
    form.onsubmit = () => { id.value = id.value.trim(); setTimeout(() => appBox.close()); };
    appBox.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => appBox.close()));
  }

  const copy = $("copyNumber");
  if (copy) copy.onclick = async () => {
    try { await navigator.clipboard.writeText("7710807348"); copy.textContent = T("Copied"); } catch { copy.textContent = "77108 07348"; }
    setTimeout(() => copy.textContent = T("Copy number"), 2000);
  };

  // ---------- menu, progress line, current section ----------
  const nav = $("nav"), menu = $("menuBtn");
  const setMenu = open => { nav.classList.toggle("open", open); menu.setAttribute("aria-expanded", open); };
  menu.onclick = () => setMenu(!nav.classList.contains("open"));
  nav.querySelectorAll(".links a").forEach(a => a.addEventListener("click", () => setMenu(false)));
  // the menu groups: one open at a time, closed by a tap elsewhere, Escape or choosing a page
  const groups = [...nav.querySelectorAll(".links details")], shut = but => groups.forEach(g => { if (g !== but) g.open = false; });
  groups.forEach(g => { g.addEventListener("toggle", () => { if (g.open) shut(g); }); g.addEventListener("click", e => { if (e.target.closest("a")) shut(); }); });
  addEventListener("click", e => { if (!e.target.closest(".links")) shut(); });
  addEventListener("keydown", e => { if (e.key !== "Escape") return; const g = groups.find(x => x.open); if (g) { shut(); g.querySelector("summary").focus(); } else setMenu(false); });
  const links = [...nav.querySelectorAll('.links a[href^="#"]')], secs = links.map(a => document.querySelector(a.getAttribute("href")));
  function onScroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    $("progress").style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    nav.classList.toggle("stuck", scrollY > 20);
    let cur = -1, low = -Infinity;                                   // the furthest section down that has been reached
    secs.forEach((s, i) => { const y = s.getBoundingClientRect().top; if (y < innerHeight * .45 && y > low) { cur = i; low = y; } });
    links.forEach((a, i) => a.classList.toggle("on", i === cur));
    groups.forEach(g => g.classList.toggle("on", !!g.querySelector("a.on")));
  }
  addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll); onScroll();

  // ---------- title: the light follows the pointer, and drifts by itself until then ----------
  const hero = $("top"), word = $("word");
  let steered = false;
  const aim = (x, y) => { word.style.setProperty("--x", x + "%"); word.style.setProperty("--y", y + "%"); };
  hero.addEventListener("pointermove", e => { const r = word.getBoundingClientRect(); steered = true; aim((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); });
  hero.addEventListener("pointerleave", () => steered = false);
  if (calm) aim(50, 50);
  else (function drift(t) {
    if (!steered && scrollY < innerHeight) aim(50 + 38 * Math.sin(t / 2600), 50 + 30 * Math.sin(t / 1700));
    requestAnimationFrame(drift);
  })(0);

  // ---------- sections slide in ----------
  document.querySelectorAll(".feats>.card,.problem>.card,.parts>.card").forEach(c => c.addEventListener("pointermove", e => { const b = c.getBoundingClientRect(); c.style.setProperty("--mx", e.clientX - b.x + "px"); c.style.setProperty("--my", e.clientY - b.y + "px"); }));   // the glow follows the mouse
  if (!calm && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll("main section > .wrap").forEach(s => { s.classList.add("rv"); io.observe(s); });
  }

  // ---------- alarm demo: same pictures and rules as the real unit ----------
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
  const matrix = $("matrix");
  matrix.innerHTML = "<i></i>".repeat(64);
  const dots = [...matrix.children];
  const paint = pic => dots.forEach((d, i) => d.classList.toggle("on", !!(pic[i >> 3] >> (7 - i % 8) & 1)));

  const doors = { FR: { name: "Fridge", limit: 45 }, FZ: { name: "Freezer", limit: 30 } };
  let open = null, secs2 = 0, level = 0, lastT = 0, timer = 0;
  const fmt = s => s < 60 ? `${Math.floor(s)}s` : `${Math.floor(s / 60)}m ${String(Math.floor(s % 60)).padStart(2, "0")}s`;
  function push(text, lv) {
    const li = document.createElement("li");
    li.className = "l" + lv; li.innerHTML = `<small>FrostGuard</small><b></b>`; li.querySelector("b").textContent = T(text);
    $("alerts").prepend(li);
    while ($("alerts").children.length > 3) $("alerts").lastChild.remove();
  }
  function say(title, sub) { title = T(title); sub = T(sub); if ($("dTitle").textContent !== title) $("dTitle").textContent = title; if ($("dSub").textContent !== sub) $("dSub").textContent = sub; }
  function step() {
    const now = performance.now(), dt = Math.min(.5, (now - lastT) / 1000); lastT = now;
    const d = doors[open];
    // The demo runs 9 times faster than real life, and faster still on the way to 5 minutes
    secs2 = Math.min(300, secs2 + dt * (secs2 >= d.limit * 2 ? 45 : 9));
    const lv = secs2 >= 300 ? 3 : secs2 >= d.limit * 2 ? 2 : secs2 >= d.limit ? 1 : 0;
    while (level < lv) { level++; push(level === 1 ? `${d.name} door is open!` : level === 2 ? `${d.name} door is STILL open!` : `${d.name} door LEFT OPEN`, level); }
    $("dTime").textContent = fmt(secs2);
    $("demo").dataset.level = level;
    if (level) {
      const s = calm ? 0 : Math.floor(now / [0, 300, 200, 120][level]) % 4;
      paint(s === 0 ? MX.alert : s === 2 ? MX[open] : MX.blank);
      say(level === 3 ? "Left open" : level === 2 ? "Still open" : "Alarm", `Close the ${d.name.toLowerCase()} door to stop it.`);
    } else {
      paint(secs2 % 6 < 1.6 ? MX[open] : countdown(d.limit - secs2, d.limit));
      say(`${d.name} open`, "Counting down to the alarm.");
    }
    if (level === 3 && calm) { clearInterval(timer); timer = 0; }
  }
  function toggle(tag) {
    clearInterval(timer); timer = 0;
    open = open === tag ? null : tag; secs2 = 0; level = 0;
    document.querySelectorAll("[data-door]").forEach(b => {
      const on = b.dataset.door === open;
      b.setAttribute("aria-pressed", on);
      if (b.classList.contains("pill")) b.textContent = T(`${on ? "Close" : "Open"} the ${doors[b.dataset.door].name.toLowerCase()}`);
    });
    $("dTime").textContent = "0s"; $("demo").dataset.level = 0; $("demo").dataset.open = open || "";
    if (open) { $("alerts").replaceChildren(); lastT = performance.now(); step(); timer = setInterval(step, 60); }
    else { paint(MX.tick); say("All good", "Both doors are closed."); }
  }
  document.querySelectorAll("[data-door]").forEach(b => b.onclick = () => toggle(b.dataset.door));
  paint(MX.tick);
})();
