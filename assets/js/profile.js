/**
 * PLENTI — CUSTOMER PROFILE & ORDERS CONTROLLER
 * Connects directly to Node.js / MongoDB Atlas to display user profile details,
 * live active pickup orders with 4-digit codes, and completed order history.
 */

let userProfileState = {
  user: null,
  activeOrders: [],
  pastOrders: []
};

let profilePollTimer = null;

document.addEventListener("DOMContentLoaded", async () => {
  const token = localStorage.getItem("plenti_access_token");
  if (!token) {
    window.location.href = "login.html?redirect=profile.html";
    return;
  }

  initProfileForm();

  // Initial load
  await fetchUserProfileAndOrders();

  // Auto-refresh orders every 8 seconds for live pickup status updates
  profilePollTimer = setInterval(fetchUserProfileAndOrders, 8000);
});

window.addEventListener("beforeunload", () => {
  if (profilePollTimer) clearInterval(profilePollTimer);
});

// ==================== DATA FETCHING ====================
async function fetchUserProfileAndOrders() {
  if (!window.PlentiAPI) return;

  try {
    // 1. Fetch User Data
    const meRes = await PlentiAPI.auth.getMe().catch(() => null);
    if (meRes && meRes.user) {
      userProfileState.user = meRes.user;
      renderUserHeader(meRes.user);
    } else {
      const cached = localStorage.getItem("plenti_user");
      if (cached) {
        userProfileState.user = JSON.parse(cached);
        renderUserHeader(userProfileState.user);
      }
    }

    // 2. Fetch Customer Orders
    const ordersRes = await PlentiAPI.orders.getMyOrders().catch(() => null);
    if (ordersRes && Array.isArray(ordersRes.data)) {
      const all = ordersRes.data;

      userProfileState.activeOrders = all.filter(o =>
        ['pending', 'confirmed', 'preparing', 'ready'].includes(o.orderStatus)
      );

      userProfileState.pastOrders = all.filter(o =>
        ['completed', 'cancelled'].includes(o.orderStatus)
      );

      renderActiveOrders();
      renderPastOrders();
      updateUserStats(all);
    } else {
      renderEmptyActiveOrders();
      renderEmptyPastOrders();
    }
  } catch (err) {
    console.warn("[Profile] Load error:", err.message);
  }
}

// ==================== HEADER & STATS ====================
function renderUserHeader(user) {
  const initials = user.name
    ? user.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()
    : "PH";

  setElText("profileInitials", initials);
  setElText("profileFullName", user.name || "Plenti Food Hero");
  setElText("profileEmail", user.email || "N/A");
  setElText("profilePhone", user.phone || "No phone added");
  setElText("navUserBadge", `👋 ${user.name ? user.name.split(" ")[0] : "Hero"}`);

  // Populate edit form fields
  setInputValue("editUserName", user.name || "");
  setInputValue("editUserEmail", user.email || "");
  setInputValue("editUserPhone", user.phone || "");
  setInputValue("editUserCity", user.city || "");
  setInputValue("editUserAddress", user.address || "");
}

function updateUserStats(orders) {
  const totalOrders = orders.length;
  const totalSpent = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const foodSavedKg = (totalOrders * 1.5).toFixed(1);

  setElText("statTotalOrders", totalOrders);
  setElText("statTotalSpent", `₹${totalSpent.toLocaleString()}`);
  setElText("statFoodSavedKg", `${foodSavedKg} kg`);

  setElText("activeOrdersBadge", userProfileState.activeOrders.length);
  setElText("pastOrdersBadge", userProfileState.pastOrders.length);
}

// ==================== ACTIVE ORDERS ====================
function renderActiveOrders() {
  const container = document.getElementById("activeOrdersContainer");
  if (!container) return;

  const orders = userProfileState.activeOrders;
  if (orders.length === 0) {
    renderEmptyActiveOrders();
    return;
  }

  container.innerHTML = orders.map(o => {
    const businessName = o.business?.businessName || "Restaurant Partner";
    const address = o.business?.address || "Chandigarh";
    const phone = o.business?.phone || "N/A";
    const itemsText = Array.isArray(o.items)
      ? o.items.map(i => `${i.quantity}x ${escapeHtml(i.title)}`).join(", ")
      : "Surplus Food Rescue Box";

    return `
      <article class="order-card-active">
        <div style="flex: 1; min-width: 240px;">
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
            <span class="badge badge-${o.orderStatus}">${formatStatus(o.orderStatus)}</span>
            <span style="font-size:0.8rem; color:#64748B;">Order #${o.orderId}</span>
          </div>

          <h4 style="font-size:1.15rem; font-weight:800; color:#0F172A; margin:0 0 4px;">
            📍 ${escapeHtml(businessName)}
          </h4>
          <div style="font-size:0.82rem; color:#64748B; margin-bottom:8px;">
            ${escapeHtml(address)} • 📞 ${escapeHtml(phone)}
          </div>

          <div style="font-size:0.9rem; font-weight:600; color:#0F172A; margin-bottom:4px;">
            ${itemsText}
          </div>

          <div style="font-size:0.82rem; color:#065F46; font-weight:700;">
            ⏰ Pickup Window: ${escapeHtml(o.pickupWindow || "Today evening")}
          </div>
        </div>

        <!-- 4-Digit Pickup Verification Code -->
        <div class="pickup-code-box">
          <div style="font-size:0.68rem; text-transform:uppercase; font-weight:800; letter-spacing:0.5px; color:#64748B;">
            Counter Pickup Code
          </div>
          <div class="pickup-code-val">
            ${o.pickupCode || '----'}
          </div>
          <div style="font-size:0.7rem; color:#059669; font-weight:600; margin-top:2px;">
            Show code at counter
          </div>
        </div>

        <div style="text-align:right; min-width:110px;">
          <div style="font-size:1.2rem; font-weight:850; color:#0F172A;">₹${o.totalAmount}</div>
          <div style="font-size:0.75rem; color:#10B981; font-weight:700; margin-bottom:8px;">Paid Online ✓</div>
          <button class="btn btn-outline btn-sm" onclick="viewOrderReceipt('${o.orderId}')">View Receipt</button>
        </div>
      </article>
    `;
  }).join("");
}

function renderEmptyActiveOrders() {
  const container = document.getElementById("activeOrdersContainer");
  if (!container) return;

  container.innerHTML = `
    <div style="text-align:center; padding:48px 20px; background:white; border:1px solid #E2E8F0; border-radius:16px;">
      <div style="font-size:3rem; margin-bottom:12px;">🛍️</div>
      <h4 style="font-size:1.15rem; font-weight:800; color:#0F172A; margin-bottom:6px;">No Active Pickup Orders</h4>
      <p style="font-size:0.9rem; color:#64748B; max-width:420px; margin:0 auto 20px;">
        Explore fresh surplus boxes from cafes and bakeries nearby at up to 70% discount!
      </p>
      <a href="index.html#marketplaceSection" class="btn btn-primary btn-sm" style="display:inline-block; padding:10px 24px;">Browse Surplus Marketplace →</a>
    </div>
  `;
}

// ==================== PAST ORDERS ====================
function renderPastOrders() {
  const container = document.getElementById("pastOrdersContainer");
  if (!container) return;

  const orders = userProfileState.pastOrders;
  if (orders.length === 0) {
    renderEmptyPastOrders();
    return;
  }

  container.innerHTML = orders.map(o => {
    const businessName = o.business?.businessName || "Restaurant Partner";
    const itemsText = Array.isArray(o.items)
      ? o.items.map(i => `${i.quantity}x ${escapeHtml(i.title)}`).join(", ")
      : "Surplus Food Box";
    const dateStr = new Date(o.createdAt).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });

    return `
      <div style="background:white; border:1px solid #E2E8F0; border-radius:12px; padding:18px 20px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
        <div>
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
            <strong style="color:#0F172A; font-size:1rem;">${escapeHtml(businessName)}</strong>
            <span class="badge badge-${o.orderStatus}">${formatStatus(o.orderStatus)}</span>
          </div>
          <div style="font-size:0.85rem; color:#64748B;">${itemsText}</div>
          <div style="font-size:0.75rem; color:#94A3B8; margin-top:4px;">Rescued on ${dateStr} • Order #${o.orderId}</div>
        </div>

        <div style="text-align:right;">
          <div style="font-weight:850; font-size:1.1rem; color:#0F172A; margin-bottom:6px;">₹${o.totalAmount}</div>
          <button class="btn btn-outline btn-sm" onclick="viewOrderReceipt('${o.orderId}')">Receipt</button>
        </div>
      </div>
    `;
  }).join("");
}

function renderEmptyPastOrders() {
  const container = document.getElementById("pastOrdersContainer");
  if (!container) return;

  container.innerHTML = `
    <div style="text-align:center; padding:36px 20px; background:white; border:1px solid #E2E8F0; border-radius:16px; color:#64748B;">
      <p style="margin:0; font-size:0.9rem;">You have not completed any surplus pickups yet.</p>
    </div>
  `;
}

// ==================== TABS ====================
window.switchProfileTab = function(tabId) {
  document.querySelectorAll(".profile-tab-btn").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-tab") === tabId);
  });

  document.querySelectorAll(".profile-tab-pane").forEach(pane => {
    pane.style.display = (pane.id === `tab-${tabId}`) ? "block" : "none";
  });
};

// ==================== RECEIPT MODAL ====================
window.viewOrderReceipt = function(orderId) {
  const allOrders = [...userProfileState.activeOrders, ...userProfileState.pastOrders];
  const order = allOrders.find(o => o.orderId === orderId);
  if (!order) return;

  const modal = document.getElementById("receiptModal");
  const title = document.getElementById("modalReceiptTitle");
  const body = document.getElementById("modalReceiptBody");

  title.textContent = `Receipt — Order ${order.orderId}`;
  body.innerHTML = `
    <div style="background:#F8FAFC; border:1.5px dashed #10B981; border-radius:12px; padding:16px; text-align:center; margin-bottom:16px;">
      <div style="font-size:0.75rem; text-transform:uppercase; color:#64748B; font-weight:700;">Counter Pickup Code</div>
      <div style="font-size:2.2rem; font-weight:850; font-family:monospace; color:#065F46;">${order.pickupCode || '----'}</div>
      <span class="badge badge-${order.orderStatus}" style="margin-top:4px;">${formatStatus(order.orderStatus)}</span>
    </div>

    <div style="font-size:0.85rem; line-height:1.6; color:#0F172A; margin-bottom:16px;">
      <div><strong>Partner Store:</strong> ${escapeHtml(order.business?.businessName || 'Partner')}</div>
      <div><strong>Pickup Address:</strong> ${escapeHtml(order.business?.address || 'Chandigarh')}</div>
      <div><strong>Pickup Window:</strong> ${escapeHtml(order.pickupWindow || 'Today')}</div>
      <div><strong>Payment:</strong> Paid (₹${order.totalAmount})</div>
    </div>

    <div style="border-top:1px solid #E2E8F0; padding-top:12px;">
      <div style="font-size:0.85rem; font-weight:750; margin-bottom:8px;">Items Ordered:</div>
      <ul style="padding-left:18px; margin:0; font-size:0.85rem; color:#64748B;">
        ${Array.isArray(order.items) && order.items.length > 0
          ? order.items.map(i => `<li>${i.quantity}x ${escapeHtml(i.title)} (₹${i.price} each)</li>`).join("")
          : `<li>Surplus Food Rescue Box</li>`}
      </ul>
    </div>
  `;

  modal.classList.add("open");
};

window.closeReceiptModal = function() {
  const modal = document.getElementById("receiptModal");
  if (modal) modal.classList.remove("open");
};

// ==================== PROFILE EDIT FORM ====================
function initProfileForm() {
  const form = document.getElementById("profileForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("saveProfileBtn");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Saving...";
    }

    const payload = {
      name: document.getElementById("editUserName").value.trim(),
      phone: document.getElementById("editUserPhone").value.trim(),
      city: document.getElementById("editUserCity").value.trim(),
      address: document.getElementById("editUserAddress").value.trim()
    };

    try {
      const res = await PlentiAPI.auth.updateProfile(payload);
      alert("✓ Profile details updated successfully!");
      if (res && res.user) {
        userProfileState.user = res.user;
        localStorage.setItem("plenti_user", JSON.stringify(res.user));
        renderUserHeader(res.user);
      }
    } catch (err) {
      alert(`Failed to update profile: ${err.message}`);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "Save Changes";
      }
    }
  });
}

// ==================== LOGOUT ====================
window.handleLogout = function() {
  localStorage.removeItem("plenti_access_token");
  localStorage.removeItem("plenti_user");
  window.location.href = "login.html";
};

// ==================== HELPERS ====================
function setElText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function setInputValue(id, val) {
  const el = document.getElementById(id);
  if (el && val !== undefined) el.value = val;
}

function formatStatus(status) {
  if (!status) return "";
  const map = {
    pending: "Order Placed",
    confirmed: "Confirmed",
    preparing: "In Preparation",
    ready: "Ready for Pickup",
    completed: "Completed",
    cancelled: "Cancelled"
  };
  return map[status] || status.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase());
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
