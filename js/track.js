(() => {
  const $ = id => document.getElementById(id), form = $("trackForm"), field = form.elements, say = $("trackSay"), out = $("trackOut"), go = $("trackGo");
  const STEPS = ["New", "Confirmed", "Being made", "On its way", "Delivered"];
  const WORDS = { New: "We have your order. We'll call you to confirm it.", Confirmed: "Your order is confirmed.", "Being made": "We're making your order now.", "On its way": "Your order is on its way to you.", Delivered: "Your order has been delivered.", Cancelled: "This order was cancelled. Call us if that's a mistake." };
  const link = location.hash.slice(1).toUpperCase(); if (/^FG-[2-9A-HJ-NP-Z]{5}$/.test(link)) { field.number.value = link; field.phone.focus(); }
  form.onsubmit = async e => {
    e.preventDefault(); let n = field.number.value.toUpperCase().replace(/[^0-9A-Z]/g, ""); if (n.startsWith("FG")) n = n.slice(2); field.number.value = "FG-" + n;
    if (!form.reportValidity()) return;
    say.textContent = ""; out.hidden = true; go.disabled = true; go.textContent = T("Checking...");
    try {
      const r = await fgOrders.ask({ do: "track", number: field.number.value, phone: field.phone.value });
      if (!r.ok) say.textContent = T(r.why === "limit" ? "Too many tries. Wait an hour, or call us on 77108 07348." : r.why === "none" ? "We couldn't find that order. Check the number and use the phone you ordered with." : "We couldn't check right now. Try again, or call us on 77108 07348.");
      else {
        const at = STEPS.indexOf(r.status), lang = document.documentElement.lang;
        $("trackNo").textContent = r.number;
        $("trackWhat").textContent = [r.kind ? T(r.only ? `FrostGuard Care for ${r.kind === "store" ? "Stores" : "Homes"}` : `FrostGuard for ${r.kind === "store" ? "Stores" : "Homes"}`) + (r.units ? ` × ${r.units}` : "") : "", r.time ? new Date(r.time).toLocaleDateString({ hi: "hi-IN", gu: "gu-IN" }[lang] || "en-IN", { day: "numeric", month: "long", year: "numeric" }) : ""].filter(Boolean).join(", ");
        $("trackNow").textContent = T(WORDS[r.status] || "Call us on 77108 07348 to hear about this order.");
        $("trackMsg").textContent = r.message; $("trackMsgBox").hidden = !r.message;
        $("trackSteps").hidden = at < 0;
        $("trackSteps").replaceChildren(...STEPS.map((s, i) => { const l = document.createElement("li"); l.textContent = T(s === "New" ? "Order received" : s); l.className = i < at ? "past" : i === at ? "now" : ""; if (i === at) l.setAttribute("aria-current", "step"); return l; }));
        out.hidden = false; out.focus();
      }
    } catch { say.textContent = T("We couldn't check right now. Try again, or call us on 77108 07348."); }
    go.disabled = false; go.textContent = T("Check my order");
  };
})();
