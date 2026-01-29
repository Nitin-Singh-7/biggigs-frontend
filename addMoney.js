const API_BASE = "http://localhost:8080/api";

// Session
const token = localStorage.getItem("authToken");
const currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");
if (!token || !currentUser) location.href = "loginSignupPage.html";

// Navbar elements
const navUsername  = document.getElementById("navUsername");
const navUserWrap  = document.getElementById("navUserWrap");
const userPopover  = document.getElementById("userPopover");
const popBalance   = document.getElementById("popBalance");
const popRole      = document.getElementById("popRole");
const sideMenu     = document.getElementById("sideMenu");
const menuBtn      = document.getElementById("menuBtn");
const logoutLink   = document.getElementById("logoutLink");

// Page elements
const balEl   = document.getElementById("currentBalance");
const form    = document.getElementById("addForm");
const amountI = document.getElementById("amount");
const chips   = document.querySelectorAll(".chip");
const method  = document.getElementById("method");

// Show username
navUsername.textContent = currentUser.name || "User";

// Get & show balance (demo: localStorage 'balance' OR currentUser.balance)
function getBalance() {
  const stored = localStorage.getItem("balance");
  if (currentUser && currentUser.balance != null) return Number(currentUser.balance);
  return stored != null ? Number(stored) : 0;
}
function setBalance(v) {
  // Demo only: store locally and mirror to currentUser for popover display
  localStorage.setItem("balance", String(v));
  const u = JSON.parse(localStorage.getItem("currentUser") || "null");
  if (u) { u.balance = v; localStorage.setItem("currentUser", JSON.stringify(u)); }
}
function renderBalances() {
  const b = getBalance();
  balEl.textContent     = `₹${b}`;
  popBalance.textContent = `₹${b}`;
  popRole.textContent    = currentUser?.role || "-";
}
renderBalances();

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
  if (!e.target.closest("#sideMenu") && !e.target.closest("#menuBtn")) sideMenu.classList.remove("open");
});

// Logout
logoutLink?.addEventListener("click", (e)=>{
  e.preventDefault();
  localStorage.clear();
  location.href = "loginSignupPage.html";
});

// Quick chips
chips.forEach(c => {
  c.addEventListener("click", () => {
    const add = Number(c.dataset.amt || 0);
    amountI.value = String((Number(amountI.value || 0) + add) || add);
  });
});

// Submit (DEMO)
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const amt = Number(amountI.value);
  if (!amt || amt <= 0) return alert("Enter a valid amount.");

  try {
    const res = await fetch("http://localhost:8080/api/wallet/deposit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Auth-Token": localStorage.getItem("authToken")
      },
      body: JSON.stringify({ amount: amt, method: method.value }) // UPI | CARD | NETBANKING
    });
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json(); // { balance }
    // Update UI + cache
    const u = JSON.parse(localStorage.getItem("currentUser") || "null");
    if (u) { u.balance = data.balance; localStorage.setItem("currentUser", JSON.stringify(u)); }
    document.getElementById("currentBalance").textContent = `₹${data.balance}`;
    const popBalance = document.getElementById("popBalance");
    if (popBalance) popBalance.textContent = `₹${data.balance}`;

    alert(`₹${amt} deposited via ${method.value}.`);
    amountI.value = "";
  } catch (err) {
    console.error(err);
    alert("Deposit failed. Try again.");
  }
});


async function fetchWalletBalance() {
  try {
    const res = await fetch("http://localhost:8080/api/wallet/me", {
      headers: { "X-Auth-Token": localStorage.getItem("authToken") }
    });
    if (!res.ok) return;
    const data = await res.json(); // { balance: number }
    // update UI + local cache for popovers
    const u = JSON.parse(localStorage.getItem("currentUser") || "null");
    if (u) { u.balance = data.balance; localStorage.setItem("currentUser", JSON.stringify(u)); }
    // update any balance labels if present
    const popBalance = document.getElementById("popBalance");
    if (popBalance) popBalance.textContent = `₹${data.balance}`;
  } catch {}
}
// Call once after login/when page loads:
fetchWalletBalance();

