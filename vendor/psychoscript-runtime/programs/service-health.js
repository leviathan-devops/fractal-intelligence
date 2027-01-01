// service-health — loopback control-plane census in ONE call.
// COMPILED FROM: per-service curl checks driven turn-by-turn.
// Bindings: { endpoints: [{ name: string, url: string }] }  (loopback URLs only)
// Returns:  { up: number, down: [name], detail: [{ name, status }] }
//           status is the HTTP code, or "ERR" when the fetch itself failed.
// Budgets:  timeoutMs 60000 (each probe caps at 10s host-side), maxOutputBytes 8192.
const detail = [];
const down = [];
for (const ep of endpoints) {
  let status = "ERR";
  try {
    const r = await local.httpGet(ep.url);
    status = r.status;
  } catch (e) {
    status = "ERR";
  }
  detail.push({ name: ep.name, status });
  if (status === "ERR" || status >= 400) down.push(ep.name);
}
return { up: detail.length - down.length, down, detail };
