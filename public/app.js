import { PRODUCTS, findProduct } from "./products.js";

const DISCORD_INVITE = "https://discord.gg/Ws2W9pazNT";

const ICONS = {
  note: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 11h7M9 14.5h7M9 18c1.2-1.4 2.2-1.4 3 0s1.8 1.4 3 0"/>',
  sign: '<rect x="3" y="4" width="18" height="11" rx="1.5"/><path d="M12 15v6M7 8h10M7 11h6"/>',
  card: '<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8 6h8v7H8zM8 16.5h6"/><path d="M10 19c1-1 2-1 3 0"/>',
  video: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 9.5v5l4-2.5z"/>',
  npc: '<rect x="7" y="3" width="10" height="9" rx="1.5"/><path d="M10 7h.01M14 7h.01M11.5 9.5v1.5"/><path d="M5 21v-3.5A4.5 4.5 0 0 1 9.5 13h5a4.5 4.5 0 0 1 4.5 4.5V21"/>',
};

function icon(name) {
  const body = ICONS[name] || ICONS.note;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

const visible = PRODUCTS.filter((p) => !p.hidden);

// Product cards
const grid = document.getElementById("product-grid");
grid.innerHTML =
  visible
    .map(
      (p) => `
  <article class="card">
    <div class="card-top">
      <span class="card-icon">${icon(p.icon)}</span>
      <span class="price">$${p.price}<small>USD</small></span>
    </div>
    <h3>${esc(p.name)}</h3>
    <p class="blurb">${esc(p.blurb)}</p>
    <p class="includes-title">What you get</p>
    <ul class="includes">${p.includes.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
    <button class="btn btn-primary" type="button" data-order="${esc(p.id)}">I'm interested</button>
  </article>`
    )
    .join("") +
  (visible.length % 3 !== 0
    ? `
  <article class="card card-more">
    <h3>Have another idea?</h3>
    <p>Want something that is not on the list? Ask in the Discord and we can probably make it.</p>
    <a class="btn btn-ghost" href="${DISCORD_INVITE}" target="_blank" rel="noopener">Ask on Discord</a>
  </article>`
    : "");

// Order dialog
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

itemSelect.innerHTML = visible
  .map((p) => `<option value="${esc(p.id)}">${esc(p.name)} - $${p.price}</option>`)
  .join("");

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
    el.innerHTML =
      '<option value="">Choose one</option>' + f.options.map((o) => `<option>${esc(o)}</option>`).join("");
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
  const field = slot?.closest(".field");
  field?.classList.add("invalid");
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

function openOrder(id) {
  lastFocus = document.activeElement;
  form.hidden = false;
  done.hidden = true;
  clearErrors();
  selectProduct(id);
  updateGuardian();
  submitBtn.disabled = false;
  submitBtn.textContent = "Send to the owner";
  document.body.classList.add("modal-open");
  dialog.showModal();
  const first = form.elements.minecraft;
  if (!window.matchMedia("(pointer: coarse)").matches) first.focus();
}

function closeOrder() {
  dialog.close();
}
dialog.addEventListener("close", () => {
  document.body.classList.remove("modal-open");
  if (!done.hidden) {
    form.reset();
    Object.keys(draftDetail).forEach((k) => delete draftDetail[k]);
  }
  lastFocus?.focus?.();
});
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) closeOrder(); // click on the backdrop
  if (e.target.closest("[data-close]")) closeOrder();
});

document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-order]");
  if (btn) openOrder(btn.dataset.order);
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
    document.getElementById("done-title").focus();
  } catch (err) {
    formError.textContent =
      err instanceof TypeError ? "Could not connect. Check your internet and try again." : err.message;
    formError.hidden = false;
    submitBtn.disabled = false;
    submitBtn.textContent = "Send to the owner";
  }
});

document.getElementById("to-top")?.addEventListener("click", (e) => {
  e.preventDefault();
  window.scrollTo({ top: 0 });
});
