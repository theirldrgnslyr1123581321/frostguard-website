// The FrostGuard orders script, which runs inside the team's Google Sheet. This address is public by design:
// it can only add an order, or show one order's status to someone who knows its number and phone.
window.fgOrders = { url: "https://script.google.com/macros/s/AKfycbxrADC1Si6_3kjfGZoxYeTfBhcF8oFuD0F3pVdgcrp95KFyMoZIXztJvLlgsKUQ0uD8/exec" };
window.fgOrders.ask = async q => {
  if (!window.fgOrders.url) throw Error("not set up");
  // plain text on purpose: Google's scripts can't answer the check browsers send before a JSON request
  const r = await fetch(window.fgOrders.url, { method: "POST", body: JSON.stringify(q), signal: AbortSignal.timeout && AbortSignal.timeout(25000) });
  return r.json();
};
