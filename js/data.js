/* ==========================================================================
   ParkEasy — Initial Demo Seed Data (Dummy Data Only)
   ========================================================================== */

(function (global) {
  "use strict";

  const VEHICLE_TYPES = ["Bike/Scooter", "Car", "SUV", "Auto", "EV"];

  function normalizeVehicleType(vt) {
    const raw = String(vt || "").trim();
    if (raw === "Hatchback" || raw === "Sedan") return "Car";
    if (raw === "Two-wheeler") return "Bike/Scooter";
    if (VEHICLE_TYPES.includes(raw)) return raw;
    return "Car";
  }

  function todayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function buildSlotLayout({ floors }) {
    return { floors };
  }

  function flattenLayoutSlots(layout) {
    if (!layout || !Array.isArray(layout.floors)) return [];
    const codes = [];
    layout.floors.forEach((fl) => {
      (fl.rows || []).forEach((row) => {
        (row.slots || []).forEach((s) => {
          if (s && s.code) codes.push(s.code);
        });
      });
    });
    return codes;
  }

  function createInitialState() {
    const today = todayIso();

    const sp101Layout = buildSlotLayout({
      floors: [
        {
          id: "G",
          name: "Ground Floor",
          entryLabel: "ENTRY GATE",
          exitLabel: "EXIT LANE",
          rows: [
            {
              rowLabel: "A",
              hasLaneAfter: true,
              slots: [
                { code: "A1", vehicles: ["Car", "EV"], evCharger: true, closed: false },
                { code: "A2", vehicles: ["Car", "SUV"], evCharger: false, closed: false },
                { code: "A3", vehicles: ["Bike/Scooter", "Auto"], evCharger: false, closed: false },
              ],
            },
            {
              rowLabel: "B",
              hasLaneAfter: false,
              slots: [
                { code: "B1", vehicles: ["Car", "EV"], evCharger: true, closed: false },
                { code: "B2", vehicles: ["Car", "SUV"], evCharger: false, closed: true },
                { code: "B3", vehicles: ["Bike/Scooter"], evCharger: false, closed: false },
              ],
            },
          ],
        },
        {
          id: "B1",
          name: "Basement 1",
          entryLabel: "RAMP IN",
          exitLabel: "RAMP OUT",
          rows: [
            {
              rowLabel: "C",
              hasLaneAfter: false,
              slots: [
                { code: "C1", vehicles: ["Car", "SUV"], evCharger: false, closed: false },
                { code: "C2", vehicles: ["Car", "EV"], evCharger: true, closed: false },
              ],
            },
          ],
        },
      ],
    });

    const sp102Layout = buildSlotLayout({
      floors: [
        {
          id: "G",
          name: "Ground Courtyard",
          entryLabel: "EAST ENTRY",
          exitLabel: "EAST EXIT",
          rows: [
            {
              rowLabel: "A",
              hasLaneAfter: false,
              slots: [
                { code: "A1", vehicles: ["Car", "SUV", "EV"], evCharger: true, closed: false },
              ],
            },
          ],
        },
      ],
    });

    const sp103Layout = buildSlotLayout({
      floors: [
        {
          id: "G",
          name: "Level 1",
          entryLabel: "TECH ENTRY",
          exitLabel: "TECH EXIT",
          rows: [
            {
              rowLabel: "A",
              hasLaneAfter: true,
              slots: [
                { code: "A1", vehicles: ["Car", "SUV", "EV"], evCharger: true, closed: false },
                { code: "A2", vehicles: ["Car", "SUV", "EV"], evCharger: true, closed: false },
                { code: "A3", vehicles: ["Bike/Scooter", "Auto"], evCharger: false, closed: false },
                { code: "A4", vehicles: ["Bike/Scooter"], evCharger: false, closed: false },
              ],
            },
            {
              rowLabel: "B",
              hasLaneAfter: false,
              slots: [
                { code: "B1", vehicles: ["Car", "SUV"], evCharger: false, closed: false },
                { code: "B2", vehicles: ["Auto", "Bike/Scooter"], evCharger: false, closed: false },
                { code: "B3", vehicles: ["EV", "Car"], evCharger: true, closed: false },
                { code: "B4", vehicles: ["Car", "SUV"], evCharger: false, closed: true },
              ],
            },
          ],
        },
      ],
    });

    const sp104Layout = buildSlotLayout({
      floors: [
        {
          id: "G",
          name: "Ground Yard",
          entryLabel: "ENTRY",
          exitLabel: "EXIT",
          rows: [
            {
              rowLabel: "A",
              hasLaneAfter: false,
              slots: [
                { code: "A1", vehicles: ["Car", "Bike/Scooter"], evCharger: false, closed: false },
                { code: "A2", vehicles: ["Bike/Scooter", "Auto"], evCharger: false, closed: false },
              ],
            },
          ],
        },
      ],
    });

    const sp105Layout = buildSlotLayout({
      floors: [
        {
          id: "G",
          name: "Stilt Parking",
          entryLabel: "MAIN GATE",
          exitLabel: "EXIT GATE",
          rows: [
            {
              rowLabel: "A",
              hasLaneAfter: true,
              slots: [
                { code: "A1", vehicles: ["Bike/Scooter"], evCharger: false, closed: false },
                { code: "A2", vehicles: ["Bike/Scooter", "Auto"], evCharger: false, closed: false },
                { code: "A3", vehicles: ["Car", "EV"], evCharger: true, closed: false },
              ],
            },
            {
              rowLabel: "B",
              hasLaneAfter: false,
              slots: [
                { code: "B1", vehicles: ["Car", "SUV"], evCharger: false, closed: false },
                { code: "B2", vehicles: ["SUV", "EV"], evCharger: true, closed: false },
              ],
            },
          ],
        },
      ],
    });

    const sp106Layout = buildSlotLayout({
      floors: [
        {
          id: "G",
          name: "Ground Bay",
          entryLabel: "ENTRY",
          exitLabel: "EXIT",
          rows: [
            {
              rowLabel: "A",
              hasLaneAfter: false,
              slots: [
                { code: "A1", vehicles: ["Car", "SUV"], evCharger: false, closed: false },
                { code: "A2", vehicles: ["Bike/Scooter", "Auto"], evCharger: false, closed: false },
              ],
            },
          ],
        },
      ],
    });

    const sp107Layout = buildSlotLayout({
      floors: [
        {
          id: "G",
          name: "Ground Deck",
          entryLabel: "IN",
          exitLabel: "OUT",
          rows: [
            {
              rowLabel: "A",
              hasLaneAfter: true,
              slots: [
                { code: "A1", vehicles: ["Car", "EV"], evCharger: true, closed: false },
                { code: "A2", vehicles: ["Car", "SUV", "EV"], evCharger: true, closed: false },
                { code: "A3", vehicles: ["Bike/Scooter", "Auto"], evCharger: false, closed: false },
              ],
            },
          ],
        },
      ],
    });

    const sp108Layout = buildSlotLayout({
      floors: [
        {
          id: "G",
          name: "Driveway Bay",
          entryLabel: "GATE IN",
          exitLabel: "GATE OUT",
          rows: [
            {
              rowLabel: "A",
              hasLaneAfter: false,
              slots: [
                { code: "A1", vehicles: ["Car", "SUV"], evCharger: false, closed: false },
                { code: "A2", vehicles: ["Bike/Scooter", "Car"], evCharger: false, closed: false },
              ],
            },
          ],
        },
      ],
    });

    return {
      currentUserId: null,
      adminSignedIn: false,
      holds: [],
      users: [
        {
          id: "driver-verified",
          role: "driver",
          identifier: "driver@parkeasy.demo",
          password: "demo123",
          name: "Aarav Mehta",
          mobile: "9876501100",
          otpVerified: true,
          status: "Verified",
          rejectionReason: "",
          driverProfile: {
            licenceNumber: "DL-0420-881920",
            licenceExpiry: "2029-08-15",
            licencePhotoName: "demo-licence-placeholder.png",
            vehicleNumber: "KA-03-MN-4410",
            vehicleType: "Car",
          },
          ownerProfile: null,
        },
        {
          id: "driver-pending",
          role: "driver",
          identifier: "pending.driver@parkeasy.demo",
          password: "demo123",
          name: "Riya Nair",
          mobile: "9876502200",
          otpVerified: true,
          status: "Pending",
          rejectionReason: "",
          driverProfile: {
            licenceNumber: "KA-0120-550192",
            licenceExpiry: "2028-11-30",
            licencePhotoName: "demo-dl-riya.png",
            vehicleNumber: "KA-03-EQ-1904",
            vehicleType: "EV",
          },
          ownerProfile: null,
        },
        {
          id: "owner-verified",
          role: "owner",
          identifier: "owner@parkeasy.demo",
          password: "demo123",
          name: "Kabir Sharma",
          mobile: "9876503300",
          otpVerified: true,
          status: "Verified",
          rejectionReason: "",
          driverProfile: null,
          ownerProfile: {
            govIdName: "demo-gov-id.png",
            proofType: "Property tax receipt",
            proofFileName: "demo-tax-receipt.pdf",
            nocNeeded: false,
            nocFileName: "",
            address: "18 Maple Grove, 100 Feet Road, Indiranagar, Bengaluru 560038",
            pinX: 50,
            pinY: 48,
            spacePhotosName: "demo-driveway-photo.jpg",
          },
        },
        {
          id: "owner-rejected",
          role: "owner",
          identifier: "rejected.owner@parkeasy.demo",
          password: "demo123",
          name: "Neha Kulkarni",
          mobile: "9876504400",
          otpVerified: true,
          status: "Rejected",
          rejectionReason: "Electricity bill address did not match the pinned parking address.",
          driverProfile: null,
          ownerProfile: {
            govIdName: "demo-id-neha.png",
            proofType: "Electricity bill",
            proofFileName: "demo-ebill.pdf",
            nocNeeded: true,
            nocFileName: "demo-society-noc.pdf",
            address: "71 Pine Street, Koramangala 4th Block, Bengaluru 560034",
            pinX: 22,
            pinY: 28,
            spacePhotosName: "demo-bay-neha.jpg",
          },
        },
        {
          id: "bigparking-verified",
          role: "big-parking",
          identifier: "garage@parkeasy.demo",
          password: "demo123",
          name: "Metro Central Multi-Storey",
          mobile: "9876505500",
          otpVerified: true,
          status: "Verified",
          rejectionReason: "",
          driverProfile: null,
          ownerProfile: {
            govIdName: "demo-operator-id.png",
            proofType: "Property tax receipt",
            proofFileName: "demo-commercial-deed.pdf",
            nocNeeded: false,
            nocFileName: "",
            address: "100 Residency Road, Shanthala Nagar, Bengaluru 560001",
            pinX: 62,
            pinY: 36,
            spacePhotosName: "demo-garage-photo.jpg",
          },
        },
      ],
      spaces: [
        {
          id: "sp-101",
          ownerId: "owner-verified",
          title: "Maple Grove Covered Driveway",
          address: "18 Maple Grove, 100 Feet Road, Indiranagar, Bengaluru",
          area: "Indiranagar",
          landmark: "Indiranagar Metro Station",
          pinCode: "560038",
          lat: 12.9784,
          lng: 77.6408,
          hourlyPrice: 40,
          vehiclePrices: {
            "Bike/Scooter": 15,
            Car: 40,
            SUV: 55,
            Auto: 25,
            EV: 60,
          },
          evCharging: {
            available: true,
            type: "AC Type-2 (7.4 kW)",
            chargers: 3,
          },
          slots: flattenLayoutSlots(sp101Layout),
          layout: sp101Layout,
          vehicleTypes: ["Bike/Scooter", "Car", "SUV", "Auto", "EV"],
          openTime: "06:00",
          closeTime: "23:00",
          pinX: 48,
          pinY: 46,
          active: true,
          approvalStatus: "Verified",
          rejectionReason: "",
        },
        {
          id: "sp-102",
          ownerId: "owner-verified",
          title: "East Station Courtyard Bay",
          address: "9 CMH Road, Near Metro Gate 2, Indiranagar, Bengaluru",
          area: "Indiranagar",
          landmark: "CMH Road Metro",
          pinCode: "560038",
          lat: 12.9801,
          lng: 77.6442,
          hourlyPrice: 45,
          vehiclePrices: {
            Car: 45,
            SUV: 60,
            EV: 65,
          },
          evCharging: {
            available: true,
            type: "DC Fast (22 kW)",
            chargers: 1,
          },
          slots: flattenLayoutSlots(sp102Layout),
          layout: sp102Layout,
          vehicleTypes: ["Car", "SUV", "EV"],
          openTime: "07:00",
          closeTime: "22:00",
          pinX: 78,
          pinY: 52,
          active: true,
          approvalStatus: "Verified",
          rejectionReason: "",
        },
        {
          id: "sp-103",
          ownerId: "owner-verified",
          title: "MG Road Civic Plaza Lot",
          address: "204 Church Street, Off MG Road, Bengaluru",
          area: "MG Road",
          landmark: "MG Road Metro & Brigade Road",
          pinCode: "560001",
          lat: 12.9752,
          lng: 77.6045,
          hourlyPrice: 50,
          vehiclePrices: {
            "Bike/Scooter": 20,
            Car: 50,
            SUV: 70,
            Auto: 30,
            EV: 75,
          },
          evCharging: {
            available: true,
            type: "AC Type-2 (11 kW)",
            chargers: 3,
          },
          slots: flattenLayoutSlots(sp103Layout),
          layout: sp103Layout,
          vehicleTypes: ["Bike/Scooter", "Car", "SUV", "Auto", "EV"],
          openTime: "00:00",
          closeTime: "23:59",
          pinX: 72,
          pinY: 24,
          active: true,
          approvalStatus: "Verified",
          rejectionReason: "",
        },
        {
          id: "sp-104",
          ownerId: "owner-verified",
          title: "Midtown West Side Yard",
          address: "55 Elm Road, Shivajinagar, Bengaluru",
          area: "Shivajinagar",
          landmark: "Cubbon Park Gate",
          pinCode: "560001",
          lat: 12.9822,
          lng: 77.5994,
          hourlyPrice: 25,
          vehiclePrices: {
            "Bike/Scooter": 10,
            Car: 25,
            Auto: 20,
          },
          evCharging: {
            available: false,
            type: "No EV charger",
            chargers: 0,
          },
          slots: flattenLayoutSlots(sp104Layout),
          layout: sp104Layout,
          vehicleTypes: ["Bike/Scooter", "Car", "Auto"],
          openTime: "08:00",
          closeTime: "21:00",
          pinX: 24,
          pinY: 56,
          active: true,
          approvalStatus: "Pending",
          rejectionReason: "",
        },
        {
          id: "sp-105",
          ownerId: "owner-verified",
          title: "Koramangala 4th Block Stilt",
          address: "112 80 Feet Road, Koramangala 4th Block, Bengaluru",
          area: "Koramangala",
          landmark: "Sony World Signal",
          pinCode: "560034",
          lat: 12.9352,
          lng: 77.6245,
          hourlyPrice: 35,
          vehiclePrices: {
            "Bike/Scooter": 15,
            Car: 35,
            SUV: 50,
            Auto: 25,
            EV: 55,
          },
          evCharging: {
            available: true,
            type: "AC Type-2 (7.4 kW)",
            chargers: 2,
          },
          slots: flattenLayoutSlots(sp105Layout),
          layout: sp105Layout,
          vehicleTypes: ["Bike/Scooter", "Car", "SUV", "Auto", "EV"],
          openTime: "06:30",
          closeTime: "22:30",
          pinX: 34,
          pinY: 74,
          active: true,
          approvalStatus: "Verified",
          rejectionReason: "",
        },
        {
          id: "sp-106",
          ownerId: "owner-verified",
          title: "Forum Mall Side Courtyard",
          address: "19 Adugodi Main Road, Koramangala, Bengaluru",
          area: "Koramangala",
          landmark: "Nexus Koramangala",
          pinCode: "560095",
          lat: 12.9344,
          lng: 77.6114,
          hourlyPrice: 30,
          vehiclePrices: {
            "Bike/Scooter": 12,
            Car: 30,
            SUV: 45,
            Auto: 20,
          },
          evCharging: {
            available: false,
            type: "No EV charger",
            chargers: 0,
          },
          slots: flattenLayoutSlots(sp106Layout),
          layout: sp106Layout,
          vehicleTypes: ["Bike/Scooter", "Car", "SUV", "Auto"],
          openTime: "09:00",
          closeTime: "20:00",
          pinX: 20,
          pinY: 32,
          active: true,
          approvalStatus: "Verified",
          rejectionReason: "",
        },
        {
          id: "sp-107",
          ownerId: "owner-verified",
          title: "Bandra Pali Hill Deck",
          address: "42 Pali Mala Road, Bandra West, Mumbai",
          area: "Bandra West",
          landmark: "Pali Naka",
          pinCode: "400050",
          lat: 19.0607,
          lng: 72.8295,
          hourlyPrice: 60,
          vehiclePrices: {
            "Bike/Scooter": 25,
            Car: 60,
            SUV: 80,
            Auto: 35,
            EV: 85,
          },
          evCharging: {
            available: true,
            type: "DC Fast (30 kW)",
            chargers: 2,
          },
          slots: flattenLayoutSlots(sp107Layout),
          layout: sp107Layout,
          vehicleTypes: ["Bike/Scooter", "Car", "SUV", "Auto", "EV"],
          openTime: "07:00",
          closeTime: "23:30",
          pinX: 60,
          pinY: 66,
          active: true,
          approvalStatus: "Verified",
          rejectionReason: "",
        },
        {
          id: "sp-108",
          ownerId: "owner-verified",
          title: "Connaught Inner Circle Driveway",
          address: "14 Block B, Connaught Place, New Delhi",
          area: "Connaught Place",
          landmark: "Rajiv Chowk Metro",
          pinCode: "110001",
          lat: 28.6328,
          lng: 77.2197,
          hourlyPrice: 55,
          vehiclePrices: {
            "Bike/Scooter": 20,
            Car: 55,
            SUV: 75,
          },
          evCharging: {
            available: false,
            type: "No EV charger",
            chargers: 0,
          },
          slots: flattenLayoutSlots(sp108Layout),
          layout: sp108Layout,
          vehicleTypes: ["Bike/Scooter", "Car", "SUV"],
          openTime: "08:00",
          closeTime: "18:00",
          pinX: 84,
          pinY: 78,
          active: false, // Closed by owner for demo visibility
          approvalStatus: "Verified",
          rejectionReason: "",
        },
      ],
      bookings: [
        {
          id: "BK-9041",
          spaceId: "sp-101",
          slotCode: "A2",
          floorName: "Ground Floor",
          driverId: "driver-verified",
          driverName: "Aarav Mehta",
          vehicleNumber: "KA-03-MN-4410",
          vehicleType: "Car",
          date: today,
          startTime: "10:00",
          endTime: "12:00",
          hours: 2,
          hourlyRate: 40,
          grossAmount: 80,
          platformFee: 12,
          ownerNet: 68,
          status: "Confirmed",
          paymentMode: "Simulated",
          createdAt: `${today}T08:15:00`,
        },
        {
          id: "BK-9038",
          spaceId: "sp-103",
          slotCode: "A1",
          floorName: "Level 1",
          driverId: "driver-verified",
          driverName: "Aarav Mehta",
          vehicleNumber: "KA-03-MN-4410",
          vehicleType: "Car",
          date: today,
          startTime: "14:00",
          endTime: "16:00",
          hours: 2,
          hourlyRate: 50,
          grossAmount: 100,
          platformFee: 15,
          ownerNet: 85,
          status: "Pending Approval",
          paymentMode: "Simulated",
          createdAt: `${today}T08:30:00`,
        },
      ],
    };
  }

  global.ParkEasySeed = {
    VEHICLE_TYPES,
    normalizeVehicleType,
    todayIso,
    buildSlotLayout,
    flattenLayoutSlots,
    createInitialState,
  };
})(window);
