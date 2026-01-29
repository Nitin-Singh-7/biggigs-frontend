// ===== Config
const API_BASE = "http://localhost:8080/api";

// ===== Session
const token = localStorage.getItem("authToken");
const currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");
if (!token || !currentUser) window.location.href = "loginSignupPage.html";
if (currentUser.role !== "FREELANCER") window.location.href = "browse.html";

// ===== Navbar / Popover / Menu
const navUsername = document.getElementById("navUsername");
const navUserWrap = document.getElementById("navUserWrap");
const userPopover = document.getElementById("userPopover");
const popBalance  = document.getElementById("popBalance");
const popRole     = document.getElementById("popRole");
const menuBtn     = document.getElementById("menuBtn");
const sideMenu    = document.getElementById("sideMenu");
const logoutLink  = document.getElementById("logoutLink");
if (navUsername) navUsername.textContent = currentUser.name || "User";

if (navUserWrap) {
  navUserWrap.addEventListener("click", function(e){ e.stopPropagation(); if(userPopover) userPopover.classList.toggle("open"); });
}
document.addEventListener("click", function(){ if(userPopover) userPopover.classList.remove("open"); });

if (menuBtn) {
  menuBtn.addEventListener("click", function(e){ e.stopPropagation(); if(sideMenu) sideMenu.classList.toggle("open"); });
}
document.addEventListener("click", function(e){ if(sideMenu && !e.target.closest("#sideMenu") && !e.target.closest("#menuBtn")) sideMenu.classList.remove("open"); });

if (logoutLink) {
  logoutLink.addEventListener("click", function(e){ e.preventDefault(); localStorage.clear(); window.location.href = "loginSignupPage.html"; });
}

// ===== Elements
const ordersList   = document.getElementById("ordersList");
const emptyState   = document.getElementById("emptyState");
const statusFilter = document.getElementById("statusFilter");
const toast        = document.getElementById("toast");

// Confirm modal
const confirmModal = document.getElementById("confirmModal");
const confirmTitle = document.getElementById("confirmTitle");
const confirmText  = document.getElementById("confirmText");
const confirmYes   = document.getElementById("confirmYes");
const confirmNo    = document.getElementById("confirmNo");
const confirmClose = document.getElementById("confirmClose");

// Toast
function showToast(msg){ if(!toast) return; toast.textContent = msg; toast.classList.add("show"); setTimeout(function(){ toast.classList.remove("show"); }, 1500); }

// Wallet balance (for popover)
(function fetchWalletBalance(){
  fetch(API_BASE + "/wallet/me", { headers:{ "X-Auth-Token": token } })
    .then(function(res){ if(!res.ok) return; return res.json(); })
    .then(function(data){
      if (!data) return;
      if (popBalance) popBalance.textContent = "₹" + data.balance;
      if (popRole) popRole.textContent = currentUser.role || "-";
      var u = JSON.parse(localStorage.getItem("currentUser") || "null");
      if (u) { u.balance = data.balance; localStorage.setItem("currentUser", JSON.stringify(u)); }
    }).catch(function(){});
})();

// ===== Data
var allOrders = [];  // raw from server
var filtered  = [];  // after filter

// ===== Fetch Orders
function loadOrders(){
  if (!ordersList) return;
  ordersList.innerHTML = "<p style='padding:16px;'>Loading...</p>";

  fetch(API_BASE + "/orders/freelancer", {
    headers: { "X-Auth-Token": token }
  })
  .then(async function(res){
    if (!res.ok) {
      var t = await res.text();
      throw new Error("HTTP " + res.status + " – " + t);
    }
    return res.json();
  })
  .then(function(list){
    allOrders = Array.isArray(list) ? list : [];
    applyFilter();
  })
  .catch(function(err){
    console.error("Load orders failed:", err);
    ordersList.innerHTML = "<p style='padding:16px;'>Could not load orders.</p>";
  });
}

// ===== Filter + Render
function applyFilter(){
  var f = statusFilter ? statusFilter.value : "ALL";
  filtered = allOrders.filter(function(o){
    if (!f || f === "ALL") return true;
    return (o.status || "").toUpperCase() === f;
  });
  renderOrders();
}
if (statusFilter) statusFilter.addEventListener("change", applyFilter);

function renderOrders(){
  if (!ordersList) return;

  if (!filtered.length){
    ordersList.innerHTML = "";
    if (emptyState) emptyState.style.display = "block";
    return;
  }
  if (emptyState) emptyState.style.display = "none";

  var html = filtered.map(function(o){
    var gigTitle = (o.gig && o.gig.title) ? o.gig.title : ("Order #" + o.id);
    var client   = (o.client && o.client.name) ? o.client.name : "Client";
    var price    = (o.gig && o.gig.price != null) ? ("₹" + o.gig.price) : "";
    var status   = (o.status || "PENDING").toUpperCase();

    // action buttons by status
    var canAccept   = status === "PENDING";
    var canComplete = status === "ACCEPTED";
    var disabledCls = "btn-secondary btn-muted";

    return '' +
      '<article class="order-card">' +
        '<div class="order-top">' +
          '<div class="order-gig">' + esc(gigTitle) + '</div>' +
          '<div class="order-client">From: ' + esc(client) + '</div>' +
        '</div>' +
        '<div class="order-mid">' +
          '<span>' + price + '</span>' +
          '<span class="status ' + status + '">' + status + '</span>' +
        '</div>' +
        '<div class="order-actions">' +
          (canAccept
            ? '<button class="btn-primary" onclick="confirmUpdate(' + o.id + ', \'ACCEPTED\')">Accept</button>'
            : '<button class="' + disabledCls + '" disabled>Accept</button>') +
          (canComplete
            ? '<button class="btn-primary" onclick="confirmUpdate(' + o.id + ', \'COMPLETED\')">Mark Completed</button>'
            : '<button class="' + disabledCls + '" disabled>Mark Completed</button>') +
          '<button class="btn-secondary" onclick="goChat(' + o.id + ')">Open Chat</button>' +
        '</div>' +
      '</article>';
  }).join("");

  ordersList.innerHTML = html;
}

// ===== Confirm modal + update
var pendingAction = { id: null, status: null };

function confirmUpdate(orderId, newStatus){
  pendingAction.id = orderId;
  pendingAction.status = newStatus;
  if (confirmTitle) confirmTitle.textContent = "Confirm " + newStatus;
  if (confirmText)  confirmText.textContent  = "Are you sure you want to set this order as " + newStatus + "?";
  if (confirmModal) confirmModal.classList.add("show");
}

function closeConfirm(){ if (confirmModal) confirmModal.classList.remove("show"); }
if (confirmNo)    confirmNo.addEventListener("click", closeConfirm);
if (confirmClose) confirmClose.addEventListener("click", closeConfirm);
if (confirmModal) confirmModal.addEventListener("click", function(e){ if(e.target===confirmModal) closeConfirm(); });
document.addEventListener("keydown", function(e){ if(e.key==="Escape") closeConfirm(); });

if (confirmYes) {
  confirmYes.addEventListener("click", function(){
    closeConfirm();
    updateOrderStatus(pendingAction.id, pendingAction.status);
  });
}

function updateOrderStatus(orderId, status){
  fetch(API_BASE + "/orders/update/" + orderId + "?status=" + encodeURIComponent(status), {
    method: "PUT",
    headers: { "X-Auth-Token": token }
  })
  .then(async function(res){
    if (!res.ok) {
      var t = await res.text();
      throw new Error("HTTP " + res.status + " – " + t);
    }
    return res.json();
  })
  .then(function(updated){
    // reflect in allOrders
    var idx = allOrders.findIndex(function(o){ return Number(o.id) === Number(orderId); });
    if (idx > -1) allOrders[idx] = updated;
    applyFilter();
    showToast("Order updated: " + status);
  })
  .catch(function(err){
    console.error("Update failed:", err);
    showToast("Update failed");
  });
}

// ===== Go to chat for this order
function goChat(orderId){
  // You can pass an orderId in query if needed
  window.location.href = "messages.html";
}

// ===== Utils
function esc(s){ if(s==null) return ""; return String(s)
  .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
  .replace(/"/g,"&quot;").replace(/'/g,"&#039;"); }

// ===== Init
loadOrders();

// Expose globals for inline onclick
window.confirmUpdate = confirmUpdate;
window.goChat = goChat;
