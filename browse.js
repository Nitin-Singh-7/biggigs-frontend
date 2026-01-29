// config

const API_BASE = "http://localhost:8080/api";

// elements
const navUsername = document.getElementById("navUsername");
const searchInput = document.getElementById("searchInput");
const searchBtn   = document.getElementById("searchBtn");
const content     = document.getElementById("content");

// side menu
document.addEventListener('DOMContentLoaded', () => {
    const sideMenu = document.getElementById('sideMenu');
    const menuBtn  = document.getElementById('menuBtn');
  
    if (!sideMenu || !menuBtn) return;
  
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sideMenu.classList.toggle('open');
      console.log('menu toggled');
    });
  
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#sideMenu') && e.target !== menuBtn) {
        sideMenu.classList.remove('open');
      }
    });
  });
  

// session restore
const token = localStorage.getItem("authToken");
const currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");

// redirect to login if not authenticated
if(!token || !currentUser){
    window.location.href = "loginSignupPage.html";
}

// show username
navUsername.textContent = currentUser.name || "User";

// data
let allGigs = [];

// fetch gigs from backend
async function fetchGigs(){
    try{
        const res = await fetch(`${API_BASE.replace('/auth', '')}/gigs`, { method: "GET"});
        if(!res.ok) throw new Error("Failed to load gigs");
        allGigs = await res.json();
        renderGigs(allGigs);
    }catch (e){
        console.error(e);
        content.innerHTML = '<p style="padding:16px;"> Could not load gigs.</p>';
    }
}

// Render Gig Cards
function renderGigs(gigs){
    if(!gigs || gigs.length === 0){
        content.innerHTML = '<p style="padding: 16px;">No gigs found. </p>';
        return;
    }

    const html = gigs.map(g => {
        const title = escapeHtml(g.title);
        const desc = escapeHtml(g.description || "");
        const price = g.price != null ? `₹${g.price}` : "";
        const timeline = escapeHtml(g.timeline || "");
        const by = g.freelancer?.name ? escapeHtml(g.freelancer.name): "Unknown";

        const thumb = g.thumbnailUrl && g.thumbnailUrl.trim()
      ? g.thumbnailUrl
      : "assets/images/placeholder.png";

        // only clients see "order" button
        const orderBtn = currentUser.role === "CLIENT"
        ? `<button class="order-btn" onclick="placeOrder(${g.id}, ${g.price})">Order</button>`
        : "";

        return `
  <div class="gig-card">
    <div class="thumb-wrap">
      <img class="gig-thumb" src="${thumb}" alt="${title}" onerror="this.src='assets/images/placeholder.png'">
      <span class="thumb-badge">${price}</span>
    </div>
    <div class="gig-info">
      
      <div>
        <div class="gig-title">${title}</div>
        <div class="gig-desc">${desc}</div>
        <div class="gig-meta">
          <span>By: ${by}</span>
          <span>Timeline: ${timeline}</span>
        </div>
        ${orderBtn}
      </div>
    </div>
  </div>
`;

    }).join("");

    content.innerHTML = `
    <section class="gig-grid">
    ${html}
    </section>
    `;
}

// client side search
function applySearch(){
    const q = (searchInput.value || "").toLowerCase().trim();
    if(!q) return renderGigs(allGigs);
    const filtered = allGigs.filter(g =>
    (g.title || "").toLowerCase().includes(q) ||
    (g.description || "").toLowerCase().includes(q)
    );
    renderGigs(filtered);
}

// Place order client only
async function placeOrder(gigId) {
  try {
    const res = await fetch(`http://localhost:8080/api/orders/place-with-payment/${gigId}`, {
      method: "POST",
      headers: { "X-Auth-Token": localStorage.getItem("authToken") }
    });

    if (!res.ok) {
      const txt = await res.text();
      if (txt && txt.toLowerCase().includes("insufficient")) {
        showMessageModal(
          "Insufficient Balance ",
          "You don't have enough balance. Please add money to continue.",
          "addMoney.html"
        );
        return;
      }
      throw new Error(txt || "Payment/order failed");
    }

    const data = await res.json();
    const u = JSON.parse(localStorage.getItem("currentUser") || "null");
    if (u && data.walletBalance != null) {
      u.balance = data.walletBalance;
      localStorage.setItem("currentUser", JSON.stringify(u));
      const popBalance = document.getElementById("popBalance");
      if (popBalance) popBalance.textContent = `₹${data.walletBalance}`;
    }

    // Success message
    showMessageModal(
      "Payment Successful 🎉",
      "Your order has been placed successfully!",
      null
    );

    // Show order success popup (Chat / My Orders)
    setTimeout(openOrderModal, 1000);

  } catch (e) {
    console.error(e);
    showMessageModal("Error", "Could not complete payment/order.");
  }
}





//events
searchBtn.addEventListener("click", applySearch);
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") applySearch();
});

// hamburger / chats
const navUserWrap = document.getElementById("navUserWrap");
const userPopover = document.getElementById("userPopover");
const popBalance  = document.getElementById("popBalance");
const popRole     = document.getElementById("popRole");

// fill values once
(function fillUserPopover(){
  const stored = localStorage.getItem("balance");
  const balance = (currentUser && currentUser.balance != null)
    ? currentUser.balance
    : (stored != null ? Number(stored) : 0);
  popBalance.textContent = `₹${balance}`;
  popRole.textContent = currentUser?.role || "-";
})();

// toggle popover
navUserWrap.addEventListener("click", (e) => {
  e.stopPropagation();
  userPopover.classList.toggle("open");
});

// close on outside click
document.addEventListener("click", () => userPopover.classList.remove("open"));


  // hamburger toggle

  // close when click outside

  // Inbox / Mail button -> messages page
document.getElementById("chatBtn")?.addEventListener("click", () => {
  window.location.href = "messages.html";
});

// Logout
document.getElementById("logoutBtn")?.addEventListener("click", () => {
  localStorage.removeItem("authToken");
  localStorage.removeItem("currentUser");
  window.location.href = "loginSignupPage.html";
});

  // utils
  function escapeHtml(s) {
    if (s === null || s === undefined) return "";
    return String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

// init
console.log("Gigs URL:", `${API_BASE.replace('/auth','')}/gigs`);

document.getElementById("logoutLink")?.addEventListener("click", (e) => {
    e.preventDefault(); // stop default link jump
    localStorage.removeItem("authToken");
    localStorage.removeItem("currentUser");
    localStorage.removeItem("balance");
    window.location.href = "loginSignupPage.html";
  });
  

  // order successfull popup:
  // Modal refs
const orderModal = document.getElementById("orderModal");
const goChatBtn  = document.getElementById("goChatBtn");
const goOrdersBtn= document.getElementById("goOrdersBtn");
const modalClose = document.getElementById("modalClose");

function openOrderModal(){ orderModal?.classList.add("show"); }
function closeOrderModal(){ orderModal?.classList.remove("show"); }

goChatBtn?.addEventListener("click", ()=> { window.location.href = "messages.html"; });
goOrdersBtn?.addEventListener("click", ()=> { window.location.href = "myOrders.html"; });
modalClose?.addEventListener("click", closeOrderModal);
orderModal?.addEventListener("click", (e)=>{ if(e.target===orderModal) closeOrderModal(); });
document.addEventListener("keydown", (e)=>{ if(e.key==="Escape") closeOrderModal(); });

async function fetchWalletBalance() {
  try {
    const res = await fetch("http://localhost:8080/api/wallet/me", {
      headers: { "X-Auth-Token": token }
    });
    if (!res.ok) return;
    const { balance } = await res.json();
    const u = JSON.parse(localStorage.getItem("currentUser") || "null");
    if (u) { u.balance = balance; localStorage.setItem("currentUser", JSON.stringify(u)); }
    document.getElementById("popBalance") &&
  (document.getElementById("popBalance").textContent = `₹${balance}`);
  } catch {}
}
fetchWalletBalance();

// ---------- Generic Message Modal (replaces alert) ----------
const messageModal = document.getElementById("messageModal");
const msgTitle     = document.getElementById("msgTitle");
const msgBody      = document.getElementById("msgBody");
const msgOkBtn     = document.getElementById("msgOkBtn");
const msgClose     = document.getElementById("msgClose");

function showMessageModal(title, body, redirectUrl = null) {
  msgTitle.textContent = title || "Message";
  msgBody.textContent  = body || "";
  messageModal.classList.add("show");

  msgOkBtn.onclick = () => {
    messageModal.classList.remove("show");
    if (redirectUrl) window.location.href = redirectUrl;
  };
}
msgClose?.addEventListener("click", ()=> messageModal.classList.remove("show"));
messageModal?.addEventListener("click", (e)=>{ if(e.target===messageModal) messageModal.classList.remove("show"); });
document.addEventListener("keydown", (e)=>{ if(e.key==="Escape") messageModal.classList.remove("show"); });


fetchGigs();