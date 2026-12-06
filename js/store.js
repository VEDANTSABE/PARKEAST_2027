/* ==========================================================================
   ParkEasy — Shared State Store, Validation, Hold & Overlap Engine
   ========================================================================== */

(function (global) {
  "use strict";

  const STORAGE_KEY = "parkeasy_demo_state_v2";
  const ACTIVE_BOOKING_STATUSES = new Set(["Pending Approval", "Confirmed", "Checked in"]);
  const HOLD_DURATION_MS = 10 * 60 * 1000; // 10-minute payment hold

  function createFallbackLayout(slotCodes, vehicleTypes) {
    const codes = Array.isArray(slotCodes) && slotCodes.length ? slotCodes : ["A1", "A2"];
    const vTypes = Array.isArray(vehicleTypes) && vehicleTypes.length ? vehicleTypes : ["Car"];
    const rows = [];
    for (let i = 0; i < codes.length; i += 4) {
      const slice = codes.slice(i, i + 4);
      rows.push({
        rowLabel: String.fromCharCode(65 + Math.floor(i / 4)),
        hasLaneAfter: i + 4 < codes.length,
        slots: slice.map((code) => ({
          code,
          vehicles: [...vTypes],
          evCharger: vTypes.includes("EV"),
          closed: false,
        })),
      });
    }
    return {
      floors: [
        {
          id: "G",
          name: "Ground Floor",
          entryLabel: "ENTRY",
          exitLabel: "EXIT",
          rows,
        },
      ],
    };
  }

  function migrateState(state) {
    const Seed = global.ParkEasySeed;
    const fresh = Seed.createInitialState();
    const seedSpaceById = new Map(fresh.spaces.map((s) => [s.id, s]));

    if (!Array.isArray(state.holds)) state.holds = [];
    const now = Date.now();
    state.holds = state.holds.filter((h) => h && h.expiresAt > now);

    state.users.forEach((u) => {
      if (u.driverProfile) {
        u.driverProfile.vehicleType = Seed.normalizeVehicleType(u.driverProfile.vehicleType);
      }
    });

    state.spaces = state.spaces.map((s) => {
      const seedMatch = seedSpaceById.get(s.id);
      const normVehicles = Array.from(
        new Set((s.vehicleTypes || ["Car"]).map((vt) => Seed.normalizeVehicleType(vt)))
      );

      let vehiclePrices = s.vehiclePrices;
      if (!vehiclePrices || typeof vehiclePrices !== "object") {
        if (seedMatch && seedMatch.vehiclePrices) {
          vehiclePrices = { ...seedMatch.vehiclePrices };
        } else {
          vehiclePrices = {};
          const base = Number(s.hourlyPrice) || 30;
          normVehicles.forEach((vt) => {
            vehiclePrices[vt] = base;
          });
        }
      }

      const layout =
        s.layout && Array.isArray(s.layout.floors) && s.layout.floors.length
          ? s.layout
          : seedMatch && seedMatch.layout
          ? seedMatch.layout
          : createFallbackLayout(s.slots, normVehicles);

      const slots = Seed.flattenLayoutSlots(layout);

      return {
        ...s,
        pinCode: s.pinCode || (seedMatch ? seedMatch.pinCode : "560038"),
        area: s.area || (seedMatch ? seedMatch.area : "Neighborhood"),
        landmark: s.landmark || (seedMatch ? seedMatch.landmark : ""),
        lat: Number.isFinite(Number(s.lat)) ? Number(s.lat) : seedMatch ? seedMatch.lat : 12.9784,
        lng: Number.isFinite(Number(s.lng)) ? Number(s.lng) : seedMatch ? seedMatch.lng : 77.6408,
        vehicleTypes: normVehicles,
        vehiclePrices,
        evCharging:
          s.evCharging ||
          (seedMatch
            ? seedMatch.evCharging
            : {
                available: normVehicles.includes("EV"),
                type: normVehicles.includes("EV") ? "AC Type-2 (7.4 kW)" : "No EV charger",
                chargers: normVehicles.includes("EV") ? 1 : 0,
              }),
        layout,
        slots: slots.length ? slots : s.slots || ["A1"],
      };
    });

    // Ensure newly added demo users/spaces from seed exist if user hasn't explicitly deleted them
    fresh.users.forEach((seedU) => {
      if (!state.users.some((u) => u.id === seedU.id)) {
        state.users.push(seedU);
      }
    });

    fresh.spaces.forEach((seedSp) => {
      if (!state.spaces.some((s) => s.id === seedSp.id)) {
        state.spaces.push(seedSp);
      }
    });

    state.bookings.forEach((bk) => {
      if (bk.vehicleType) bk.vehicleType = Seed.normalizeVehicleType(bk.vehicleType);
      else bk.vehicleType = "Car";
      if (!bk.floorName) bk.floorName = "Ground Floor";
    });

    return state;
  }

  function loadState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.spaces) && Array.isArray(parsed.bookings)) {
          const migrated = migrateState(parsed);
          saveState(migrated);
          return migrated;
        }
      }
    } catch (_err) {
      // Fall back to fresh seed state in memory
    }
    const seed = global.ParkEasySeed.createInitialState();
    saveState(seed);
    return seed;
  }

  function saveState(state) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // Ignore storage quota errors in demo mode
    }
  }

  function timeToMinutes(hhmm) {
    const parts = String(hhmm || "").split(":");
    if (parts.length !== 2) return NaN;
    return Number(parts[0]) * 60 + Number(parts[1]);
  }

  function roundMoney(num) {
    return Math.round(num * 100) / 100;
  }

  function isValidIndianPin(pin) {
    return /^[1-9][0-9]{5}$/.test(String(pin || "").trim());
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 100) / 100;
  }

  function getSlotMeta(space, slotCode) {
    if (!space || !space.layout || !Array.isArray(space.layout.floors)) return null;
    for (const fl of space.layout.floors) {
      for (const row of fl.rows || []) {
        for (const sl of row.slots || []) {
          if (sl.code === slotCode) {
            return { floor: fl, row, slot: sl };
          }
        }
      }
    }
    return null;
  }

  function getVehiclePrice(space, vehicleType) {
    if (!space) return 0;
    const prices = space.vehiclePrices || {};
    if (vehicleType && vehicleType !== "all") {
      if (Number.isFinite(Number(prices[vehicleType]))) {
        return Number(prices[vehicleType]);
      }
      return Number(space.hourlyPrice) || 30;
    }
    const vals = Object.values(prices).map(Number).filter((n) => Number.isFinite(n) && n > 0);
    if (vals.length) return Math.min(...vals);
    return Number(space.hourlyPrice) || 30;
  }

  const Store = {
    HOLD_DURATION_MS,
    isValidIndianPin,
    haversineKm,
    getSlotMeta,
    getVehiclePrice,
    createFallbackLayout,

    getState() {
      return loadState();
    },

    resetDemo() {
      const fresh = global.ParkEasySeed.createInitialState();
      saveState(fresh);
      return fresh;
    },

    getCurrentUser() {
      const state = loadState();
      if (!state.currentUserId) return null;
      return state.users.find((u) => u.id === state.currentUserId) || null;
    },

    login(role, identifier, password) {
      const state = loadState();
      const idTrim = String(identifier || "").trim().toLowerCase();
      const passTrim = String(password || "");
      if (!idTrim || passTrim.length < 4) {
        return { ok: false, error: "Enter a valid email or mobile number and password (min 4 characters)." };
      }

      const user = state.users.find(
        (u) =>
          (u.identifier.toLowerCase() === idTrim || String(u.mobile || "").toLowerCase() === idTrim) &&
          u.password === passTrim
      );

      if (!user) {
        return { ok: false, error: "No matching account found. Check your credentials or click Create account." };
      }

      if (user.role !== role) {
        const expectedLabel =
          user.role === "driver"
            ? "Driver"
            : user.role === "big-parking"
            ? "Big Parking"
            : "Parking Owner";
        return { ok: false, error: `This account is registered as a ${expectedLabel}. Switch tab to log in.` };
      }

      state.currentUserId = user.id;
      saveState(state);
      return { ok: true, user };
    },

    createAccount(role, identifier, password) {
      const state = loadState();
      const idTrim = String(identifier || "").trim();
      const passTrim = String(password || "");

      if (!idTrim) {
        return { ok: false, error: "Please enter an email address or mobile number." };
      }
      if (passTrim.length < 4) {
        return { ok: false, error: "Choose a password with at least 4 characters." };
      }

      const exists = state.users.some((u) => u.identifier.toLowerCase() === idTrim.toLowerCase());
      if (exists) {
        return { ok: false, error: "An account with this email or mobile already exists. Try Log in instead." };
      }

      const isMobile = /^[0-9+\-\s]{8,15}$/.test(idTrim);
      const newUser = {
        id: `${role}-${Date.now()}`,
        role,
        identifier: idTrim,
        password: passTrim,
        name: "",
        mobile: isMobile ? idTrim.replace(/\D/g, "") : "",
        otpVerified: false,
        status: "Pending",
        rejectionReason: "",
        driverProfile:
          role === "driver"
            ? {
                licenceNumber: "",
                licenceExpiry: "",
                licencePhotoName: "",
                vehicleNumber: "",
                vehicleType: "Car",
              }
            : null,
        ownerProfile:
          role === "owner" || role === "big-parking"
            ? {
                govIdName: "",
                proofType: "Property tax receipt",
                proofFileName: "",
                nocNeeded: false,
                nocFileName: "",
                address: "",
                pinX: 52,
                pinY: 48,
                spacePhotosName: "",
              }
            : null,
      };

      state.users.push(newUser);
      state.currentUserId = newUser.id;
      saveState(state);
      return { ok: true, user: newUser };
    },

    logout() {
      const state = loadState();
      state.currentUserId = null;
      saveState(state);
    },

    submitVerification(userId, payload) {
      const state = loadState();
      const user = state.users.find((u) => u.id === userId);
      if (!user) return { ok: false, error: "User session not found." };

      if (!payload.name || !payload.mobile) {
        return { ok: false, error: "Name and mobile number are required." };
      }
      if (!payload.otpVerified) {
        return { ok: false, error: "Verify your mobile number using the simulated OTP first." };
      }

      user.name = payload.name.trim();
      user.mobile = payload.mobile.trim();
      user.otpVerified = true;
      user.status = "Pending";
      user.rejectionReason = "";

      if (user.role === "driver") {
        if (!payload.licenceNumber || !payload.licenceExpiry || !payload.vehicleNumber) {
          return { ok: false, error: "Driving licence number, expiry date, and vehicle number are required." };
        }
        user.driverProfile = {
          licenceNumber: payload.licenceNumber.trim(),
          licenceExpiry: payload.licenceExpiry,
          licencePhotoName: payload.licencePhotoName || "demo-licence.png",
          vehicleNumber: payload.vehicleNumber.trim().toUpperCase(),
          vehicleType: global.ParkEasySeed.normalizeVehicleType(payload.vehicleType || "Car"),
        };
      } else {
        if (!payload.address) {
          return { ok: false, error: "Parking address is required for owner verification." };
        }
        user.ownerProfile = {
          govIdName: payload.govIdName || "demo-gov-id.png",
          proofType: payload.proofType || "Property tax receipt",
          proofFileName: payload.proofFileName || "demo-proof.pdf",
          nocNeeded: Boolean(payload.nocNeeded),
          nocFileName: payload.nocFileName || "",
          address: payload.address.trim(),
          pinX: Number(payload.pinX) || 52,
          pinY: Number(payload.pinY) || 48,
          spacePhotosName: payload.spacePhotosName || "demo-space.jpg",
        };
      }

      saveState(state);
      return { ok: true, user };
    },

    hasSlotOverlap(spaceId, slotCode, date, startTime, endTime, options = {}) {
      const state = loadState();
      const reqStart = timeToMinutes(startTime);
      const reqEnd = timeToMinutes(endTime);
      if (!Number.isFinite(reqStart) || !Number.isFinite(reqEnd) || reqEnd <= reqStart) {
        return { overlap: true, conflict: null, invalidTime: true, held: false };
      }

      const conflict = state.bookings.find((bk) => {
        if (bk.spaceId !== spaceId || bk.slotCode !== slotCode || bk.date !== date) return false;
        if (!ACTIVE_BOOKING_STATUSES.has(bk.status)) return false;
        const bkStart = timeToMinutes(bk.startTime);
        const bkEnd = timeToMinutes(bk.endTime);
        return reqStart < bkEnd && reqEnd > bkStart;
      });

      if (conflict) {
        return { overlap: true, conflict, invalidTime: false, held: false };
      }

      const now = Date.now();
      const holdConflict = (state.holds || []).find((h) => {
        if (h.expiresAt <= now) return false;
        if (options.ignoreHoldId && h.id === options.ignoreHoldId) return false;
        if (h.spaceId !== spaceId || h.slotCode !== slotCode || h.date !== date) return false;
        const hStart = timeToMinutes(h.startTime);
        const hEnd = timeToMinutes(h.endTime);
        return reqStart < hEnd && reqEnd > hStart;
      });

      if (holdConflict) {
        return { overlap: true, conflict: holdConflict, invalidTime: false, held: true };
      }

      return { overlap: false, conflict: null, invalidTime: false, held: false };
    },

    isWithinSpaceHours(space, startTime, endTime) {
      const sStart = timeToMinutes(space.openTime);
      const sEnd = timeToMinutes(space.closeTime);
      const rStart = timeToMinutes(startTime);
      const rEnd = timeToMinutes(endTime);
      if (!Number.isFinite(rStart) || !Number.isFinite(rEnd) || rEnd <= rStart) return false;
      return rStart >= sStart && rEnd <= sEnd;
    },

    isSpaceOpenNow(space) {
      if (!space || !space.active) return false;
      const now = new Date();
      const mins = now.getHours() * 60 + now.getMinutes();
      const sStart = timeToMinutes(space.openTime);
      const sEnd = timeToMinutes(space.closeTime);
      return mins >= sStart && mins <= sEnd;
    },

    isSpaceBookableForWindow(space, startTime, endTime) {
      if (!space || !space.active || space.approvalStatus !== "Verified") return false;
      return this.isWithinSpaceHours(space, startTime, endTime);
    },

    getFreeSlotsForSpace(space, date, startTime, endTime, vehicleType = "all") {
      if (!space || !space.active) return [];
      if (!this.isWithinSpaceHours(space, startTime, endTime)) return [];
      return (space.slots || []).filter((slotCode) => {
        const meta = getSlotMeta(space, slotCode);
        if (meta && meta.slot.closed) return false;
        if (vehicleType && vehicleType !== "all") {
          const allowed = meta && Array.isArray(meta.slot.vehicles) ? meta.slot.vehicles : space.vehicleTypes || [];
          if (!allowed.includes(vehicleType)) return false;
        }
        return !this.hasSlotOverlap(space.id, slotCode, date, startTime, endTime).overlap;
      });
    },

    /* ---------- 10-Minute Payment Hold Engine ---------- */
    createHold({ spaceId, slotCode, date, startTime, endTime, vehicleType }) {
      const state = loadState();
      const driver = state.users.find((u) => u.id === state.currentUserId);
      if (!driver || driver.role !== "driver") {
        return { ok: false, error: "Sign in as a Driver to hold and book a slot." };
      }
      if (driver.status !== "Verified") {
        return { ok: false, error: "Unverified drivers cannot book parking slots. Complete verification first." };
      }

      const space = state.spaces.find((s) => s.id === spaceId);
      if (!space || space.approvalStatus !== "Verified" || !space.active) {
        return { ok: false, error: "This parking space is closed or not currently available for booking." };
      }

      const meta = getSlotMeta(space, slotCode);
      if (!meta) {
        return { ok: false, error: "Selected slot does not exist on this listing." };
      }
      if (meta.slot.closed) {
        return { ok: false, error: `Slot ${slotCode} is closed by the owner.` };
      }

      const vType = global.ParkEasySeed.normalizeVehicleType(vehicleType || "Car");
      if (Array.isArray(meta.slot.vehicles) && !meta.slot.vehicles.includes(vType)) {
        return { ok: false, error: `Slot ${slotCode} is not configured for ${vType}.` };
      }

      const startMin = timeToMinutes(startTime);
      const endMin = timeToMinutes(endTime);
      if (!Number.isFinite(startMin) || !Number.isFinite(endMin) || endMin <= startMin) {
        return { ok: false, error: "Exit time must be later than entry time." };
      }

      if (!this.isWithinSpaceHours(space, startTime, endTime)) {
        return {
          ok: false,
          error: `Selected time is outside opening hours (${space.openTime}–${space.closeTime}).`,
        };
      }

      // Release any previous hold owned by this same driver before checking overlap
      state.holds = (state.holds || []).filter((h) => h.driverId !== driver.id);
      saveState(state);

      const overlapCheck = this.hasSlotOverlap(space.id, slotCode, date, startTime, endTime);
      if (overlapCheck.overlap) {
        const c = overlapCheck.conflict;
        return {
          ok: false,
          error: overlapCheck.held
            ? `Slot ${slotCode} is currently on a 10-minute payment hold for another booking.`
            : `Slot ${slotCode} is already booked on ${date} from ${c.startTime} to ${c.endTime}. Overlapping bookings are blocked.`,
        };
      }

      const hours = roundMoney((endMin - startMin) / 60);
      const hourlyRate = getVehiclePrice(space, vType);
      const grossAmount = roundMoney(hours * hourlyRate);
      const now = Date.now();

      const hold = {
        id: `HLD-${Math.floor(1000 + Math.random() * 9000)}`,
        spaceId: space.id,
        slotCode,
        floorName: meta.floor.name,
        driverId: driver.id,
        vehicleType: vType,
        date,
        startTime,
        endTime,
        hours,
        hourlyRate,
        grossAmount,
        createdAt: now,
        expiresAt: now + HOLD_DURATION_MS,
      };

      state.holds.push(hold);
      saveState(state);
      return { ok: true, hold };
    },

    getActiveHold(holdId) {
      const state = loadState();
      return (state.holds || []).find((h) => h.id === holdId && h.expiresAt > Date.now()) || null;
    },

    releaseHold(holdId) {
      const state = loadState();
      const before = (state.holds || []).length;
      state.holds = (state.holds || []).filter((h) => h.id !== holdId);
      if (state.holds.length !== before) saveState(state);
    },

    confirmHoldBooking(holdId) {
      const state = loadState();
      const hold = (state.holds || []).find((h) => h.id === holdId);
      if (!hold || hold.expiresAt <= Date.now()) {
        state.holds = (state.holds || []).filter((h) => h.id !== holdId);
        saveState(state);
        return { ok: false, error: "Your 10-minute payment hold expired and the slot was released. Please select a slot again." };
      }

      const driver = state.users.find((u) => u.id === hold.driverId);
      const space = state.spaces.find((s) => s.id === hold.spaceId);
      if (!driver || driver.status !== "Verified") {
        return { ok: false, error: "Driver verification is required." };
      }
      if (!space || !space.active || space.approvalStatus !== "Verified") {
        state.holds = state.holds.filter((h) => h.id !== holdId);
        saveState(state);
        return { ok: false, error: "This space was closed before payment completed." };
      }

      const overlapCheck = this.hasSlotOverlap(space.id, hold.slotCode, hold.date, hold.startTime, hold.endTime, {
        ignoreHoldId: hold.id,
      });
      if (overlapCheck.overlap) {
        state.holds = state.holds.filter((h) => h.id !== holdId);
        saveState(state);
        return { ok: false, error: "Slot became unavailable while completing payment." };
      }

      const platformFee = roundMoney(hold.grossAmount * 0.15);
      const ownerNet = roundMoney(hold.grossAmount - platformFee);

      const booking = {
        id: `BK-${Math.floor(1000 + Math.random() * 9000)}`,
        spaceId: space.id,
        slotCode: hold.slotCode,
        floorName: hold.floorName || "Ground Floor",
        driverId: driver.id,
        driverName: driver.name || driver.identifier,
        vehicleNumber: (driver.driverProfile && driver.driverProfile.vehicleNumber) || "DEMO-VEH",
        vehicleType: hold.vehicleType,
        date: hold.date,
        startTime: hold.startTime,
        endTime: hold.endTime,
        hours: hold.hours,
        hourlyRate: hold.hourlyRate,
        grossAmount: hold.grossAmount,
        platformFee,
        ownerNet,
        status: "Confirmed",
        paymentMode: "Simulated",
        createdAt: new Date().toISOString(),
      };

      state.bookings.unshift(booking);
      state.holds = state.holds.filter((h) => h.id !== holdId);
      saveState(state);
      return { ok: true, booking };
    },

    createBooking({ spaceId, slotCode, date, startTime, endTime, vehicleType }) {
      const holdRes = this.createHold({ spaceId, slotCode, date, startTime, endTime, vehicleType });
      if (!holdRes.ok) return holdRes;
      return this.confirmHoldBooking(holdRes.hold.id);
    },

    updateBookingStatus(bookingId, nextStatus) {
      const state = loadState();
      const booking = state.bookings.find((b) => b.id === bookingId);
      if (!booking) return { ok: false, error: "Booking not found." };
      booking.status = nextStatus;
      saveState(state);
      return { ok: true, booking };
    },

    createSpace(payload) {
      const state = loadState();
      const owner = state.users.find((u) => u.id === state.currentUserId);
      if (!owner || (owner.role !== "owner" && owner.role !== "big-parking")) {
        return { ok: false, error: "Sign in as a Parking Owner or Big Parking operator to publish spaces." };
      }
      if (owner.status !== "Verified") {
        return { ok: false, error: "Unverified owners cannot publish spaces. Complete verification and await Admin approval." };
      }

      if (!payload.title || !payload.address) {
        return { ok: false, error: "Title and address are required." };
      }

      const pinCode = String(payload.pinCode || "").trim();
      if (!isValidIndianPin(pinCode)) {
        return { ok: false, error: "Enter a valid 6-digit Indian PIN code (e.g. 560038)." };
      }

      if (timeToMinutes(payload.closeTime) <= timeToMinutes(payload.openTime)) {
        return { ok: false, error: "Closing time must be after opening time." };
      }

      const vehicleTypes = Array.isArray(payload.vehicleTypes) && payload.vehicleTypes.length
        ? payload.vehicleTypes.map((vt) => global.ParkEasySeed.normalizeVehicleType(vt))
        : ["Car"];

      const vehiclePrices = {};
      vehicleTypes.forEach((vt) => {
        const p = Number(payload.vehiclePrices && payload.vehiclePrices[vt]);
        vehiclePrices[vt] = Number.isFinite(p) && p > 0 ? roundMoney(p) : roundMoney(Number(payload.hourlyPrice) || 30);
      });

      const basePrice = Math.min(...Object.values(vehiclePrices));

      const layout =
        payload.layout && Array.isArray(payload.layout.floors) && payload.layout.floors.length
          ? payload.layout
          : createFallbackLayout(
              String(payload.slotsRaw || "A1, A2")
                .split(",")
                .map((s) => s.trim().toUpperCase())
                .filter(Boolean),
              vehicleTypes
            );

      const slots = global.ParkEasySeed.flattenLayoutSlots(layout);
      if (!slots.length) {
        return { ok: false, error: "Add at least one slot in your slot layout." };
      }

      const newSpace = {
        id: `sp-${Date.now()}`,
        ownerId: owner.id,
        title: payload.title.trim(),
        address: payload.address.trim(),
        area: (payload.area || payload.landmark || "Custom Area").trim(),
        landmark: (payload.landmark || "").trim(),
        pinCode,
        lat: Number(payload.lat) || 12.9716 + (Math.random() - 0.5) * 0.04,
        lng: Number(payload.lng) || 77.5946 + (Math.random() - 0.5) * 0.04,
        hourlyPrice: basePrice,
        vehiclePrices,
        evCharging: payload.evCharging || {
          available: vehicleTypes.includes("EV"),
          type: vehicleTypes.includes("EV") ? "AC Type-2 (7.4 kW)" : "No EV charger",
          chargers: vehicleTypes.includes("EV") ? 1 : 0,
        },
        slots,
        layout,
        vehicleTypes,
        openTime: payload.openTime,
        closeTime: payload.closeTime,
        pinX: Number(payload.pinX) || 45,
        pinY: Number(payload.pinY) || 52,
        active: true,
        approvalStatus: "Pending",
        rejectionReason: "",
      };

      state.spaces.unshift(newSpace);
      saveState(state);
      return { ok: true, space: newSpace };
    },

    updateSpace(spaceId, updates) {
      const state = loadState();
      const space = state.spaces.find((s) => s.id === spaceId);
      if (!space) return { ok: false, error: "Space not found." };

      if (updates.vehiclePrices && typeof updates.vehiclePrices === "object") {
        const cleaned = {};
        for (const [vt, val] of Object.entries(updates.vehiclePrices)) {
          const p = Number(val);
          if (!Number.isFinite(p) || p <= 0) return { ok: false, error: `Invalid price for ${vt}.` };
          cleaned[vt] = roundMoney(p);
        }
        space.vehiclePrices = cleaned;
        const vals = Object.values(cleaned);
        if (vals.length) space.hourlyPrice = Math.min(...vals);
      } else if (updates.hourlyPrice !== undefined) {
        const p = Number(updates.hourlyPrice);
        if (!Number.isFinite(p) || p <= 0) return { ok: false, error: "Invalid hourly price." };
        space.hourlyPrice = roundMoney(p);
      }

      if (updates.openTime !== undefined && updates.closeTime !== undefined) {
        if (timeToMinutes(updates.closeTime) <= timeToMinutes(updates.openTime)) {
          return { ok: false, error: "Closing time must be after opening time." };
        }
        space.openTime = updates.openTime;
        space.closeTime = updates.closeTime;
      }

      if (updates.layout && Array.isArray(updates.layout.floors)) {
        space.layout = updates.layout;
        space.slots = global.ParkEasySeed.flattenLayoutSlots(updates.layout);
      }

      if (updates.active !== undefined) {
        space.active = Boolean(updates.active);
      }

      saveState(state);
      return { ok: true, space };
    },

    /* ---------- Admin Actions ---------- */
    adminSignIn(email, password) {
      if (String(email || "").trim().toLowerCase() === "admin@parkeasy.demo" && password === "admin123") {
        const state = loadState();
        state.adminSignedIn = true;
        saveState(state);
        return { ok: true };
      }
      return { ok: false, error: "Invalid admin credentials. Use admin@parkeasy.demo / admin123." };
    },

    adminSignOut() {
      const state = loadState();
      state.adminSignedIn = false;
      saveState(state);
    },

    setUserVerification(userId, status, rejectionReason) {
      const state = loadState();
      const user = state.users.find((u) => u.id === userId);
      if (!user) return { ok: false, error: "User not found." };
      user.status = status;
      user.rejectionReason = status === "Rejected" ? String(rejectionReason || "Verification rejected by Admin.").trim() : "";
      saveState(state);
      return { ok: true, user };
    },

    setListingApproval(spaceId, status, rejectionReason) {
      const state = loadState();
      const space = state.spaces.find((s) => s.id === spaceId);
      if (!space) return { ok: false, error: "Listing not found." };
      space.approvalStatus = status;
      space.rejectionReason = status === "Rejected" ? String(rejectionReason || "Listing rejected by Admin.").trim() : "";
      saveState(state);
      return { ok: true, space };
    },
  };

  global.ParkEasyStore = Store;
})(window);
