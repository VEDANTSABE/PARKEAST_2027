/* ==========================================================================
   ParkEasy — Main Application Controller (index.html)
   ========================================================================== */

(function (global) {
  "use strict";

  const Store = global.ParkEasyStore;
  const Seed = global.ParkEasySeed;
  const Illus = global.ParkEasyIllustrations;

  const ui = {
    selectedRole: "driver",
    currentView: "login",
    driverTab: "explore",
    ownerTab: "spaces",
    vehicleTab: "all",
    exploreView: "split",
    highlightedSpaceId: null,
    activeOtpCode: null,
    otpVerifiedInForm: false,
    verifyPin: { x: 52, y: 48 },
    ownerPin: { x: 45, y: 52 },
    userLocation: null,
    locationDenied: false,
    ownerBuilderLayout: null,
    skipLoginAnim: Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches),
    loginTransitionTimer: null,
    blinkTimer: null,
    slotModal: {
      spaceId: null,
      vehicleType: "Car",
      date: "",
      startTime: "10:00",
      endTime: "12:00",
      floorId: "G",
      selectedSlot: null,
      zoom: 1,
      step: "select", // "select" | "pay"
      holdId: null,
      timerId: null,
    },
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
    setTimeout(() => {
      el.remove();
    }, 4200);
  }

  function statusBadgeHtml(status) {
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

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove("hidden");
  }

  function clearSlotHoldTimer() {
    if (ui.slotModal.timerId) {
      clearInterval(ui.slotModal.timerId);
      ui.slotModal.timerId = null;
    }
  }

  function closeModal(id) {
    if (id === "modal-booking") {
      clearSlotHoldTimer();
      if (ui.slotModal.holdId) {
        Store.releaseHold(ui.slotModal.holdId);
        ui.slotModal.holdId = null;
        if (ui.currentView === "dashboard" && Store.getCurrentUser()?.role === "driver") {
          renderDriverExplore(Store.getCurrentUser());
        }
      }
      ui.slotModal.step = "select";
    }
    const el = document.getElementById(id);
    if (el) el.classList.add("hidden");
  }

  function setupScrollReveal() {
    const items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in global)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    items.forEach((el) => observer.observe(el));
  }

  /* ---------- View Switching ---------- */
  function showView(viewName) {
    ui.currentView = viewName;
    const views = ["view-login", "view-verify", "view-home", "view-driver-dashboard", "view-owner-dashboard"];
    views.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.add("hidden");
    });

    const navbar = document.getElementById("app-navbar");
    const user = Store.getCurrentUser();

    if (!user || viewName === "login") {
      if (navbar) navbar.classList.add("hidden");
      const loginView = document.getElementById("view-login");
      loginView.classList.remove("hidden");
      loginView.classList.toggle("reduce-motion", ui.skipLoginAnim);
      showLoginPanel("login");
      const ticketInner = document.getElementById("auth-ticket-inner");
      if (ticketInner) ticketInner.classList.remove("is-flipped");
      resetLoginSceneState();
      const idField = document.getElementById("auth-identifier");
      const pwField = document.getElementById("auth-password");
      if (idField) idField.value = "";
      if (pwField) {
        pwField.value = "";
        pwField.type = "password";
      }
      const pwBtn = document.getElementById("auth-password-toggle");
      if (pwBtn) {
        pwBtn.textContent = "Show";
        pwBtn.setAttribute("aria-pressed", "false");
        pwBtn.setAttribute("aria-label", "Show password");
      }
      return;
    }

    if (navbar) navbar.classList.remove("hidden");
    syncNavbar(user);

    if (viewName === "verify") {
      document.getElementById("view-verify").classList.remove("hidden");
      renderVerifyView(user);
    } else if (viewName === "home") {
      document.getElementById("view-home").classList.remove("hidden");
      renderHomeView(user);
      setupScrollReveal();
    } else if (viewName === "dashboard") {
      if (user.role === "driver") {
        document.getElementById("view-driver-dashboard").classList.remove("hidden");
        renderDriverDashboard(user);
      } else {
        document.getElementById("view-owner-dashboard").classList.remove("hidden");
        renderOwnerDashboard(user);
      }
    }

    global.scrollTo({ top: 0, behavior: "smooth" });
  }

  function showLoginPanel(name) {
    const panels = { login: "login-panel-main", how: "login-panel-how", about: "login-panel-about" };
    Object.keys(panels).forEach((key) => {
      const el = document.getElementById(panels[key]);
      if (el) el.classList.toggle("hidden", key !== name);
    });
    document.querySelectorAll(".login-nav [data-login-tab]").forEach((btn) => {
      const active = btn.getAttribute("data-login-tab") === name;
      btn.classList.toggle("is-active", active);
      if (active) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });
  }

  function syncNavbar(user) {
    const statusPill = document.getElementById("nav-status-pill");
    if (statusPill) {
      statusPill.className = `badge ${
        user.status === "Verified"
          ? "badge-verified"
          : user.status === "Rejected"
          ? "badge-rejected"
          : "badge-pending"
      }`;
      statusPill.textContent = user.status;
    }

    const dashBtn = document.getElementById("nav-dashboard-btn");
    if (dashBtn) {
      dashBtn.textContent =
        user.role === "driver"
          ? "Driver Dashboard"
          : user.role === "big-parking"
          ? "Big Parking Hub"
          : "Owner Dashboard";
      dashBtn.classList.toggle("is-active", ui.currentView === "dashboard");
    }
  }

  /* ---------- 1. Interactive Parking-Gate Login Scene ---------- */
  const ROLE_SCENE_META = {
    driver: {
      tagline: "Find and book parking — private driveways and bays ready at the gate.",
      hint: "<strong>Driver:</strong> Find and book parking.",
      caption: "Type in the ticket to blink headlights · Log in to lift the barrier",
    },
    owner: {
      tagline: "List your space and earn — turn an idle bay into steady income.",
      hint: "<strong>Parking Owner:</strong> List your space and earn.",
      caption: "Empty bay gets a For Rent sign &amp; coin · Log in to open dashboard",
    },
    "big-parking": {
      tagline: "Live availability for malls, hospitals, offices — multi-storey gate control.",
      hint: "<strong>Big Parking:</strong> Live availability for malls, hospitals, offices.",
      caption: "Green, amber &amp; red floor lights · Log in to lift hub barrier",
    },
  };

  function resetLoginSceneState() {
    if (ui.loginTransitionTimer) {
      clearTimeout(ui.loginTransitionTimer);
      ui.loginTransitionTimer = null;
    }
    const card = document.getElementById("login-scene-card");
    const status = document.getElementById("scene-gate-status");
    const svgWrap = document.getElementById("login-scene-svg");
    if (card) {
      card.classList.remove("is-gate-open", "is-car-entering", "is-gate-shake", "is-blinking");
    }
    if (status) {
      status.className = "badge badge-open";
      status.textContent = "Gate closed · Ready";
    }
    if (svgWrap) {
      svgWrap.innerHTML = Illus.loginSceneSvg(ui.selectedRole);
    }
  }

  function triggerHeadlightBlink() {
    if (ui.skipLoginAnim) return;
    const card = document.getElementById("login-scene-card");
    if (!card) return;
    card.classList.add("is-blinking");
    if (ui.blinkTimer) clearTimeout(ui.blinkTimer);
    ui.blinkTimer = setTimeout(() => {
      card.classList.remove("is-blinking");
    }, 180);
  }

  function triggerGateShake() {
    const card = document.getElementById("login-scene-card");
    const status = document.getElementById("scene-gate-status");
    if (status) {
      status.className = "badge badge-closed";
      status.textContent = "Wrong password · Gate locked";
    }
    if (!card || ui.skipLoginAnim) return;
    card.classList.remove("is-gate-shake");
    void card.offsetWidth; // restart CSS shake animation
    card.classList.add("is-gate-shake");
  }

  function triggerGateEntry(onDone) {
    if (ui.skipLoginAnim) {
      onDone();
      return;
    }
    const card = document.getElementById("login-scene-card");
    const status = document.getElementById("scene-gate-status");
    if (status) {
      status.className = "badge badge-verified";
      status.textContent = "Barrier lifted · Entering";
    }
    if (card) {
      card.classList.remove("is-gate-shake");
      card.classList.add("is-gate-open", "is-car-entering");
    }
    if (ui.loginTransitionTimer) clearTimeout(ui.loginTransitionTimer);
    ui.loginTransitionTimer = setTimeout(() => {
      ui.loginTransitionTimer = null;
      onDone();
    }, 720);
  }

  function triggerTicketFlip(onDone) {
    if (ui.skipLoginAnim) {
      onDone();
      return;
    }
    const ticketInner = document.getElementById("auth-ticket-inner");
    if (ticketInner) ticketInner.classList.add("is-flipped");
    if (ui.loginTransitionTimer) clearTimeout(ui.loginTransitionTimer);
    ui.loginTransitionTimer = setTimeout(() => {
      ui.loginTransitionTimer = null;
      if (ticketInner) ticketInner.classList.remove("is-flipped");
      onDone();
    }, 560);
  }

  function initLoginEvents() {
    const driverTab = document.getElementById("tab-role-driver");
    const ownerTab = document.getElementById("tab-role-owner");
    const bigTab = document.getElementById("tab-role-big");
    const authForm = document.getElementById("auth-form");
    const createBtn = document.getElementById("btn-create-account");
    const skipBtn = document.getElementById("btn-skip-scene-anim");
    const errBox = document.getElementById("auth-error");

    function syncSkipButton() {
      const loginView = document.getElementById("view-login");
      if (loginView) loginView.classList.toggle("reduce-motion", ui.skipLoginAnim);
      if (skipBtn) {
        skipBtn.textContent = ui.skipLoginAnim ? "Animation off (Still)" : "Skip animation";
        skipBtn.setAttribute("aria-pressed", String(ui.skipLoginAnim));
      }
    }

    function selectRole(role) {
      ui.selectedRole = role;
      [
        [driverTab, "driver"],
        [ownerTab, "owner"],
        [bigTab, "big-parking"],
      ].forEach(([tabEl, key]) => {
        if (!tabEl) return;
        tabEl.classList.toggle("is-selected", role === key);
        tabEl.setAttribute("aria-selected", String(role === key));
      });
      errBox.classList.add("hidden");

      const meta = ROLE_SCENE_META[role] || ROLE_SCENE_META.driver;
      const hint = document.getElementById("auth-role-hint");
      const tagline = document.getElementById("scene-tagline");
      const caption = document.getElementById("scene-caption");
      if (hint) hint.innerHTML = meta.hint;
      if (tagline) tagline.textContent = meta.tagline;
      if (caption) caption.innerHTML = meta.caption;

      resetLoginSceneState();
    }

    driverTab.addEventListener("click", () => selectRole("driver"));
    ownerTab.addEventListener("click", () => selectRole("owner"));
    if (bigTab) bigTab.addEventListener("click", () => selectRole("big-parking"));

    if (skipBtn) {
      skipBtn.addEventListener("click", () => {
        ui.skipLoginAnim = !ui.skipLoginAnim;
        syncSkipButton();
        if (ui.skipLoginAnim && ui.loginTransitionTimer) {
          clearTimeout(ui.loginTransitionTimer);
          ui.loginTransitionTimer = null;
          const user = Store.getCurrentUser();
          if (user) {
            showView(user.status === "Pending" && !user.otpVerified ? "verify" : "dashboard");
          }
        }
      });
    }

    syncSkipButton();
    selectRole(ui.selectedRole);

    document.querySelectorAll("[data-login-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-login-tab");
        showLoginPanel(target);
        global.scrollTo({ top: 0, behavior: "smooth" });
        if (target === "login") {
          const idInput = document.getElementById("auth-identifier");
          if (idInput) idInput.focus({ preventScroll: true });
        }
      });
    });

    const pwInput = document.getElementById("auth-password");
    const pwToggle = document.getElementById("auth-password-toggle");
    if (pwInput && pwToggle) {
      pwToggle.addEventListener("click", () => {
        const reveal = pwInput.type === "password";
        pwInput.type = reveal ? "text" : "password";
        pwToggle.textContent = reveal ? "Hide" : "Show";
        pwToggle.setAttribute("aria-pressed", String(reveal));
        pwToggle.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
      });
    }

    ["auth-identifier", "auth-password"].forEach((id) => {
      const input = document.getElementById(id);
      if (input) {
        input.addEventListener("input", () => {
          errBox.classList.add("hidden");
          triggerHeadlightBlink();
        });
      }
    });

    authForm.addEventListener("submit", (e) => {
      e.preventDefault();
      errBox.classList.add("hidden");
      const identifier = document.getElementById("auth-identifier").value;
      const password = document.getElementById("auth-password").value;
      const res = Store.login(ui.selectedRole, identifier, password);
      if (!res.ok) {
        errBox.textContent = res.error;
        errBox.classList.remove("hidden");
        triggerGateShake();
        return;
      }
      toast(`Welcome back${res.user.name ? `, ${res.user.name}` : ""}!`);
      triggerGateEntry(() => showView("dashboard"));
    });

    createBtn.addEventListener("click", () => {
      errBox.classList.add("hidden");
      const identifier = document.getElementById("auth-identifier").value;
      const password = document.getElementById("auth-password").value;
      const res = Store.createAccount(ui.selectedRole, identifier, password);
      if (!res.ok) {
        errBox.textContent = res.error;
        errBox.classList.remove("hidden");
        triggerGateShake();
        return;
      }
      toast("Account created. Complete verification next.");
      triggerTicketFlip(() => showView("verify"));
    });

    document.querySelectorAll("[data-demo-user]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const userId = btn.getAttribute("data-demo-user");
        const state = Store.getState();
        const target = state.users.find((u) => u.id === userId);
        if (!target) return;
        selectRole(target.role);
        document.getElementById("auth-identifier").value = target.identifier;
        document.getElementById("auth-password").value = target.password;
        const res = Store.login(target.role, target.identifier, target.password);
        if (res.ok) {
          toast(`Signed in as ${target.name} (${target.status})`);
          triggerGateEntry(() => showView("dashboard"));
        }
      });
    });
  }

  /* ---------- 2. Verification View ---------- */
  function renderMapPinPicker(containerId, pin, onSelect) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = `
      ${Illus.neighborhoodMapSvg()}
      <button type="button" class="map-pin-btn is-active" style="left: ${pin.x}%; top: ${pin.y}%;">
        Pin (${Math.round(pin.x)}%, ${Math.round(pin.y)}%)
      </button>
    `;
    el.onclick = (evt) => {
      const rect = el.getBoundingClientRect();
      const x = Math.max(8, Math.min(92, ((evt.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(14, Math.min(92, ((evt.clientY - rect.top) / rect.height) * 100));
      onSelect(Math.round(x), Math.round(y));
    };
  }

  function renderVerifyView(user) {
    const isDriver = user.role === "driver";
    document.getElementById("verify-role-badge").textContent = isDriver
      ? "Driver Verification"
      : user.role === "big-parking"
      ? "Big Parking Verification"
      : "Parking Owner Verification";

    const statusBadge = document.getElementById("verify-status-badge");
    statusBadge.className = `badge ${
      user.status === "Verified"
        ? "badge-verified"
        : user.status === "Rejected"
        ? "badge-rejected"
        : "badge-pending"
    }`;
    statusBadge.textContent = user.status;

    const rejBanner = document.getElementById("verify-rejection-banner");
    if (user.status === "Rejected" && user.rejectionReason) {
      rejBanner.innerHTML = `<div><strong>Verification Rejected:</strong> ${escapeHtml(user.rejectionReason)}</div>`;
      rejBanner.classList.remove("hidden");
    } else {
      rejBanner.classList.add("hidden");
    }

    document.getElementById("verify-driver-fields").classList.toggle("hidden", !isDriver);
    document.getElementById("verify-owner-fields").classList.toggle("hidden", isDriver);

    document.getElementById("v-name").value = user.name || "";
    document.getElementById("v-mobile").value = user.mobile || "";

    ui.otpVerifiedInForm = Boolean(user.otpVerified);
    syncOtpBadge();

    if (isDriver && user.driverProfile) {
      document.getElementById("v-dl-number").value = user.driverProfile.licenceNumber || "";
      document.getElementById("v-dl-expiry").value = user.driverProfile.licenceExpiry || "";
      document.getElementById("v-dl-photo-name").textContent =
        user.driverProfile.licencePhotoName || "No dummy file selected";
      document.getElementById("v-vehicle-number").value = user.driverProfile.vehicleNumber || "";
      document.getElementById("v-vehicle-type").value = Seed.normalizeVehicleType(user.driverProfile.vehicleType || "Car");
    } else if (!isDriver && user.ownerProfile) {
      document.getElementById("v-gov-id-name").textContent =
        user.ownerProfile.govIdName || "No dummy file selected";
      document.getElementById("v-proof-type").value =
        user.ownerProfile.proofType || "Property tax receipt";
      document.getElementById("v-proof-file-name").textContent =
        user.ownerProfile.proofFileName || "Do not upload real documents";
      const nocCb = document.getElementById("v-noc-needed");
      nocCb.checked = Boolean(user.ownerProfile.nocNeeded);
      document.getElementById("v-noc-wrap").classList.toggle("hidden", !nocCb.checked);
      document.getElementById("v-noc-file-name").textContent =
        user.ownerProfile.nocFileName || "Do not upload real documents";
      document.getElementById("v-owner-address").value = user.ownerProfile.address || "";
      document.getElementById("v-space-photos-name").textContent =
        user.ownerProfile.spacePhotosName || "No dummy photo selected";
      ui.verifyPin = {
        x: user.ownerProfile.pinX || 52,
        y: user.ownerProfile.pinY || 48,
      };
      const updateVerifyMap = () => {
        document.getElementById("v-pin-coords").textContent = `Selected pin: ${ui.verifyPin.x}%, ${ui.verifyPin.y}%`;
        renderMapPinPicker("verify-map-picker", ui.verifyPin, (x, y) => {
          ui.verifyPin = { x, y };
          updateVerifyMap();
        });
      };
      updateVerifyMap();
    }
  }

  function syncOtpBadge() {
    const badge = document.getElementById("v-otp-badge");
    if (!badge) return;
    if (ui.otpVerifiedInForm) {
      badge.className = "badge badge-verified";
      badge.textContent = "OTP Verified";
    } else {
      badge.className = "badge badge-neutral";
      badge.textContent = "Not verified";
    }
  }

  function initVerifyEvents() {
    document.getElementById("verify-skip-home-btn").addEventListener("click", () => showView("home"));

    document.getElementById("btn-send-otp").addEventListener("click", () => {
      const mobile = document.getElementById("v-mobile").value.trim();
      if (!mobile) {
        toast("Enter your mobile number first.");
        return;
      }
      ui.activeOtpCode = String(Math.floor(1000 + Math.random() * 9000));
      ui.otpVerifiedInForm = false;
      syncOtpBadge();
      document.getElementById("v-otp-hint").textContent = `Demo OTP sent to ${mobile}: ${ui.activeOtpCode}`;
      toast(`Simulated OTP: ${ui.activeOtpCode}`);
    });

    document.getElementById("btn-verify-otp").addEventListener("click", () => {
      const entered = document.getElementById("v-otp").value.trim();
      if (!ui.activeOtpCode) {
        toast("Click Send OTP first.");
        return;
      }
      if (entered !== ui.activeOtpCode) {
        toast("OTP does not match the simulated code.");
        return;
      }
      ui.otpVerifiedInForm = true;
      syncOtpBadge();
      toast("Mobile number OTP verified (simulated).");
    });

    document.getElementById("v-noc-needed").addEventListener("change", (e) => {
      document.getElementById("v-noc-wrap").classList.toggle("hidden", !e.target.checked);
    });

    const fileLabelMap = [
      ["v-dl-photo", "v-dl-photo-name"],
      ["v-gov-id", "v-gov-id-name"],
      ["v-proof-file", "v-proof-file-name"],
      ["v-noc-file", "v-noc-file-name"],
      ["v-space-photos", "v-space-photos-name"],
    ];
    fileLabelMap.forEach(([inputId, labelId]) => {
      const input = document.getElementById(inputId);
      const label = document.getElementById(labelId);
      if (!input || !label) return;
      input.addEventListener("change", () => {
        const names = Array.from(input.files || []).map((f) => f.name);
        label.textContent = names.length
          ? `Demo preview only (not uploaded): ${names.join(", ")}`
          : "No dummy file selected";
      });
    });

    document.getElementById("verify-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const user = Store.getCurrentUser();
      if (!user) return;

      const getFileName = (id, fallback) => {
        const el = document.getElementById(id);
        return el && el.files && el.files.length ? el.files[0].name : fallback;
      };

      const res = Store.submitVerification(user.id, {
        name: document.getElementById("v-name").value,
        mobile: document.getElementById("v-mobile").value,
        otpVerified: ui.otpVerifiedInForm,
        licenceNumber: document.getElementById("v-dl-number").value,
        licenceExpiry: document.getElementById("v-dl-expiry").value,
        licencePhotoName: getFileName("v-dl-photo", "demo-licence.png"),
        vehicleNumber: document.getElementById("v-vehicle-number").value,
        vehicleType: document.getElementById("v-vehicle-type").value,
        govIdName: getFileName("v-gov-id", "demo-gov-id.png"),
        proofType: document.getElementById("v-proof-type").value,
        proofFileName: getFileName("v-proof-file", "demo-proof.pdf"),
        nocNeeded: document.getElementById("v-noc-needed").checked,
        nocFileName: getFileName("v-noc-file", ""),
        address: document.getElementById("v-owner-address").value,
        pinX: ui.verifyPin.x,
        pinY: ui.verifyPin.y,
        spacePhotosName: getFileName("v-space-photos", "demo-space.jpg"),
      });

      if (!res.ok) {
        toast(res.error);
        return;
      }

      toast("Verification submitted! Status is Pending Admin review.");
      renderVerifyView(res.user);
      syncNavbar(res.user);
    });
  }

  /* ---------- 3. Home View ---------- */
  function renderHomeView(user) {
    const rolePill = document.getElementById("home-role-pill");
    const verifyNote = document.getElementById("home-verify-note");
    const heroCta = document.getElementById("hero-role-cta");

    const isDriver = user.role === "driver";
    rolePill.textContent = isDriver
      ? "Driver mode"
      : user.role === "big-parking"
      ? "Big Parking hub mode"
      : "Parking Owner mode";
    verifyNote.textContent = `Account status: ${user.status}`;
    heroCta.textContent = isDriver ? "Find a parking spot" : "List your space";
    heroCta.onclick = () => showView("dashboard");
  }

  /* ---------- 4A. Driver Dashboard & Search ---------- */
  function renderDriverDashboard(user) {
    const gate = document.getElementById("driver-verify-gate");
    if (user.status !== "Verified") {
      gate.classList.remove("hidden");
      document.getElementById("driver-gate-title").textContent =
        user.status === "Rejected"
          ? "Verification rejected — booking disabled"
          : "Verification pending — booking disabled";
      document.getElementById("driver-gate-desc").textContent =
        user.status === "Rejected" && user.rejectionReason
          ? `Admin reason: ${user.rejectionReason}`
          : "Unverified drivers cannot book slots. Submit verification and approve it via the Admin portal.";
    } else {
      gate.classList.add("hidden");
    }

    document.querySelectorAll("[data-driver-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-driver-tab") === ui.driverTab);
    });
    document.getElementById("driver-tab-explore").classList.toggle("hidden", ui.driverTab !== "explore");
    document.getElementById("driver-tab-bookings").classList.toggle("hidden", ui.driverTab !== "bookings");

    if (ui.driverTab === "explore") {
      renderDriverExplore(user);
    } else {
      renderDriverBookings(user);
    }
  }

  function showSearchNotice(kind, htmlMessage) {
    const el = document.getElementById("d-search-notice");
    if (!el) return;
    if (!htmlMessage) {
      el.classList.add("hidden");
      el.innerHTML = "";
      return;
    }
    el.className = `alert ${kind === "danger" ? "alert-danger" : kind === "success" ? "alert-success" : "alert-warning"}`;
    el.innerHTML = `<div>${htmlMessage}</div>`;
    el.classList.remove("hidden");
  }

  function renderDriverExplore(user) {
    const dateInput = document.getElementById("d-date");
    if (!dateInput.value) dateInput.value = Seed.todayIso();

    const date = dateInput.value;
    const startTime = document.getElementById("d-start").value || "10:00";
    const endTime = document.getElementById("d-end").value || "12:00";
    const pinRaw = (document.getElementById("d-pin").value || "").trim();
    const search = (document.getElementById("d-search").value || "").trim().toLowerCase();
    const radiusKm = Number(document.getElementById("d-radius").value) || 3;
    const sortBy = document.getElementById("d-sort").value || "distance";
    const onlyFree = document.getElementById("d-only-free").value === "free";
    const activeVehicle = ui.vehicleTab || "all";

    document.querySelectorAll("[data-vehicle-tab]").forEach((btn) => {
      const active = btn.getAttribute("data-vehicle-tab") === activeVehicle;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    document.querySelectorAll("[data-explore-view]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-explore-view") === ui.exploreView);
    });

    const gridEl = document.getElementById("driver-explore-grid");
    const mapPanel = document.getElementById("driver-map-panel");
    const listEl = document.getElementById("driver-spaces-list");

    mapPanel.classList.toggle("hidden", ui.exploreView === "list");
    listEl.classList.toggle("hidden", ui.exploreView === "map");
    gridEl.classList.toggle("is-single-col", ui.exploreView !== "split");

    const state = Store.getState();
    const verifiedSpaces = state.spaces.filter((s) => s.approvalStatus === "Verified");

    // Reference coordinates: GPS location if active, otherwise Bengaluru Indiranagar demo center
    const refCoords = ui.userLocation || { lat: 12.9784, lng: 77.6408, label: "Indiranagar center" };

    // Validate PIN code if entered
    let invalidPin = false;
    if (pinRaw.length > 0 && !Store.isValidIndianPin(pinRaw)) {
      invalidPin = true;
    }

    let enriched = verifiedSpaces.map((s) => {
      const distanceKm = Store.haversineKm(refCoords.lat, refCoords.lng, s.lat, s.lng);
      const displayPrice = Store.getVehiclePrice(s, activeVehicle);
      const freeSlots = Store.getFreeSlotsForSpace(s, date, startTime, endTime, activeVehicle);
      const withinHours = Store.isWithinSpaceHours(s, startTime, endTime);
      const openNow = Store.isSpaceOpenNow(s);
      return {
        space: s,
        distanceKm,
        displayPrice,
        freeSlots,
        withinHours,
        openNow,
      };
    });

    // Apply filters
    let filtered = enriched.filter((item) => {
      const s = item.space;
      if (invalidPin) return false;
      if (pinRaw && s.pinCode !== pinRaw) return false;
      if (
        search &&
        !`${s.title} ${s.address} ${s.area} ${s.landmark} ${s.pinCode}`.toLowerCase().includes(search)
      ) {
        return false;
      }
      if (ui.userLocation && item.distanceKm > radiusKm) return false;
      if (activeVehicle !== "all" && !(s.vehicleTypes || []).includes(activeVehicle)) return false;
      if (onlyFree && (!s.active || !item.withinHours || item.freeSlots.length === 0)) return false;
      return true;
    });

    // Sort
    filtered.sort((a, b) => {
      if (sortBy === "price") {
        if (a.displayPrice !== b.displayPrice) return a.displayPrice - b.displayPrice;
        return a.distanceKm - b.distanceKm;
      }
      return a.distanceKm - b.distanceKm;
    });

    // Notices for invalid PIN, empty PIN, geolocation denied, or active GPS radius
    if (invalidPin) {
      showSearchNotice(
        "danger",
        `<strong>Invalid Indian PIN code "${escapeHtml(pinRaw)}".</strong> Enter a valid 6-digit PIN starting with 1–9 (demo PINs: <code>560038</code>, <code>560001</code>, <code>560034</code>, <code>560095</code>, <code>400050</code>, <code>110001</code>).`
      );
    } else if (pinRaw && filtered.length === 0) {
      showSearchNotice(
        "warning",
        `<strong>No spaces found in PIN ${escapeHtml(pinRaw)}.</strong> Try another vehicle tab or demo PINs like <code>560038</code>, <code>560001</code>, <code>560034</code>, <code>560095</code>, <code>400050</code>, or <code>110001</code>.`
      );
    } else if (ui.locationDenied) {
      showSearchNotice(
        "warning",
        `<strong>Location permission denied or unavailable.</strong> Use the 6-digit Indian PIN code or area/landmark search instead.`
      );
    } else if (ui.userLocation) {
      const msg =
        filtered.length === 0
          ? `Using ${escapeHtml(ui.userLocation.label)} (${radiusKm < 1 ? `${radiusKm * 1000} m` : `${radiusKm} km`} radius) — no demo spaces within this radius. <button type="button" class="btn btn-outline btn-sm" id="btn-demo-gps" style="margin-left:8px;">Simulate Indiranagar GPS</button>`
          : `Showing ${filtered.length} space(s) within <strong>${radiusKm < 1 ? `${radiusKm * 1000} m` : `${radiusKm} km`}</strong> of ${escapeHtml(ui.userLocation.label)}.`;
      showSearchNotice(filtered.length ? "success" : "warning", msg);
      const demoGpsBtn = document.getElementById("btn-demo-gps");
      if (demoGpsBtn) {
        demoGpsBtn.addEventListener("click", () => {
          ui.userLocation = { lat: 12.9784, lng: 77.6408, label: "Indiranagar (Demo GPS)" };
          ui.locationDenied = false;
          renderDriverExplore(user);
        });
      }
    } else {
      showSearchNotice("", "");
    }

    // Render interactive map
    const mapEl = document.getElementById("driver-map");
    const mapSub = document.getElementById("driver-map-subtitle");
    if (mapSub) {
      mapSub.textContent = filtered.length
        ? `${filtered.length} space(s) shown · Tap a pin`
        : "No matching pins";
    }
    const pinsHtml = filtered
      .map((item) => {
        const s = item.space;
        const isSelected = ui.highlightedSpaceId === s.id;
        const statusDot = s.active && item.withinHours ? `${item.freeSlots.length} free` : "Closed";
        return `
          <button
            type="button"
            class="map-pin-btn ${isSelected ? "is-active" : ""}"
            style="left: ${s.pinX}%; top: ${s.pinY}%;"
            data-pin-space="${escapeHtml(s.id)}"
            title="${escapeHtml(s.title)} (${escapeHtml(s.pinCode)})"
          >
            ₹${escapeHtml(item.displayPrice)}/hr · ${escapeHtml(statusDot)}
          </button>
        `;
      })
      .join("");
    mapEl.innerHTML = `${Illus.neighborhoodMapSvg()}${pinsHtml}`;

    mapEl.querySelectorAll("[data-pin-space]").forEach((pinBtn) => {
      pinBtn.addEventListener("click", () => {
        ui.highlightedSpaceId = pinBtn.getAttribute("data-pin-space");
        if (ui.exploreView === "map") {
          openBookingModal(ui.highlightedSpaceId);
          return;
        }
        renderDriverExplore(user);
      });
    });

    // Render spaces list
    if (!filtered.length) {
      listEl.innerHTML = `
        <div class="card">
          <strong>${invalidPin ? "Invalid PIN code" : "No matching parking spaces"}</strong>
          <p class="subtle" style="margin-top: 4px;">
            ${
              invalidPin
                ? "Please enter a valid 6-digit Indian PIN code (for example 560038)."
                : "Try clearing the PIN/area search, increasing the radius, or switching vehicle tabs."
            }
          </p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered
      .map((item) => {
        const s = item.space;
        const isHighlighted = ui.highlightedSpaceId === s.id;
        const isClosedSpace = !s.active;
        const isBookableWindow = s.active && item.withinHours;
        const canBook = user.status === "Verified" && isBookableWindow && item.freeSlots.length > 0;

        const openBadge = isClosedSpace
          ? `<span class="badge badge-closed">Closed by owner · ${escapeHtml(s.openTime)}–${escapeHtml(s.closeTime)}</span>`
          : item.withinHours
          ? `<span class="badge badge-open">Open · ${escapeHtml(s.openTime)}–${escapeHtml(s.closeTime)}</span>`
          : `<span class="badge badge-closed">Closed for ${escapeHtml(startTime)}–${escapeHtml(endTime)} · Open ${escapeHtml(s.openTime)}–${escapeHtml(s.closeTime)}</span>`;

        const evBadge =
          s.evCharging && s.evCharging.available
            ? `<span class="badge badge-ev">EV: ${escapeHtml(s.evCharging.type)} (${s.evCharging.chargers} pt)</span>`
            : `<span class="tag">No EV charger</span>`;

        const vehiclePills = (s.vehicleTypes || [])
          .map((vt) => {
            const p = Store.getVehiclePrice(s, vt);
            return `<span class="tag" style="${activeVehicle === vt ? "border-color: var(--ink); background: var(--accent-soft); color: var(--ink);" : ""}">${escapeHtml(vt)} · ₹${p}/hr</span>`;
          })
          .join("");

        let availabilityText = `${item.freeSlots.length} of ${s.slots.length} slots open (${item.freeSlots.join(", ")})`;
        if (isClosedSpace) {
          availabilityText = "Space is currently closed — booking disabled";
        } else if (!item.withinHours) {
          availabilityText = `Closed during ${startTime}–${endTime} (Open ${s.openTime}–${s.closeTime})`;
        } else if (item.freeSlots.length === 0) {
          availabilityText =
            activeVehicle !== "all"
              ? `No free ${activeVehicle} slots for ${startTime}–${endTime}`
              : `All slots booked for ${startTime}–${endTime}`;
        }

        const priceLabel =
          activeVehicle !== "all"
            ? `₹${item.displayPrice}/hr (${activeVehicle})`
            : `From ₹${item.displayPrice}/hr`;

        return `
          <article class="card space-card ${isHighlighted ? "is-highlighted" : ""}">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap;">
              <div>
                <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 6px;">
                  ${openBadge}
                  ${evBadge}
                </div>
                <h3 class="h3-card">${escapeHtml(s.title)}</h3>
                <div class="subtle">${escapeHtml(s.address)} · PIN <strong>${escapeHtml(s.pinCode)}</strong></div>
                ${s.landmark ? `<div class="subtle">Landmark: ${escapeHtml(s.landmark)}</div>` : ""}
              </div>
              <div style="text-align: right;">
                <span class="badge badge-accent">${escapeHtml(priceLabel)}</span>
                <div class="subtle" style="margin-top: 4px;">${item.distanceKm.toFixed(1)} km ${ui.userLocation ? "away" : "from center"}</div>
              </div>
            </div>

            <div style="display: flex; flex-wrap: wrap; gap: 6px;">
              ${vehiclePills}
            </div>

            <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding-top: 8px; border-top: 1px solid var(--border);">
              <span class="subtle" style="color: ${canBook || (item.freeSlots.length && isBookableWindow) ? "var(--accent-dark)" : "var(--danger)"}; font-weight: 600;">
                ${escapeHtml(availabilityText)}
              </span>
              <button
                type="button"
                class="btn btn-primary btn-sm"
                data-open-book="${escapeHtml(s.id)}"
                ${!canBook ? "disabled" : ""}
              >
                ${
                  user.status !== "Verified"
                    ? "Verify to book"
                    : !isBookableWindow
                    ? "Closed"
                    : item.freeSlots.length === 0
                    ? "Full"
                    : "Select slot"
                }
              </button>
            </div>
          </article>
        `;
      })
      .join("");

    listEl.querySelectorAll("[data-open-book]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openBookingModal(btn.getAttribute("data-open-book"));
      });
    });
  }

  /* ---------- 7. Movie-Seat Slot Selection & 10-Min Hold ---------- */
  function openBookingModal(spaceId) {
    const state = Store.getState();
    const space = state.spaces.find((s) => s.id === spaceId);
    if (!space) return;

    const user = Store.getCurrentUser();
    const date = document.getElementById("d-date").value || Seed.todayIso();
    const startTime = document.getElementById("d-start").value || "10:00";
    const endTime = document.getElementById("d-end").value || "12:00";

    let defaultVehicle = ui.vehicleTab !== "all" ? ui.vehicleTab : user?.driverProfile?.vehicleType || "Car";
    if (!(space.vehicleTypes || []).includes(defaultVehicle)) {
      defaultVehicle = (space.vehicleTypes && space.vehicleTypes[0]) || "Car";
    }

    const firstFloor = (space.layout && space.layout.floors && space.layout.floors[0]) || { id: "G" };

    clearSlotHoldTimer();
    ui.slotModal = {
      spaceId: space.id,
      vehicleType: defaultVehicle,
      date,
      startTime,
      endTime,
      floorId: firstFloor.id,
      selectedSlot: null,
      zoom: 1,
      step: "select",
      holdId: null,
      timerId: null,
    };

    renderSlotModal();
    openModal("modal-booking");
  }

  function computeModalDurationHours(startTime, endTime) {
    const [sh, sm] = String(startTime || "00:00").split(":").map(Number);
    const [eh, em] = String(endTime || "00:00").split(":").map(Number);
    const diff = eh * 60 + em - (sh * 60 + sm);
    if (!Number.isFinite(diff) || diff <= 0) return 0;
    return Math.round((diff / 60) * 100) / 100;
  }

  function renderSlotModal() {
    const state = Store.getState();
    const space = state.spaces.find((s) => s.id === ui.slotModal.spaceId);
    const user = Store.getCurrentUser();
    if (!space) return;

    const titleEl = document.getElementById("modal-booking-title");
    const body = document.getElementById("modal-booking-body");

    if (ui.slotModal.step === "pay" && ui.slotModal.holdId) {
      renderHoldCheckoutStep(space);
      return;
    }

    titleEl.textContent = "Select your parking slot";
    const m = ui.slotModal;
    const floors = (space.layout && space.layout.floors) || [];
    if (!floors.some((f) => f.id === m.floorId) && floors.length) {
      m.floorId = floors[0].id;
    }

    const withinHours = Store.isWithinSpaceHours(space, m.startTime, m.endTime);
    const isSpaceOpen = space.active && withinHours;
    const freeSlots = Store.getFreeSlotsForSpace(space, m.date, m.startTime, m.endTime, m.vehicleType);

    // One slot per vehicle; if only one available slot exists, auto-select it
    if (isSpaceOpen && freeSlots.length === 1) {
      m.selectedSlot = freeSlots[0];
      const meta = Store.getSlotMeta(space, freeSlots[0]);
      if (meta && meta.floor) m.floorId = meta.floor.id;
    } else if (!freeSlots.includes(m.selectedSlot)) {
      m.selectedSlot = null;
    }

    const currentFloor = floors.find((f) => f.id === m.floorId) || floors[0];
    const hrs = computeModalDurationHours(m.startTime, m.endTime);
    const rate = Store.getVehiclePrice(space, m.vehicleType);
    const total = Math.round(hrs * rate * 100) / 100;

    const vehicleOptions = (space.vehicleTypes || Seed.VEHICLE_TYPES)
      .map(
        (vt) =>
          `<option value="${escapeHtml(vt)}" ${vt === m.vehicleType ? "selected" : ""}>${escapeHtml(vt)} (₹${Store.getVehiclePrice(space, vt)}/hr)</option>`
      )
      .join("");

    const floorTabsHtml = floors
      .map(
        (fl) =>
          `<button type="button" class="subtab ${fl.id === currentFloor.id ? "is-active" : ""}" data-floor-tab="${escapeHtml(fl.id)}">${escapeHtml(fl.name)}</button>`
      )
      .join("");

    const rowsHtml = (currentFloor ? currentFloor.rows : [])
      .map((row) => {
        const baysHtml = (row.slots || [])
          .map((sl) => {
            const supportsVehicle = !Array.isArray(sl.vehicles) || sl.vehicles.includes(m.vehicleType);
            const overlapCheck = Store.hasSlotOverlap(space.id, sl.code, m.date, m.startTime, m.endTime);

            let slotState = "available";
            let subLabel = sl.evCharger ? "EV ⚡" : "Free";
            if (!space.active || !withinHours || sl.closed || !supportsVehicle) {
              slotState = "closed";
              subLabel = !supportsVehicle ? "No fit" : "Closed";
            } else if (overlapCheck.overlap) {
              slotState = "booked";
              subLabel = overlapCheck.held ? "On hold" : "Booked";
            } else if (m.selectedSlot === sl.code) {
              slotState = "selected";
              subLabel = "Selected";
            }

            const disabled = slotState === "booked" || slotState === "closed";

            return `
              <button
                type="button"
                class="slot-tile slot-tile--${slotState}"
                data-slot-code="${escapeHtml(sl.code)}"
                ${disabled ? "disabled" : ""}
                aria-pressed="${slotState === "selected"}"
                title="Slot ${escapeHtml(sl.code)} (${escapeHtml(subLabel)})"
              >
                <span class="slot-tile-code">${escapeHtml(sl.code)}</span>
                <span class="slot-tile-meta">${escapeHtml(subLabel)}</span>
              </button>
            `;
          })
          .join("");

        return `
          <div class="slot-row-wrap">
            <span class="slot-row-label">${escapeHtml(row.rowLabel)}</span>
            <div class="slot-row-bays">${baysHtml}</div>
          </div>
          ${row.hasLaneAfter ? `<div class="slot-lane">Driveway Lane &rarr;</div>` : ""}
        `;
      })
      .join("");

    const statusBanner = !space.active
      ? `<div class="alert alert-danger"><span><strong>Space closed:</strong> The owner has temporarily closed this space.</span></div>`
      : !withinHours
      ? `<div class="alert alert-danger"><span><strong>Outside opening hours:</strong> Open ${escapeHtml(space.openTime)}–${escapeHtml(space.closeTime)}. Adjust entry/exit time above.</span></div>`
      : hrs <= 0
      ? `<div class="alert alert-danger"><span>Exit time must be after entry time.</span></div>`
      : freeSlots.length === 1
      ? `<div class="alert alert-success"><span>Only one slot (<strong>${escapeHtml(freeSlots[0])}</strong>) is available for ${escapeHtml(m.vehicleType)} — auto-selected for you.</span></div>`
      : "";

    const selectedMeta = m.selectedSlot ? Store.getSlotMeta(space, m.selectedSlot) : null;
    const canProceed =
      user &&
      user.status === "Verified" &&
      isSpaceOpen &&
      hrs > 0 &&
      Boolean(m.selectedSlot);

    body.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; flex-wrap: wrap;">
        <div>
          <strong>${escapeHtml(space.title)}</strong>
          <div class="subtle">${escapeHtml(space.address)} · PIN ${escapeHtml(space.pinCode)}</div>
        </div>
        <span class="badge ${isSpaceOpen ? "badge-open" : "badge-closed"}">
          ${isSpaceOpen ? `Open ${escapeHtml(space.openTime)}–${escapeHtml(space.closeTime)}` : "Closed"}
        </span>
      </div>

      <!-- Step 1: Vehicle, Date, Entry & Exit -->
      <div class="slot-step-controls">
        <div class="field">
          <label for="sm-vehicle">1. Vehicle</label>
          <select id="sm-vehicle" class="select">${vehicleOptions}</select>
        </div>
        <div class="field">
          <label for="sm-date">Date</label>
          <input id="sm-date" class="input" type="date" value="${escapeHtml(m.date)}" />
        </div>
        <div class="field">
          <label for="sm-start">Entry time</label>
          <input id="sm-start" class="input" type="time" value="${escapeHtml(m.startTime)}" />
        </div>
        <div class="field">
          <label for="sm-end">Exit time</label>
          <input id="sm-end" class="input" type="time" value="${escapeHtml(m.endTime)}" />
        </div>
      </div>

      ${statusBanner}

      <!-- Step 2: Floor tabs & Zoom controls -->
      <div class="slot-toolbar">
        <div class="slot-floor-tabs">${floorTabsHtml}</div>
        <div class="slot-zoom-bar" aria-label="Layout zoom controls">
          <button type="button" class="slot-zoom-btn" id="sm-zoom-out" aria-label="Zoom out">&minus;</button>
          <span>${Math.round(m.zoom * 100)}%</span>
          <button type="button" class="slot-zoom-btn" id="sm-zoom-in" aria-label="Zoom in">+</button>
          <button type="button" class="btn btn-ghost btn-sm" id="sm-zoom-reset" style="padding: 3px 8px;">Reset</button>
        </div>
      </div>

      <div class="slot-legend" aria-label="Slot legend">
        <span class="legend-item"><span class="legend-swatch legend-swatch--available"></span> Available</span>
        <span class="legend-item"><span class="legend-swatch legend-swatch--selected"></span> Selected</span>
        <span class="legend-item"><span class="legend-swatch legend-swatch--booked"></span> Booked / Held</span>
        <span class="legend-item"><span class="legend-swatch legend-swatch--closed"></span> Closed / No fit</span>
      </div>

      <!-- Top-view interactive seat map -->
      <div class="slot-viewport">
        <div class="slot-canvas" style="transform: scale(${m.zoom});">
          <div class="gate-strip">
            <span class="gate-pill gate-pill--entry">&darr; ${escapeHtml(currentFloor ? currentFloor.entryLabel : "ENTRY")}</span>
            <span class="subtle">${escapeHtml(currentFloor ? currentFloor.name : "Floor")} · Top view</span>
            <span class="gate-pill">${escapeHtml(currentFloor ? currentFloor.exitLabel : "EXIT")} &uarr;</span>
          </div>
          ${rowsHtml}
        </div>
      </div>

      <div id="sm-error" class="alert alert-danger hidden" role="alert"></div>

      <!-- Sticky Bottom Bar -->
      <div class="slot-bottom-bar">
        <div>
          <div style="font-weight: 800; font-size: 0.96rem;">
            ${
              m.selectedSlot
                ? `Slot ${escapeHtml(m.selectedSlot)} · ${escapeHtml(selectedMeta ? selectedMeta.floor.name : "")}`
                : "Tap an available slot (1 per vehicle)"
            }
          </div>
          <div class="subtle">
            ${escapeHtml(m.date)} · ${escapeHtml(m.startTime)}–${escapeHtml(m.endTime)} (${hrs} hr) · ${escapeHtml(m.vehicleType)} @ ₹${rate}/hr
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 12px;">
          <strong style="font-size: 1.15rem;">₹${total.toFixed(2)}</strong>
          <button type="button" class="btn btn-primary" id="sm-proceed-btn" ${!canProceed ? "disabled" : ""}>
            Proceed to Pay
          </button>
        </div>
      </div>
    `;

    // Wire Step 1 inputs
    document.getElementById("sm-vehicle").addEventListener("change", (e) => {
      m.vehicleType = e.target.value;
      m.selectedSlot = null;
      renderSlotModal();
    });
    document.getElementById("sm-date").addEventListener("change", (e) => {
      m.date = e.target.value;
      renderSlotModal();
    });
    document.getElementById("sm-start").addEventListener("change", (e) => {
      m.startTime = e.target.value;
      renderSlotModal();
    });
    document.getElementById("sm-end").addEventListener("change", (e) => {
      m.endTime = e.target.value;
      renderSlotModal();
    });

    // Floor tabs
    body.querySelectorAll("[data-floor-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        m.floorId = btn.getAttribute("data-floor-tab");
        renderSlotModal();
      });
    });

    // Zoom controls
    document.getElementById("sm-zoom-in").addEventListener("click", () => {
      m.zoom = Math.min(1.6, Math.round((m.zoom + 0.15) * 100) / 100);
      renderSlotModal();
    });
    document.getElementById("sm-zoom-out").addEventListener("click", () => {
      m.zoom = Math.max(0.7, Math.round((m.zoom - 0.15) * 100) / 100);
      renderSlotModal();
    });
    document.getElementById("sm-zoom-reset").addEventListener("click", () => {
      m.zoom = 1;
      renderSlotModal();
    });

    // Slot selection (1 slot per vehicle)
    body.querySelectorAll("[data-slot-code]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.getAttribute("data-slot-code");
        m.selectedSlot = m.selectedSlot === code ? null : code;
        renderSlotModal();
      });
    });

    // Proceed to Pay -> create 10-minute hold
    document.getElementById("sm-proceed-btn").addEventListener("click", () => {
      const errEl = document.getElementById("sm-error");
      errEl.classList.add("hidden");
      const holdRes = Store.createHold({
        spaceId: space.id,
        slotCode: m.selectedSlot,
        date: m.date,
        startTime: m.startTime,
        endTime: m.endTime,
        vehicleType: m.vehicleType,
      });

      if (!holdRes.ok) {
        errEl.textContent = holdRes.error;
        errEl.classList.remove("hidden");
        return;
      }

      m.holdId = holdRes.hold.id;
      m.step = "pay";
      renderSlotModal();
    });
  }

  function formatCountdown(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const mins = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const secs = String(totalSec % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  }

  function renderHoldCheckoutStep(space) {
    const hold = Store.getActiveHold(ui.slotModal.holdId);
    if (!hold) {
      clearSlotHoldTimer();
      ui.slotModal.holdId = null;
      ui.slotModal.step = "select";
      toast("10-minute payment hold expired — slot released.");
      renderSlotModal();
      return;
    }

    document.getElementById("modal-booking-title").textContent = "Simulated Payment (10-min Hold)";
    const body = document.getElementById("modal-booking-body");
    const remainingMs = hold.expiresAt - Date.now();

    body.innerHTML = `
      <div class="hold-timer-box">
        <div>
          <strong>Slot ${escapeHtml(hold.slotCode)} held for you</strong>
          <div class="subtle">If payment isn't completed before the timer ends, the slot is automatically released.</div>
        </div>
        <div class="hold-countdown" id="hold-countdown-display">${formatCountdown(remainingMs)}</div>
      </div>

      <div class="alert alert-success">
        <span><strong>Demo payment:</strong> Simulated checkout only — no real money or card is charged.</span>
      </div>

      <div class="card" style="background: var(--surface); padding: 14px; font-size: 0.92rem;">
        <div style="display: flex; justify-content: space-between;">
          <span class="subtle">Parking space</span>
          <strong>${escapeHtml(space.title)}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; margin-top: 6px;">
          <span class="subtle">Floor &amp; slot</span>
          <strong>${escapeHtml(hold.floorName)} · Slot ${escapeHtml(hold.slotCode)}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; margin-top: 6px;">
          <span class="subtle">Vehicle &amp; window</span>
          <strong>${escapeHtml(hold.vehicleType)} · ${escapeHtml(hold.date)} (${escapeHtml(hold.startTime)}–${escapeHtml(hold.endTime)})</strong>
        </div>
        <div style="display: flex; justify-content: space-between; margin-top: 6px; padding-top: 8px; border-top: 1px solid var(--border);">
          <span>Total (Simulated payment)</span>
          <strong style="font-size: 1.08rem;">₹${hold.grossAmount.toFixed(2)}</strong>
        </div>
      </div>

      <div class="field">
        <label for="pay-method-demo">Simulated payment method</label>
        <select id="pay-method-demo" class="select">
          <option value="upi">UPI (Demo)</option>
          <option value="card">Card (Demo)</option>
          <option value="wallet">Wallet (Demo)</option>
        </select>
      </div>

      <div id="hold-pay-error" class="alert alert-danger hidden" role="alert"></div>

      <div class="form-row-2">
        <button type="button" class="btn btn-outline" id="hold-cancel-btn">Release hold &amp; go back</button>
        <button type="button" class="btn btn-primary" id="hold-confirm-btn">Pay ₹${hold.grossAmount.toFixed(2)} (Demo)</button>
      </div>
    `;

    clearSlotHoldTimer();
    ui.slotModal.timerId = setInterval(() => {
      const currentHold = Store.getActiveHold(ui.slotModal.holdId);
      const disp = document.getElementById("hold-countdown-display");
      if (!currentHold || !disp) {
        clearSlotHoldTimer();
        if (ui.slotModal.holdId) {
          Store.releaseHold(ui.slotModal.holdId);
          ui.slotModal.holdId = null;
        }
        ui.slotModal.step = "select";
        toast("10-minute hold expired and slot was released.");
        renderSlotModal();
        return;
      }
      disp.textContent = formatCountdown(currentHold.expiresAt - Date.now());
    }, 1000);

    document.getElementById("hold-cancel-btn").addEventListener("click", () => {
      clearSlotHoldTimer();
      Store.releaseHold(hold.id);
      ui.slotModal.holdId = null;
      ui.slotModal.step = "select";
      toast("Hold released — slot is available again.");
      renderSlotModal();
    });

    document.getElementById("hold-confirm-btn").addEventListener("click", () => {
      const errEl = document.getElementById("hold-pay-error");
      errEl.classList.add("hidden");
      const res = Store.confirmHoldBooking(hold.id);
      if (!res.ok) {
        errEl.textContent = res.error;
        errEl.classList.remove("hidden");
        return;
      }
      clearSlotHoldTimer();
      ui.slotModal.holdId = null;
      ui.slotModal.step = "select";
      closeModal("modal-booking");
      toast(`Booking ${res.booking.id} confirmed (simulated payment)!`);
      renderDriverDashboard(Store.getCurrentUser());
      openQrModal(res.booking.id);
    });
  }

  function renderDriverBookings(user) {
    const state = Store.getState();
    const myBookings = state.bookings.filter((b) => b.driverId === user.id);
    const container = document.getElementById("driver-bookings-list");

    if (!myBookings.length) {
      container.innerHTML = `
        <div class="card">
          <strong>No bookings yet</strong>
          <p class="subtle" style="margin-top: 4px;">Switch to "Find parking" to reserve a verified slot.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = myBookings
      .map((bk) => {
        const space = state.spaces.find((s) => s.id === bk.spaceId);
        const canQr = bk.status === "Confirmed" || bk.status === "Checked in" || bk.status === "Pending Approval";
        const canCheckIn = bk.status === "Confirmed";
        const canCheckOut = bk.status === "Checked in";
        const canCancel = bk.status === "Confirmed" || bk.status === "Pending Approval";

        return `
          <article class="card space-card">
            <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 10px;">
              <div>
                <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                  <strong>${escapeHtml(bk.id)}</strong>
                  ${statusBadgeHtml(bk.status)}
                  <span class="tag">Simulated payment: ₹${bk.grossAmount.toFixed(2)}</span>
                </div>
                <h3 class="h3-card" style="margin-top: 6px;">${escapeHtml(space ? space.title : bk.spaceId)}</h3>
                <div class="subtle">${escapeHtml(space ? space.address : "")}</div>
              </div>
              <span class="badge badge-neutral">Slot ${escapeHtml(bk.slotCode)} · ${escapeHtml(bk.floorName || "Ground")}</span>
            </div>

            <div class="space-meta-row">
              <span>Date: <strong>${escapeHtml(bk.date)}</strong></span>
              <span>·</span>
              <span>Time: <strong>${escapeHtml(bk.startTime)}–${escapeHtml(bk.endTime)}</strong> (${bk.hours} hr)</span>
              <span>·</span>
              <span>Vehicle: <strong>${escapeHtml(bk.vehicleType || "Car")}</strong> (${escapeHtml(bk.vehicleNumber)})</span>
            </div>

            <div style="display: flex; flex-wrap: wrap; gap: 8px; padding-top: 6px; border-top: 1px solid var(--border);">
              ${canQr ? `<button type="button" class="btn btn-outline btn-sm" data-view-qr="${escapeHtml(bk.id)}">View QR ticket</button>` : ""}
              ${canCheckIn ? `<button type="button" class="btn btn-primary btn-sm" data-checkin="${escapeHtml(bk.id)}">Check in</button>` : ""}
              ${canCheckOut ? `<button type="button" class="btn btn-dark btn-sm" data-checkout="${escapeHtml(bk.id)}">Check out</button>` : ""}
              ${canCancel ? `<button type="button" class="btn btn-danger btn-sm" data-cancel-bk="${escapeHtml(bk.id)}">Cancel</button>` : ""}
            </div>
          </article>
        `;
      })
      .join("");

    container.querySelectorAll("[data-view-qr]").forEach((b) =>
      b.addEventListener("click", () => openQrModal(b.getAttribute("data-view-qr")))
    );
    container.querySelectorAll("[data-checkin]").forEach((b) =>
      b.addEventListener("click", () => {
        Store.updateBookingStatus(b.getAttribute("data-checkin"), "Checked in");
        toast("Checked in at gate!");
        renderDriverDashboard(Store.getCurrentUser());
      })
    );
    container.querySelectorAll("[data-checkout]").forEach((b) =>
      b.addEventListener("click", () => {
        Store.updateBookingStatus(b.getAttribute("data-checkout"), "Completed");
        toast("Checked out — session completed.");
        renderDriverDashboard(Store.getCurrentUser());
      })
    );
    container.querySelectorAll("[data-cancel-bk]").forEach((b) =>
      b.addEventListener("click", () => {
        Store.updateBookingStatus(b.getAttribute("data-cancel-bk"), "Cancelled");
        toast("Booking cancelled. Slot is now free for others.");
        renderDriverDashboard(Store.getCurrentUser());
      })
    );
  }

  function openQrModal(bookingId) {
    const state = Store.getState();
    const bk = state.bookings.find((b) => b.id === bookingId);
    if (!bk) return;
    const space = state.spaces.find((s) => s.id === bk.spaceId);

    const body = document.getElementById("modal-qr-body");
    body.innerHTML = `
      <div class="qr-ticket">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 12px;">
          <div>
            <span class="subtle">Booking pass</span>
            <div style="font-weight: 800; font-size: 1.1rem;">${escapeHtml(bk.id)} · Slot ${escapeHtml(bk.slotCode)}</div>
          </div>
          ${statusBadgeHtml(bk.status)}
        </div>

        <div class="qr-matrix-wrap">
          ${Illus.renderQrSvg(`${bk.id}|${bk.slotCode}|${bk.date}|${bk.startTime}`)}
        </div>

        <div class="qr-ticket-divider"></div>

        <div class="form-grid" style="gap: 8px; font-size: 0.9rem;">
          <div style="display: flex; justify-content: space-between;">
            <span class="subtle">Space</span>
            <strong>${escapeHtml(space ? space.title : bk.spaceId)}</strong>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span class="subtle">Floor &amp; Slot</span>
            <strong>${escapeHtml(bk.floorName || "Ground Floor")} · ${escapeHtml(bk.slotCode)}</strong>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span class="subtle">Window</span>
            <strong>${escapeHtml(bk.date)} · ${escapeHtml(bk.startTime)}–${escapeHtml(bk.endTime)}</strong>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span class="subtle">Vehicle</span>
            <strong>${escapeHtml(bk.vehicleType || "Car")} · ${escapeHtml(bk.vehicleNumber)}</strong>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span class="subtle">Payment (Simulated)</span>
            <strong>₹${bk.grossAmount.toFixed(2)}</strong>
          </div>
        </div>

        <div style="display: flex; gap: 10px; margin-top: 16px;">
          ${
            bk.status === "Confirmed"
              ? `<button type="button" class="btn btn-primary btn-block" id="qr-modal-checkin">Simulate QR Scan: Check In</button>`
              : bk.status === "Checked in"
              ? `<button type="button" class="btn btn-dark btn-block" id="qr-modal-checkout">Simulate QR Scan: Check Out</button>`
              : ""
          }
        </div>
      </div>
    `;

    const ciBtn = document.getElementById("qr-modal-checkin");
    if (ciBtn) {
      ciBtn.addEventListener("click", () => {
        Store.updateBookingStatus(bk.id, "Checked in");
        toast("QR verified — Checked in!");
        openQrModal(bk.id);
        renderDriverDashboard(Store.getCurrentUser());
      });
    }
    const coBtn = document.getElementById("qr-modal-checkout");
    if (coBtn) {
      coBtn.addEventListener("click", () => {
        Store.updateBookingStatus(bk.id, "Completed");
        toast("QR verified — Checked out!");
        openQrModal(bk.id);
        renderDriverDashboard(Store.getCurrentUser());
      });
    }

    openModal("modal-qr");
  }

  /* ---------- 4B. Owner Dashboard & Layout Builder ---------- */
  function buildOwnerPreviewLayoutFromInputs() {
    const floorName = (document.getElementById("o-floor-name")?.value || "Ground Floor").trim();
    const rowsRaw = (document.getElementById("o-builder-rows")?.value || "A, B")
      .split(",")
      .map((r) => r.trim().toUpperCase())
      .filter(Boolean);
    const cols = Math.max(1, Math.min(8, Number(document.getElementById("o-builder-cols")?.value) || 3));
    const checkedVehicles = Array.from(document.querySelectorAll('input[name="o-vtype"]:checked')).map((c) => c.value);
    const vehicles = checkedVehicles.length ? checkedVehicles : ["Car"];
    const evAvail = Boolean(document.getElementById("o-ev-available")?.checked);

    const rows = (rowsRaw.length ? rowsRaw : ["A"]).map((rowLabel, rIdx) => ({
      rowLabel,
      hasLaneAfter: rIdx < rowsRaw.length - 1,
      slots: Array.from({ length: cols }, (_, cIdx) => ({
        code: `${rowLabel}${cIdx + 1}`,
        vehicles: [...vehicles],
        evCharger: evAvail && cIdx === 0,
        closed: false,
      })),
    }));

    return {
      floors: [
        {
          id: "G",
          name: floorName || "Ground Floor",
          entryLabel: "ENTRY",
          exitLabel: "EXIT",
          rows,
        },
      ],
    };
  }

  function renderOwnerBuilderPreview() {
    if (!ui.ownerBuilderLayout) {
      ui.ownerBuilderLayout = buildOwnerPreviewLayoutFromInputs();
    }
    const container = document.getElementById("o-layout-preview");
    if (!container) return;

    const floor = ui.ownerBuilderLayout.floors[0];
    container.innerHTML = floor.rows
      .map(
        (row, rIdx) => `
        <div class="builder-row">
          <span class="slot-row-label">${escapeHtml(row.rowLabel)}</span>
          ${row.slots
            .map(
              (sl, sIdx) => `
              <button
                type="button"
                class="builder-slot-chip ${sl.closed ? "is-closed" : ""}"
                data-builder-toggle="${rIdx}:${sIdx}"
                title="Click to toggle Open/Closed"
              >
                ${escapeHtml(sl.code)} ${sl.closed ? "(Closed)" : ""}
              </button>
            `
            )
            .join("")}
        </div>
        ${row.hasLaneAfter ? `<div class="slot-lane" style="padding: 2px 8px;">Driveway Lane</div>` : ""}
      `
      )
      .join("");

    container.querySelectorAll("[data-builder-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [rIdx, sIdx] = btn.getAttribute("data-builder-toggle").split(":").map(Number);
        const slot = ui.ownerBuilderLayout.floors[0].rows[rIdx]?.slots[sIdx];
        if (slot) {
          slot.closed = !slot.closed;
          renderOwnerBuilderPreview();
        }
      });
    });
  }

  function renderOwnerDashboard(user) {
    const gate = document.getElementById("owner-verify-gate");
    const publishBtn = document.getElementById("btn-publish-space");
    if (user.status !== "Verified") {
      gate.classList.remove("hidden");
      document.getElementById("owner-gate-title").textContent =
        user.status === "Rejected"
          ? "Verification rejected — publishing disabled"
          : "Verification pending — publishing disabled";
      document.getElementById("owner-gate-desc").textContent =
        user.status === "Rejected" && user.rejectionReason
          ? `Admin reason: ${user.rejectionReason}`
          : "Unverified owners cannot publish parking spaces. Submit verification and approve it via the Admin portal.";
      publishBtn.disabled = true;
    } else {
      gate.classList.add("hidden");
      publishBtn.disabled = false;
    }

    document.querySelectorAll("[data-owner-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-owner-tab") === ui.ownerTab);
    });
    document.getElementById("owner-tab-spaces").classList.toggle("hidden", ui.ownerTab !== "spaces");
    document.getElementById("owner-tab-requests").classList.toggle("hidden", ui.ownerTab !== "requests");
    document.getElementById("owner-tab-earnings").classList.toggle("hidden", ui.ownerTab !== "earnings");

    const drawOwnerMap = () => {
      document.getElementById("o-pin-coords").textContent = `Pin: ${ui.ownerPin.x}%, ${ui.ownerPin.y}%`;
      renderMapPinPicker("owner-map-picker", ui.ownerPin, (x, y) => {
        ui.ownerPin = { x, y };
        drawOwnerMap();
      });
    };
    drawOwnerMap();
    renderOwnerBuilderPreview();

    if (ui.ownerTab === "spaces") {
      renderOwnerSpaces(user);
    } else if (ui.ownerTab === "requests") {
      renderOwnerRequests(user);
    } else {
      renderOwnerEarnings(user);
    }
  }

  function renderOwnerSpaces(user) {
    const state = Store.getState();
    const mySpaces = state.spaces.filter((s) => s.ownerId === user.id);
    const list = document.getElementById("owner-spaces-list");

    if (!mySpaces.length) {
      list.innerHTML = `
        <div class="card">
          <strong>No spaces listed yet</strong>
          <p class="subtle" style="margin-top: 4px;">Add your driveway or bay on the left once your owner account is Verified.</p>
        </div>
      `;
      return;
    }

    list.innerHTML = mySpaces
      .map((s) => {
        const priceInputsHtml = (s.vehicleTypes || ["Car"])
          .map((vt) => {
            const p = Store.getVehiclePrice(s, vt);
            return `
              <label class="vp-row">
                <span>${escapeHtml(vt)} (₹/hr)</span>
                <input type="number" class="input input-sm" data-edit-vprice="${escapeHtml(s.id)}" data-vtype="${escapeHtml(vt)}" value="${escapeHtml(p)}" min="5" />
              </label>
            `;
          })
          .join("");

        const slotChipsHtml = (s.slots || [])
          .map((code) => {
            const meta = Store.getSlotMeta(s, code);
            const isClosed = meta && meta.slot.closed;
            return `
              <button
                type="button"
                class="builder-slot-chip ${isClosed ? "is-closed" : ""}"
                data-owner-toggle-slot="${escapeHtml(s.id)}::${escapeHtml(code)}"
                title="Click to toggle slot Open/Closed"
              >
                ${escapeHtml(code)} ${isClosed ? "(Closed)" : ""}
              </button>
            `;
          })
          .join("");

        return `
        <article class="card space-card" data-owner-space="${escapeHtml(s.id)}">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; flex-wrap: wrap;">
            <div>
              <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                ${statusBadgeHtml(s.approvalStatus)}
                <span class="badge ${s.active ? "badge-open" : "badge-closed"}">${s.active ? "Open" : "Closed"}</span>
                <span class="tag">PIN ${escapeHtml(s.pinCode)}</span>
              </div>
              <h3 class="h3-card" style="margin-top: 6px;">${escapeHtml(s.title)}</h3>
              <div class="subtle">${escapeHtml(s.address)}</div>
              ${
                s.approvalStatus === "Rejected" && s.rejectionReason
                  ? `<div class="subtle" style="color: var(--danger); margin-top: 4px;">Reason: ${escapeHtml(s.rejectionReason)}</div>`
                  : ""
              }
            </div>
            <span class="badge badge-accent">From ₹${escapeHtml(Store.getVehiclePrice(s, "all"))} / hr</span>
          </div>

          <div class="field">
            <label>Per-vehicle hourly pricing (₹)</label>
            <div class="vehicle-price-grid">${priceInputsHtml}</div>
          </div>

          <div class="field">
            <label>Opening &amp; closing hours</label>
            <div style="display: flex; gap: 8px;">
              <input type="time" class="input" data-edit-open="${escapeHtml(s.id)}" value="${escapeHtml(s.openTime)}" />
              <input type="time" class="input" data-edit-close="${escapeHtml(s.id)}" value="${escapeHtml(s.closeTime)}" />
            </div>
          </div>

          <div class="field">
            <label>Slot status (tap to close/reopen individual bays)</label>
            <div style="display: flex; flex-wrap: wrap; gap: 6px;">${slotChipsHtml}</div>
          </div>

          <div style="display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end;">
            <button type="button" class="btn btn-outline btn-sm" data-toggle-active="${escapeHtml(s.id)}">
              ${s.active ? "Close space" : "Reopen space"}
            </button>
            <button type="button" class="btn btn-primary btn-sm" data-save-space="${escapeHtml(s.id)}">
              Save rates &amp; hours
            </button>
          </div>
        </article>
      `;
      })
      .join("");

    list.querySelectorAll("[data-save-space]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-save-space");
        const vehiclePrices = {};
        document.querySelectorAll(`[data-edit-vprice="${id}"]`).forEach((inp) => {
          vehiclePrices[inp.getAttribute("data-vtype")] = inp.value;
        });
        const openTime = document.querySelector(`[data-edit-open="${id}"]`).value;
        const closeTime = document.querySelector(`[data-edit-close="${id}"]`).value;
        const res = Store.updateSpace(id, { vehiclePrices, openTime, closeTime });
        if (!res.ok) {
          toast(res.error);
          return;
        }
        toast("Per-vehicle rates & opening hours updated.");
        renderOwnerDashboard(Store.getCurrentUser());
      });
    });

    list.querySelectorAll("[data-toggle-active]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-toggle-active");
        const space = Store.getState().spaces.find((s) => s.id === id);
        if (!space) return;
        Store.updateSpace(id, { active: !space.active });
        toast(space.active ? "Space closed for new bookings." : "Space reopened.");
        renderOwnerDashboard(Store.getCurrentUser());
      });
    });

    list.querySelectorAll("[data-owner-toggle-slot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [spaceId, slotCode] = btn.getAttribute("data-owner-toggle-slot").split("::");
        const space = Store.getState().spaces.find((s) => s.id === spaceId);
        if (!space || !space.layout) return;
        const layoutCopy = JSON.parse(JSON.stringify(space.layout));
        const meta = Store.getSlotMeta({ layout: layoutCopy }, slotCode);
        if (meta && meta.slot) {
          meta.slot.closed = !meta.slot.closed;
          Store.updateSpace(spaceId, { layout: layoutCopy });
          toast(`Slot ${slotCode} marked ${meta.slot.closed ? "Closed" : "Open"}.`);
          renderOwnerDashboard(Store.getCurrentUser());
        }
      });
    });
  }

  function renderOwnerRequests(user) {
    const state = Store.getState();
    const mySpaceIds = new Set(state.spaces.filter((s) => s.ownerId === user.id).map((s) => s.id));
    const requests = state.bookings.filter((b) => mySpaceIds.has(b.spaceId));
    const container = document.getElementById("owner-requests-list");

    if (!requests.length) {
      container.innerHTML = `<div class="card"><strong>No booking requests yet</strong></div>`;
      return;
    }

    container.innerHTML = requests
      .map((bk) => {
        const space = state.spaces.find((s) => s.id === bk.spaceId);
        return `
          <article class="card space-card">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; flex-wrap: wrap;">
              <div>
                <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                  <strong>${escapeHtml(bk.id)}</strong>
                  ${statusBadgeHtml(bk.status)}
                  <span class="tag">Simulated payout: ₹${bk.ownerNet.toFixed(2)}</span>
                </div>
                <h3 class="h3-card" style="margin-top: 6px;">${escapeHtml(space ? space.title : bk.spaceId)} · Slot ${escapeHtml(bk.slotCode)}</h3>
                <div class="subtle">Driver: ${escapeHtml(bk.driverName)} (${escapeHtml(bk.vehicleType || "Car")} · ${escapeHtml(bk.vehicleNumber)})</div>
              </div>
              <div class="subtle"><strong>${escapeHtml(bk.date)}</strong> · ${escapeHtml(bk.startTime)}–${escapeHtml(bk.endTime)}</div>
            </div>
            ${
              bk.status === "Pending Approval"
                ? `
                  <div style="display: flex; gap: 8px; padding-top: 6px; border-top: 1px solid var(--border);">
                    <button type="button" class="btn btn-primary btn-sm" data-req-approve="${escapeHtml(bk.id)}">Approve request</button>
                    <button type="button" class="btn btn-danger btn-sm" data-req-decline="${escapeHtml(bk.id)}">Decline</button>
                  </div>
                `
                : ""
            }
          </article>
        `;
      })
      .join("");

    container.querySelectorAll("[data-req-approve]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.updateBookingStatus(btn.getAttribute("data-req-approve"), "Confirmed");
        toast("Booking request confirmed.");
        renderOwnerDashboard(Store.getCurrentUser());
      });
    });

    container.querySelectorAll("[data-req-decline]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.updateBookingStatus(btn.getAttribute("data-req-decline"), "Declined");
        toast("Booking request declined.");
        renderOwnerDashboard(Store.getCurrentUser());
      });
    });
  }

  function renderOwnerEarnings(user) {
    const state = Store.getState();
    const mySpaceIds = new Set(state.spaces.filter((s) => s.ownerId === user.id).map((s) => s.id));
    const validStatuses = new Set(["Confirmed", "Checked in", "Completed"]);
    const relevant = state.bookings.filter((b) => mySpaceIds.has(b.spaceId) && validStatuses.has(b.status));

    const gross = relevant.reduce((sum, b) => sum + b.grossAmount, 0);
    const fee = relevant.reduce((sum, b) => sum + b.platformFee, 0);
    const net = relevant.reduce((sum, b) => sum + b.ownerNet, 0);
    const completed = relevant.filter((b) => b.status === "Completed").length;

    document.getElementById("owner-earnings-stats").innerHTML = `
      <div class="card stat-card">
        <span class="subtle">Simulated Gross</span>
        <div class="stat-value">₹${gross.toFixed(2)}</div>
      </div>
      <div class="card stat-card">
        <span class="subtle">Simulated Fee (15%)</span>
        <div class="stat-value">₹${fee.toFixed(2)}</div>
      </div>
      <div class="card stat-card" style="background: var(--accent-soft); border-color: #bbf7d0;">
        <span class="subtle">Simulated Net Earnings</span>
        <div class="stat-value">₹${net.toFixed(2)}</div>
      </div>
      <div class="card stat-card">
        <span class="subtle">Completed Sessions</span>
        <div class="stat-value">${completed}</div>
      </div>
    `;

    const tbody = document.getElementById("owner-earnings-tbody");
    if (!relevant.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="subtle">No active or completed bookings yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = relevant
      .map((bk) => {
        const space = state.spaces.find((s) => s.id === bk.spaceId);
        return `
          <tr>
            <td><strong>${escapeHtml(bk.id)}</strong></td>
            <td>${escapeHtml(space ? space.title : bk.spaceId)} (${escapeHtml(bk.slotCode)})</td>
            <td>${escapeHtml(bk.date)} ${escapeHtml(bk.startTime)}–${escapeHtml(bk.endTime)}</td>
            <td>${statusBadgeHtml(bk.status)}</td>
            <td>₹${bk.grossAmount.toFixed(2)}</td>
            <td>₹${bk.platformFee.toFixed(2)}</td>
            <td><strong>₹${bk.ownerNet.toFixed(2)}</strong></td>
          </tr>
        `;
      })
      .join("");
  }

  /* ---------- Profile Modal ---------- */
  function openProfileModal() {
    const user = Store.getCurrentUser();
    if (!user) return;
    const body = document.getElementById("modal-profile-body");
    body.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
        <div>
          <strong style="font-size: 1.05rem;">${escapeHtml(user.name || "Unnamed User")}</strong>
          <div class="subtle">${escapeHtml(user.identifier)} · Role: ${user.role === "driver" ? "Driver" : user.role === "big-parking" ? "Big Parking" : "Parking Owner"}</div>
        </div>
        ${statusBadgeHtml(user.status)}
      </div>

      ${
        user.status === "Rejected" && user.rejectionReason
          ? `<div class="alert alert-danger"><span><strong>Rejection reason:</strong> ${escapeHtml(user.rejectionReason)}</span></div>`
          : ""
      }

      <div class="card" style="background: var(--surface); padding: 14px; font-size: 0.9rem;">
        <div><strong>Mobile:</strong> ${escapeHtml(user.mobile || "Not entered")} (${user.otpVerified ? "OTP Verified" : "OTP Pending"})</div>
        ${
          user.role === "driver" && user.driverProfile
            ? `<div style="margin-top: 6px;"><strong>Vehicle:</strong> ${escapeHtml(user.driverProfile.vehicleNumber || "—")} (${escapeHtml(user.driverProfile.vehicleType)})</div>`
            : user.ownerProfile
            ? `<div style="margin-top: 6px;"><strong>Address:</strong> ${escapeHtml(user.ownerProfile.address || "—")}</div>`
            : ""
        }
      </div>

      <div style="display: flex; gap: 10px; flex-wrap: wrap;">
        <button type="button" class="btn btn-primary" id="profile-go-verify">Update verification</button>
        <a href="admin.html" class="btn btn-outline">Open Admin Portal &rarr;</a>
      </div>
    `;

    document.getElementById("profile-go-verify").addEventListener("click", () => {
      closeModal("modal-profile");
      showView("verify");
    });

    openModal("modal-profile");
  }

  /* ---------- Global Navigation & Dashboard Events ---------- */
  function initAppEvents() {
    const drawer = document.getElementById("nav-mobile-drawer");
    const toggle = document.getElementById("nav-mobile-toggle");
    toggle.addEventListener("click", () => {
      const hidden = drawer.classList.toggle("hidden");
      toggle.setAttribute("aria-expanded", String(!hidden));
    });

    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        drawer.classList.add("hidden");
        showView(el.getAttribute("data-nav"));
      });
    });

    const handleLogout = () => {
      Store.logout();
      drawer.classList.add("hidden");
      toast("Logged out.");
      showView("login");
    };

    document.getElementById("nav-logout-btn").addEventListener("click", handleLogout);
    document.getElementById("mobile-logout-btn").addEventListener("click", handleLogout);
    document.getElementById("nav-profile-btn").addEventListener("click", openProfileModal);
    document.getElementById("mobile-profile-btn").addEventListener("click", () => {
      drawer.classList.add("hidden");
      openProfileModal();
    });
    document.getElementById("driver-gate-btn").addEventListener("click", () => showView("verify"));
    document.getElementById("owner-gate-btn").addEventListener("click", () => showView("verify"));

    // Driver subtabs, vehicle tabs, view toggles & filters
    document.querySelectorAll("[data-driver-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.driverTab = btn.getAttribute("data-driver-tab");
        renderDriverDashboard(Store.getCurrentUser());
      });
    });

    document.querySelectorAll("[data-vehicle-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.vehicleTab = btn.getAttribute("data-vehicle-tab");
        renderDriverExplore(Store.getCurrentUser());
      });
    });

    document.querySelectorAll("[data-explore-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.exploreView = btn.getAttribute("data-explore-view");
        renderDriverExplore(Store.getCurrentUser());
      });
    });

    document.getElementById("d-locate-btn").addEventListener("click", () => {
      if (!navigator.geolocation) {
        ui.locationDenied = true;
        ui.userLocation = null;
        renderDriverExplore(Store.getCurrentUser());
        return;
      }
      toast("Checking browser location permission...");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          ui.userLocation = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            label: "Your GPS location",
          };
          ui.locationDenied = false;
          renderDriverExplore(Store.getCurrentUser());
        },
        () => {
          ui.locationDenied = true;
          ui.userLocation = null;
          renderDriverExplore(Store.getCurrentUser());
        },
        { timeout: 6000 }
      );
    });

    document.getElementById("d-clear-search").addEventListener("click", () => {
      document.getElementById("d-pin").value = "";
      document.getElementById("d-search").value = "";
      document.getElementById("d-only-free").value = "all";
      document.getElementById("d-sort").value = "distance";
      ui.vehicleTab = "all";
      ui.userLocation = null;
      ui.locationDenied = false;
      ui.highlightedSpaceId = null;
      renderDriverExplore(Store.getCurrentUser());
    });

    ["d-date", "d-start", "d-end", "d-pin", "d-search", "d-radius", "d-sort", "d-only-free"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", () => renderDriverExplore(Store.getCurrentUser()));
        el.addEventListener("change", () => renderDriverExplore(Store.getCurrentUser()));
      }
    });

    // Owner subtabs & layout builder
    document.querySelectorAll("[data-owner-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.ownerTab = btn.getAttribute("data-owner-tab");
        renderOwnerDashboard(Store.getCurrentUser());
      });
    });

    document.getElementById("o-generate-layout-btn").addEventListener("click", () => {
      ui.ownerBuilderLayout = buildOwnerPreviewLayoutFromInputs();
      renderOwnerBuilderPreview();
      toast("Slot layout regenerated.");
    });

    document.getElementById("owner-add-space-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const vehicleTypes = Array.from(document.querySelectorAll('input[name="o-vtype"]:checked')).map(
        (cb) => cb.value
      );
      if (!vehicleTypes.length) {
        toast("Select at least one supported vehicle type.");
        return;
      }

      const vehiclePrices = {
        "Bike/Scooter": document.getElementById("o-price-bike").value,
        Car: document.getElementById("o-price-car").value,
        SUV: document.getElementById("o-price-suv").value,
        Auto: document.getElementById("o-price-auto").value,
        EV: document.getElementById("o-price-ev").value,
      };

      const layout = ui.ownerBuilderLayout || buildOwnerPreviewLayoutFromInputs();
      // Sync selected vehicles into layout slots
      layout.floors.forEach((fl) => {
        fl.rows.forEach((r) => {
          r.slots.forEach((sl) => {
            sl.vehicles = [...vehicleTypes];
          });
        });
      });

      const evAvailable = document.getElementById("o-ev-available").checked;
      const evType = document.getElementById("o-ev-type").value.trim() || "AC Type-2 (7.4 kW)";
      const evChargers = Number(document.getElementById("o-ev-chargers").value) || 0;

      const res = Store.createSpace({
        title: document.getElementById("o-title").value,
        address: document.getElementById("o-address").value,
        pinCode: document.getElementById("o-pincode").value,
        landmark: document.getElementById("o-landmark").value,
        openTime: document.getElementById("o-open").value,
        closeTime: document.getElementById("o-close").value,
        vehicleTypes,
        vehiclePrices,
        evCharging: {
          available: evAvailable,
          type: evAvailable ? evType : "No EV charger",
          chargers: evAvailable ? Math.max(1, evChargers) : 0,
        },
        layout,
        pinX: ui.ownerPin.x,
        pinY: ui.ownerPin.y,
      });

      if (!res.ok) {
        toast(res.error);
        return;
      }

      e.target.reset();
      document.getElementById("o-open").value = "06:00";
      document.getElementById("o-close").value = "23:00";
      document.getElementById("o-price-bike").value = "15";
      document.getElementById("o-price-car").value = "35";
      document.getElementById("o-price-suv").value = "50";
      document.getElementById("o-price-auto").value = "25";
      document.getElementById("o-price-ev").value = "55";
      document.getElementById("o-floor-name").value = "Ground Floor";
      document.getElementById("o-builder-rows").value = "A, B";
      document.getElementById("o-builder-cols").value = "3";
      ui.ownerBuilderLayout = null;
      toast("Listing submitted! Pending Admin approval.");
      renderOwnerDashboard(Store.getCurrentUser());
    });

    // Modals close buttons & backdrop click
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.getAttribute("data-close-modal")));
    });
    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal(backdrop.id);
      });
    });

    // Sync across tabs if Admin approves/rejects in admin.html
    global.addEventListener("storage", () => {
      const user = Store.getCurrentUser();
      if (!user) return;
      syncNavbar(user);
      if (ui.currentView === "verify") renderVerifyView(user);
      if (ui.currentView === "home") renderHomeView(user);
      if (ui.currentView === "dashboard") {
        if (user.role === "driver") renderDriverDashboard(user);
        else renderOwnerDashboard(user);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    Illus.injectAll();
    initLoginEvents();
    initVerifyEvents();
    initAppEvents();

    const user = Store.getCurrentUser();
    if (user) {
      showView("home");
    } else {
      showView("login");
    }
  });
})(window);
