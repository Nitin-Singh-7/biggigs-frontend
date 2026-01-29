// ===== Config =====
const API_BASE = "http://localhost:8080/api";

// ===== Session =====
const token = localStorage.getItem("authToken");
const currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");
if (!token || !currentUser) location.href = "loginSignupPage.html";

// ===== Navbar / Popover / Side menu =====
const navUsername  = document.getElementById("navUsername");
const navUserWrap  = document.getElementById("navUserWrap");
const userPopover  = document.getElementById("userPopover");
const popBalance   = document.getElementById("popBalance");
const popRole      = document.getElementById("popRole");
const sideMenu     = document.getElementById("sideMenu");
const menuBtn      = document.getElementById("menuBtn");
const logoutLink   = document.getElementById("logoutLink");

navUsername.textContent = currentUser.name || "User";
(function fillUserPopover(){
  const stored = localStorage.getItem("balance");
  const balance = (currentUser && currentUser.balance != null)
    ? currentUser.balance : (stored != null ? Number(stored) : 0);
  popBalance.textContent = `₹${balance}`;
  popRole.textContent = currentUser?.role || "-";
})();
navUserWrap.addEventListener("click",(e)=>{ e.stopPropagation(); userPopover.classList.toggle("open"); });
document.addEventListener("click",()=> userPopover.classList.remove("open"));
menuBtn?.addEventListener("click",(e)=>{ e.stopPropagation(); sideMenu.classList.toggle("open"); });
document.addEventListener("click",(e)=>{ if(!e.target.closest("#sideMenu") && !e.target.closest("#menuBtn")) sideMenu.classList.remove("open"); });
logoutLink?.addEventListener("click",(e)=>{ e.preventDefault(); localStorage.clear(); location.href="loginSignupPage.html"; });

// ===== Chat elements =====
const threadsUL     = document.getElementById("threads");
const chatSearch    = document.getElementById("chatSearch");
const chatBody      = document.getElementById("chatBody");
const emptyChat     = document.getElementById("emptyChat");
const peerNameEl    = document.getElementById("peerName");
const peerSubEl     = document.getElementById("peerSub");
const viewOrderBtn  = document.getElementById("viewOrderBtn");
const sendForm      = document.getElementById("sendForm");
const messageInput  = document.getElementById("messageInput");

// ===== State =====
let allThreads = [];     // [{orderId, peerName, lastText, lastTime, gigTitle}]
let activeOrderId = null;

// ===== Helpers =====
function escapeHtml(s){ if(s==null) return ""; return String(s)
  .replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
  .replaceAll('"',"&quot;").replaceAll("'","&#039;"); }
function fmtTime(iso){ const d=new Date(iso); if(isNaN(d)) return ""; return d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}); }
function fmtDate(iso){ const d=new Date(iso); if(isNaN(d)) return ""; return d.toLocaleDateString([], {month:'short', day:'numeric'}); }
function scrollToBottom(){ chatBody.scrollTop = chatBody.scrollHeight; }

// ===== Threads (orders) =====
async function fetchThreads(){
  // Client sees their orders, Freelancer sees orders for their gigs
  const path = currentUser.role === "FREELANCER" ? "/orders/freelancer" : "/orders/client";
  const res = await fetch(`${API_BASE}${path}`, { headers:{ "X-Auth-Token": token } });
  if(!res.ok){ threadsUL.innerHTML = `<li style="padding:12px;">Could not load conversations.</li>`; return; }
  const orders = await res.json(); // expect array of orders with gig + users
  // Build thread list
  allThreads = orders.map(o => {
    const orderId = o.id;
    const gigTitle = o.gig?.title || `Order #${orderId}`;
    // Peer name: if I'm client, peer is freelancer name; if I'm freelancer, peer is client name
    let peerName = "User";
    if (currentUser.role === "CLIENT") {
      peerName = o.gig?.freelancer?.name || o.freelancer?.name || "Freelancer";
    } else {
      peerName = o.client?.name || "Client";
    }
    return { orderId, gigTitle, peerName, lastText: "", lastTime: "" };
  });
  renderThreads(allThreads);
}

function renderThreads(list){
  if(!list.length){
    threadsUL.innerHTML = `<li style="padding:12px;color:#666;">No conversations yet.</li>`;
    return;
  }
  threadsUL.innerHTML = list.map(t => `
    <li class="thread" data-order-id="${t.orderId}">
      <img class="avatar" src="assets/images/avatar.png" alt="">
      <div class="meta">
        <div class="top">
          <span class="name">${escapeHtml(t.peerName)}</span>
          <time class="time">${escapeHtml(t.lastTime || "")}</time>
        </div>
        <div class="last">${escapeHtml(t.lastText || t.gigTitle)}</div>
      </div>
    </li>
  `).join("");

  // Click handlers
  document.querySelectorAll(".thread").forEach(li=>{
    li.addEventListener("click", async ()=>{
      document.querySelectorAll(".thread").forEach(n=>n.classList.remove("active"));
      li.classList.add("active");
      const oid = Number(li.dataset.orderId);
      await openConversation(oid);
    });
  });
}

// ===== Open a conversation =====
async function openConversation(orderId){
  activeOrderId = orderId;
  emptyChat.style.display = "none";
  // Set header labels
  const thread = allThreads.find(t=>t.orderId===orderId);
  peerNameEl.textContent = thread ? thread.peerName : "Conversation";
  peerSubEl.textContent  = `Order: #${orderId} • ${thread?.gigTitle || ""}`;

  // Fetch messages
  const res = await fetch(`${API_BASE}/messages/${orderId}`, { headers:{ "X-Auth-Token": token } });
  if(!res.ok){ chatBody.innerHTML = `<div style="padding:10px;">Could not load messages.</div>`; return; }
  const msgs = await res.json(); // expect [{sender, content, timestamp, ...}]
  renderMessages(msgs);

  // Update preview in thread
  if (msgs.length){
    const last = msgs[msgs.length-1];
    const li = document.querySelector(`.thread[data-order-id="${orderId}"]`);
    if (li){
      li.querySelector(".last").textContent = last.content || "";
      li.querySelector(".time").textContent = last.timestamp ? fmtTime(last.timestamp) : "";
    }
  }
}

function renderMessages(msgs){
    if(!msgs || !msgs.length){
      chatBody.innerHTML = `<div class="empty-chat">No messages yet. Say hello!</div>`;
      return;
    }
    chatBody.innerHTML = msgs.map(m=>{
      // detect "me"
      const isMe =
        (typeof m.sender === "string" && m.sender.toUpperCase().includes(currentUser.role)) ||
        (m.sender?.id && Number(m.sender.id) === Number(currentUser.id)) || false;
  
      // ---- normalize content ----
      let raw = m.content ?? m.message ?? m.text ?? "";
      if (typeof raw === "string") {
        // strip "content:" prefix
        raw = raw.replace(/^content\s*:\s*/i, "");
        // try parse JSON string {"content":"hi"}
        try {
          const obj = JSON.parse(raw);
          if (obj && typeof obj === "object" && obj.content) raw = obj.content;
        } catch {}
      } else if (raw && typeof raw === "object" && raw.content) {
        raw = raw.content;
      }
      const text = escapeHtml(String(raw));
      const time = m.timestamp ? fmtTime(m.timestamp) : "";
      const cls = isMe ? "me" : "other";
  
      return `
        <div class="msg row ${cls}">
          <div class="bubble">${text}</div>
          <time>${time}</time>
        </div>
      `;
    }).join("");
    scrollToBottom();
  }
  

// View order
viewOrderBtn.addEventListener("click", ()=>{
  if (activeOrderId) location.href = "myOrders.html";
});

// ===== Send message =====
// ===== Send message =====
sendForm.addEventListener("submit", async (e)=>{
    e.preventDefault();
    const text = messageInput.value.trim();
    if (!text || !activeOrderId) return;
  
    // Show message instantly (optimistic UI)
    const now = new Date();
    const bubble = document.createElement("div");
    bubble.className = "msg row me";
    bubble.innerHTML = `<div class="bubble">${escapeHtml(text)}</div><time>${fmtTime(now)}</time>`;
    if (chatBody.querySelector(".empty-chat")) chatBody.innerHTML = "";
    chatBody.appendChild(bubble);
    scrollToBottom();
    messageInput.value = "";
  
    // Send to backend
    try {
      const res = await fetch(`${API_BASE}/messages/${activeOrderId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Auth-Token": token
        },
        body: JSON.stringify({ content: text })
      });
  
      // Just check status — ignore returned data (don’t show raw JSON)
      if (!res.ok) throw new Error(await res.text() || "Failed to send message");
      
    } catch (err) {
      console.error(err);
      bubble.querySelector(".bubble").style.border = "1px solid #f00"; // mark as failed
    }
  });
  

// ===== Search threads =====
chatSearch.addEventListener("input", ()=>{
  const q = chatSearch.value.toLowerCase().trim();
  if (!q) return renderThreads(allThreads);
  const f = allThreads.filter(t =>
    (t.peerName||"").toLowerCase().includes(q) ||
    (t.gigTitle||"").toLowerCase().includes(q)
  );
  renderThreads(f);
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


// ===== Init =====
fetchThreads();
