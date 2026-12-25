// Checks api/order.js end to end against a fake Discord webhook.
//   npm test
// Starts a tiny HTTP server that pretends to be Discord, points the function
// at it, sends a few orders, and checks what Discord would have received.
import http from "node:http";
import assert from "node:assert/strict";

const received = [];
const mock = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    received.push({ url: req.url, headers: req.headers, body: JSON.parse(body) });
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ id: "1", channel_id: "2" }));
  });
});
await new Promise((r) => mock.listen(0, "127.0.0.1", r));
const mockPort = mock.address().port;

process.env.DISCORD_WEBHOOK_URL = `http://127.0.0.1:${mockPort}/api/webhooks/123/abc`;
process.env.DISCORD_OWNER_ID = "123456789012345678";
process.env.DISCORD_FORUM = "1";
const { default: handler } = await import("../api/order.js");

const fn = http.createServer((req, res) => handler(req, res));
await new Promise((r) => fn.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${fn.address().port}`;

let ipCounter = 1;
async function post(body, { ip = `10.0.0.${ipCounter++}`, type = "application/json" } = {}) {
  const r = await fetch(`${base}/api/order`, {
    method: "POST",
    headers: { "Content-Type": type, "X-Forwarded-For": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return { status: r.status, body: await r.json() };
}

const good = {
  item: "city-sign",
  minecraft: "Steve_2014",
  discord: "steve2014",
  detail: "Hi from Steve\n@everyone look",
  note: "Thanks! <@999999999999999999>",
  adult: "no",
  guardian: true,
  website: "",
};

let pass = 0;
function ok(name) { pass++; console.log("  ok  " + name); }

// 1. A normal order
{
  const r = await post(good);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.ok, true);
  assert.match(r.body.code, /^SD-[A-Z0-9]{5}$/);
  assert.equal(received.length, 1);
  const { url, body } = received[0];
  assert.match(url, /wait=true/);
  assert.equal(body.content.startsWith("<@123456789012345678> "), true);
  assert.deepEqual(body.allowed_mentions, { parse: [], users: ["123456789012345678"] });
  assert.equal(typeof body.thread_name, "string");
  assert.ok(body.thread_name.length <= 100);
  assert.ok(body.thread_name.includes(r.body.code) && body.thread_name.includes("Steve_2014"));
  assert.equal(body.embeds.length, 1);
  const e = body.embeds[0];
  assert.equal(e.color, 0xee5a3c);
  const field = (n) => e.fields.find((f) => f.name === n)?.value;
  assert.equal(field("Item"), "Your words on a city sign ($1)");
  assert.equal(field("Minecraft"), "Steve\\_2014");
  assert.ok(!field("What should the sign say?").includes("@everyone"), "everyone ping neutralised");
  assert.ok(!field("Extra message").includes("<@999"), "user mention neutralised");
  assert.equal(field("Age"), "Under 18, says a parent or guardian knows");
  console.log("\nPayload Discord received:\n" + JSON.stringify(body, null, 2) + "\n");
  ok("valid order is posted with ping, embed, thread_name and allowed_mentions");
}

// 2. Honeypot
{
  const before = received.length;
  const r = await post({ ...good, website: "http://spam.example" });
  assert.equal(r.status, 200);
  assert.equal(received.length, before);
  ok("honeypot filled -> fake success, nothing sent");
}

// 3. Under 18 without the guardian box
{
  const r = await post({ ...good, guardian: false });
  assert.equal(r.status, 422);
  assert.ok(r.body.fields.guardian);
  ok("under 18 without guardian box is refused");
}

// 4. Bad names, unknown item, missing required text
{
  const r = await post({ ...good, minecraft: "a b", discord: "x", item: "nope" });
  assert.equal(r.status, 422);
  assert.ok(r.body.fields.minecraft && r.body.fields.discord && r.body.fields.item);
  const r2 = await post({ ...good, detail: "   " });
  assert.equal(r2.status, 422);
  assert.ok(r2.body.fields.detail);
  const r3 = await post({ ...good, item: "character-card", detail: "Herobrine" });
  assert.equal(r3.status, 422);
  ok("bad input is refused with field messages");
}

// 5. Long text is cut, not passed through
{
  const before = received.length;
  const r = await post({ ...good, item: "signed-note", detail: "x".repeat(1000), note: "y".repeat(1000), adult: "yes" });
  assert.equal(r.status, 200);
  const e = received[before].body.embeds[0];
  assert.ok(e.fields.find((f) => f.name.startsWith("Anything the note")).value.length <= 200);
  assert.ok(e.fields.find((f) => f.name === "Extra message").value.length <= 300);
  ok("long text is trimmed to the limits");
}

// 6. Huge body, wrong type, wrong method
{
  const big = await post(JSON.stringify({ ...good, note: "z".repeat(10000) }));
  assert.equal(big.status, 413);
  const form = await post("item=x", { type: "application/x-www-form-urlencoded" });
  assert.equal(form.status, 415);
  const get = await fetch(`${base}/api/order`);
  assert.equal(get.status, 405);
  ok("oversized, non-JSON and GET requests are refused");
}

// 7. Rate limit: 3 per IP per 10 minutes
{
  const ip = "10.9.9.9";
  const codes = [];
  for (let i = 0; i < 4; i++) codes.push((await post({ ...good, adult: "yes" }, { ip })).status);
  assert.deepEqual(codes, [200, 200, 200, 429]);
  ok("4th order from the same IP within 10 minutes gets 429");
}

// 8. Without DISCORD_FORUM there is no thread_name; without owner id no ping
{
  const { buildDiscordPayload, validate } = await import("../api/order.js");
  const { order } = validate({ ...good, adult: "yes" });
  const p = buildDiscordPayload(order, "SD-TEST1", { DISCORD_OWNER_ID: "" });
  assert.equal("thread_name" in p, false);
  assert.deepEqual(p.allowed_mentions, { parse: [] });
  assert.ok(!p.content.includes("<@"));
  ok("no forum / no owner id -> no thread_name and no ping");
}

// 9. Discord down -> 502
{
  mock.close();
  const r = await post({ ...good, adult: "yes" });
  assert.equal(r.status, 502);
  ok("Discord unreachable -> friendly 502");
}

console.log(`\n${pass} checks passed.`);
fn.close();
process.exit(0);
