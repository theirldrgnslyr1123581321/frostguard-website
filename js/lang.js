// Languages. js/words.js holds the Hindi and Gujarati text, looked up by the English text.
// Numbers are matched as "~", so "Step 3 of 8" is stored once as "Step ~ of ~".
(() => {
  const NAMES = { en: "English", hi: "हिन्दी", gu: "ગુજરાતી" };
  let lang = "en"; try { lang = localStorage.getItem("fgsite.lang") || "en"; } catch {}
  if (!NAMES[lang]) lang = "en";
  const words = lang === "en" ? null : window.fgWords[lang], miss = window.fgMissing = new Set();
  const tidy = s => s.replace(/\s+/g, " ").trim();
  function find(s) {
    if (!words || !s) return null;
    if (words[s] !== undefined) return words[s];
    const nums = [], t = words[s.replace(/\d+/g, n => (nums.push(n), "~"))];
    if (t !== undefined && nums.length) return t.replace(/~/g, () => nums.shift());
    if (/[a-z]{2}/i.test(s)) miss.add(s);
    return null;
  }
  window.T = s => find(s) ?? s;                                     // for text set by the scripts

  const pick = document.getElementById("lang");
  if (pick) {
    pick.innerHTML = Object.entries(NAMES).map(([k, n]) => `<option value="${k}" lang="${k}">${n}</option>`).join(""); pick.value = lang;
    pick.onchange = () => { try { localStorage.setItem("fgsite.lang", pick.value); } catch {} location.reload(); };
  }
  if (!words) return;
  document.documentElement.lang = lang;
  const font = document.createElement("link"); font.rel = "stylesheet";
  font.href = `https://fonts.googleapis.com/css2?family=${lang === "hi" ? "Mukta" : "Mukta+Vaani"}:wght@400;600;800&display=swap`; document.head.append(font);
  document.title = T(document.title);

  const SKIP = "[data-nolang],script,style,.brand,.word,kbd,#lang,canvas", CTRL = "input,textarea,select,img,button,canvas,div,ul,h2,h3,p,li,label,a.pill,svg";
  (function walk(el) {
    if (el.matches(SKIP)) return;
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.data.trim());
    if (own && !el.querySelector(CTRL)) { const t = find(tidy(el.textContent)); if (t !== null) el.innerHTML = t; return; }
    [...el.childNodes].forEach(n => {
      if (n.nodeType === 1) walk(n);
      else if (n.nodeType === 3 && n.data.trim()) { const t = find(tidy(n.data)); if (t !== null) n.data = n.data.replace(n.data.trim(), () => t); }
    });
  })(document.body);
  document.querySelectorAll("[aria-label],[title],[alt]").forEach(el => {
    if (el.closest("[data-nolang],.brand,.word")) return;
    ["aria-label", "title", "alt"].forEach(a => { const v = el.getAttribute(a); if (v) el.setAttribute(a, T(v)); });
  });
})();
