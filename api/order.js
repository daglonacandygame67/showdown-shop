// POST /api/order
//
// Takes an order from the shop page and posts it to a Discord channel through
// a webhook. The webhook URL only lives in the server environment; the browser
// never sees it.
//
// Environment variables (set them in Vercel > Project > Settings > Environment Variables):
//   DISCORD_WEBHOOK_URL  required. Webhook URL for the orders channel.
//   DISCORD_OWNER_ID     optional. Your Discord user ID, so each order pings you.
//   DISCORD_FORUM        optional. Set to 1 if the webhook is in a forum channel;
//                        each order then opens its own post.

import { findProduct } from "../public/products.js";

const MAX_BODY_BYTES = 4096;
const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_MAX_PER_IP = 3;
const GLOBAL_MAX_PER_HOUR = 60;

// In-memory limits. They reset when the function goes cold, which is fine for
// a small shop; Discord's own webhook limits sit behind this as well.
const hitsByIp = new Map();
const globalHits = [];

function clientIp(req) {
  const fwd = String(req.headers["x-forwarded-for"] || "");
  const first = fwd.split(",")[0].trim();
  return first || String(req.headers["x-real-ip"] || "") || req.socket?.remoteAddress || "unknown";
}

function rateLimited(ip, now = Date.now()) {
  while (globalHits.length && now - globalHits[0] > 60 * 60 * 1000) globalHits.shift();
  if (globalHits.length >= GLOBAL_MAX_PER_HOUR) return true;

  const recent = (hitsByIp.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_PER_IP) {
    hitsByIp.set(ip, recent);
    return true;
  }
  recent.push(now);
  hitsByIp.set(ip, recent);
  globalHits.push(now);

  // Keep the map from growing forever on a warm instance.
  if (hitsByIp.size > 5000) {
    for (const [key, times] of hitsByIp) {
      if (!times.some((t) => now - t < RATE_WINDOW_MS)) hitsByIp.delete(key);
    }
  }
  return false;
}

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  // Vercel parses JSON bodies for us; the local dev server does not.
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === "string") return JSON.parse(req.body);
    if (Buffer.isBuffer(req.body)) return JSON.parse(req.body.toString("utf8"));
    return req.body;
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new Error("too_large");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

// Trim, drop control characters, collapse runs of spaces, and cap the length.
function clean(value, max, { multiline = false } = {}) {
  if (typeof value !== "string") return "";
  let s = value.normalize("NFC");
  s = multiline
    ? s.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "").replace(/\n{3,}/g, "\n\n")
    : s.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ");
  s = s.trim();
  return s.length > max ? s.slice(0, max) : s;
}

// Stop user text from pinging anyone or breaking out of the embed formatting.
function safe(s) {
  return s
    .replace(/@(everyone|here)/gi, "@\u200b$1")
    .replace(/<(@[!&]?|#)(\d+)>/g, "<\u200b$1$2>")
    .replace(/([\\`*_~|])/g, "\\$1")
    .replace(/^>/gm, "\\>");
}

const MC_NAME = /^[A-Za-z0-9_]{3,16}$/;
// New Discord usernames are 2-32 chars of a-z 0-9 _ . ; older ones had #1234.
const DISCORD_NAME = /^(?!.*\.\.)[A-Za-z0-9_.]{2,32}(#\d{4})?$/;

export function validate(input) {
  const errors = {};
  const product = findProduct(String(input.item || ""));
  if (!product) errors.item = "Pick an item.";

  const minecraft = clean(input.minecraft, 16);
  if (!MC_NAME.test(minecraft)) errors.minecraft = "Minecraft names are 3 to 16 letters, numbers or _.";

  const discord = clean(input.discord, 37).replace(/^@/, "");
  if (!DISCORD_NAME.test(discord)) errors.discord = "That does not look like a Discord username.";

  let detail = "";
  if (product?.field) {
    const f = product.field;
    if (f.options) {
      detail = clean(input.detail, 40);
      if (detail && !f.options.includes(detail)) errors.detail = "Pick one from the list.";
    } else {
      detail = clean(input.detail, f.max || 200, { multiline: true });
    }
    if (f.required && !detail) errors.detail = "This one is needed for this item.";
  }

  const note = clean(input.note, 300, { multiline: true });

  const adult = input.adult === true || input.adult === "yes";
  const minor = input.adult === false || input.adult === "no";
  if (!adult && !minor) errors.adult = "Let us know if you are 18 or older.";
  const guardian = input.guardian === true || input.guardian === "on";
  if (minor && !guardian) errors.guardian = "A parent or guardian needs to know first.";

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    order: { product, minecraft, discord, detail, note, adult, guardian },
  };
}

function orderCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 5; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `SD-${code}`;
}

export function buildDiscordPayload(order, code, env = process.env) {
  const ownerId = /^\d{15,22}$/.test(String(env.DISCORD_OWNER_ID || "").trim())
    ? String(env.DISCORD_OWNER_ID).trim()
    : "";
  const forum = String(env.DISCORD_FORUM || "").trim() === "1";
  const { product } = order;

  const fields = [
    { name: "Item", value: `${product.name} ($${product.price})`, inline: true },
    { name: "Minecraft", value: safe(order.minecraft), inline: true },
    { name: "Discord", value: safe(order.discord), inline: true },
  ];
  if (product.field) {
    fields.push({ name: product.field.label, value: order.detail ? safe(order.detail) : "(left empty)" });
  }
  if (order.note) fields.push({ name: "Extra message", value: safe(order.note) });
  fields.push({
    name: "Age",
    value: order.adult ? "18 or older" : "Under 18, says a parent or guardian knows",
  });

  const lead = `New order ${code}: **${product.name}** for **${safe(order.minecraft)}**. Message **${safe(order.discord)}** on Discord with how to pay.`;

  const payload = {
    username: "Showdown Shop",
    content: ownerId ? `<@${ownerId}> ${lead}` : lead,
    allowed_mentions: ownerId ? { parse: [], users: [ownerId] } : { parse: [] },
    embeds: [
      {
        title: `${product.name} - $${product.price}`,
        color: 0xee5a3c,
        fields,
        footer: { text: `Order ${code}` },
        timestamp: new Date().toISOString(),
      },
    ],
  };
  if (forum) {
    payload.thread_name = `${code} ${product.name} - ${order.minecraft}`.slice(0, 100);
  }
  return payload;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { ok: false, error: "Use POST." });
  }

  const webhook = String(process.env.DISCORD_WEBHOOK_URL || "").trim();
  if (!webhook) {
    return send(res, 503, { ok: false, error: "The shop is not set up yet. Please ask on Discord instead." });
  }

  const contentType = String(req.headers["content-type"] || "");
  if (!contentType.includes("application/json")) {
    return send(res, 415, { ok: false, error: "Send the form as JSON." });
  }
  const declared = Number(req.headers["content-length"] || 0);
  if (declared > MAX_BODY_BYTES) return send(res, 413, { ok: false, error: "That message is too long." });

  let input;
  try {
    input = await readBody(req);
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("bad");
  } catch (e) {
    const tooLarge = e && e.message === "too_large";
    return send(res, tooLarge ? 413 : 400, {
      ok: false,
      error: tooLarge ? "That message is too long." : "Something was wrong with the form. Please try again.",
    });
  }

  // Honeypot: real people never see this field. Pretend it worked so bots move on.
  if (typeof input.website === "string" && input.website.trim() !== "") {
    return send(res, 200, { ok: true, code: orderCode() });
  }

  if (rateLimited(clientIp(req))) {
    return send(res, 429, {
      ok: false,
      error: "You have sent a few orders already. Please wait a few minutes, or message us on Discord.",
    });
  }

  const { ok, errors, order } = validate(input);
  if (!ok) return send(res, 422, { ok: false, error: "Please check the form.", fields: errors });

  const code = orderCode();
  const payload = buildDiscordPayload(order, code);

  try {
    const url = new URL(webhook);
    url.searchParams.set("wait", "true");
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) {
      const text = await r.text().catch(() => "");
      console.error("Discord webhook failed", r.status, text.slice(0, 300));
      return send(res, 502, {
        ok: false,
        error: "We could not reach Discord just now. Please try again in a minute.",
      });
    }
  } catch (e) {
    console.error("Discord webhook error", e?.message || e);
    return send(res, 502, {
      ok: false,
      error: "We could not reach Discord just now. Please try again in a minute.",
    });
  }

  return send(res, 200, { ok: true, code });
}
