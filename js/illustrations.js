/* ==========================================================================
   ParkEasy — Original Isometric Line Illustrations, Hand-Drawn Marks & QR SVG
   ========================================================================== */

(function (global) {
  "use strict";

  const Illustrations = {
    logoSvg() {
      return `
        <svg class="brand-mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path d="M20 4L35 12.5V27.5L20 36L5 27.5V12.5L20 4Z" fill="#86EF8A" stroke="#111315" stroke-width="2" stroke-linejoin="round"/>
          <path d="M15 27V13H21.5C24.2 13 26 14.7 26 17.2C26 19.7 24.2 21.4 21.5 21.4H15" stroke="#111315" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="28.5" cy="27.5" r="2.2" fill="#111315"/>
        </svg>
      `;
    },

    handUnderlineSvg() {
      return `
        <svg class="hand-mark hand-mark--underline" viewBox="0 0 180 28" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <path d="M4 19C46 11 114 8 176 15" stroke="#86EF8A" stroke-width="8" stroke-linecap="round"/>
          <path d="M8 21C58 14 124 12 172 17" stroke="#111315" stroke-width="1.8" stroke-linecap="round"/>
        </svg>
      `;
    },

    handCircleSvg() {
      return `
        <svg class="hand-mark hand-mark--circle" viewBox="0 0 200 84" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <path d="M18 48C14 23 56 9 108 11C159 13 191 29 187 50C183 71 136 78 82 75C34 72 9 54 22 33" stroke="#86EF8A" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M21 46C18 24 58 11 108 13C156 15 186 30 183 49C179 68 134 75 83 72C37 69 14 53 26 34" stroke="#111315" stroke-width="1.6" stroke-linecap="round"/>
        </svg>
      `;
    },

    loginGateDriverSvg() {
      return `
        <svg class="gate-svg" viewBox="0 0 460 280" fill="none" role="img" aria-label="Small car waiting at an automated parking entry barrier">
          <!-- Ground & road lane -->
          <rect x="18" y="212" width="424" height="44" rx="14" fill="#F9FAFB" stroke="#111315" stroke-width="2"/>
          <path d="M40 234H420" stroke="#D1D5DB" stroke-width="2" stroke-dasharray="10 10" stroke-linecap="round"/>

          <!-- Destination bay outline inside gate -->
          <rect x="320" y="160" width="96" height="52" rx="10" fill="#ECFDf0" stroke="#111315" stroke-width="1.6" stroke-dasharray="5 4"/>
          <text x="368" y="191" text-anchor="middle" font-size="14" font-weight="800" fill="#14532D">P · A1</text>

          <!-- Ticket kiosk & barrier post -->
          <rect x="228" y="152" width="32" height="60" rx="6" fill="#FFFFFF" stroke="#111315" stroke-width="2"/>
          <rect x="234" y="160" width="20" height="14" rx="3" fill="#86EF8A" stroke="#111315" stroke-width="1.4"/>
          <circle cx="244" cy="190" r="6" fill="#FFFFFF" stroke="#111315" stroke-width="1.8"/>

          <!-- Moving car + headlights -->
          <g class="gate-car">
            <!-- Headlight beams (blink on input) -->
            <path class="car-headlights" d="M188 184L224 174V202L188 192Z" fill="#86EF8A" fill-opacity="0.72"/>
            <!-- Car body -->
            <rect x="64" y="170" width="124" height="36" rx="11" fill="#FFFFFF" stroke="#111315" stroke-width="2.2"/>
            <path d="M88 170L104 146H152L168 170H88Z" fill="#86EF8A" stroke="#111315" stroke-width="2.2" stroke-linejoin="round"/>
            <path d="M126 148V170" stroke="#111315" stroke-width="1.8"/>
            <rect x="179" y="181" width="9" height="8" rx="3" fill="#86EF8A" stroke="#111315" stroke-width="1.4"/>
            <!-- Wheels -->
            <circle cx="96" cy="208" r="11" fill="#111315"/>
            <circle cx="96" cy="208" r="4" fill="#FFFFFF"/>
            <circle cx="158" cy="208" r="11" fill="#111315"/>
            <circle cx="158" cy="208" r="4" fill="#FFFFFF"/>
          </g>

          <!-- Animated entry barrier arm -->
          <g class="gate-barrier-arm" style="transform-origin: 244px 190px;">
            <rect x="244" y="185" width="124" height="10" rx="5" fill="#FFFFFF" stroke="#111315" stroke-width="2"/>
            <path d="M262 186L272 194M286 186L296 194M310 186L320 194M334 186L344 194" stroke="#86EF8A" stroke-width="5" stroke-linecap="round"/>
            <circle cx="244" cy="190" r="4" fill="#111315"/>
          </g>

          <!-- Status badge in corner -->
          <rect x="28" y="24" width="136" height="30" rx="15" fill="#FFFFFF" stroke="#111315" stroke-width="1.6"/>
          <circle cx="46" cy="39" r="5" fill="#86EF8A" stroke="#111315" stroke-width="1.2"/>
          <text x="58" y="43" font-size="11" font-weight="800" fill="#111315">ENTRY GATE 01</text>
        </svg>
      `;
    },

    loginGateOwnerSvg() {
      return `
        <svg class="gate-svg" viewBox="0 0 460 280" fill="none" role="img" aria-label="Empty private parking bay with For rent sign and dropping coin">
          <!-- Ground & driveway -->
          <rect x="18" y="212" width="424" height="44" rx="14" fill="#F9FAFB" stroke="#111315" stroke-width="2"/>
          <path d="M40 234H420" stroke="#D1D5DB" stroke-width="2" stroke-dasharray="10 10" stroke-linecap="round"/>

          <!-- Empty private bay -->
          <rect x="276" y="152" width="144" height="60" rx="12" fill="#ECFDf0" stroke="#111315" stroke-width="2" stroke-dasharray="6 4"/>
          <text x="348" y="188" text-anchor="middle" font-size="18" font-weight="900" fill="#14532D">P · BAY</text>

          <!-- For rent sign -->
          <g class="owner-rent-sign" style="transform-origin: 368px 152px;">
            <path d="M368 152V96" stroke="#111315" stroke-width="2.5" stroke-linecap="round"/>
            <rect x="318" y="54" width="100" height="42" rx="10" fill="#FFFFFF" stroke="#111315" stroke-width="2"/>
            <rect x="325" y="61" width="86" height="28" rx="6" fill="#86EF8A"/>
            <text x="368" y="79" text-anchor="middle" font-size="12" font-weight="900" fill="#111315">FOR RENT</text>
          </g>

          <!-- Dropping coin -->
          <g class="owner-coin">
            <circle cx="294" cy="96" r="22" fill="#86EF8A" stroke="#111315" stroke-width="2.2"/>
            <circle cx="294" cy="96" r="15" fill="#FFFFFF" stroke="#111315" stroke-width="1.4"/>
            <text x="294" y="102" text-anchor="middle" font-size="16" font-weight="900" fill="#111315">₹</text>
          </g>

          <!-- Driveway barrier & waiting car -->
          <rect x="228" y="156" width="26" height="56" rx="6" fill="#FFFFFF" stroke="#111315" stroke-width="2"/>
          <circle cx="241" cy="190" r="5" fill="#86EF8A" stroke="#111315" stroke-width="1.6"/>
          <g class="gate-car">
            <path class="car-headlights" d="M182 184L218 174V202L182 192Z" fill="#86EF8A" fill-opacity="0.72"/>
            <rect x="70" y="172" width="112" height="34" rx="10" fill="#FFFFFF" stroke="#111315" stroke-width="2.2"/>
            <path d="M92 172L106 150H148L162 172H92Z" fill="#86EF8A" stroke="#111315" stroke-width="2.2" stroke-linejoin="round"/>
            <circle cx="98" cy="208" r="10" fill="#111315"/>
            <circle cx="154" cy="208" r="10" fill="#111315"/>
          </g>
          <g class="gate-barrier-arm" style="transform-origin: 241px 190px;">
            <rect x="241" y="185" width="112" height="9" rx="4.5" fill="#FFFFFF" stroke="#111315" stroke-width="2"/>
            <path d="M258 186L266 193M280 186L288 193M302 186L310 193" stroke="#86EF8A" stroke-width="4.5" stroke-linecap="round"/>
          </g>

          <rect x="28" y="24" width="146" height="30" rx="15" fill="#FFFFFF" stroke="#111315" stroke-width="1.6"/>
          <circle cx="46" cy="39" r="5" fill="#86EF8A" stroke="#111315" stroke-width="1.2"/>
          <text x="58" y="43" font-size="11" font-weight="800" fill="#111315">OWNER DRIVEWAY</text>
        </svg>
      `;
    },

    loginGateBigParkingSvg() {
      return `
        <svg class="gate-svg" viewBox="0 0 460 280" fill="none" role="img" aria-label="Isometric multi-storey garage with glowing green, red and amber slot lights">
          <!-- Ground slab -->
          <rect x="18" y="212" width="424" height="44" rx="14" fill="#F9FAFB" stroke="#111315" stroke-width="2"/>

          <!-- Isometric multi-storey garage structure -->
          <g transform="translate(232, 22)">
            <!-- Front facade (3 floors) -->
            <path d="M0 32L124 0V162L0 190V32Z" fill="#FFFFFF" stroke="#111315" stroke-width="2.2" stroke-linejoin="round"/>
            <!-- Side facade -->
            <path d="M124 0L198 30V190L124 162V0Z" fill="#F3F4F6" stroke="#111315" stroke-width="2.2" stroke-linejoin="round"/>
            <!-- Roof deck -->
            <path d="M0 32L74 62L198 30L124 0L0 32Z" fill="#ECFDf0" stroke="#111315" stroke-width="2.2" stroke-linejoin="round"/>

            <!-- Floor divider lines -->
            <path d="M0 84L124 54L198 84" stroke="#111315" stroke-width="1.8"/>
            <path d="M0 136L124 108L198 136" stroke="#111315" stroke-width="1.8"/>

            <!-- Glowing slot lights: Level 3 (Green, Green, Amber) -->
            <g class="garage-light-pulse">
              <circle cx="28" cy="54" r="7" fill="#86EF8A" stroke="#111315" stroke-width="1.4"/>
              <circle cx="62" cy="45" r="7" fill="#86EF8A" stroke="#111315" stroke-width="1.4"/>
              <circle cx="96" cy="36" r="7" fill="#F59E0B" stroke="#111315" stroke-width="1.4"/>
              <!-- Level 2 (Red, Amber, Green) -->
              <circle cx="28" cy="106" r="7" fill="#EF4444" stroke="#111315" stroke-width="1.4"/>
              <circle cx="62" cy="97" r="7" fill="#F59E0B" stroke="#111315" stroke-width="1.4"/>
              <circle cx="96" cy="88" r="7" fill="#86EF8A" stroke="#111315" stroke-width="1.4"/>
              <!-- Level 1 (Green, Red, Green) -->
              <circle cx="28" cy="158" r="7" fill="#86EF8A" stroke="#111315" stroke-width="1.4"/>
              <circle cx="62" cy="150" r="7" fill="#EF4444" stroke="#111315" stroke-width="1.4"/>
              <circle cx="96" cy="142" r="7" fill="#86EF8A" stroke="#111315" stroke-width="1.4"/>
            </g>

            <!-- Roof P badge -->
            <rect x="74" y="16" width="38" height="22" rx="6" fill="#86EF8A" stroke="#111315" stroke-width="1.5"/>
            <text x="93" y="31" text-anchor="middle" font-size="12" font-weight="900" fill="#111315">P3</text>
          </g>

          <!-- Garage entrance barrier & waiting car -->
          <rect x="206" y="156" width="24" height="56" rx="6" fill="#FFFFFF" stroke="#111315" stroke-width="2"/>
          <circle cx="218" cy="190" r="5" fill="#86EF8A" stroke="#111315" stroke-width="1.5"/>

          <g class="gate-car">
            <path class="car-headlights" d="M164 184L198 174V202L164 192Z" fill="#86EF8A" fill-opacity="0.72"/>
            <rect x="52" y="172" width="112" height="34" rx="10" fill="#FFFFFF" stroke="#111315" stroke-width="2.2"/>
            <path d="M74 172L88 150H130L144 172H74Z" fill="#86EF8A" stroke="#111315" stroke-width="2.2" stroke-linejoin="round"/>
            <circle cx="80" cy="208" r="10" fill="#111315"/>
            <circle cx="136" cy="208" r="10" fill="#111315"/>
          </g>

          <g class="gate-barrier-arm" style="transform-origin: 218px 190px;">
            <rect x="218" y="185" width="94" height="9" rx="4.5" fill="#FFFFFF" stroke="#111315" stroke-width="2"/>
            <path d="M232 186L240 193M252 186L260 193M272 186L280 193" stroke="#86EF8A" stroke-width="4.5" stroke-linecap="round"/>
          </g>

          <rect x="28" y="24" width="160" height="30" rx="15" fill="#FFFFFF" stroke="#111315" stroke-width="1.6"/>
          <circle cx="46" cy="39" r="5" fill="#86EF8A" stroke="#111315" stroke-width="1.2"/>
          <text x="58" y="43" font-size="11" font-weight="800" fill="#111315">LIVE HUB · 3 FLOORS</text>
        </svg>
      `;
    },

    loginSceneSvg(role) {
      if (role === "owner") return Illustrations.loginGateOwnerSvg();
      if (role === "big-parking") return Illustrations.loginGateBigParkingSvg();
      return Illustrations.loginGateDriverSvg();
    },

    loginIsometric() {
      return `
        <svg viewBox="0 0 460 320" fill="none" role="img" aria-label="Isometric illustration of a parking bay, smartphone, and QR pass">
          <!-- Isometric base slab -->
          <path d="M40 205L220 110L410 205L230 300L40 205Z" fill="#F9FAFB" stroke="#111315" stroke-width="2" stroke-linejoin="round"/>
          <path d="M40 205V220L230 315L410 220V205" stroke="#111315" stroke-width="2" stroke-linejoin="round"/>
          <!-- Highlighted green parking bay -->
          <path d="M115 202L218 148L298 189L195 243L115 202Z" fill="#86EF8A" fill-opacity="0.45" stroke="#111315" stroke-width="1.8" stroke-dasharray="5 4"/>
          <!-- Isometric compact car line drawing -->
          <path d="M158 195L204 171L248 193L202 217L158 195Z" fill="#FFFFFF" stroke="#111315" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M175 186L202 172L229 185L202 199L175 186Z" fill="#86EF8A" stroke="#111315" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M158 195V207L202 229L248 205V193" fill="#FFFFFF" stroke="#111315" stroke-width="1.8" stroke-linejoin="round"/>
          <circle cx="176" cy="216" r="6" fill="#111315"/>
          <circle cx="222" cy="218" r="6" fill="#111315"/>
          <!-- Floating isometric phone -->
          <g transform="translate(260, 42)">
            <path d="M16 32L96 4L148 34L68 62L16 32Z" fill="#FFFFFF" stroke="#111315" stroke-width="2" stroke-linejoin="round"/>
            <path d="M16 32V150L68 180L148 152V34" fill="#FFFFFF" stroke="#111315" stroke-width="2" stroke-linejoin="round"/>
            <path d="M68 62V180" stroke="#111315" stroke-width="1.8"/>
            <!-- Phone screen with QR ticket -->
            <path d="M80 68L136 48V138L80 158V68Z" fill="#F9FAFB" stroke="#111315" stroke-width="1.5"/>
            <path d="M92 80L124 69V101L92 112V80Z" fill="#86EF8A" stroke="#111315" stroke-width="1.4"/>
            <path d="M98 88L118 81M98 96L118 89M92 124L124 113M92 134L112 127" stroke="#111315" stroke-width="1.6" stroke-linecap="round"/>
          </g>
          <!-- Map pin -->
          <path d="M132 108C132 94 143 84 156 84C169 84 180 94 180 108C180 124 156 148 156 148C156 148 132 124 132 108Z" fill="#86EF8A" stroke="#111315" stroke-width="2"/>
          <circle cx="156" cy="107" r="7" fill="#FFFFFF" stroke="#111315" stroke-width="1.8"/>
        </svg>
      `;
    },

    heroIsometric() {
      return `
        <svg viewBox="0 0 480 360" fill="none" role="img" aria-label="Isometric neighborhood parking slots, phone ticket, and gate barrier">
          <!-- Isometric ground platform -->
          <path d="M34 225L240 112L446 225L240 338L34 225Z" fill="#F9FAFB" stroke="#111315" stroke-width="2" stroke-linejoin="round"/>
          <path d="M34 225V240L240 353L446 240V225" stroke="#111315" stroke-width="2" stroke-linejoin="round"/>
          <!-- Road lane -->
          <path d="M90 256L296 143L342 168L136 281L90 256Z" fill="#FFFFFF" stroke="#111315" stroke-width="1.5"/>
          <path d="M116 268L318 157" stroke="#111315" stroke-width="1.4" stroke-dasharray="7 6"/>
          <!-- Three parking bays -->
          <path d="M150 185L206 154L254 180L198 211L150 185Z" fill="#FFFFFF" stroke="#111315" stroke-width="1.6"/>
          <path d="M210 152L266 121L314 147L258 178L210 152Z" fill="#86EF8A" fill-opacity="0.55" stroke="#111315" stroke-width="1.8"/>
          <path d="M270 119L326 88L374 114L318 145L270 119Z" fill="#FFFFFF" stroke="#111315" stroke-width="1.6"/>
          <!-- P badges on bays -->
          <circle cx="202" cy="182" r="9" fill="#FFFFFF" stroke="#111315" stroke-width="1.5"/>
          <text x="198.5" y="186" font-size="11" font-weight="800" fill="#111315">P</text>
          <circle cx="262" cy="149" r="9" fill="#111315"/>
          <text x="258.5" y="153" font-size="11" font-weight="800" fill="#86EF8A">P</text>
          <!-- Boom gate barrier -->
          <rect x="116" y="182" width="12" height="36" rx="3" fill="#FFFFFF" stroke="#111315" stroke-width="1.8"/>
          <path d="M126 190L188 158" stroke="#111315" stroke-width="4" stroke-linecap="round"/>
          <path d="M138 184L152 177M164 171L178 164" stroke="#86EF8A" stroke-width="4" stroke-linecap="round"/>
          <!-- Floating QR Ticket Card -->
          <g transform="translate(302, 168)">
            <rect x="0" y="0" width="114" height="126" rx="14" fill="#FFFFFF" stroke="#111315" stroke-width="2"/>
            <rect x="14" y="14" width="86" height="22" rx="6" fill="#86EF8A" stroke="#111315" stroke-width="1.4"/>
            <text x="24" y="29" font-size="11" font-weight="800" fill="#111315">QR PASS · B2</text>
            <rect x="28" y="48" width="58" height="58" rx="6" fill="#F9FAFB" stroke="#111315" stroke-width="1.5"/>
            <rect x="35" y="55" width="14" height="14" stroke="#111315" stroke-width="2" fill="#86EF8A"/>
            <rect x="65" y="55" width="14" height="14" stroke="#111315" stroke-width="2" fill="#FFFFFF"/>
            <rect x="35" y="85" width="14" height="14" stroke="#111315" stroke-width="2" fill="#FFFFFF"/>
            <path d="M56 76H78M56 86H74M56 96H78" stroke="#111315" stroke-width="2" stroke-linecap="round"/>
          </g>
          <!-- Isometric Map Pin -->
          <path d="M242 74C242 56 256 44 272 44C288 44 302 56 302 74C302 95 272 126 272 126C272 126 242 95 242 74Z" fill="#86EF8A" stroke="#111315" stroke-width="2"/>
          <circle cx="272" cy="73" r="9" fill="#FFFFFF" stroke="#111315" stroke-width="1.8"/>
        </svg>
      `;
    },

    bentoSearch() {
      return `
        <svg viewBox="0 0 360 150" fill="none" aria-hidden="true">
          <path d="M35 92L165 28L315 92L185 144L35 92Z" fill="#F9FAFB" stroke="#111315" stroke-width="1.8"/>
          <path d="M95 92L172 54M150 114L232 74M110 66L220 112" stroke="#D1D5DB" stroke-width="1.4"/>
          <circle cx="152" cy="78" r="18" fill="#86EF8A" fill-opacity="0.55" stroke="#111315" stroke-width="2"/>
          <path d="M165 91L186 112" stroke="#111315" stroke-width="3" stroke-linecap="round"/>
          <rect x="206" y="42" width="72" height="28" rx="14" fill="#FFFFFF" stroke="#111315" stroke-width="1.8"/>
          <text x="220" y="60" font-size="12" font-weight="800" fill="#111315">₹30 / hr</text>
        </svg>
      `;
    },

    bentoBooking() {
      return `
        <svg viewBox="0 0 280 150" fill="none" aria-hidden="true">
          <rect x="26" y="22" width="228" height="106" rx="14" fill="#FFFFFF" stroke="#111315" stroke-width="1.8"/>
          <rect x="42" y="42" width="84" height="28" rx="8" fill="#F3F4F6" stroke="#D1D5DB" stroke-width="1.4"/>
          <text x="53" y="60" font-size="11" font-weight="700" fill="#6B7280">09:00–11:00</text>
          <rect x="138" y="42" width="100" height="28" rx="8" fill="#86EF8A" stroke="#111315" stroke-width="1.6"/>
          <text x="148" y="60" font-size="11" font-weight="800" fill="#111315">11:00–13:00 ✓</text>
          <path d="M42 94H238" stroke="#E5E7EB" stroke-width="2" stroke-linecap="round"/>
          <rect x="42" y="86" width="110" height="16" rx="8" fill="#111315"/>
          <text x="52" y="98" font-size="10" font-weight="700" fill="#86EF8A">NO OVERLAP</text>
        </svg>
      `;
    },

    bentoQr() {
      return `
        <svg viewBox="0 0 280 150" fill="none" aria-hidden="true">
          <rect x="86" y="14" width="108" height="122" rx="16" fill="#FFFFFF" stroke="#111315" stroke-width="2"/>
          <rect x="106" y="34" width="68" height="68" rx="8" fill="#F9FAFB" stroke="#111315" stroke-width="1.6"/>
          <rect x="114" y="42" width="18" height="18" fill="#86EF8A" stroke="#111315" stroke-width="1.8"/>
          <rect x="148" y="42" width="18" height="18" fill="#FFFFFF" stroke="#111315" stroke-width="1.8"/>
          <rect x="114" y="76" width="18" height="18" fill="#FFFFFF" stroke="#111315" stroke-width="1.8"/>
          <path d="M140 68H166M140 80H160M140 92H166" stroke="#111315" stroke-width="2.2" stroke-linecap="round"/>
          <rect x="104" y="110" width="72" height="16" rx="8" fill="#86EF8A"/>
          <text x="116" y="122" font-size="10" font-weight="800" fill="#111315">CHECK IN</text>
        </svg>
      `;
    },

    bentoEarnings() {
      return `
        <svg viewBox="0 0 360 150" fill="none" aria-hidden="true">
          <rect x="28" y="20" width="304" height="110" rx="16" fill="#FFFFFF" stroke="#111315" stroke-width="1.8"/>
          <rect x="54" y="84" width="34" height="30" rx="6" fill="#F3F4F6" stroke="#111315" stroke-width="1.5"/>
          <rect x="102" y="66" width="34" height="48" rx="6" fill="#F3F4F6" stroke="#111315" stroke-width="1.5"/>
          <rect x="150" y="48" width="34" height="66" rx="6" fill="#86EF8A" stroke="#111315" stroke-width="1.6"/>
          <rect x="198" y="38" width="34" height="76" rx="6" fill="#86EF8A" stroke="#111315" stroke-width="1.6"/>
          <rect x="250" y="42" width="64" height="28" rx="14" fill="#111315"/>
          <text x="261" y="60" font-size="10" font-weight="700" fill="#86EF8A">SIMULATED</text>
          <path d="M252 88H310M252 102H294" stroke="#D1D5DB" stroke-width="3" stroke-linecap="round"/>
        </svg>
      `;
    },

    neighborhoodMapSvg() {
      return `
        <svg class="iso-map-svg" viewBox="0 0 500 300" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <rect width="500" height="300" fill="#FAFAFB"/>
          <!-- City blocks -->
          <rect x="26" y="22" width="110" height="70" rx="10" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="1.5"/>
          <rect x="164" y="22" width="130" height="70" rx="10" fill="#ECFDf0" stroke="#D1FAE5" stroke-width="1.5"/>
          <rect x="324" y="22" width="146" height="70" rx="10" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="1.5"/>
          <rect x="26" y="120" width="140" height="72" rx="10" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="1.5"/>
          <rect x="196" y="120" width="124" height="72" rx="10" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="1.5"/>
          <rect x="348" y="120" width="122" height="72" rx="10" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="1.5"/>
          <rect x="26" y="218" width="180" height="58" rx="10" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="1.5"/>
          <rect x="236" y="218" width="234" height="58" rx="10" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="1.5"/>
          <!-- Roads -->
          <path d="M0 106H500M0 205H500M150 0V300M334 0V300" stroke="#E5E7EB" stroke-width="10"/>
          <path d="M0 106H500M0 205H500M150 0V300M334 0V300" stroke="#FFFFFF" stroke-width="6"/>
          <path d="M12 106H488" stroke="#D1D5DB" stroke-width="1.2" stroke-dasharray="6 6"/>
          <path d="M150 12V288" stroke="#D1D5DB" stroke-width="1.2" stroke-dasharray="6 6"/>
          <!-- Neighborhood labels -->
          <text x="180" y="60" font-size="11" font-weight="700" fill="#14532D">Central Park</text>
          <text x="42" y="60" font-size="10" font-weight="600" fill="#9CA3AF">North District</text>
          <text x="344" y="60" font-size="10" font-weight="600" fill="#9CA3AF">Tech Hub</text>
          <text x="42" y="160" font-size="10" font-weight="600" fill="#9CA3AF">Midtown West</text>
          <text x="212" y="160" font-size="10" font-weight="600" fill="#9CA3AF">Civic Plaza</text>
          <text x="364" y="160" font-size="10" font-weight="600" fill="#9CA3AF">East Station</text>
        </svg>
      `;
    },

    renderQrSvg(seed) {
      const size = 21;
      const cell = 8;
      const pad = 12;
      const total = size * cell + pad * 2;
      let hash = 2166136261;
      for (let i = 0; i < seed.length; i += 1) {
        hash ^= seed.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }

      const isFinder = (r, c) =>
        (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

      const finderRects = (ox, oy) => `
        <rect x="${pad + ox * cell}" y="${pad + oy * cell}" width="${7 * cell}" height="${7 * cell}" rx="4" fill="#111315"/>
        <rect x="${pad + (ox + 1) * cell}" y="${pad + (oy + 1) * cell}" width="${5 * cell}" height="${5 * cell}" rx="2" fill="#FFFFFF"/>
        <rect x="${pad + (ox + 2) * cell}" y="${pad + (oy + 2) * cell}" width="${3 * cell}" height="${3 * cell}" rx="1.5" fill="#86EF8A" stroke="#111315" stroke-width="1"/>
      `;

      let modules = "";
      for (let r = 0; r < size; r += 1) {
        for (let c = 0; c < size; c += 1) {
          if (isFinder(r, c)) continue;
          const v = Math.imul(hash ^ (r * 37 + c * 17), 2654435761) >>> 0;
          if ((v & 1) === 1 || (r === 6 && c % 2 === 0) || (c === 6 && r % 2 === 0)) {
            modules += `<rect x="${pad + c * cell}" y="${pad + r * cell}" width="${cell - 0.5}" height="${cell - 0.5}" rx="1.5" fill="#111315"/>`;
          }
        }
      }

      return `
        <svg width="190" height="190" viewBox="0 0 ${total} ${total}" fill="none" role="img" aria-label="QR ticket code for ${seed}">
          <rect width="${total}" height="${total}" rx="12" fill="#FFFFFF" stroke="#111315" stroke-width="2"/>
          ${finderRects(0, 0)}
          ${finderRects(size - 7, 0)}
          ${finderRects(0, size - 7)}
          ${modules}
        </svg>
      `;
    },

    injectAll() {
      const logoSlots = [
        "nav-logo-slot",
        "login-logo-slot",
        "footer-logo-slot",
        "admin-nav-logo",
        "admin-login-logo",
        "admin-footer-logo",
      ];
      logoSlots.forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = Illustrations.logoSvg();
      });

      document.querySelectorAll(".hand-mark-slot").forEach((slot) => {
        const type = slot.getAttribute("data-mark");
        slot.innerHTML = type === "circle" ? Illustrations.handCircleSvg() : Illustrations.handUnderlineSvg();
      });

      const mapIds = {
        "login-illustration": Illustrations.loginIsometric,
        "hero-illustration": Illustrations.heroIsometric,
        "bento-art-search": Illustrations.bentoSearch,
        "bento-art-booking": Illustrations.bentoBooking,
        "bento-art-qr": Illustrations.bentoQr,
        "bento-art-earnings": Illustrations.bentoEarnings,
      };
      Object.entries(mapIds).forEach(([id, fn]) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = fn();
      });
    },
  };

  global.ParkEasyIllustrations = Illustrations;
})(window);
