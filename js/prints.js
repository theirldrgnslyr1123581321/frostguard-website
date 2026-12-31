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
  function card(id) {
    const it = ITEMS[id], now = { id, colour: 0, n: 1 }, f = make("form", "card ready"), shot = make("div", "shot"), img = new Image(), name = T(it.name);
    f.noValidate = true; shot.style.setProperty("--pic", `url("../img/print-${id}.webp")`); shot.style.setProperty("--c", TINTS[0]); img.src = `img/print-${id}.webp`; img.alt = ""; img.width = 480; img.height = 360; img.loading = "lazy"; shot.append(img);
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
    const row = make("div", "btnrow"), addIt = make("button", "pill full", T("Add to my list")), see = make("button", "pill", T("See it in 3D")); see.type = "button";
    see.onclick = async () => { if (!ready(false)) return; const tab = window.open("", "_blank"), u = await link(id, now, now.colour); if (tab) { tab.opener = null; tab.location = u; } else location.href = u; };
    f.onsubmit = e => { e.preventDefault(); if (ready(true) && add({ ...now }, say)) { addIt.textContent = T("Added"); setTimeout(() => { addIt.textContent = T("Add to my list"); }, 1400); } };
    row.append(addIt, see); f.append(say, row); return f;
  }
  function add(x, say) {
    const same = !x.file && list.find(y => !y.file && y.idea === x.idea && y.id === x.id && y.text === x.text && y.pick === x.pick && y.colour === x.colour);
    if (same) same.n = Math.min(50, same.n + 1); else if (list.length >= 10) { say.textContent = T("Your list can hold 10 different prints. Send this one first."); return false; } else list.push(x);
    show(); return true;
  }
  function show() {
    store(); const n = list.reduce((a, x) => a + x.n, 0); $("bar").hidden = !n; $("barSay").textContent = n === 1 ? T("1 print in your list") : T(`${n} prints in your list`);
    $("lines").replaceChildren(...list.map(x => {
      const l = make("li"), t = make("span"), q = make("input"), d = make("button", "", "×"), name = x.file ? x.file.name : x.idea ? T("Your idea") : T(ITEMS[x.id].name); t.append(make("b", "", name), make("small", "", x.file ? T(MAKER_COLOURS[x.colour]) : x.idea ? `${x.idea} (${T(MAKER_COLOURS[x.colour])})` : details(x, T)));
      q.type = "number"; q.min = 1; q.max = 50; q.value = x.n; q.setAttribute("aria-label", `${T("How many")}, ${name}`); q.onchange = () => { x.n = whole(q.value, 1, 50); show(); }; d.type = "button"; d.setAttribute("aria-label", `${T("Remove")} ${name}`); d.onclick = () => { list = list.filter(y => y !== x); show(); if (!list.length) $("askBox").close(); }; l.append(t, q, d); return l;
    }));
    const files = list.filter(x => x.file).map(x => x.file); $("attach").hidden = !files.length; $("attachName").textContent = files.map(f => f.name).join(", ");
    let ok = false; try { ok = files.length > 0 && !!navigator.canShare && navigator.canShare({ files }); } catch {} $("askShare").hidden = !ok;
  }
  $("own").replaceChildren(...Object.keys(ITEMS).filter(k => ITEMS[k].own).map(card)); $("fun").replaceChildren(...Object.keys(ITEMS).filter(k => !ITEMS[k].own).map(card));

  // ---------- the visitor's own file: never uploaded, they attach it to the message ----------
  let tint = 0; $("fileTint").append(dots(T("Your file"), i => { tint = i; }));
  $("fileForm").onsubmit = e => {
    e.preventDefault(); const f = $("printFile").files[0], say = $("fileSay"); say.textContent = "";
    if (!f) say.textContent = T("Choose your file first."); else if (!/\.(stl|3mf|obj|glb|step|stp)$/i.test(f.name)) say.textContent = T("Use an STL, 3MF, OBJ, GLB or STEP file."); else if (!f.size) say.textContent = T("This file is empty."); else if (add({ file: f, colour: tint, n: 1 }, say)) { $("fileForm").reset(); ask(); }
  };

  // ---------- the visitor's idea: we design it and reply ----------
  $("ideaText").placeholder = T($("ideaText").placeholder); let shade = 0; $("ideaTint").append(dots(T("Your idea"), i => { shade = i; })); $("ideaText").oninput = () => { $("ideaSay").textContent = ""; };
  $("ideaForm").onsubmit = e => {
    e.preventDefault(); const say = $("ideaSay"), idea = $("ideaText").value.trim().slice(0, 500); say.textContent = "";
    if (idea.length < 10) { say.textContent = T("Tell us a little more, so we know what to design."); $("ideaText").focus(); } else if (add({ idea, colour: shade, n: 1 }, say)) { $("ideaText").value = ""; ask(); }
  };

  // ---------- asking for the price ----------
  const box = $("askBox"), form = $("askForm"), field = form.elements; let ticket = "";
  function ask() { $("askSay").textContent = ""; ticket = "FG-" + [...crypto.getRandomValues(new Uint8Array(5))].map(x => "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"[x % 32]).join(""); box.showModal(); }
  $("barGo").onclick = ask; box.querySelector("[data-close]").onclick = () => box.close();
  // the message is in English so the team can read every order
  async function message() {
    const en = x => x, l = ["Hi FrostGuard, please send me a price for these prints.", `Request ${ticket}`, ""];
    for (const x of list) l.push(...(x.file ? [`${x.n} x my own file: ${x.file.name}, ${MAKER_COLOURS[x.colour]}`, "I'm attaching the file.", ""] : x.idea ? [`${x.n} x please design this for me, ${MAKER_COLOURS[x.colour]}:`, x.idea, ""] : [`${x.n} x ${ITEMS[x.id].name}, ${details(x, en)}`, await link(x.id, x, x.colour), ""]));
    l.push(`Name: ${field.name.value.trim()}`); if (field.notes.value.trim()) l.push(`Notes: ${field.notes.value.trim()}`); return l.join("\n");
  }
  form.onsubmit = async e => {
    e.preventDefault(); const way = e.submitter?.dataset.way || "wa"; field.name.value = field.name.value.trim(); if (!list.length || !form.reportValidity()) return;
    const tab = way === "wa" ? window.open("", "_blank") : null;       // has to open straight from the tap, or phones block it
    try {
      const text = await message(); if (way === "share") { await navigator.share({ files: list.filter(x => x.file).map(x => x.file), text }); return; }
      const u = way === "wa" ? `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}` : `sms:+${PHONE}?body=${encodeURIComponent(text)}`; if (tab) { tab.opener = null; tab.location = u; } else location.href = u;
    } catch (err) { if (err.name !== "AbortError") { tab?.close(); $("askSay").textContent = T("That didn't open. Message us on WhatsApp at 77108 07348."); } }
  };
  show();
})();
