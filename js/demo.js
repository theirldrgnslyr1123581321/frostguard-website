// "Try the app": a pretend phone that shares its state with the 3D FrostGuard next to it.
// Everything stays on this page. It never connects to a real fridge.
(() => {
  const root = document.getElementById("tryapp"); if (!root) return;
  const phone = root.querySelector(".fg"), body = phone.querySelector(".fgbody"), tabs = phone.querySelector(".fgtabs"), toast = phone.querySelector(".fgtoast");
  const stages = [...root.querySelectorAll(".stage")], DOORS = ["Fridge", "Freezer"];
  const esc = t => t.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const now = () => performance.now(), time = () => new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  let store = false, tab = "home", panel = null, seen = {}, shown = "", toastTimer = 0;
  const fresh = () => ({ was: [0, 0], opens: [0, 0], longest: [0, 0], alarms: [0, 0], last: ["", ""], level: [0, 0] });

  const secs = i => panel.state.open[i] ? Math.floor((now() - panel.state.open[i]) / 1000) : 0;
  const late = i => panel.state.open[i] && secs(i) >= panel.state.limit[i];
  function notify(text) {
    toast.querySelector("b").textContent = text; toast.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 3500);
  }
  // follow the doors: count openings and send the same alerts the real app gets
  function track() {
    const s = panel.state;
    [0, 1].forEach(i => {
      if (s.open[i] && !seen.was[i]) { seen.opens[i]++; seen.level[i] = 0; seen.last[i] = time(); if (s.away) notify(`${DOORS[i]} opened while you're away`); }
      if (s.open[i]) {
        seen.longest[i] = Math.max(seen.longest[i], secs(i));
        const lv = secs(i) >= s.limit[i] * 2 ? 2 : late(i) ? 1 : 0;
        if (lv > seen.level[i]) { if (!seen.level[i]) seen.alarms[i]++; seen.level[i] = lv; notify(`${DOORS[i]} door is ${lv > 1 ? "STILL " : ""}open!`); }
      }
      seen.was[i] = s.open[i];
    });
  }

  const VIEW = {
    home() {
      const s = panel.state, open = DOORS.filter((_, i) => s.open[i]), bad = late(0) || late(1);
      return `<h4 class="${bad ? "bad" : open.length ? "warn" : "ok"}">${bad ? `Close the ${open.join(" and ").toLowerCase()}!` : open.length ? `${open.join(" and ")} open` : "Both doors are closed"}</h4>
        <p>${bad ? "The cold is getting out." : open.length ? "The timer is running." : "The cold is staying in."}</p>
        ${bad ? `<div class="fgcard alarm"><b>Alarm</b><button data-k="mute">${s.muted ? "Muted" : "Mute"}</button></div>` : ""}
        ${DOORS.map((d, i) => `<div class="fgcard ${late(i) ? "alarm2" : ""}"><div class="fghead"><h5>${d}</h5><span class="${s.open[i] ? "bad" : "ok"}">${late(i) ? "Alarm" : s.open[i] ? "Open" : "Closed"}</span></div>
          <div class="fgring" data-ring="${i}"><div><strong></strong><small></small></div></div>
          <div class="fgstats"><div><b>${seen.opens[i]}</b>Opens</div><div><b data-long="${i}"></b>Longest</div><div><b>${seen.alarms[i]}</b>Alarms</div></div>
          <div class="fgrow"><span>Alarm after</span><span class="fgstep"><button data-k="less${i}" aria-label="${d}: alarm sooner">&minus;</button><b>${s.limit[i]}s</b><button data-k="more${i}" aria-label="${d}: alarm later">+</button></span></div></div>`).join("")}`;
    },
    list() {
      const s = panel.state;
      return `<div class="fgcard"><div class="fghead"><h5>${panel.listName}</h5><button data-k="clear">Clear all</button></div>
        <form class="fgadd"><input data-k="item" maxlength="16" placeholder="Add item..." aria-label="Add item" autocomplete="off"><button data-k="add">Add</button></form>
        ${s.list.length ? `<ul>${s.list.map((t, i) => `<li><button data-k="got${i}" aria-label="Done: ${esc(t)}">&#10003;</button>${esc(t)}</li>`).join("")}</ul>` : "<p>Nothing on the list.</p>"}
        <div class="fgchips">${panel.picks.map((p, i) => `<button data-k="pick${i}" ${s.list.includes(p) ? "disabled" : ""}>+ ${p}</button>`).join("")}</div></div>
        <div class="fgcard"><h5>${store ? "Stock expiry" : "Food expiry"}</h5><div class="fgrow"><span>Paneer</span><span class="bad">Tomorrow</span></div><div class="fgrow"><span>Curd</span><span>In 3 days</span></div><div class="fgrow"><span>Butter</span><span>In 12 days</span></div></div>`;
    },
    stats() {
      const bars = [18, 24, 21, 29, 26, 30, 18], days = "MTWTFSS";
      return `<div class="fgcard"><h5>This visit</h5><div class="fgstats"><div><b>${seen.opens[0] + seen.opens[1]}</b>Opens</div><div><b>${Math.max(...seen.longest)}s</b>Longest</div><div><b>${seen.alarms[0] + seen.alarms[1]}</b>Alarms</div></div></div>
        <div class="fgcard"><div class="fghead"><h5>Weekly report</h5><span>Sample</span></div><div class="fgstats"><div><b>166</b>Opens</div><div><b>8</b>Alarms</div><div><b>88</b>Score</div></div>
        <div class="fgbars" role="img" aria-label="Sample chart of door openings for each day">${bars.map((n, i) => `<div><i style="height:${n * 3}px"></i>${days[i]}</div>`).join("")}</div></div>`;
    },
    controls() {
      const s = panel.state, sw = (k, name, text, on) => `<div class="fgrow"><span><b>${name}</b><small>${text}</small></span><button class="fgsw" role="switch" data-k="${k}" aria-checked="${on}" aria-label="${name}"></button></div>`;
      return `<div class="fgcard">${sw("away", "Away mode", "Get an alert every time a door opens.", s.away)}${sw("sound", "Buzzer sound", "Hear the alarm in this demo.", s.sound)}</div>
        <div class="fgcard"><h5>Message to the unit</h5><p>It shows on the main screen until a key is pressed.</p><form class="fgadd"><input data-k="msg" maxlength="16" placeholder="Buy milk" aria-label="Message to the unit" autocomplete="off"><button data-k="send">Send</button></form>
        ${s.msg ? `<p class="ok">On the screen: ${esc(s.msg)}</p>` : ""}</div>`;
    }
  };

  function paint() {
    if (!panel) return;
    track();
    const s = panel.state, sign = JSON.stringify([store, tab, s.open.map(Boolean), late(0), late(1), s.muted, s.limit, s.list, s.away, s.sound, s.msg, seen.opens, seen.alarms]);
    if (sign !== shown) {
      // keep the pressed button focused and anything half typed when the screen is redrawn
      const at = body.contains(document.activeElement) ? document.activeElement.dataset.k : null, typed = [...body.querySelectorAll("input")].map(i => [i.dataset.k, i.value]);
      shown = sign; body.innerHTML = VIEW[tab]();
      typed.forEach(([k, v]) => { const i = body.querySelector(`[data-k=${k}]`); if (i) i.value = v; });
      if (at) body.querySelector(`[data-k=${at}]`)?.focus({ preventScroll: true });
      phone.classList.toggle("ringing", !!(late(0) || late(1)));
      tabs.querySelectorAll("button").forEach(b => { b.setAttribute("aria-pressed", b.dataset.tab === tab); });
      tabs.querySelector("i").textContent = s.list.length || "";
    }
    body.querySelectorAll("[data-ring]").forEach(r => {
      const i = +r.dataset.ring, n = secs(i);
      r.style.setProperty("--p", Math.min(100, n / s.limit[i] * 100)); r.querySelector("strong").textContent = n + "s";
      r.querySelector("small").textContent = s.open[i] ? "open now" : seen.last[i] ? "last opened " + seen.last[i] : "not opened yet";
      body.querySelector(`[data-long="${i}"]`).textContent = seen.longest[i] + "s";
    });
  }

  body.addEventListener("click", e => {
    const k = e.target.closest("[data-k]")?.dataset.k; if (!k) return;
    const i = +k.slice(-1);
    if (k === "mute" || k === "sound") panel.act(k);
    else panel.change(s => {
      if (k === "less0" || k === "less1") s.limit[i] = Math.max(5, s.limit[i] - 5);
      else if (k === "more0" || k === "more1") s.limit[i] = Math.min(60, s.limit[i] + 5);
      else if (k === "away") s.away = !s.away;
      else if (k === "clear") s.list = [];
      else if (k.startsWith("got")) s.list.splice(+k.slice(3), 1);
      else if (k.startsWith("pick")) s.list.push(panel.picks[i]);
    });
  });
  body.addEventListener("submit", e => {
    e.preventDefault();
    const box = e.target.querySelector("input"), v = box.value.trim(); if (!v) return;
    box.value = "";
    panel.change(s => { if (box.dataset.k === "msg") s.msg = v; else if (s.list.length < 12) s.list.push(v); });
    if (box.dataset.k === "msg") notify("Message sent to the unit");
  });
  tabs.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { tab = b.dataset.tab; body.scrollTop = 0; paint(); } });

  function choose(isStore) {
    if (panel) { panel.run(true); panel.onpaint = null; }
    store = isStore; seen = fresh(); shown = ""; tab = "home"; toast.classList.remove("show");
    stages.forEach((s, i) => s.hidden = i !== +store);
    root.querySelectorAll("[data-pick]").forEach(b => b.setAttribute("aria-pressed", (b.dataset.pick === "store") === store));
    phone.classList.toggle("store", store);
    phone.querySelector("h4.name").textContent = store ? "FrostGuard Store" : "FrostGuard Home"; phone.querySelector("img").src = store ? "img/store-192.png" : "img/icon-192.png";
    tabs.querySelector("[data-tab=home] span").textContent = store ? "Doors" : "Home"; tabs.querySelector("[data-tab=list] span").textContent = store ? "Stock" : "Kitchen";
    panel = stages[+store].fgPanel;
    if (!panel) { root.classList.add("nodemo"); return; }           // no 3D in this browser: the message on the left explains it
    root.classList.remove("nodemo"); panel.onpaint = paint; paint();
  }
  root.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => choose(b.dataset.pick === "store"));
  choose(false);
})();
