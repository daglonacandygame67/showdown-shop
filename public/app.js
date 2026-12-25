import { PRODUCTS, findProduct } from "./products.js";

const DISCORD_INVITE = "https://discord.gg/Ws2W9pazNT";
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

const ICONS = {
  note: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 11h7M9 14.5h7M9 18c1.2-1.4 2.2-1.4 3 0s1.8 1.4 3 0"/>',
  sign: '<rect x="3" y="4" width="18" height="11" rx="1.5"/><path d="M12 15v6M7 8h10M7 11h6"/>',
  card: '<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8 6h8v7H8zM8 16.5h6"/><path d="M10 19c1-1 2-1 3 0"/>',
  video: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 9.5v5l4-2.5z"/>',
  npc: '<rect x="7" y="3" width="10" height="9" rx="1.5"/><path d="M10 7h.01M14 7h.01M11.5 9.5v1.5"/><path d="M5 21v-3.5A4.5 4.5 0 0 1 9.5 13h5a4.5 4.5 0 0 1 4.5 4.5V21"/>',
};

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

const SIG = '<svg class="sig" viewBox="0 0 120 34" aria-hidden="true"><path d="M4 24c6-14 12-18 14-12s-6 14-2 13 10-17 16-16-3 13 2 12 8-9 12-9-1 8 3 8 7-6 11-6 2 5 6 5 9-4 14-6M80 10c8 1 20 0 34-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// Picture at the top of each card, picked by the item's icon.
function art(p) {
  switch (p.icon) {
    case "note":
      return `<div class="card-art art-note"><div class="paper"><i></i><i></i><i></i>${SIG}<span class="hanko">印</span></div></div>`;
    case "sign":
      return `<div class="card-art"><img class="shot" src="/img/tower.webp" width="1100" height="619" alt="" loading="lazy" decoding="async"><div class="mcsign">Hi from<br>Steve_2014!</div></div>`;
    case "card":
      return `<div class="card-art art-cards"><span class="ring"></span><img class="mini" src="/img/char_shari.webp" width="462" height="820" alt="" loading="lazy"><img class="mini" src="/img/char_ikazuchi.webp" width="462" height="820" alt="" loading="lazy"><img class="mini" src="/img/char_koma.webp" width="462" height="820" alt="" loading="lazy"></div>`;
    case "video":
      return `<div class="card-art"><img class="shot" src="/img/pavilion.webp" width="1100" height="619" alt="" loading="lazy" decoding="async"><div class="vframe"><span>Thanks, you!</span></div></div>`;
    case "npc":
      return `<div class="card-art"><img class="shot" src="/img/dutyfree.webp" width="1100" height="619" alt="" loading="lazy" decoding="async"><span class="nametag">Your name here</span></div>`;
    default:
      return `<div class="card-art art-note"><div class="paper"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">${ICONS[p.icon] || ICONS.note}</svg></div></div>`;
  }
}

const visible = PRODUCTS.filter((p) => !p.hidden);

// ---------- product cards ----------
const grid = document.getElementById("product-grid");
grid.innerHTML = visible
  .map(
    (p, i) => `
  <article class="card reveal">
    ${art(p)}
    <span class="card-no" aria-hidden="true">No. ${String(i + 1).padStart(2, "0")}</span>
    <div class="card-body">
      <span class="price">$${p.price}<small>USD</small></span>
      <h3>${esc(p.name)}</h3>
      <p class="blurb">${esc(p.blurb)}</p>
      <ul class="includes" aria-label="What you get">${p.includes.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <button class="btn btn-navy" type="button" data-order="${esc(p.id)}">I'm interested</button>
    </div>
  </article>`
  )
  .join("");
// Fill an empty spot in the last row with an "ask us" card; otherwise it sits under the FAQ.
const ideaBox = document.querySelector(".idea");
if (visible.length % 3 !== 0 && ideaBox) {
  ideaBox.remove();
  grid.insertAdjacentHTML(
    "beforeend",
    `<article class="card card-idea reveal">
    <img class="cloud" src="/img/cloud.svg" width="320" height="140" alt="" aria-hidden="true">
    <img class="idea-mark" src="/img/mark-gold.svg" width="72" height="72" alt="" aria-hidden="true">
    <h3>Got a better idea?</h3>
    <p>Want something that isn't on the list? Ask in the Discord. If it's friendly and fits the server, we can probably make it.</p>
    <a class="btn btn-ivory" href="${DISCORD_INVITE}" target="_blank" rel="noopener">Ask on Discord</a>
  </article>`
  );
}
grid.querySelectorAll(".card").forEach((c, i) => c.style.setProperty("--d", `${(i % 3) * 0.1}s`));

// ---------- scroll-in ----------
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("in");
      io.unobserve(e.target);
      if (e.target.classList.contains("card")) {
        setTimeout(() => e.target.classList.add("settled"), 1300);
      }
    }
  },
  { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
);
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

// ---------- card tilt (mouse only) ----------
if (finePointer.matches && !reduceMotion.matches) {
  grid.addEventListener("pointermove", (e) => {
    const card = e.target.closest(".card");
    if (!card || !card.classList.contains("settled")) return;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    card.classList.add("tilt");
    card.style.setProperty("--ry", `${(x * 5).toFixed(2)}deg`);
    card.style.setProperty("--rx", `${(-y * 5).toFixed(2)}deg`);
  });
  grid.addEventListener(
    "pointerleave",
    (e) => {
      const card = e.target.closest?.(".card");
      if (card) card.classList.remove("tilt");
    },
    true
  );
}

// ---------- top bar ----------
const topbar = document.getElementById("topbar");
const onScrollBar = () => topbar.classList.toggle("is-solid", window.scrollY > 40);
onScrollBar();

// ---------- parallax ----------
const heroImg = document.getElementById("hero-img");
const heroChar = document.querySelector(".hero-char");
const paraImgs = [...document.querySelectorAll(".frame img.para")];
let ticking = false;
function parallax() {
  ticking = false;
  onScrollBar();
  if (reduceMotion.matches) return;
  const y = window.scrollY;
  const vh = window.innerHeight;
  if (y < vh * 1.2) {
    heroImg.style.setProperty("--py", `${(y * 0.3).toFixed(1)}px`);
    heroChar.style.setProperty("--cy", `${(y * 0.12).toFixed(1)}px`);
  }
  for (const img of paraImgs) {
    const r = img.parentElement.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) continue;
    const t = (r.top + r.height / 2 - vh / 2) / vh; // -1..1
    img.style.setProperty("--sy", `${(t * -24).toFixed(1)}px`);
  }
}
window.addEventListener("scroll", () => {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(parallax);
  }
}, { passive: true });
parallax();

if (finePointer.matches && !reduceMotion.matches) {
  document.querySelector(".hero").addEventListener("pointermove", (e) => {
    const x = e.clientX / window.innerWidth - 0.5;
    heroChar.style.setProperty("--cx", `${(x * -18).toFixed(1)}px`);
  });
}

// ---------- floating light motes in the hero ----------
if (!reduceMotion.matches) {
  const motes = document.getElementById("motes");
  const n = window.innerWidth < 720 ? 10 : 20;
  for (let i = 0; i < n; i++) {
    const m = document.createElement("i");
    m.style.left = `${Math.random() * 100}%`;
    m.style.setProperty("--dx", `${(Math.random() * 80 - 40).toFixed(0)}px`);
    m.style.animationDuration = `${(9 + Math.random() * 10).toFixed(1)}s`;
    m.style.animationDelay = `${(-Math.random() * 18).toFixed(1)}s`;
    const s = 2 + Math.random() * 3;
    m.style.width = m.style.height = `${s.toFixed(1)}px`;
    motes.appendChild(m);
  }
}

// ---------- character carousel ----------
const CAST = [
  { id: "ikazuchi", name: "Ikazuchi", title: "the Thunder Drummer", weapon: "Raiko Drumsticks", tint: "111, 232, 255", card: "Ikazuchi" },
  { id: "shari", name: "Shari", title: "the Itamae Blade", weapon: "Itamae's Katana", tint: "255, 122, 72", card: "Shari" },
  { id: "koma", name: "Koma", title: "the Guardian Beast", weapon: "Bronze Guardian Paws", tint: "232, 178, 72", card: "Koma" },
  { id: "nocturne", name: "Nocturne", title: "the Taiji Warden", weapon: "Yin-Yang Moon Glaive", tint: "232, 232, 238", card: "Nocturne" },
  { id: "vesper", name: "Vesper", title: "the Silk Widow", weapon: "Widow's Fang", tint: "224, 32, 58", card: "Vesper" },
  { id: "enderman", name: "Ender-Man", title: "the Void Walker", weapon: "Void Spear", tint: "196, 84, 255", card: "Ender-Man" },
  { id: "shimo", name: "Shimo", title: "the Frost Talwar", weapon: "Rime Talwar", tint: "143, 216, 255", card: "Shimo", noRender: true },
  { id: "cinder", name: "Cinder", title: "the Blast Palm", weapon: "Blast Gauntlets", tint: "255, 122, 42", card: "Cinder", noRender: true },
  { id: "chrono", name: "Chrono-Strider", title: "the Fast Duelist", weapon: "Twin Chronoblades", tint: "63, 230, 240", card: "Chrono", noRender: true },
];
const stage = document.getElementById("stage");
const castSection = document.getElementById("cast");
const stageImg = document.getElementById("stage-img");
const stageEmblem = document.getElementById("stage-emblem");
const stageInfo = stage.querySelector(".stage-info");
const thumbs = document.getElementById("thumbs");
thumbs.innerHTML = CAST.map(
  (c, i) =>
    `<button class="thumb" type="button" role="tab" aria-selected="${i === 0}" aria-label="${esc(c.name)}" data-i="${i}"><img src="/img/emblem_${c.id}.webp" width="96" height="96" alt=""></button>`
).join("");
// warm the cache so swaps don't flash
CAST.filter((c) => !c.noRender).forEach((c) => (new Image().src = `/img/char_${c.id}.webp`));

let castIndex = 0;
let castTimer = null;
function showCast(i, user) {
  castIndex = (i + CAST.length) % CAST.length;
  const c = CAST[castIndex];
  thumbs.querySelectorAll(".thumb").forEach((t, k) => t.setAttribute("aria-selected", String(k === castIndex)));
  const apply = () => {
    document.getElementById("stage-no").textContent = `No. ${String(castIndex + 1).padStart(2, "0")}`;
    document.getElementById("stage-name").textContent = c.name;
    document.getElementById("stage-title").textContent = c.title;
    document.getElementById("stage-weapon").textContent = c.weapon;
    stageEmblem.src = `/img/emblem_${c.id}.webp`;
    stageEmblem.alt = c.noRender ? `${c.name} emblem` : "";
    if (!c.noRender) {
      stageImg.src = `/img/char_${c.id}.webp`;
      stageImg.alt = `${c.name} in Minecraft`;
    }
    stage.classList.toggle("no-render", !!c.noRender);
    castSection.style.setProperty("--tint", c.tint);
    stage.style.setProperty("--tint", c.tint);
    for (const el of [stageImg, stageEmblem, stageInfo]) {
      el.classList.remove("swap-out", "swap-in");
      void el.offsetWidth;
      el.classList.add("swap-in");
    }
  };
  if (reduceMotion.matches) apply();
  else {
    stageImg.classList.add("swap-out");
    stageEmblem.classList.add("swap-out");
    setTimeout(apply, 230);
  }
  if (user) restartCast();
}
function restartCast() {
  clearInterval(castTimer);
  if (!reduceMotion.matches) castTimer = setInterval(() => showCast(castIndex + 1), 6000);
}
thumbs.addEventListener("click", (e) => {
  const t = e.target.closest(".thumb");
  if (t) showCast(Number(t.dataset.i), true);
});
thumbs.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault();
    showCast(castIndex + (e.key === "ArrowRight" ? 1 : -1), true);
    thumbs.children[castIndex].focus();
  }
});
document.getElementById("cast-prev").addEventListener("click", () => showCast(castIndex - 1, true));
document.getElementById("cast-next").addEventListener("click", () => showCast(castIndex + 1, true));
stage.addEventListener("pointerenter", () => clearInterval(castTimer));
stage.addEventListener("pointerleave", restartCast);
new IntersectionObserver(([e]) => (e.isIntersecting ? restartCast() : clearInterval(castTimer))).observe(stage);

// ---------- button press feel ----------
document.addEventListener("pointerdown", (e) => {
  const btn = e.target.closest(".btn");
  if (!btn || reduceMotion.matches) return;
  const r = btn.getBoundingClientRect();
  const dot = document.createElement("span");
  dot.className = "ripple";
  dot.style.left = `${e.clientX - r.left}px`;
  dot.style.top = `${e.clientY - r.top}px`;
  btn.appendChild(dot);
  dot.addEventListener("animationend", () => dot.remove());
});

// ---------- order dialog ----------
const dialog = document.getElementById("order");
const form = document.getElementById("order-form");
const done = document.getElementById("order-done");
const itemSelect = document.getElementById("f-item");
const detailField = document.getElementById("detail-field");
const detailLabel = document.getElementById("f-detail-label");
const detailSlot = document.getElementById("detail-slot");
const detailCount = document.getElementById("detail-count");
const guardianField = document.getElementById("guardian-field");
const guardianBox = document.getElementById("f-guardian");
const formError = document.getElementById("form-error");
const submitBtn = document.getElementById("submit-btn");
const priceTag = document.getElementById("order-price");
const titleEl = document.getElementById("order-title");

itemSelect.innerHTML = visible.map((p) => `<option value="${esc(p.id)}">${esc(p.name)} - $${p.price}</option>`).join("");

// Keep what someone typed in the item box if they switch items and back.
const draftDetail = {};

function renderDetail(product) {
  const f = product.field;
  detailSlot.innerHTML = "";
  detailCount.textContent = "";
  if (!f) {
    detailField.hidden = true;
    return;
  }
  detailField.hidden = false;
  detailLabel.innerHTML = esc(f.label) + (f.required ? "" : ' <span class="optional">Optional</span>');

  let el;
  if (f.options) {
    el = document.createElement("select");
    el.innerHTML = '<option value="">Choose one</option>' + f.options.map((o) => `<option>${esc(o)}</option>`).join("");
  } else {
    el = document.createElement("textarea");
    el.rows = f.max > 80 ? 3 : 2;
    el.maxLength = f.max;
    el.placeholder = f.placeholder || "";
    const update = () => (detailCount.textContent = `${el.value.length}/${f.max}`);
    el.addEventListener("input", update);
    queueMicrotask(update);
  }
  el.id = "f-detail";
  el.name = "detail";
  if (f.required) el.required = true;
  el.value = draftDetail[product.id] || "";
  el.addEventListener("input", () => (draftDetail[product.id] = el.value));
  el.addEventListener("change", () => (draftDetail[product.id] = el.value));
  detailSlot.appendChild(el);
}

function selectProduct(id) {
  const product = findProduct(id) || visible[0];
  itemSelect.value = product.id;
  priceTag.textContent = `$${product.price} USD, paid on Discord`;
  titleEl.textContent = product.name;
  renderDetail(product);
  clearErrors("detail");
}
itemSelect.addEventListener("change", () => selectProduct(itemSelect.value));

function updateGuardian() {
  const minor = form.elements.adult.value === "no";
  guardianField.hidden = !minor;
  guardianBox.required = minor;
  if (!minor) clearErrors("guardian");
}
form.querySelectorAll('input[name="adult"]').forEach((r) =>
  r.addEventListener("change", () => {
    clearErrors("adult");
    updateGuardian();
  })
);
guardianBox.addEventListener("change", () => clearErrors("guardian"));

function setError(name, message) {
  const slot = form.querySelector(`.error[data-for="${name}"]`);
  if (slot) slot.textContent = message;
  slot?.closest(".field")?.classList.add("invalid");
}
function clearErrors(name) {
  const slots = name ? form.querySelectorAll(`.error[data-for="${name}"]`) : form.querySelectorAll(".error");
  slots.forEach((s) => {
    s.textContent = "";
    s.closest(".field")?.classList.remove("invalid");
  });
  if (!name) formError.hidden = true;
}
["minecraft", "discord"].forEach((n) => form.elements[n].addEventListener("input", () => clearErrors(n)));
detailSlot.addEventListener("input", () => clearErrors("detail"));
detailSlot.addEventListener("change", () => clearErrors("detail"));

function checkLocally(data, product) {
  const errors = {};
  if (!/^[A-Za-z0-9_]{3,16}$/.test(data.minecraft)) errors.minecraft = "Minecraft names are 3 to 16 letters, numbers or _.";
  if (!/^(?!.*\.\.)[A-Za-z0-9_.]{2,32}(#\d{4})?$/.test(data.discord.replace(/^@/, "")))
    errors.discord = "That does not look like a Discord username.";
  if (product.field?.required && !data.detail.trim()) errors.detail = "This one is needed for this item.";
  if (data.adult !== "yes" && data.adult !== "no") errors.adult = "Let us know if you are 18 or older.";
  if (data.adult === "no" && !data.guardian) errors.guardian = "A parent or guardian needs to know first.";
  return errors;
}

let lastFocus = null;

function openOrder(id, preset) {
  lastFocus = document.activeElement;
  dialog.classList.remove("is-closing");
  form.hidden = false;
  done.hidden = true;
  clearErrors();
  if (preset) draftDetail[id] = preset;
  selectProduct(id);
  updateGuardian();
  submitBtn.disabled = false;
  submitBtn.textContent = "Send to the owner";
  document.body.classList.add("modal-open");
  dialog.showModal();
  dialog.scrollTop = 0;
  if (!window.matchMedia("(pointer: coarse)").matches) form.elements.minecraft.focus();
}

let closing = false;
function closeOrder() {
  if (!dialog.open || closing) return;
  if (reduceMotion.matches) return dialog.close();
  closing = true;
  dialog.classList.add("is-closing");
  setTimeout(() => {
    dialog.close();
    dialog.classList.remove("is-closing");
    closing = false;
  }, 210);
}
dialog.addEventListener("cancel", (e) => {
  e.preventDefault();
  closeOrder();
});
dialog.addEventListener("close", () => {
  document.body.classList.remove("modal-open");
  if (!done.hidden) {
    form.reset();
    Object.keys(draftDetail).forEach((k) => delete draftDetail[k]);
  }
  lastFocus?.focus?.({ preventScroll: true });
});
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) {
    // only a click outside the card counts as a backdrop click
    const r = dialog.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) closeOrder();
  }
  if (e.target.closest("[data-close]")) closeOrder();
});

document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-order]");
  if (btn) openOrder(btn.dataset.order);
});

// "Get this card" in the character section
document.getElementById("stage-buy").addEventListener("click", () => {
  const cardItem = visible.find((p) => p.field?.options);
  if (!cardItem) return openOrder(visible[0].id);
  const want = CAST[castIndex].card;
  const preset = cardItem.field.options.find((o) => o.toLowerCase() === want.toLowerCase()) || "";
  openOrder(cardItem.id, preset);
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearErrors();
  const product = findProduct(itemSelect.value);
  const detailEl = document.getElementById("f-detail");
  const data = {
    item: itemSelect.value,
    minecraft: form.elements.minecraft.value.trim(),
    discord: form.elements.discord.value.trim(),
    detail: detailEl ? detailEl.value : "",
    note: form.elements.note.value,
    adult: form.elements.adult.value,
    guardian: guardianBox.checked,
    website: form.elements.website.value,
  };

  const errors = checkLocally(data, product);
  if (Object.keys(errors).length) {
    Object.entries(errors).forEach(([k, v]) => setError(k, v));
    form.querySelector(".invalid input, .invalid select, .invalid textarea")?.focus();
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Sending...";
  try {
    const res = await fetch("/api/order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.ok) {
      if (body.fields) Object.entries(body.fields).forEach(([k, v]) => setError(k, v));
      throw new Error(body.error || "Something went wrong. Please try again.");
    }
    document.getElementById("done-code").textContent = body.code || "";
    form.hidden = true;
    done.hidden = false;
    dialog.scrollTop = 0;
    document.getElementById("done-title").focus();
  } catch (err) {
    formError.textContent = err instanceof TypeError ? "Could not connect. Check your internet and try again." : err.message;
    formError.hidden = false;
    submitBtn.disabled = false;
    submitBtn.textContent = "Send to the owner";
  }
});

document.getElementById("to-top")?.addEventListener("click", (e) => {
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: reduceMotion.matches ? "auto" : "smooth" });
});
