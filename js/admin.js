/* ==========================================================================
   ParkEasy — Separate Admin Portal Controller (admin.html)
   ========================================================================== */

(function (global) {
  "use strict";

  const Store = global.ParkEasyStore;
  const Illus = global.ParkEasyIllustrations;

  const adminUi = {
    tab: "users",
    pendingRejectAction: null,
  };

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toast(message) {
    const stack = document.getElementById("toast-stack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 4000);
  }

  function statusBadge(status) {
    if (status === "Verified" || status === "Confirmed" || status === "Completed") {
      return `<span class="badge badge-verified">${escapeHtml(status)}</span>`;
    }
    if (status === "Checked in") {
      return `<span class="badge badge-accent">${escapeHtml(status)}</span>`;
    }
    if (status === "Rejected" || status === "Cancelled" || status === "Declined") {
      return `<span class="badge badge-rejected">${escapeHtml(status)}</span>`;
    }
    return `<span class="badge badge-pending">${escapeHtml(status)}</span>`;
  }

  function syncScreen() {
    const state = Store.getState();
    const signedIn = Boolean(state.adminSignedIn);

    document.getElementById("view-admin-login").classList.toggle("hidden", signedIn);
    document.getElementById("admin-navbar").classList.toggle("hidden", !signedIn);
    document.getElementById("view-admin-dashboard").classList.toggle("hidden", !signedIn);

    if (signedIn) {
      renderAdminDashboard();
    }
  }

  function renderAdminDashboard() {
    const state = Store.getState();

    document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-admin-tab") === adminUi.tab);
    });
    document.getElementById("admin-tab-users").classList.toggle("hidden", adminUi.tab !== "users");
    document.getElementById("admin-tab-listings").classList.toggle("hidden", adminUi.tab !== "listings");
    document.getElementById("admin-tab-bookings").classList.toggle("hidden", adminUi.tab !== "bookings");

    const pendingUsers = state.users.filter((u) => u.status === "Pending").length;
    const pendingListings = state.spaces.filter((s) => s.approvalStatus === "Pending").length;
    const activeStatuses = new Set(["Confirmed", "Checked in", "Completed"]);
    const revenueBookings = state.bookings.filter((b) => activeStatuses.has(b.status));
    const totalCommission = revenueBookings.reduce((sum, b) => sum + b.platformFee, 0);

    document.getElementById("admin-stats").innerHTML = `
      <div class="card stat-card">
        <span class="subtle">Pending user verifications</span>
        <div class="stat-value">${pendingUsers}</div>
      </div>
      <div class="card stat-card">
        <span class="subtle">Pending space listings</span>
        <div class="stat-value">${pendingListings}</div>
      </div>
      <div class="card stat-card">
        <span class="subtle">Total platform bookings</span>
        <div class="stat-value">${state.bookings.length}</div>
      </div>
      <div class="card stat-card" style="background: var(--accent-soft); border-color: #bbf7d0;">
        <span class="subtle">Simulated commission (15%)</span>
        <div class="stat-value">₹${totalCommission.toFixed(2)}</div>
      </div>
    `;

    if (adminUi.tab === "users") renderUsersList(state);
    else if (adminUi.tab === "listings") renderListingsList(state);
    else renderBookingsTable(state);
  }

  function renderUsersList(state) {
    const container = document.getElementById("admin-users-list");
    container.innerHTML = state.users
      .map((u) => {
        const isDriver = u.role === "driver";
        const detailsHtml = isDriver && u.driverProfile
          ? `
            <div class="space-meta-row">
              <span>Licence: <strong>${escapeHtml(u.driverProfile.licenceNumber || "—")}</strong> (exp ${escapeHtml(u.driverProfile.licenceExpiry || "—")})</span>
              <span>·</span>
              <span>Vehicle: <strong>${escapeHtml(u.driverProfile.vehicleNumber || "—")}</strong> (${escapeHtml(u.driverProfile.vehicleType)})</span>
              <span>·</span>
              <span>Doc (demo): <strong>${escapeHtml(u.driverProfile.licencePhotoName || "—")}</strong></span>
            </div>
          `
          : u.ownerProfile
          ? `
            <div class="space-meta-row">
              <span>Proof: <strong>${escapeHtml(u.ownerProfile.proofType)}</strong> (${escapeHtml(u.ownerProfile.proofFileName || "—")})</span>
              <span>·</span>
              <span>Gov ID: <strong>${escapeHtml(u.ownerProfile.govIdName || "—")}</strong></span>
              <span>·</span>
              <span>NOC: <strong>${u.ownerProfile.nocNeeded ? escapeHtml(u.ownerProfile.nocFileName || "Required") : "Not needed"}</strong></span>
            </div>
            <div class="subtle" style="margin-top: 4px;">Address: ${escapeHtml(u.ownerProfile.address || "—")} (Pin ${u.ownerProfile.pinX}%, ${u.ownerProfile.pinY}%)</div>
          `
          : `<div class="subtle">No verification details submitted yet.</div>`;

        return `
          <article class="card space-card">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap;">
              <div>
                <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                  <span class="tag">${isDriver ? "Driver" : u.role === "big-parking" ? "Big Parking" : "Parking Owner"}</span>
                  ${statusBadge(u.status)}
                  <span class="tag">${u.otpVerified ? "OTP Verified" : "OTP Unverified"}</span>
                </div>
                <h3 class="h3-card" style="margin-top: 6px;">${escapeHtml(u.name || "Unnamed account")}</h3>
                <div class="subtle">${escapeHtml(u.identifier)} · Mobile: ${escapeHtml(u.mobile || "—")}</div>
              </div>
              <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                ${u.status !== "Verified" ? `<button type="button" class="btn btn-primary btn-sm" data-approve-user="${escapeHtml(u.id)}">Approve</button>` : ""}
                ${u.status !== "Rejected" ? `<button type="button" class="btn btn-danger btn-sm" data-reject-user="${escapeHtml(u.id)}">Reject</button>` : ""}
              </div>
            </div>

            ${detailsHtml}

            ${
              u.status === "Rejected" && u.rejectionReason
                ? `<div class="alert alert-danger" style="padding: 8px 12px;"><span><strong>Rejection reason:</strong> ${escapeHtml(u.rejectionReason)}</span></div>`
                : ""
            }
          </article>
        `;
      })
      .join("");

    container.querySelectorAll("[data-approve-user]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.setUserVerification(btn.getAttribute("data-approve-user"), "Verified", "");
        toast("User verification approved.");
        renderAdminDashboard();
      });
    });

    container.querySelectorAll("[data-reject-user]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openRejectModal({ type: "user", id: btn.getAttribute("data-reject-user") });
      });
    });
  }

  function renderListingsList(state) {
    const container = document.getElementById("admin-listings-list");
    if (!state.spaces.length) {
      container.innerHTML = `<div class="card"><strong>No listings found</strong></div>`;
      return;
    }

    container.innerHTML = state.spaces
      .map((s) => {
        const owner = state.users.find((u) => u.id === s.ownerId);
        const minPrice = Store.getVehiclePrice(s, "all");
        const evInfo = s.evCharging && s.evCharging.available ? `EV: ${s.evCharging.type}` : "No EV charger";
        return `
          <article class="card space-card">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap;">
              <div>
                <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                  ${statusBadge(s.approvalStatus)}
                  <span class="tag">From ₹${escapeHtml(minPrice)}/hr</span>
                  <span class="tag">${s.active ? "Open" : "Closed"}</span>
                  <span class="tag">PIN ${escapeHtml(s.pinCode || "—")}</span>
                </div>
                <h3 class="h3-card" style="margin-top: 6px;">${escapeHtml(s.title)}</h3>
                <div class="subtle">${escapeHtml(s.address)} · Owner: ${escapeHtml(owner ? owner.name || owner.identifier : s.ownerId)}</div>
              </div>
              <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                ${s.approvalStatus !== "Verified" ? `<button type="button" class="btn btn-primary btn-sm" data-approve-space="${escapeHtml(s.id)}">Approve listing</button>` : ""}
                ${s.approvalStatus !== "Rejected" ? `<button type="button" class="btn btn-danger btn-sm" data-reject-space="${escapeHtml(s.id)}">Reject</button>` : ""}
              </div>
            </div>

            <div class="space-meta-row">
              <span>Slots: <strong>${escapeHtml(s.slots.join(", "))}</strong></span>
              <span>·</span>
              <span>Hours: <strong>${escapeHtml(s.openTime)}–${escapeHtml(s.closeTime)}</strong></span>
              <span>·</span>
              <span>Vehicles: <strong>${escapeHtml(s.vehicleTypes.join(", "))}</strong></span>
              <span>·</span>
              <span>${escapeHtml(evInfo)}</span>
            </div>

            ${
              s.approvalStatus === "Rejected" && s.rejectionReason
                ? `<div class="alert alert-danger" style="padding: 8px 12px;"><span><strong>Rejection reason:</strong> ${escapeHtml(s.rejectionReason)}</span></div>`
                : ""
            }
          </article>
        `;
      })
      .join("");

    container.querySelectorAll("[data-approve-space]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.setListingApproval(btn.getAttribute("data-approve-space"), "Verified", "");
        toast("Parking listing approved.");
        renderAdminDashboard();
      });
    });

    container.querySelectorAll("[data-reject-space]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openRejectModal({ type: "space", id: btn.getAttribute("data-reject-space") });
      });
    });
  }

  function renderBookingsTable(state) {
    const tbody = document.getElementById("admin-bookings-tbody");
    if (!state.bookings.length) {
      tbody.innerHTML = `<tr><td colspan="8" class="subtle">No bookings recorded.</td></tr>`;
      return;
    }

    tbody.innerHTML = state.bookings
      .map((bk) => {
        const space = state.spaces.find((s) => s.id === bk.spaceId);
        return `
          <tr>
            <td><strong>${escapeHtml(bk.id)}</strong></td>
            <td>${escapeHtml(bk.driverName)}<div class="subtle">${escapeHtml(bk.vehicleNumber)}</div></td>
            <td>${escapeHtml(space ? space.title : bk.spaceId)}<div class="subtle">Slot ${escapeHtml(bk.slotCode)}</div></td>
            <td>${escapeHtml(bk.date)}<div class="subtle">${escapeHtml(bk.startTime)}–${escapeHtml(bk.endTime)} (${bk.hours} hr)</div></td>
            <td>${statusBadge(bk.status)}</td>
            <td>₹${bk.grossAmount.toFixed(2)}</td>
            <td><strong>₹${bk.platformFee.toFixed(2)}</strong></td>
            <td>₹${bk.ownerNet.toFixed(2)}</td>
          </tr>
        `;
      })
      .join("");
  }

  function openRejectModal(action) {
    adminUi.pendingRejectAction = action;
    document.getElementById("reject-reason-input").value = "";
    document.getElementById("modal-reject").classList.remove("hidden");
  }

  function closeRejectModal() {
    adminUi.pendingRejectAction = null;
    document.getElementById("modal-reject").classList.add("hidden");
  }

  document.addEventListener("DOMContentLoaded", () => {
    Illus.injectAll();

    document.getElementById("admin-login-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const errEl = document.getElementById("admin-login-error");
      errEl.classList.add("hidden");

      const res = Store.adminSignIn(
        document.getElementById("admin-email").value,
        document.getElementById("admin-password").value
      );
      if (!res.ok) {
        errEl.textContent = res.error;
        errEl.classList.remove("hidden");
        return;
      }
      toast("Signed in to Admin Portal.");
      syncScreen();
    });

    document.getElementById("admin-logout-btn").addEventListener("click", () => {
      Store.adminSignOut();
      toast("Admin signed out.");
      syncScreen();
    });

    document.getElementById("admin-reset-btn").addEventListener("click", () => {
      Store.resetDemo();
      Store.adminSignIn("admin@parkeasy.demo", "admin123");
      toast("Demo data reset to initial state.");
      syncScreen();
    });

    document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        adminUi.tab = btn.getAttribute("data-admin-tab");
        renderAdminDashboard();
      });
    });

    document.getElementById("reject-cancel-btn").addEventListener("click", closeRejectModal);
    document.getElementById("modal-reject").addEventListener("click", (e) => {
      if (e.target.id === "modal-reject") closeRejectModal();
    });

    document.getElementById("reject-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const reason = document.getElementById("reject-reason-input").value.trim();
      if (!reason || !adminUi.pendingRejectAction) return;

      if (adminUi.pendingRejectAction.type === "user") {
        Store.setUserVerification(adminUi.pendingRejectAction.id, "Rejected", reason);
        toast("User verification rejected with reason.");
      } else {
        Store.setListingApproval(adminUi.pendingRejectAction.id, "Rejected", reason);
        toast("Listing rejected with reason.");
      }
      closeRejectModal();
      renderAdminDashboard();
    });

    global.addEventListener("storage", () => syncScreen());
    syncScreen();
  });
})(window);
