// ===== Config =====
const API_BASE = "http://localhost:8080/api";

// ===== Session =====
const token = localStorage.getItem("authToken");
const currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");
if (!token || !currentUser) {
  window.location.href = "loginSignupPage.html";
}

// ===== Elements =====
const navUsername  = document.getElementById("navUsername");
const navUserWrap  = document.getElementById("navUserWrap");
const userPopover  = document.getElementById("userPopover");
const popBalance   = document.getElementById("popBalance");
const popRole      = document.getElementById("popRole");
const sideMenu     = document.getElementById("sideMenu");
const menuBtn      = document.getElementById("menuBtn");
const chatBtn      = document.getElementById("chatBtn");
const logoutLink   = document.getElementById("logoutLink");
const ordersListEl = document.getElementById("ordersList");
const emptyState   = document.getElementById("emptyState");
const filterBtns   = document.querySelectorAll(".filter-btn");

// Show username
navUsername.textContent = currentUser.name || "User";

// Fill popover
(function fillUserPopover(){
  const stored = localStorage.getItem("balance");
  const balance = (currentUser && currentUser.balance != null)
    ? currentUser.balance
    : (stored != null ? Number(stored) : 0);
  popBalance.textContent = `₹${balance}`;
  popRole.textContent = currentUser?.role || "-";
})();

// Popover toggle
navUserWrap.addEventListener("click", (e) => {
  e.stopPropagation();
  userPopover.classList.toggle("open");
});
document.addEventListener("click", () => userPopover.classList.remove("open"));

// Side menu
menuBtn?.addEventListener("click", (e)=>{
  e.stopPropagation();
  sideMenu.classList.toggle("open");
});
document.addEventListener("click", (e)=>{
  if (!e.target.closest("#sideMenu") && !e.target.closest("#menuBtn")) {
    sideMenu.classList.remove("open");
  }
});

// Mail → messages
chatBtn?.addEventListener("click", ()=> { window.location.href = "messages.html"; });

// Logout
logoutLink?.addEventListener("click", (e)=>{
  e.preventDefault();
  localStorage.removeItem("authToken");
  localStorage.removeItem("currentUser");
  localStorage.removeItem("balance");
  window.location.href = "loginSignupPage.html";
});

// ===== Data & Fetch =====
let allOrders = [];

async function fetchOrders() {
  try {
    const res = await fetch(`${API_BASE}/orders/client`, {
      headers: { "X-Auth-Token": token }
    });
    if (!res.ok) throw new Error("Failed to load orders");
    allOrders = await res.json();
    renderOrders(allOrders);
  } catch (e) {
    console.error(e);
    ordersListEl.innerHTML = `<p style="padding:16px;">Could not load orders.</p>`;
  }
}

// ===== Render =====
function renderOrders(orders) {
  if (!orders || orders.length === 0) {
    ordersListEl.innerHTML = "";
    emptyState.style.display = "block";
    return;
  }
  emptyState.style.display = "none";

  const html = orders.map(o => {
    // Expecting shape: { id, status, gig:{title,description,price,timeline}, createdAt, ... }
    const title = escapeHtml(o.gig?.title || `Order #${o.id}`);
    const desc  = escapeHtml(o.gig?.description || "");
    const price = o.gig?.price != null ? `₹${o.gig.price}` : "";
    const status = escapeHtml(o.status || "PENDING");
    const created = o.createdAt ? formatDate(o.createdAt) : "";

    return `
      <article class="order-card">
        <div class="order-title">${title}</div>
        <div class="order-desc">${desc}</div>
        <div class="order-meta">
          <span>${price}</span>
          <span>${created}</span>
          <span class="order-status ${status}">${status.toLowerCase()}</span>
        </div>
      </article>
    `;
  }).join("");

  ordersListEl.innerHTML = html;
}

// ===== Filters =====
filterBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    filterBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const status = btn.dataset.status; // ALL | PENDING | ACCEPTED | COMPLETED
    if (status === "ALL") return renderOrders(allOrders);
    const filtered = allOrders.filter(o => (o.status || "").toUpperCase() === status);
    renderOrders(filtered);
  });
});

// ===== Utils =====
function escapeHtml(s) {
  if (s === null || s === undefined) return "";
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatDate(iso) {
  // Handles "2025-03-10T19:10:00" or similar
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { year:"numeric", month:"short", day:"numeric" });
}

// ===== Init =====
fetchOrders();
