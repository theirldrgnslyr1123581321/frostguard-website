(() => {
  const { ITEMS, can, link, TINTS, MAKER_COLOURS } = fgReady, PHONE = "917710807348", $ = id => document.getElementById(id), make = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  // what the visitor has picked: { id, text, pick, colour, n } or { file, colour, n } or { idea, colour, n }
  const isIdea = x => typeof x.idea === "string" && x.idea.length > 0 && x.idea.length <= 500;
  let list = []; try { list = (JSON.parse(localStorage.getItem("fgsite.prints")) || []).filter(x => x && (Object.hasOwn(ITEMS, x.id) || isIdea(x))).slice(0, 10); } catch {}
  const whole = (v, a, b) => Math.min(b, Math.max(a, Math.floor(+v) || a)), valid = x => { if (isIdea(x)) return TINTS[x.colour]; const i = ITEMS[x.id]; return (!i.ask || (typeof x.text === "string" && x.text && x.text.length <= i.ask.max && can(x.text))) && (!i.pick || i.pick.of[x.pick]) && TINTS[x.colour]; };
  list = list.filter(valid).map(x => ({ ...x, n: whole(x.n, 1, 50) }));
  const store = () => { try { localStorage.setItem("fgsite.prints", JSON.stringify(list.filter(x => !x.file))); } catch {} };
  const details = (x, t) => [x.text ? `"${x.text}"` : "", x.pick !== undefined ? t(ITEMS[x.id].pick.of[x.pick]) : "", t(MAKER_COLOURS[x.colour])].filter(Boolean).join(", ");

  function dots(name, set) {
    const d = make("div", "dots"); d.setAttribute("role", "group"); d.setAttribute("aria-label", `${name}, ${T("Print colour")}`);
    TINTS.forEach((c, i) => { const b = make("button"); b.type = "button"; b.style.setProperty("--c", c); b.title = T(MAKER_COLOURS[i]); b.setAttribute("aria-label", b.title); b.setAttribute("aria-pressed", i === 0); b.onclick = () => { d.querySelectorAll("button").forEach((q, j) => q.setAttribute("aria-pressed", j === i)); set(i); }; d.append(b); });
    return d;
  }
  // the picture is grey, and the colour shows through it
  function picture(id, colour) {
    const d = make("div", "shot"), img = new Image(); d.style.setProperty("--pic", `url("../img/print-${id}.webp?v=2")`); d.style.setProperty("--c", TINTS[colour]); img.src = `img/print-${id}.webp?v=2`; img.alt = ""; img.width = 480; img.height = 360; img.loading = "lazy"; d.append(img); return d;
  }
  // minus, number, plus
  function stepper(n, set, name) {
    const d = make("div", "qty"), less = make("button", "", "−"), q = make("input"), more = make("button", "", "+"), to = v => { n = whole(v, 1, 50); q.value = n; less.disabled = n < 2; more.disabled = n > 49; set(n); };
    d.setAttribute("role", "group"); d.setAttribute("aria-label", `${T("How many")}, ${name}`); less.type = more.type = "button"; less.setAttribute("aria-label", T("One less")); more.setAttribute("aria-label", T("One more")); q.setAttribute("aria-label", T("How many"));
    q.type = "text"; q.inputMode = "numeric"; q.maxLength = 2; q.value = n; q.onchange = () => to(q.value); q.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); to(q.value); } }; less.onclick = () => to(n - 1); more.onclick = () => to(n + 1); less.disabled = n < 2; more.disabled = n > 49; d.append(less, q, more); return d;
  }
  function card(id) {
    const it = ITEMS[id], now = { id, colour: 0, n: 1 }, f = make("form", "card ready"), shot = picture(id, 0), name = T(it.name);
    f.noValidate = true;
    f.append(shot, make("h3", "", name), make("p", "", T(it.say))); if (it.set) f.append(make("p", "note", T(it.set)));
    const say = make("p", "err"); say.setAttribute("role", "alert"); let box;
    if (it.ask) { const l = make("label", "", T(it.ask.label)); box = make("input"); box.maxLength = it.ask.max; box.placeholder = it.ask.start; box.autocomplete = "off"; box.oninput = () => { say.textContent = ""; }; l.append(box); f.append(l); }
    if (it.pick) { now.pick = it.pick.start; const l = make("label", "", T(it.pick.label)), s = make("select"); it.pick.of.forEach((x, i) => s.append(new Option(T(x), i, i === it.pick.start, i === it.pick.start))); s.onchange = () => { now.pick = +s.value; }; l.append(s); f.append(l); }
    f.append(dots(name, i => { now.colour = i; shot.style.setProperty("--c", TINTS[i]); }));
    const ready = must => {
      if (!it.ask) return true; now.text = box.value.trim().replace(/\s+/g, " ");
      if (!now.text && !must) { now.text = it.ask.start; return true; }
      say.textContent = !now.text ? T("Type your words first.") : !can(now.text) ? T("3D text works with English letters and numbers.") : ""; if (say.textContent) box.focus(); return !say.textContent;
    };
    const row = make("div", "btnrow"), addIt = make("button", "pill full", T("Add to cart")), buy = make("button", "pill", T("Buy now")), see = make("button", "link", T("See it in 3D")); see.type = buy.type = "button";
    see.onclick = async () => { if (!ready(false)) return; const tab = window.open("", "_blank"), u = await link(id, now, now.colour); if (tab) { tab.opener = null; tab.location = u; } else location.href = u; };
    f.onsubmit = e => { e.preventDefault(); if (ready(true) && add({ ...now }, say)) { addIt.textContent = T("Added"); setTimeout(() => { addIt.textContent = T("Add to cart"); }, 1400); } };
    buy.onclick = () => { if (ready(true) && add({ ...now }, say)) open("address"); };
    f.append(stepper(1, v => { now.n = v; }, name));
    row.append(addIt, buy); f.append(say, row, see); return f;
  }
  function add(x, say) {
    const same = !x.file && list.find(y => !y.file && y.idea === x.idea && y.id === x.id && y.text === x.text && y.pick === x.pick && y.colour === x.colour);
    if (same) same.n = Math.min(50, same.n + x.n); else if (list.length >= 10) { say.textContent = T("Your cart can hold 10 different prints. Order these first."); return false; } else list.push(x);
    show(); return true;
  }
  const count = () => list.reduce((a, x) => a + x.n, 0), items = n => n === 1 ? T("1 item in your cart") : T(`${n} items in your cart`);
  const title = x => x.file ? x.file.name : x.idea ? T("Your idea") : T(ITEMS[x.id].name), about = x => x.file ? T(MAKER_COLOURS[x.colour]) : x.idea ? `${x.idea} (${T(MAKER_COLOURS[x.colour])})` : details(x, T);
  const thumb = x => { if (x.id) return picture(x.id, x.colour); const d = make("div", "shot plain"); d.style.setProperty("--c", TINTS[x.colour]); return d; };
  function show() {
    store(); const n = count(); $("cartBtn").textContent = T(`Cart (${n})`); $("bar").hidden = !n; $("barSay").textContent = $("cartSum").textContent = items(n); $("toAddress").disabled = !n; $("empty").hidden = !!n;
    $("lines").replaceChildren(...list.map(x => {
      const l = make("li"), t = make("div", "what"), row = make("div", "acts"), del = make("button", "link", T("Delete")); t.append(make("b", "", title(x)), make("small", "", about(x)));
      del.type = "button"; del.setAttribute("aria-label", `${T("Delete")} ${title(x)}`); del.onclick = () => { list = list.filter(y => y !== x); show(); $("cartHead").focus(); };
      row.append(stepper(x.n, v => { x.n = v; store(); const c = count(); $("cartBtn").textContent = T(`Cart (${c})`); $("barSay").textContent = $("cartSum").textContent = items(c); }, title(x)), del); t.append(row); l.append(thumb(x), t); return l;
    }));
  }
  $("own").replaceChildren(...Object.keys(ITEMS).filter(k => ITEMS[k].own).map(card)); $("fun").replaceChildren(...Object.keys(ITEMS).filter(k => !ITEMS[k].own).map(card));

  // ---------- the visitor's own file: never uploaded, they attach it to the message ----------
  let tint = 0; $("fileTint").append(dots(T("Your file"), i => { tint = i; }));
  $("fileForm").onsubmit = e => {
    e.preventDefault(); const f = $("printFile").files[0], say = $("fileSay"); say.textContent = "";
    if (!f) say.textContent = T("Choose your file first."); else if (!/\.(stl|3mf|obj|glb|step|stp)$/i.test(f.name)) say.textContent = T("Use an STL, 3MF, OBJ, GLB or STEP file."); else if (!f.size) say.textContent = T("This file is empty."); else if (add({ file: f, colour: tint, n: 1 }, say)) { $("fileForm").reset(); open("cart"); }
  };

  // ---------- the visitor's idea: we design it and reply ----------
  $("ideaText").placeholder = T($("ideaText").placeholder); let shade = 0; $("ideaTint").append(dots(T("Your idea"), i => { shade = i; })); $("ideaText").oninput = () => { $("ideaSay").textContent = ""; };
  $("ideaForm").onsubmit = e => {
    e.preventDefault(); const say = $("ideaSay"), idea = $("ideaText").value.trim().slice(0, 500); say.textContent = "";
    if (idea.length < 10) { say.textContent = T("Tell us a little more, so we know what to design."); $("ideaText").focus(); } else if (add({ idea, colour: shade, n: 1 }, say)) { $("ideaText").value = ""; open("cart"); }
  };

  // ---------- checkout: cart, address, review, then the order opens as a message to us ----------
  const box = $("askBox"), form = $("addrForm"), field = form.elements, STEPS = ["cart", "address", "review", "done"], v = k => field[k].value.trim(); let ticket = "";
  function go(step) {
    const at = STEPS.indexOf(step); STEPS.forEach(s => { $("step-" + s).hidden = s !== step; }); $("steps").hidden = step === "done";
    $("steps").querySelectorAll("button").forEach((b, i) => { b.disabled = i >= at; b.parentElement.className = i < at ? "past" : i === at ? "now" : ""; if (i === at) b.parentElement.setAttribute("aria-current", "step"); else b.parentElement.removeAttribute("aria-current"); });
    if (step === "review") review(); box.scrollTop = 0; $("step-" + step).querySelector("h3").focus();
  }
  function open(step) { show(); if (!ticket) ticket = "FG-" + [...crypto.getRandomValues(new Uint8Array(5))].map(x => "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"[x % 32]).join(""); if (!box.open) box.showModal(); go(step); }
  function review() {
    $("askSay").textContent = ""; $("toName").textContent = v("name"); $("toPlace").textContent = `${v("address")}, ${v("city")} ${v("pin")}`; $("toPhone").textContent = v("phone");
    $("sumLines").replaceChildren(...list.map(x => { const l = make("li"), t = make("div", "what"); t.append(make("b", "", title(x)), make("small", "", about(x))); l.append(thumb(x), t, make("span", "times", `× ${x.n}`)); return l; })); $("sumCount").textContent = count();
    const files = list.filter(x => x.file).map(x => x.file); $("attach").hidden = !files.length; $("attachName").textContent = files.map(f => f.name).join(", ");
    let ok = false; try { ok = files.length > 0 && !!navigator.canShare && navigator.canShare({ files }); } catch {} $("shareWay").hidden = !ok; if (!ok && way() === "share") box.querySelector("[name=way][value=wa]").checked = true;
  }
  const way = () => box.querySelector("[name=way]:checked").value;
  $("cartBtn").onclick = $("barGo").onclick = () => open("cart"); box.querySelectorAll("[data-close]").forEach(b => { b.onclick = () => box.close(); }); box.querySelectorAll("[data-step]").forEach(b => { b.onclick = () => go(b.dataset.step); });
  form.onsubmit = e => { e.preventDefault(); ["name", "phone", "address", "city", "pin"].forEach(k => { field[k].value = v(k); }); if (list.length && form.reportValidity()) go("review"); };
  // the message is in English so the team can read every order
  async function message() {
    const en = x => x, l = ["Hi FrostGuard, I'd like to order these prints. Please confirm the price.", `Order ${ticket}`, ""];
    for (const x of list) l.push(...(x.file ? [`${x.n} x my own file: ${x.file.name}, ${MAKER_COLOURS[x.colour]}`, "I'm attaching the file.", ""] : x.idea ? [`${x.n} x please design this for me, ${MAKER_COLOURS[x.colour]}:`, x.idea, ""] : [`${x.n} x ${ITEMS[x.id].name}, ${details(x, en)}`, await link(x.id, x, x.colour), ""]));
    l.push("Deliver to:", v("name"), v("address"), `${v("city")} ${v("pin")}`, `Phone: ${v("phone")}`); if (v("notes")) l.push(`Notes: ${v("notes")}`); return l.join("\n");
  }
  $("place").onclick = async () => {
    if (!list.length) return go("cart"); if (!form.checkValidity()) return go("address");
    const by = way(), tab = by === "wa" ? window.open("", "_blank") : null;       // has to open straight from the tap, or phones block it
    try {
      const text = await message(); $("orderNo").textContent = ticket;
      if (by === "share") await navigator.share({ files: list.filter(x => x.file).map(x => x.file), text });
      else { const u = by === "wa" ? `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}` : `sms:+${PHONE}?body=${encodeURIComponent(text)}`; if (tab) { tab.opener = null; tab.location = u; } else location.href = u; }
      go("done");
    } catch (err) { if (err.name !== "AbortError") { tab?.close(); $("askSay").textContent = T("That didn't open. Message us on WhatsApp at 77108 07348."); } }
  };
  // we can't see whether they pressed send, so the cart is only emptied when they say so
  $("sent").onclick = () => { list = []; ticket = ""; show(); box.close(); };
  show();
})();
