// ===== Config =====
const API_BASE = "http://localhost:8080/api";

// ===== Session =====
const token = localStorage.getItem("authToken");
const currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");
if (!token || !currentUser) window.location.href = "loginSignupPage.html";
if (currentUser.role !== "FREELANCER") window.location.href = "browse.html";

// ===== Navbar / Popover / Side menu =====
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
  navUserWrap.addEventListener("click", function (e) {
    e.stopPropagation();
    if (userPopover) userPopover.classList.toggle("open");
  });
}
document.addEventListener("click", function () {
  if (userPopover) userPopover.classList.remove("open");
});

if (menuBtn) {
  menuBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    if (sideMenu) sideMenu.classList.toggle("open");
  });
}
document.addEventListener("click", function (e) {
  if (sideMenu && !e.target.closest("#sideMenu") && !e.target.closest("#menuBtn")) {
    sideMenu.classList.remove("open");
  }
});

if (logoutLink) {
  logoutLink.addEventListener("click", function (e) {
    e.preventDefault();
    localStorage.clear();
    window.location.href = "loginSignupPage.html";
  });
}

// ===== Elements =====
const gigList     = document.getElementById("gigList");
const emptyState  = document.getElementById("emptyState");
const newGigBtn   = document.getElementById("newGigBtn");

const gigModal      = document.getElementById("gigModal");
const gigModalTitle = document.getElementById("gigModalTitle");
const gigForm       = document.getElementById("gigForm");
const gigId         = document.getElementById("gigId");
const gigTitle      = document.getElementById("gigTitle");
const gigDesc       = document.getElementById("gigDesc");
const gigPrice      = document.getElementById("gigPrice");
const gigTimeline   = document.getElementById("gigTimeline");
const gigThumb      = document.getElementById("gigThumb");
const gigCancel     = document.getElementById("gigCancel");
const gigClose      = document.getElementById("gigClose");

const toast = document.getElementById("toast");

// ===== Helpers =====
function showToast(msg){
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(function(){ toast.classList.remove("show"); }, 1500);
}

function esc(s){
  if (s === null || s === undefined) return "";
  return String(s)
    .replace(/&/g,"&amp;")
    .replace(/</g,"&lt;")
    .replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;")
    .replace(/'/g,"&#039;");
}

// Wallet balance on load
(function fetchWalletBalance(){
  fetch(API_BASE + "/wallet/me", {
    headers: { "X-Auth-Token": token }
  }).then(function(res){
    if (!res.ok) return;
    return res.json();
  }).then(function(data){
    if (!data) return;
    if (popBalance) popBalance.textContent = "₹" + data.balance;
    if (popRole) popRole.textContent = currentUser.role || "-";
    // cache in currentUser for popovers elsewhere
    var u = JSON.parse(localStorage.getItem("currentUser") || "null");
    if (u) { u.balance = data.balance; localStorage.setItem("currentUser", JSON.stringify(u)); }
  }).catch(function(){});
})();

// ===== Data =====
var myGigs = [];

// ===== API: Load my gigs =====
function loadMyGigs(){
  if (!gigList) return;
  gigList.innerHTML = "<p style='padding:16px;'>Loading...</p>";

  fetch(API_BASE + "/gigs/mine", {
    headers: { "X-Auth-Token": token }
  }).then(function(res){
    if (!res.ok) throw new Error("Failed to load gigs");
    return res.json();
  }).then(function(list){
    myGigs = Array.isArray(list) ? list : [];
    renderGigs();
  }).catch(function(err){
    console.error(err);
    gigList.innerHTML = "<p style='padding:16px;'>Could not load gigs.</p>";
  });
}

function renderGigs(){
  if (!gigList) return;

  if (!myGigs.length){
    gigList.innerHTML = "";
    if (emptyState) emptyState.style.display = "block";
    return;
  }
  if (emptyState) emptyState.style.display = "none";

  var html = myGigs.map(function(g){
    var thumb = (g.thumbnailUrl && g.thumbnailUrl.trim()) ? g.thumbnailUrl : "assets/images/placeholder.png";
    var price = (g.price !== null && g.price !== undefined) ? "₹" + g.price : "";
    var timeline = g.timeline ? esc(g.timeline) : "";
    return '' +
      '<article class="gig-card">' +
        '<img class="gig-thumb" src="' + thumb + '" alt="">' +
        '<div class="gig-body">' +
          '<div class="gig-title">' + esc(g.title) + '</div>' +
          '<div class="gig-desc">' + esc(g.description || "") + '</div>' +
          '<div class="gig-meta">' +
            '<span>' + price + '</span>' +
            '<span>' + timeline + '</span>' +
          '</div>' +
          '<div class="gig-actions">' +
            '<button class="btn-primary" onclick="openEdit(' + g.id + ')">Edit</button>' +
            '<button class="btn-secondary" onclick="delGig(' + g.id + ')">Delete</button>' +
          '</div>' +
        '</div>' +
      '</article>';
  }).join("");

  gigList.innerHTML = html;
}

// ===== Modal open/close =====
function openGigModal(){ if (gigModal) gigModal.classList.add("show"); }
function closeGigModal(){ if (gigModal) gigModal.classList.remove("show"); }

if (gigCancel) gigCancel.addEventListener("click", closeGigModal);
if (gigClose)  gigClose.addEventListener("click", closeGigModal);

// ===== Create / Edit =====
if (newGigBtn) {
  newGigBtn.addEventListener("click", function(){
    if (gigModalTitle) gigModalTitle.textContent = "Create Gig";
    if (gigId)       gigId.value = "";
    if (gigTitle)    gigTitle.value = "";
    if (gigDesc)     gigDesc.value = "";
    if (gigPrice)    gigPrice.value = "";
    if (gigTimeline) gigTimeline.value = "";
    if (gigThumb)    gigThumb.value = "";
    openGigModal();
  });
}

function openEdit(id){
  var g = myGigs.find(function(x){ return Number(x.id) === Number(id); });
  if (!g) return;

  if (gigModalTitle) gigModalTitle.textContent = "Edit Gig";
  if (gigId)       gigId.value = g.id;
  if (gigTitle)    gigTitle.value = g.title || "";
  if (gigDesc)     gigDesc.value = g.description || "";
  if (gigPrice)    gigPrice.value = g.price || "";
  if (gigTimeline) gigTimeline.value = g.timeline || "";
  if (gigThumb)    gigThumb.value = g.thumbnailUrl || "";
  openGigModal();
}

if (gigForm) {
  gigForm.addEventListener("submit", function(e){
    e.preventDefault();

    var payload = {
      title:      gigTitle ? gigTitle.value.trim() : "",
      description:gigDesc ? gigDesc.value.trim() : "",
      price:      gigPrice ? Number(gigPrice.value) : 0,
      timeline:   gigTimeline ? gigTimeline.value.trim() : "",
      thumbnailUrl: gigThumb ? gigThumb.value.trim() : ""
    };

    if (!payload.title || !payload.description || !payload.price) {
      showToast("Fill all required fields");
      return;
    }

    var id = gigId && gigId.value ? Number(gigId.value) : null;
    var url = id ? (API_BASE + "/gigs/" + id) : (API_BASE + "/gigs");
    var method = id ? "PUT" : "POST";

    fetch(url, {
      method: method,
      headers: {
        "Content-Type": "application/json",
        "X-Auth-Token": token
      },
      body: JSON.stringify(payload)
    }).then(function(res){
      if (!res.ok) return res.text().then(function(t){ throw new Error(t || "Save failed"); });
      return res.json();
    }).then(function(){
      showToast(id ? "Gig updated" : "Gig created");
      closeGigModal();
      loadMyGigs();
    }).catch(function(err){
      console.error(err);
      showToast("Save failed");
    });
  });
}

// ===== Delete =====
function delGig(id){
  if (!confirm("Delete this gig?")) return;

  fetch(API_BASE + "/gigs/" + id, {
    method: "DELETE",
    headers: { "X-Auth-Token": token }
  }).then(function(res){
    if (!res.ok) return res.text().then(function(t){ throw new Error(t || "Delete failed"); });
  }).then(function(){
    showToast("Gig deleted");
    myGigs = myGigs.filter(function(g){ return Number(g.id) !== Number(id); });
    renderGigs();
  }).catch(function(err){
    console.error(err);
    showToast("Delete failed");
  });
}

// ===== Init =====
loadMyGigs();

// Expose functions used in inline onclick
window.openEdit = openEdit;
window.delGig   = delGig;
