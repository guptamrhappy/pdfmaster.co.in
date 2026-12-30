/**
 * PDFMaster Festival Theme Engine — Diwali, Christmas & New Year Navbar Runtime
 * In-nav theme engine supporting:
 *  - Diwali: Left & Right dancing Diyas, interactive Anar cracker fountain, golden sparkles, scalloped diya toran.
 *  - Christmas: Knitted Santa hat on logo, glowing pine tree, interactive gift box snowburst,
 *    60fps falling snowflakes, evergreen fairy-lights garland, and Merry Christmas pill.
 *  - New Year: Midnight-gold party hat on logo, animated firework burst emblem, interactive sparkler popper,
 *    60fps tumbling metallic confetti & starlight, golden starlight garland, and dynamic-year greeting pill.
 */

(function () {
  "use strict";

  const STORAGE_KEY = "pdfmaster_festival_theme";
  const WORKER_ENDPOINT =
    (typeof window !== "undefined" && window.PDFMASTER_THEME_ENDPOINT) ||
    "https://tracking.guptamrhappy.workers.dev/api/theme";

  // Rich Vector Artwork: Dancing Terracotta Diya & Sparkling Diwali Anar Cracker
  const FESTIVAL_ASSETS = {
    // ── Dancing Clay Diya Lamp (Used for Left and Right Navbar positions) ──
    diya: `
      <svg class="diwali-nav-diya" viewBox="0 0 36 34" width="34" height="32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Diwali Diya">
        <!-- Terracotta Clay Diya Base -->
        <path d="M4 21 C4 29 18 31 18 31 C18 31 32 29 32 21 C28 18 18 18 18 18 C18 18 8 18 4 21 Z" fill="#b7410e" stroke="#8d2600" stroke-width="1"/>
        <!-- Golden Brass Rim -->
        <path d="M6 21 C11 23.5 25 23.5 30 21" stroke="#ffd54f" stroke-width="1.3" stroke-linecap="round"/>
        <!-- Oil Reservoir -->
        <ellipse cx="18" cy="19.5" rx="10" ry="2.2" fill="#ffb300"/>
        <!-- Dancing Triple Flame -->
        <g class="diya-flame-anim">
          <!-- Outer Flame Halo -->
          <path d="M18 3 C21 9 24 13 22 17 C20.5 20 15.5 20 14 17 C12 13 15 9 18 3 Z" fill="#ff6d00"/>
          <!-- Middle Flame -->
          <path d="M18 6 C20 10 22 13 20.5 16 C19.5 18 16.5 18 15.5 16 C14 13 16 10 18 6 Z" fill="#ffb300"/>
          <!-- Inner Core White/Yellow Flame -->
          <path d="M18 9 C19 12 20 14 19 16 C18.5 17 17.5 17 17 16 C16 14 17 12 18 9 Z" fill="#fffde7"/>
        </g>
      </svg>
    `,

    // ── Animated Diwali Cracker (Anar Fountain Sparkler with Shooting Sparks) ──
    anarCracker: `
      <svg class="diwali-anar-cracker" viewBox="0 0 38 42" width="34" height="36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Diwali Anar Cracker">
        <!-- Radiating Fountain Sparks -->
        <g class="anar-sparks-anim">
          <!-- Spark Rays -->
          <path d="M19 14 L19 2 M18 10 L14 3 M20 10 L24 3 M18 12 L11 6 M20 12 L27 6 M17 13 L8 10 M21 13 L30 10" stroke="#ffd700" stroke-width="1.6" stroke-linecap="round"/>
          <!-- Twinkling Spark Dots -->
          <circle class="spark-dot spark-dot-1" cx="19" cy="3" r="1.8" fill="#fff59d"/>
          <circle class="spark-dot spark-dot-2" cx="13" cy="5" r="1.5" fill="#ff9100"/>
          <circle class="spark-dot spark-dot-3" cx="25" cy="5" r="1.5" fill="#ffeb3b"/>
          <circle class="spark-dot spark-dot-4" cx="8" cy="10" r="1.3" fill="#ff4081"/>
          <circle class="spark-dot spark-dot-5" cx="30" cy="10" r="1.3" fill="#00e5ff"/>
        </g>
        <!-- Nozzle Glow Core -->
        <ellipse cx="19" cy="16" rx="4.5" ry="2" fill="#ffea00"/>
        <circle cx="19" cy="15" r="2.2" fill="#ffffff"/>
        <!-- Conical Anar Body -->
        <path d="M15 16 L23 16 L29 36 C29 38 9 38 9 36 Z" fill="#c2185b" stroke="#880e4f" stroke-width="1"/>
        <!-- Gold Decorative Ribbons on Anar -->
        <path d="M14 22 L24 22" stroke="#ffd700" stroke-width="1.4"/>
        <path d="M12 29 L26 29" stroke="#ffb300" stroke-width="1.4"/>
        <circle cx="19" cy="25" r="1.8" fill="#ffd700"/>
        <!-- Base Stand -->
        <rect x="7" y="36" width="24" height="3.5" rx="1.5" fill="#5d4037"/>
      </svg>
    `,

    // ── Hanging Diwali Toran Garland Units (Scalloped Swags & Glowing Diyas/Lamps) ──
    toranUnit: function (index) {
      const isB = index % 2 === 1;
      const delay1 = ((index * 0.25) % 2).toFixed(2);
      const delay2 = ((index * 0.25 + 0.8) % 2.2).toFixed(2);

      if (!isB) {
        // Unit A: Amber Bulb at peak + Hanging Traditional Clay Diya at trough
        return `
          <svg class="diwali-toran-unit" viewBox="0 0 110 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <line x1="0" y1="1" x2="110" y2="1" class="toran-top-wire" />
            <path d="M 0,1 C 28,18 82,18 110,1" class="toran-swag-arc" />
            <path d="M 4,2.5 C 30,20 80,20 106,2.5" class="toran-bead-arc" />

            <!-- Peak Amber Bulb -->
            <g transform="translate(0, 0)">
              <circle cx="0" cy="1.5" r="3.2" class="toran-joint-bead" />
              <line x1="0" y1="1.5" x2="0" y2="12" class="toran-drop-cord" />
              <polygon points="-2.5,12 2.5,12 1.8,14.5 -1.8,14.5" class="toran-cap" />
              <g class="toran-bulb-amber" style="transform-origin: 0px 19px; animation-delay: ${delay1}s;">
                <circle cx="0" cy="19" r="8" class="toran-glow-halo" />
                <ellipse cx="0" cy="19" rx="4.2" ry="5.2" class="bulb-body" />
                <ellipse cx="-1.2" cy="17.5" rx="1.4" ry="2.2" class="bulb-core" />
              </g>
            </g>

            <!-- Trough Diya Lamp -->
            <g transform="translate(55, 0)">
              <line x1="0" y1="13.5" x2="0" y2="24" class="toran-drop-cord" />
              <circle cx="0" cy="14" r="1.8" class="toran-joint-bead" />
              <g class="toran-bulb-diya" style="transform-origin: 0px 30px; animation-delay: ${delay2}s;">
                <circle cx="0" cy="30" r="10" class="toran-glow-halo" />
                <path d="M -7,30 C -7,36 7,36 7,30 C 5,28 0,28 -7,30 Z" class="diya-base" />
                <path d="M -6.5,30 C -2,31.5 2,31.5 6.5,30" stroke="#ffd54f" stroke-width="0.8" fill="none" />
                <path d="M 0,21 C 2.5,25 3.5,28 2,30 C 0.5,31.5 -1.5,31 -2,29 C -2.5,27 -1,24 0,21 Z" class="diya-flame" />
                <path d="M 0,24 C 1.2,26 1.8,28 1,29 C 0.2,30 -0.8,29.8 -1,28.8 C -1.2,27.5 -0.5,25.5 0,24 Z" class="bulb-core" />
              </g>
            </g>
          </svg>`;
      } else {
        // Unit B: Ruby Bulb at peak + Hanging Golden Teardrop Lamp at trough
        return `
          <svg class="diwali-toran-unit" viewBox="0 0 110 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <line x1="0" y1="1" x2="110" y2="1" class="toran-top-wire" />
            <path d="M 0,1 C 28,18 82,18 110,1" class="toran-swag-arc" />
            <path d="M 4,2.5 C 30,20 80,20 106,2.5" class="toran-bead-arc" />

            <!-- Peak Ruby Bulb -->
            <g transform="translate(0, 0)">
              <circle cx="0" cy="1.5" r="3.2" class="toran-joint-bead" />
              <line x1="0" y1="1.5" x2="0" y2="10" class="toran-drop-cord" />
              <polygon points="-2.5,10 2.5,10 1.8,12.5 -1.8,12.5" class="toran-cap" />
              <g class="toran-bulb-ruby" style="transform-origin: 0px 17px; animation-delay: ${delay1}s;">
                <circle cx="0" cy="17" r="8" class="toran-glow-halo" />
                <ellipse cx="0" cy="17" rx="4.2" ry="5.2" class="bulb-body" />
                <ellipse cx="-1.2" cy="15.5" rx="1.4" ry="2.2" class="bulb-core" />
              </g>
            </g>

            <!-- Trough Golden Teardrop Lamp -->
            <g transform="translate(55, 0)">
              <line x1="0" y1="13.5" x2="0" y2="23" class="toran-drop-cord" />
              <circle cx="0" cy="14" r="1.8" class="toran-joint-bead" />
              <polygon points="-3,23 3,23 2,25.5 -2,25.5" class="toran-cap" />
              <g class="toran-bulb-gold" style="transform-origin: 0px 31px; animation-delay: ${delay2}s;">
                <circle cx="0" cy="31" r="10" class="toran-glow-halo" />
                <path d="M 0,25.5 C -4.5,29.5 -5,34 0,37.5 C 5,34 4.5,29.5 0,25.5 Z" class="bulb-body" />
                <ellipse cx="-1" cy="30" rx="1.6" ry="2.6" class="bulb-core" />
                <circle cx="0" cy="38" r="1" class="toran-cap" />
              </g>
            </g>
          </svg>`;
      }
    },

    // ── Christmas: Santa Hat for Logo ──
    santaHat: `
      <svg class="xmas-santa-hat-svg" viewBox="0 0 44 36" width="38" height="31" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- Soft drop shadow under hat -->
        <ellipse cx="18" cy="27" rx="14" ry="3.5" fill="rgba(0,0,0,0.22)"/>
        <!-- Red knitted hat body sloping right -->
        <path d="M5 24 C6 11 16 4 28 7 C33 8 36 12 37 17 C33 14 28 13 24 14 C26 17 27 20 27 24 Z" fill="#dc2626" stroke="#991b1b" stroke-width="1" stroke-linejoin="round"/>
        <!-- Subtle highlight fold -->
        <path d="M10 19 C12 11 18 8 25 9" stroke="#f87171" stroke-width="1.6" stroke-linecap="round" opacity="0.65"/>
        <!-- Tail tip curving down -->
        <path d="M27 7 C33 8 37 13 38 19 C35 19 32 17 31 15" fill="#b91c1c"/>
        <!-- Fluffy white fur brim -->
        <rect x="2.5" y="21.5" width="26.5" height="7" rx="3.5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="0.9"/>
        <circle cx="7" cy="25" r="2.2" fill="#ffffff" opacity="0.9"/>
        <circle cx="15" cy="24.5" r="2.4" fill="#ffffff" opacity="0.9"/>
        <circle cx="23" cy="25" r="2.2" fill="#ffffff" opacity="0.9"/>
        <!-- Bobbing white pom-pom -->
        <g class="xmas-pom-anim">
          <circle cx="38" cy="20" r="4.6" fill="#f8fafc" stroke="#cbd5e1" stroke-width="0.9"/>
          <circle cx="36.8" cy="18.6" r="1.6" fill="#ffffff"/>
        </g>
      </svg>
    `,

    // ── Christmas: Glowing Miniature Pine Tree (Left of Navbar) ──
    xmasTree: `
      <svg class="xmas-nav-tree" viewBox="0 0 36 38" width="32" height="34" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Christmas Tree">
        <!-- Trunk -->
        <rect x="15" y="30" width="6" height="5.5" rx="1" fill="#78350f" stroke="#451a03" stroke-width="0.8"/>
        <!-- Bottom Tier -->
        <path d="M18 14 L5 30.5 C5 31.2 5.6 31.5 6.3 31.5 L29.7 31.5 C30.4 31.5 31 31.2 31 30.5 Z" fill="#15803d" stroke="#14532d" stroke-width="0.9" stroke-linejoin="round"/>
        <!-- Middle Tier -->
        <path d="M18 9 L8 22.5 C8 23.1 8.5 23.5 9.1 23.5 L26.9 23.5 C27.5 23.5 28 23.1 28 22.5 Z" fill="#16a34a" stroke="#14532d" stroke-width="0.9" stroke-linejoin="round"/>
        <!-- Top Tier -->
        <path d="M18 4.5 L11.5 14.5 C11.5 15 11.9 15.5 12.5 15.5 L23.5 15.5 C24.1 15.5 24.5 15 24.5 14.5 Z" fill="#22c55e" stroke="#15803d" stroke-width="0.9" stroke-linejoin="round"/>
        <!-- Snow tips -->
        <path d="M11 22 Q14.5 20.5 18 22.2 Q21.5 20.5 25 22" stroke="#f0f9ff" stroke-width="1.3" stroke-linecap="round" opacity="0.75"/>
        <path d="M8.5 29.8 Q13 28 18 29.8 Q23 28 27.5 29.8" stroke="#f0f9ff" stroke-width="1.2" stroke-linecap="round" opacity="0.65"/>
        <!-- Twinkling Baubles -->
        <circle class="xmas-ornament xmas-orn-1" cx="14.5" cy="18.5" r="1.8" fill="#ef4444"/>
        <circle class="xmas-ornament xmas-orn-2" cx="21.5" cy="19.5" r="1.6" fill="#ffd166"/>
        <circle class="xmas-ornament xmas-orn-3" cx="12" cy="27" r="2" fill="#38bdf8"/>
        <circle class="xmas-ornament xmas-orn-4" cx="18.5" cy="25.5" r="1.8" fill="#ef4444"/>
        <circle class="xmas-ornament xmas-orn-5" cx="24" cy="27.5" r="1.9" fill="#ffd166"/>
        <!-- Star Topper -->
        <g class="xmas-star-anim">
          <path d="M18 0.5 L19.4 3.4 L22.6 3.8 L20.2 6 L20.8 9.1 L18 7.6 L15.2 9.1 L15.8 6 L13.4 3.8 L16.6 3.4 Z" fill="#ffd166" stroke="#f59e0b" stroke-width="0.6" stroke-linejoin="round"/>
        </g>
      </svg>
    `,

    // ── Christmas: Interactive Gift Box (Right of Navbar — Click to Burst!) ──
    xmasGift: `
      <svg class="xmas-nav-gift" viewBox="0 0 36 36" width="32" height="32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Interactive Christmas Gift">
        <!-- Bow Loops -->
        <g class="xmas-bow-anim">
          <path d="M18 11 C13 3 7 6 10 10.5 C12 12 16 11.5 18 11 Z" fill="#ffd166" stroke="#d97706" stroke-width="0.9"/>
          <path d="M18 11 C23 3 29 6 26 10.5 C24 12 20 11.5 18 11 Z" fill="#ffd166" stroke="#d97706" stroke-width="0.9"/>
          <circle cx="18" cy="11" r="2.2" fill="#f59e0b"/>
        </g>
        <!-- Gift Box Body -->
        <rect x="6" y="16" width="24" height="16.5" rx="2.5" fill="#dc2626" stroke="#991b1b" stroke-width="1"/>
        <!-- Gift Lid -->
        <rect x="4" y="11" width="28" height="6" rx="2" fill="#ef4444" stroke="#991b1b" stroke-width="1"/>
        <!-- Vertical Gold Ribbon -->
        <rect x="15.5" y="11" width="5" height="21.5" fill="#ffd166"/>
        <!-- Horizontal Gold Ribbon -->
        <rect x="6" y="22.5" width="24" height="4" fill="#ffd166" opacity="0.95"/>
        <!-- Sparkle glints -->
        <circle cx="9.5" cy="19.5" r="1.1" fill="#ffffff" opacity="0.8"/>
        <circle cx="26.5" cy="29" r="1" fill="#ffffff" opacity="0.65"/>
      </svg>
    `,

    // ── Christmas: Hanging Evergreen & Fairy Lights Garland Units ──
    xmasToranUnit: function (index) {
      const isB = index % 2 === 1;
      const delay1 = ((index * 0.28) % 2.2).toFixed(2);
      const delay2 = ((index * 0.31 + 0.7) % 2.4).toFixed(2);
      const delay3 = ((index * 0.22 + 1.2) % 2.0).toFixed(2);

      if (!isB) {
        // Unit A: Pine swag + Holly berry peak + Red bulb + Hanging Golden Bell at trough
        return `
          <svg class="xmas-toran-unit" viewBox="0 0 110 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <line x1="0" y1="1.5" x2="110" y2="1.5" class="xmas-top-wire" />
            <!-- Fluffy Pine Garland Swag -->
            <path d="M 0,2 C 26,20 84,20 110,2" class="xmas-pine-swag-back" />
            <path d="M 0,2 C 26,20 84,20 110,2" class="xmas-pine-swag" />
            <!-- Subtle twinkling wire -->
            <path d="M 3,4 C 28,22 82,22 107,4" class="xmas-tinsel-arc" />

            <!-- Peak Holly & Red Berry Cluster -->
            <g transform="translate(0, 2)">
              <ellipse cx="-5" cy="2" rx="5.5" ry="2.6" transform="rotate(-22 -5 2)" class="xmas-holly-leaf" />
              <ellipse cx="5" cy="2" rx="5.5" ry="2.6" transform="rotate(22 5 2)" class="xmas-holly-leaf" />
              <circle cx="-1.8" cy="2.8" r="2.2" class="xmas-holly-berry" />
              <circle cx="1.8" cy="2.8" r="2.2" class="xmas-holly-berry" />
              <circle cx="0" cy="0.6" r="2.2" class="xmas-holly-berry" />
            </g>

            <!-- Left Mini Bulb (Frost Blue) -->
            <g transform="translate(27, 13)" class="xmas-bulb xmas-bulb-ice" style="transform-origin: 0px 4px; animation-delay: ${delay1}s;">
              <circle cx="0" cy="5" r="6" class="xmas-bulb-halo" />
              <ellipse cx="0" cy="4.5" rx="2.8" ry="3.8" class="xmas-bulb-body" />
              <circle cx="-0.8" cy="3.2" r="1" class="xmas-bulb-core" />
            </g>

            <!-- Right Mini Bulb (Emerald Green) -->
            <g transform="translate(83, 13)" class="xmas-bulb xmas-bulb-green" style="transform-origin: 0px 4px; animation-delay: ${delay3}s;">
              <circle cx="0" cy="5" r="6" class="xmas-bulb-halo" />
              <ellipse cx="0" cy="4.5" rx="2.8" ry="3.8" class="xmas-bulb-body" />
              <circle cx="-0.8" cy="3.2" r="1" class="xmas-bulb-core" />
            </g>

            <!-- Trough Hanging Golden Bell -->
            <g transform="translate(55, 0)">
              <line x1="0" y1="15" x2="0" y2="23" class="xmas-drop-cord" />
              <g class="xmas-bell-sway" style="transform-origin: 0px 23px; animation-delay: ${delay2}s;">
                <circle cx="0" cy="30" r="9.5" class="xmas-bell-halo" />
                <path d="M -3,23 C -5.5,24 -6,28 -7.8,32.5 L 7.8,32.5 C 6,28 5.5,24 3,23 Z" class="xmas-bell-body" />
                <ellipse cx="0" cy="32.5" rx="7.8" ry="1.8" class="xmas-bell-rim" />
                <circle cx="0" cy="34.5" r="2" class="xmas-bell-clapper" />
                <path d="M -2.2,25 C -3,27 -3.2,29 -4,31" stroke="#fff9c4" stroke-width="0.9" stroke-linecap="round" opacity="0.8"/>
              </g>
            </g>
          </svg>`;
      } else {
        // Unit B: Pine swag + Red & Gold fairy bulbs + Hanging Crimson Ornament Bauble
        return `
          <svg class="xmas-toran-unit" viewBox="0 0 110 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <line x1="0" y1="1.5" x2="110" y2="1.5" class="xmas-top-wire" />
            <path d="M 0,2 C 26,20 84,20 110,2" class="xmas-pine-swag-back" />
            <path d="M 0,2 C 26,20 84,20 110,2" class="xmas-pine-swag" />
            <path d="M 3,4 C 28,22 82,22 107,4" class="xmas-tinsel-arc" />

            <!-- Peak Holly & Red Berry Cluster -->
            <g transform="translate(0, 2)">
              <ellipse cx="-5" cy="2" rx="5.5" ry="2.6" transform="rotate(-22 -5 2)" class="xmas-holly-leaf" />
              <ellipse cx="5" cy="2" rx="5.5" ry="2.6" transform="rotate(22 5 2)" class="xmas-holly-leaf" />
              <circle cx="-1.8" cy="2.8" r="2.2" class="xmas-holly-berry" />
              <circle cx="1.8" cy="2.8" r="2.2" class="xmas-holly-berry" />
              <circle cx="0" cy="0.6" r="2.2" class="xmas-holly-berry" />
            </g>

            <!-- Left Mini Bulb (Warm Gold) -->
            <g transform="translate(27, 13)" class="xmas-bulb xmas-bulb-gold" style="transform-origin: 0px 4px; animation-delay: ${delay2}s;">
              <circle cx="0" cy="5" r="6" class="xmas-bulb-halo" />
              <ellipse cx="0" cy="4.5" rx="2.8" ry="3.8" class="xmas-bulb-body" />
              <circle cx="-0.8" cy="3.2" r="1" class="xmas-bulb-core" />
            </g>

            <!-- Right Mini Bulb (Crimson Red) -->
            <g transform="translate(83, 13)" class="xmas-bulb xmas-bulb-red" style="transform-origin: 0px 4px; animation-delay: ${delay1}s;">
              <circle cx="0" cy="5" r="6" class="xmas-bulb-halo" />
              <ellipse cx="0" cy="4.5" rx="2.8" ry="3.8" class="xmas-bulb-body" />
              <circle cx="-0.8" cy="3.2" r="1" class="xmas-bulb-core" />
            </g>

            <!-- Trough Hanging Crimson Ornament Bauble -->
            <g transform="translate(55, 0)">
              <line x1="0" y1="15" x2="0" y2="23" class="xmas-drop-cord" />
              <g class="xmas-bell-sway" style="transform-origin: 0px 23px; animation-delay: ${delay3}s;">
                <rect x="-2.5" y="22.5" width="5" height="3" rx="0.8" class="xmas-bell-rim" />
                <circle cx="0" cy="31.5" r="9.5" class="xmas-bauble-halo" />
                <circle cx="0" cy="31.5" r="6.5" class="xmas-bauble-body" />
                <path d="M -5.8,31.5 Q 0,28.5 5.8,31.5" stroke="#ffd166" stroke-width="1" fill="none" opacity="0.9"/>
                <circle cx="-2.2" cy="29" r="1.6" class="xmas-bulb-core" opacity="0.8"/>
              </g>
            </g>
          </svg>`;
      }
    },

    // ── New Year: Midnight Navy & Gold Celebration Party Hat for Logo ──
    nyPartyHat: `
      <svg class="ny-party-hat-svg" viewBox="0 0 44 38" width="36" height="31" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- Soft drop shadow under hat -->
        <ellipse cx="20" cy="31" rx="13" ry="3.2" fill="rgba(0,0,0,0.22)"/>
        <!-- Gold scalloped collar brim -->
        <path d="M7 29.5 Q10.5 33 14 29.5 Q17.5 33 21 29.5 Q24.5 33 28 29.5 Q31 32 33 28.5 L31 26.5 L9 26.5 Z" fill="#f59e0b" stroke="#b45309" stroke-width="0.9" stroke-linejoin="round"/>
        <!-- Cone Hat Body (Deep Midnight Indigo) -->
        <path d="M8.5 27.5 L20.5 6.5 L32 27.5 Z" fill="#1e1b4b" stroke="#312e81" stroke-width="1" stroke-linejoin="round"/>
        <!-- Diagonal Champagne Gold Foil Stripes -->
        <path d="M12.5 21 L25.8 16.2" stroke="#fbbf24" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M15.8 15.2 L23.4 12.2" stroke="#fde68a" stroke-width="1.6" stroke-linecap="round" opacity="0.9"/>
        <path d="M10.5 25.8 L28.4 20.4" stroke="#f472b6" stroke-width="1.5" stroke-linecap="round" opacity="0.85"/>
        <!-- Tiny gold stars on cone -->
        <circle cx="15" cy="24.5" r="1.2" fill="#fef08a"/>
        <circle cx="24" cy="23.5" r="1.3" fill="#fef08a"/>
        <circle cx="20" cy="18.2" r="1.1" fill="#ffffff"/>
        <!-- Rim band -->
        <path d="M8 27 Q20 30 32.5 27" stroke="#fbbf24" stroke-width="2" stroke-linecap="round"/>
        <!-- Glowing Star Pom-Pom Topper -->
        <g class="ny-hat-star-anim">
          <path d="M20.5 0.5 L22.1 4 L25.8 4.4 L23 6.9 L23.8 10.6 L20.5 8.7 L17.2 10.6 L18 6.9 L15.2 4.4 L18.9 4 Z" fill="#fde047" stroke="#d97706" stroke-width="0.65" stroke-linejoin="round"/>
          <circle cx="20.5" cy="5.7" r="1.4" fill="#ffffff"/>
        </g>
      </svg>
    `,

    // ── New Year: Animated Golden Firework Starburst (Left of Navbar — Click to Burst!) ──
    nyFirework: `
      <svg class="ny-nav-firework" viewBox="0 0 38 38" width="33" height="33" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="New Year Fireworks">
        <!-- Outer radiating bursts -->
        <g class="ny-fw-outer">
          <line x1="19" y1="3" x2="19" y2="9" stroke="#fbbf24" stroke-width="1.9" stroke-linecap="round"/>
          <line x1="19" y1="29" x2="19" y2="35" stroke="#fbbf24" stroke-width="1.9" stroke-linecap="round"/>
          <line x1="3" y1="19" x2="9" y2="19" stroke="#38bdf8" stroke-width="1.9" stroke-linecap="round"/>
          <line x1="29" y1="19" x2="35" y2="19" stroke="#38bdf8" stroke-width="1.9" stroke-linecap="round"/>
          <line x1="7.7" y1="7.7" x2="12" y2="12" stroke="#f472b6" stroke-width="1.8" stroke-linecap="round"/>
          <line x1="26" y1="26" x2="30.3" y2="30.3" stroke="#f472b6" stroke-width="1.8" stroke-linecap="round"/>
          <line x1="30.3" y1="7.7" x2="26" y2="12" stroke="#fde68a" stroke-width="1.8" stroke-linecap="round"/>
          <line x1="12" y1="26" x2="7.7" y2="30.3" stroke="#fde68a" stroke-width="1.8" stroke-linecap="round"/>
        </g>
        <!-- Tip twinkle dots -->
        <g class="ny-fw-dots">
          <circle cx="19" cy="1.8" r="1.4" fill="#fef08a"/>
          <circle cx="36.2" cy="19" r="1.3" fill="#bae6fd"/>
          <circle cx="19" cy="36.2" r="1.3" fill="#fef08a"/>
          <circle cx="1.8" cy="19" r="1.3" fill="#bae6fd"/>
          <circle cx="6.2" cy="6.2" r="1.2" fill="#fbcfe8"/>
          <circle cx="31.8" cy="6.2" r="1.2" fill="#ffffff"/>
          <circle cx="31.8" cy="31.8" r="1.2" fill="#fbcfe8"/>
          <circle cx="6.2" cy="31.8" r="1.2" fill="#ffffff"/>
        </g>
        <!-- Inner glowing 4-point star -->
        <g class="ny-fw-core">
          <path d="M19 10.5 C19.9 15.6 22.4 18.1 27.5 19 C22.4 19.9 19.9 22.4 19 27.5 C18.1 22.4 15.6 19.9 10.5 19 C15.6 18.1 18.1 15.6 19 10.5 Z" fill="#fbbf24" stroke="#f59e0b" stroke-width="0.6"/>
          <circle cx="19" cy="19" r="2.6" fill="#fffbeb"/>
        </g>
      </svg>
    `,

    // ── New Year: Interactive Confetti Popper / Sparkler Fountain (Right of Navbar) ──
    nyPopper: `
      <svg class="ny-nav-popper" viewBox="0 0 38 38" width="33" height="33" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Interactive New Year Party Popper">
        <!-- Confetti Spray Arcs -->
        <g class="ny-popper-burst">
          <path d="M19 15 Q21 9 26 5" stroke="#fbbf24" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="2.5 2"/>
          <path d="M21 17 Q27 14 33 13" stroke="#38bdf8" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="2.5 2"/>
          <path d="M17 14 Q15 8 18 3" stroke="#f472b6" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="2 2"/>
          <rect x="27" y="4" width="3" height="3" rx="0.6" transform="rotate(28 28.5 5.5)" fill="#fde047"/>
          <circle cx="33" cy="11" r="1.8" fill="#38bdf8"/>
          <circle cx="22" cy="4" r="1.5" fill="#f472b6"/>
          <rect x="13" y="5" width="2.8" height="2.8" rx="0.5" transform="rotate(-18 14.4 6.4)" fill="#a5b4fc"/>
          <path d="M31 18 L32 20 L34 20.3 L32.5 21.6 L32.9 23.6 L31 22.6 L29.1 23.6 L29.5 21.6 L28 20.3 L30 20 Z" fill="#fef08a"/>
        </g>
        <!-- Party Popper Cone -->
        <path d="M6 31.5 L15.5 14 L24 22.5 Z" fill="#4f46e5" stroke="#312e81" stroke-width="1" stroke-linejoin="round"/>
        <!-- Metallic Gold Stripes on Cone -->
        <path d="M12.2 20.2 L18.5 26.5" stroke="#fbbf24" stroke-width="2" stroke-linecap="round"/>
        <path d="M9.6 25.1 L13.4 28.9" stroke="#f472b6" stroke-width="1.7" stroke-linecap="round"/>
        <!-- Cone Mouth Opening -->
        <ellipse cx="19.7" cy="18.2" rx="6.2" ry="2.7" transform="rotate(45 19.7 18.2)" fill="#1e1b4b" stroke="#fbbf24" stroke-width="1.2"/>
        <ellipse cx="19.7" cy="18.2" rx="3.4" ry="1.3" transform="rotate(45 19.7 18.2)" fill="#fde047"/>
      </svg>
    `,

    // ── New Year: Hanging Golden Starlight & Confetti Garland Units ──
    nyToranUnit: function (index) {
      const isB = index % 2 === 1;
      const delay1 = ((index * 0.27) % 2.1).toFixed(2);
      const delay2 = ((index * 0.33 + 0.6) % 2.3).toFixed(2);
      const delay3 = ((index * 0.21 + 1.1) % 2.0).toFixed(2);

      if (!isB) {
        // Unit A: Golden swag + Sapphire & Silver bulbs + Hanging Faceted 4-Point Star
        return `
          <svg class="ny-toran-unit" viewBox="0 0 110 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <line x1="0" y1="1.5" x2="110" y2="1.5" class="ny-top-wire" />
            <path d="M 0,2 C 26,18 84,18 110,2" class="ny-swag-arc" />
            <path d="M 3,4 C 28,20 82,20 107,4" class="ny-tinsel-arc" />

            <!-- Peak Golden Star Joint -->
            <g transform="translate(0, 2.5)">
              <circle cx="0" cy="0" r="2.8" class="ny-peak-gem" />
            </g>

            <!-- Left Mini Bulb (Ice Sapphire) -->
            <g transform="translate(27, 12)" class="ny-bulb ny-bulb-ice" style="transform-origin: 0px 4px; animation-delay: ${delay1}s;">
              <circle cx="0" cy="4.5" r="6" class="ny-bulb-halo" />
              <ellipse cx="0" cy="4.5" rx="2.7" ry="3.7" class="ny-bulb-body" />
              <circle cx="-0.8" cy="3.2" r="1" class="ny-bulb-core" />
            </g>

            <!-- Right Mini Bulb (Champagne Gold) -->
            <g transform="translate(83, 12)" class="ny-bulb ny-bulb-gold" style="transform-origin: 0px 4px; animation-delay: ${delay3}s;">
              <circle cx="0" cy="4.5" r="6" class="ny-bulb-halo" />
              <ellipse cx="0" cy="4.5" rx="2.7" ry="3.7" class="ny-bulb-body" />
              <circle cx="-0.8" cy="3.2" r="1" class="ny-bulb-core" />
            </g>

            <!-- Trough Hanging Golden Star -->
            <g transform="translate(55, 0)">
              <line x1="0" y1="14" x2="0" y2="23" class="ny-drop-cord" />
              <g class="ny-charm-sway" style="transform-origin: 0px 23px; animation-delay: ${delay2}s;">
                <circle cx="0" cy="30" r="9.5" class="ny-star-halo" />
                <path d="M 0,22.2 L 2.2,27.5 L 7.8,29.7 L 2.2,31.9 L 0,37.2 L -2.2,31.9 L -7.8,29.7 L -2.2,27.5 Z" class="ny-star-body" />
                <circle cx="0" cy="29.7" r="1.6" class="ny-bulb-core" />
              </g>
            </g>
          </svg>`;
      } else {
        // Unit B: Golden swag + Rose-Gold & Silver bulbs + Hanging Midnight-Gold Disco Diamond
        return `
          <svg class="ny-toran-unit" viewBox="0 0 110 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <line x1="0" y1="1.5" x2="110" y2="1.5" class="ny-top-wire" />
            <path d="M 0,2 C 26,18 84,18 110,2" class="ny-swag-arc" />
            <path d="M 3,4 C 28,20 82,20 107,4" class="ny-tinsel-arc" />

            <!-- Peak Golden Star Joint -->
            <g transform="translate(0, 2.5)">
              <circle cx="0" cy="0" r="2.8" class="ny-peak-gem" />
            </g>

            <!-- Left Mini Bulb (Rose Gold) -->
            <g transform="translate(27, 12)" class="ny-bulb ny-bulb-rose" style="transform-origin: 0px 4px; animation-delay: ${delay2}s;">
              <circle cx="0" cy="4.5" r="6" class="ny-bulb-halo" />
              <ellipse cx="0" cy="4.5" rx="2.7" ry="3.7" class="ny-bulb-body" />
              <circle cx="-0.8" cy="3.2" r="1" class="ny-bulb-core" />
            </g>

            <!-- Right Mini Bulb (Starlight Silver) -->
            <g transform="translate(83, 12)" class="ny-bulb ny-bulb-silver" style="transform-origin: 0px 4px; animation-delay: ${delay1}s;">
              <circle cx="0" cy="4.5" r="6" class="ny-bulb-halo" />
              <ellipse cx="0" cy="4.5" rx="2.7" ry="3.7" class="ny-bulb-body" />
              <circle cx="-0.8" cy="3.2" r="1" class="ny-bulb-core" />
            </g>

            <!-- Trough Hanging Faceted Diamond Ornament -->
            <g transform="translate(55, 0)">
              <line x1="0" y1="14" x2="0" y2="23" class="ny-drop-cord" />
              <g class="ny-charm-sway" style="transform-origin: 0px 23px; animation-delay: ${delay3}s;">
                <circle cx="0" cy="30.5" r="9.5" class="ny-diamond-halo" />
                <polygon points="0,23 6.2,30.5 0,38 -6.2,30.5" class="ny-diamond-body" />
                <line x1="-6.2" y1="30.5" x2="6.2" y2="30.5" stroke="#fde68a" stroke-width="0.9" opacity="0.9"/>
                <line x1="0" y1="23" x2="-2.2" y2="30.5" stroke="#ffffff" stroke-width="0.7" opacity="0.6"/>
              </g>
            </g>
          </svg>`;
      }
    }
  };

  function getNewYearLabelYear() {
    const d = new Date();
    // In Nov/Dec show the upcoming year (e.g. 2027); Jan-Oct show the current year
    return d.getMonth() >= 10 ? d.getFullYear() + 1 : d.getFullYear();
  }

  // ── Render Dynamic Hanging Toran Garland ──
  let toranResizeTimer = null;
  function renderDiwaliToran(toranEl) {
    if (!toranEl) return;
    const unitW = window.innerWidth <= 480 ? 70 : (window.innerWidth <= 768 ? 85 : 110);
    const count = Math.min(42, Math.max(12, Math.ceil(window.innerWidth / unitW) + 2));

    let track = toranEl.querySelector(".diwali-toran-track");
    if (!track) {
      track = document.createElement("div");
      track.className = "diwali-toran-track";
      toranEl.appendChild(track);
    }

    const currentUnits = track.querySelectorAll(".diwali-toran-unit").length;
    if (currentUnits < count) {
      let html = "";
      for (let i = 0; i < count; i++) {
        html += FESTIVAL_ASSETS.toranUnit(i);
      }
      track.innerHTML = html;
    }

    if (!window.__diwaliToranResizeHandler) {
      window.__diwaliToranResizeHandler = () => {
        clearTimeout(toranResizeTimer);
        toranResizeTimer = setTimeout(() => {
          const t = document.getElementById("diwaliToranBorder");
          if (t && document.documentElement.getAttribute("data-festival") === "diwali") {
            renderDiwaliToran(t);
          }
        }, 120);
      };
      window.addEventListener("resize", window.__diwaliToranResizeHandler, { passive: true });
    }
  }

  // ── Render Dynamic Christmas Evergreen Lights Garland ──
  let xmasToranResizeTimer = null;
  function renderChristmasToran(toranEl) {
    if (!toranEl) return;
    const unitW = window.innerWidth <= 480 ? 70 : (window.innerWidth <= 768 ? 85 : 110);
    const count = Math.min(42, Math.max(12, Math.ceil(window.innerWidth / unitW) + 2));

    let track = toranEl.querySelector(".xmas-toran-track");
    if (!track) {
      track = document.createElement("div");
      track.className = "xmas-toran-track";
      toranEl.appendChild(track);
    }

    const currentUnits = track.querySelectorAll(".xmas-toran-unit").length;
    if (currentUnits < count) {
      let html = "";
      for (let i = 0; i < count; i++) {
        html += FESTIVAL_ASSETS.xmasToranUnit(i);
      }
      track.innerHTML = html;
    }

    if (!window.__xmasToranResizeHandler) {
      window.__xmasToranResizeHandler = () => {
        clearTimeout(xmasToranResizeTimer);
        xmasToranResizeTimer = setTimeout(() => {
          const t = document.getElementById("xmasToranBorder");
          if (t && document.documentElement.getAttribute("data-festival") === "christmas") {
            renderChristmasToran(t);
          }
        }, 120);
      };
      window.addEventListener("resize", window.__xmasToranResizeHandler, { passive: true });
    }
  }

  // ── Render Dynamic New Year Starlight & Confetti Garland ──
  let nyToranResizeTimer = null;
  function renderNewYearToran(toranEl) {
    if (!toranEl) return;
    const unitW = window.innerWidth <= 480 ? 70 : (window.innerWidth <= 768 ? 85 : 110);
    const count = Math.min(42, Math.max(12, Math.ceil(window.innerWidth / unitW) + 2));

    let track = toranEl.querySelector(".ny-toran-track");
    if (!track) {
      track = document.createElement("div");
      track.className = "ny-toran-track";
      toranEl.appendChild(track);
    }

    const currentUnits = track.querySelectorAll(".ny-toran-unit").length;
    if (currentUnits < count) {
      let html = "";
      for (let i = 0; i < count; i++) {
        html += FESTIVAL_ASSETS.nyToranUnit(i);
      }
      track.innerHTML = html;
    }

    if (!window.__nyToranResizeHandler) {
      window.__nyToranResizeHandler = () => {
        clearTimeout(nyToranResizeTimer);
        nyToranResizeTimer = setTimeout(() => {
          const t = document.getElementById("nyToranBorder");
          if (t && document.documentElement.getAttribute("data-festival") === "newyear") {
            renderNewYearToran(t);
          }
        }, 120);
      };
      window.addEventListener("resize", window.__nyToranResizeHandler, { passive: true });
    }
  }

  // ── 60fps Golden Cascading Falling Sparkles & Ember Engine ──
  class DiwaliParticleEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas && typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
      this.particles = [];
      this.animId = null;
      this.isRunning = false;
      this.maxParticles = window.innerWidth < 480 ? 18 : (window.innerWidth < 768 ? 28 : 55);

      this.init();
    }

    init() {
      if (!this.canvas || !this.ctx) return;
      this.resize();
      window.addEventListener("resize", () => this.resize(), { passive: true });
      this.createParticles();
      this.start();
    }

    resize() {
      if (!this.canvas) return;
      this.width = this.canvas.width = window.innerWidth;
      this.height = this.canvas.height = window.innerHeight;
      this.maxParticles = window.innerWidth < 480 ? 18 : (window.innerWidth < 768 ? 28 : 55);
    }

    createParticles() {
      this.particles = [];
      for (let i = 0; i < this.maxParticles; i++) {
        // Initial scatter down the screen on page load
        this.particles.push(this.newParticle(true));
      }
    }

    newParticle(randomY = false) {
      const colors = ["#ffd54f", "#ffb300", "#ff9100", "#ffea00", "#ffffff", "#ffe082", "#fff59d"];
      const h = this.height || window.innerHeight;
      return {
        x: Math.random() * (this.width || window.innerWidth),
        y: randomY ? Math.random() * h : -15,
        radius: Math.random() * 2.2 + 0.9,
        speedY: Math.random() * 1.5 + 0.8, // Clearly cascading downwards!
        speedX: (Math.random() - 0.5) * 0.6,
        swaySpeed: Math.random() * 0.03 + 0.015,
        swayAngle: Math.random() * Math.PI * 2,
        opacity: Math.random() * 0.75 + 0.25,
        color: colors[Math.floor(Math.random() * colors.length)]
      };
    }

    burst(originX, originY) {
      const colors = ["#ffd700", "#ff007f", "#00e5ff", "#76ff03", "#ffea00", "#ffffff", "#ff9100"];
      for (let i = 0; i < 30; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 3.5 + 1.2;
        this.particles.push({
          x: originX,
          y: originY,
          radius: Math.random() * 2.5 + 1,
          speedY: Math.sin(angle) * speed + 1.2, // arcs and falls down!
          speedX: Math.cos(angle) * speed,
          swaySpeed: 0.02,
          swayAngle: 0,
          opacity: 1,
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      }
    }

    update() {
      const w = this.width || window.innerWidth;
      const h = this.height || window.innerHeight;

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.swayAngle += p.swaySpeed;
        p.x += p.speedX + Math.sin(p.swayAngle) * 0.45;
        p.y += p.speedY;

        if (p.y > h + 15 || p.x < -20 || p.x > w + 20) {
          if (this.particles.length > this.maxParticles) {
            this.particles.splice(i, 1);
            i--;
          } else {
            this.particles[i] = this.newParticle(false);
          }
        }
      }
    }

    draw() {
      if (!this.ctx) return;
      const w = this.width || window.innerWidth;
      const h = this.height || window.innerHeight;
      this.ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const alpha = Math.max(0.12, p.opacity * (0.65 + Math.sin(p.swayAngle * 2) * 0.35));
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        this.ctx.fillStyle = p.color;
        this.ctx.globalAlpha = alpha;
        this.ctx.shadowBlur = 5;
        this.ctx.shadowColor = p.color;
        this.ctx.fill();
      }
      this.ctx.shadowBlur = 0;
      this.ctx.globalAlpha = 1;
    }

    start() {
      if (this.isRunning) return;
      this.isRunning = true;
      const loop = () => {
        if (!this.isRunning) return;
        this.update();
        this.draw();
        this.animId = requestAnimationFrame(loop);
      };
      this.animId = requestAnimationFrame(loop);
    }

    stop() {
      this.isRunning = false;
      if (this.animId) {
        cancelAnimationFrame(this.animId);
        this.animId = null;
      }
      if (this.ctx) {
        this.ctx.clearRect(0, 0, this.width || 300, this.height || 68);
      }
    }
  }

  let activeParticleEngine = null;
  let activeParticleType = null;

  // ── 60fps Winter Snowfall & Interactive Holiday Confetti Engine ──
  class ChristmasSnowEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas && typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
      this.flakes = [];
      this.bursts = [];
      this.animId = null;
      this.isRunning = false;
      this.maxFlakes = window.innerWidth < 480 ? 22 : (window.innerWidth < 768 ? 36 : 68);
      this.resizeBound = () => this.resize();

      this.init();
    }

    init() {
      if (!this.canvas || !this.ctx) return;
      this.resize();
      window.addEventListener("resize", this.resizeBound, { passive: true });
      this.createFlakes();
      this.start();
    }

    resize() {
      if (!this.canvas) return;
      this.width = this.canvas.width = window.innerWidth;
      this.height = this.canvas.height = window.innerHeight;
      this.maxFlakes = window.innerWidth < 480 ? 22 : (window.innerWidth < 768 ? 36 : 68);
    }

    createFlakes() {
      this.flakes = [];
      for (let i = 0; i < this.maxFlakes; i++) {
        this.flakes.push(this.newFlake(true));
      }
    }

    newFlake(randomY = false) {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      const h = this.height || window.innerHeight;
      const depth = Math.random();
      return {
        x: Math.random() * (this.width || window.innerWidth),
        y: randomY ? Math.random() * h : -12,
        radius: depth * 2.6 + 1.2,
        isCrystal: Math.random() > 0.72,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.025,
        speedY: depth * 1.15 + 0.55,
        speedX: (Math.random() - 0.5) * 0.35,
        swaySpeed: Math.random() * 0.022 + 0.01,
        swayAngle: Math.random() * Math.PI * 2,
        opacity: isDark ? (depth * 0.45 + 0.45) : (depth * 0.35 + 0.4)
      };
    }

    burst(originX, originY) {
      const colors = ["#ffffff", "#bae6fd", "#ef4444", "#22c55e", "#ffd166", "#f8fafc"];
      for (let i = 0; i < 34; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 4 + 1.2;
        this.bursts.push({
          x: originX,
          y: originY,
          radius: Math.random() * 2.8 + 1.2,
          speedX: Math.cos(angle) * speed,
          speedY: Math.sin(angle) * speed + 0.8,
          life: 1,
          decay: Math.random() * 0.014 + 0.012,
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      }
    }

    drawCrystal(ctx, x, y, r, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        ctx.moveTo(-Math.cos(a) * r * 1.7, -Math.sin(a) * r * 1.7);
        ctx.lineTo(Math.cos(a) * r * 1.7, Math.sin(a) * r * 1.7);
      }
      ctx.stroke();
      ctx.restore();
    }

    update() {
      const w = this.width || window.innerWidth;
      const h = this.height || window.innerHeight;

      for (let i = 0; i < this.flakes.length; i++) {
        const f = this.flakes[i];
        f.swayAngle += f.swaySpeed;
        f.rotation += f.rotSpeed;
        f.x += f.speedX + Math.sin(f.swayAngle) * 0.48;
        f.y += f.speedY;

        if (f.y > h + 14 || f.x < -20 || f.x > w + 20) {
          if (this.flakes.length > this.maxFlakes) {
            this.flakes.splice(i, 1);
            i--;
          } else {
            this.flakes[i] = this.newFlake(false);
          }
        }
      }

      for (let i = this.bursts.length - 1; i >= 0; i--) {
        const b = this.bursts[i];
        b.x += b.speedX;
        b.y += b.speedY;
        b.speedY += 0.06;
        b.life -= b.decay;
        if (b.life <= 0) {
          this.bursts.splice(i, 1);
        }
      }
    }

    draw() {
      if (!this.ctx) return;
      const w = this.width || window.innerWidth;
      const h = this.height || window.innerHeight;
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      const flakeFill = isDark ? "#f0f9ff" : "#93c5fd";
      const flakeGlow = isDark ? "#bae6fd" : "#38bdf8";

      this.ctx.clearRect(0, 0, w, h);

      this.ctx.strokeStyle = flakeFill;
      this.ctx.fillStyle = flakeFill;
      this.ctx.lineWidth = 1.05;
      this.ctx.shadowBlur = isDark ? 6 : 3;
      this.ctx.shadowColor = flakeGlow;

      for (let i = 0; i < this.flakes.length; i++) {
        const f = this.flakes[i];
        this.ctx.globalAlpha = f.opacity;
        if (f.isCrystal) {
          this.drawCrystal(this.ctx, f.x, f.y, f.radius, f.rotation);
        } else {
          this.ctx.beginPath();
          this.ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          this.ctx.fill();
        }
      }

      for (let i = 0; i < this.bursts.length; i++) {
        const b = this.bursts[i];
        this.ctx.beginPath();
        this.ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        this.ctx.fillStyle = b.color;
        this.ctx.shadowColor = b.color;
        this.ctx.shadowBlur = 7;
        this.ctx.globalAlpha = Math.max(0, b.life);
        this.ctx.fill();
      }

      this.ctx.shadowBlur = 0;
      this.ctx.globalAlpha = 1;
    }

    start() {
      if (this.isRunning) return;
      this.isRunning = true;
      const loop = () => {
        if (!this.isRunning) return;
        this.update();
        this.draw();
        this.animId = requestAnimationFrame(loop);
      };
      this.animId = requestAnimationFrame(loop);
    }

    stop() {
      this.isRunning = false;
      window.removeEventListener("resize", this.resizeBound);
      if (this.animId) {
        cancelAnimationFrame(this.animId);
        this.animId = null;
      }
      if (this.ctx) {
        this.ctx.clearRect(0, 0, this.width || 300, this.height || 68);
      }
    }
  }

  // ── 60fps New Year Metallic Confetti, Starlight & Firework Burst Engine ──
  class NewYearConfettiEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas && typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
      this.pieces = [];
      this.bursts = [];
      this.animId = null;
      this.isRunning = false;
      this.maxPieces = window.innerWidth < 480 ? 22 : (window.innerWidth < 768 ? 34 : 62);
      this.resizeBound = () => this.resize();

      this.init();
    }

    init() {
      if (!this.canvas || !this.ctx) return;
      this.resize();
      window.addEventListener("resize", this.resizeBound, { passive: true });
      this.createPieces();
      this.start();
    }

    resize() {
      if (!this.canvas) return;
      this.width = this.canvas.width = window.innerWidth;
      this.height = this.canvas.height = window.innerHeight;
      this.maxPieces = window.innerWidth < 480 ? 22 : (window.innerWidth < 768 ? 34 : 62);
    }

    createPieces() {
      this.pieces = [];
      for (let i = 0; i < this.maxPieces; i++) {
        this.pieces.push(this.newPiece(true));
      }
    }

    newPiece(randomY = false) {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      const darkPalette = ["#fbbf24", "#fde68a", "#e2e8f0", "#f472b6", "#38bdf8", "#a5b4fc", "#ffffff"];
      const lightPalette = ["#d97706", "#f59e0b", "#4f46e5", "#db2777", "#0284c7", "#64748b", "#eab308"];
      const palette = isDark ? darkPalette : lightPalette;
      const h = this.height || window.innerHeight;
      const roll = Math.random();
      const shape = roll > 0.72 ? "star" : (roll > 0.36 ? "ribbon" : "dot");
      return {
        x: Math.random() * (this.width || window.innerWidth),
        y: randomY ? Math.random() * h : -14,
        shape,
        w: shape === "ribbon" ? Math.random() * 5 + 4 : Math.random() * 2.3 + 1.1,
        h: shape === "ribbon" ? Math.random() * 2.8 + 2 : Math.random() * 2.3 + 1.1,
        tilt: Math.random() * Math.PI * 2,
        tiltSpeed: (Math.random() - 0.5) * 0.08,
        speedY: Math.random() * 1.35 + 0.65,
        speedX: (Math.random() - 0.5) * 0.45,
        swaySpeed: Math.random() * 0.025 + 0.012,
        swayAngle: Math.random() * Math.PI * 2,
        opacity: isDark ? (Math.random() * 0.45 + 0.45) : (Math.random() * 0.35 + 0.42),
        color: palette[Math.floor(Math.random() * palette.length)]
      };
    }

    burst(originX, originY) {
      const colors = ["#fde047", "#fbbf24", "#ffffff", "#38bdf8", "#f472b6", "#a5b4fc", "#fb7185"];
      for (let i = 0; i < 42; i++) {
        const angle = (Math.PI * 2 * i) / 42 + (Math.random() - 0.5) * 0.25;
        const speed = Math.random() * 4.6 + 1.4;
        this.bursts.push({
          x: originX,
          y: originY,
          radius: Math.random() * 2.6 + 1.1,
          speedX: Math.cos(angle) * speed,
          speedY: Math.sin(angle) * speed - 0.4,
          life: 1,
          decay: Math.random() * 0.014 + 0.011,
          isStar: i % 4 === 0,
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      }
    }

    drawMiniStar(ctx, x, y, r, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.7);
      ctx.quadraticCurveTo(r * 0.28, -r * 0.28, r * 1.7, 0);
      ctx.quadraticCurveTo(r * 0.28, r * 0.28, 0, r * 1.7);
      ctx.quadraticCurveTo(-r * 0.28, r * 0.28, -r * 1.7, 0);
      ctx.quadraticCurveTo(-r * 0.28, -r * 0.28, 0, -r * 1.7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    update() {
      const w = this.width || window.innerWidth;
      const h = this.height || window.innerHeight;

      for (let i = 0; i < this.pieces.length; i++) {
        const p = this.pieces[i];
        p.swayAngle += p.swaySpeed;
        p.tilt += p.tiltSpeed;
        p.x += p.speedX + Math.sin(p.swayAngle) * 0.55;
        p.y += p.speedY;

        if (p.y > h + 16 || p.x < -20 || p.x > w + 20) {
          if (this.pieces.length > this.maxPieces) {
            this.pieces.splice(i, 1);
            i--;
          } else {
            this.pieces[i] = this.newPiece(false);
          }
        }
      }

      for (let i = this.bursts.length - 1; i >= 0; i--) {
        const b = this.bursts[i];
        b.x += b.speedX;
        b.y += b.speedY;
        b.speedX *= 0.985;
        b.speedY += 0.075;
        b.life -= b.decay;
        if (b.life <= 0) {
          this.bursts.splice(i, 1);
        }
      }
    }

    draw() {
      if (!this.ctx) return;
      const w = this.width || window.innerWidth;
      const h = this.height || window.innerHeight;
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";

      this.ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < this.pieces.length; i++) {
        const p = this.pieces[i];
        this.ctx.fillStyle = p.color;
        this.ctx.globalAlpha = p.opacity * (0.7 + Math.sin(p.swayAngle * 2) * 0.3);
        this.ctx.shadowBlur = isDark ? 6 : 2;
        this.ctx.shadowColor = p.color;

        if (p.shape === "ribbon") {
          this.ctx.save();
          this.ctx.translate(p.x, p.y);
          this.ctx.rotate(p.tilt);
          // Simulated 3D tumbling flip along X-axis
          const flip = Math.max(0.22, Math.abs(Math.cos(p.tilt * 1.4)));
          this.ctx.fillRect(-p.w / 2, (-p.h * flip) / 2, p.w, p.h * flip);
          this.ctx.restore();
        } else if (p.shape === "star") {
          this.drawMiniStar(this.ctx, p.x, p.y, p.w, p.tilt * 0.5);
        } else {
          this.ctx.beginPath();
          this.ctx.arc(p.x, p.y, p.w * 0.85, 0, Math.PI * 2);
          this.ctx.fill();
        }
      }

      for (let i = 0; i < this.bursts.length; i++) {
        const b = this.bursts[i];
        this.ctx.fillStyle = b.color;
        this.ctx.shadowColor = b.color;
        this.ctx.shadowBlur = 8;
        this.ctx.globalAlpha = Math.max(0, b.life);
        if (b.isStar) {
          this.drawMiniStar(this.ctx, b.x, b.y, b.radius, b.life * 3);
        } else {
          this.ctx.beginPath();
          this.ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
          this.ctx.fill();
        }
      }

      this.ctx.shadowBlur = 0;
      this.ctx.globalAlpha = 1;
    }

    start() {
      if (this.isRunning) return;
      this.isRunning = true;
      const loop = () => {
        if (!this.isRunning) return;
        this.update();
        this.draw();
        this.animId = requestAnimationFrame(loop);
      };
      this.animId = requestAnimationFrame(loop);
    }

    stop() {
      this.isRunning = false;
      window.removeEventListener("resize", this.resizeBound);
      if (this.animId) {
        cancelAnimationFrame(this.animId);
        this.animId = null;
      }
      if (this.ctx) {
        this.ctx.clearRect(0, 0, this.width || 300, this.height || 68);
      }
    }
  }

  // ── Auto-schedule Window Check (Evaluated with client/visitor timestamp) ──
  function isScheduleActive(config) {
    if (!config || !config.active) return false;
    const now = Date.now();
    if (config.startDate) {
      const start = new Date(config.startDate).getTime();
      if (!isNaN(start) && start > now) return false;
    }
    if (config.endDate) {
      const end = new Date(config.endDate).getTime();
      if (!isNaN(end) && end < now) return false;
    }
    return true;
  }

  // ── Helper: Tear down Diwali DOM elements when switching away ──
  function cleanupDiwaliElements() {
    const diyaLeft = document.getElementById("navDiyaLeft");
    if (diyaLeft) {
      diyaLeft.innerHTML = "";
      diyaLeft.style.display = "none";
    }
    const diyaRight = document.getElementById("navDiyaSlot");
    if (diyaRight) {
      diyaRight.innerHTML = "";
      diyaRight.style.display = "none";
    }
    const crackerSlot = document.getElementById("navCrackerSlot");
    if (crackerSlot) {
      crackerSlot.innerHTML = "";
      crackerSlot.onclick = null;
      crackerSlot.style.display = "none";
    }
    const pill = document.getElementById("navDiwaliPill");
    if (pill) pill.style.display = "none";
    const toran = document.getElementById("diwaliToranBorder");
    if (toran) {
      toran.innerHTML = "";
      toran.style.display = "none";
    }
    if (window.__diwaliToranResizeHandler) {
      window.removeEventListener("resize", window.__diwaliToranResizeHandler);
      window.__diwaliToranResizeHandler = null;
    }
  }

  // ── Helper: Tear down Christmas DOM elements when switching away ──
  function cleanupChristmasElements() {
    const xmasLeft = document.getElementById("navXmasLeft");
    if (xmasLeft) {
      xmasLeft.innerHTML = "";
      xmasLeft.onclick = null;
      xmasLeft.style.display = "none";
    }
    const xmasGift = document.getElementById("navXmasGiftSlot");
    if (xmasGift) {
      xmasGift.innerHTML = "";
      xmasGift.onclick = null;
      xmasGift.style.display = "none";
    }
    const xmasPill = document.getElementById("navXmasPill");
    if (xmasPill) xmasPill.style.display = "none";
    const xmasHat = document.getElementById("navLogoSantaHat");
    if (xmasHat) xmasHat.remove();
    const xmasToran = document.getElementById("xmasToranBorder");
    if (xmasToran) {
      xmasToran.innerHTML = "";
      xmasToran.style.display = "none";
    }
    if (window.__xmasToranResizeHandler) {
      window.removeEventListener("resize", window.__xmasToranResizeHandler);
      window.__xmasToranResizeHandler = null;
    }
  }

  // ── Helper: Tear down New Year DOM elements when switching away ──
  function cleanupNewYearElements() {
    const nyLeft = document.getElementById("navNewYearLeft");
    if (nyLeft) {
      nyLeft.innerHTML = "";
      nyLeft.onclick = null;
      nyLeft.style.display = "none";
    }
    const nyPopper = document.getElementById("navNewYearPopperSlot");
    if (nyPopper) {
      nyPopper.innerHTML = "";
      nyPopper.onclick = null;
      nyPopper.style.display = "none";
    }
    const nyPill = document.getElementById("navNewYearPill");
    if (nyPill) nyPill.style.display = "none";
    const nyHat = document.getElementById("navLogoPartyHat");
    if (nyHat) nyHat.remove();
    const nyToran = document.getElementById("nyToranBorder");
    if (nyToran) {
      nyToran.innerHTML = "";
      nyToran.style.display = "none";
    }
    if (window.__nyToranResizeHandler) {
      window.removeEventListener("resize", window.__nyToranResizeHandler);
      window.__nyToranResizeHandler = null;
    }
  }

  function ensureStylesheet() {
    if (!document.querySelector('link[href*="festival-theme.css"]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "/css/festival-theme.css";
      document.head.appendChild(link);
    }
  }

  function getFestivalHeader() {
    return document.querySelector("header, nav.navbar");
  }

  function getFestivalBrandElements(header) {
    let brandWrap = header.querySelector(".nav-brand-wrap");
    const logo = header.querySelector(".nav-logo, .brand, .logo");
    if (!brandWrap && logo && logo.parentNode) {
      // Group [decoration] [logo+hat] [pill] tightly even on space-between headers
      brandWrap = document.createElement("div");
      brandWrap.className = "nav-brand-wrap nav-brand-wrap--auto";
      logo.parentNode.insertBefore(brandWrap, logo);
      brandWrap.appendChild(logo);
    }
    return { brandWrap, logo };
  }

  function getFestivalNavRight(header) {
    return header.querySelector(".nav-right, .nav-actions, .header-actions");
  }

  function applyForcedMode(data, htmlEl) {
    const userManuallyToggled = sessionStorage.getItem("pdfmaster_user_toggled_theme");
    if (!userManuallyToggled && data.initialThemeMode && (data.initialThemeMode === "dark" || data.initialThemeMode === "light")) {
      if (typeof window.PDFMasterApplyTheme === "function") {
        window.PDFMasterApplyTheme(data.initialThemeMode);
      } else {
        htmlEl.setAttribute("data-theme", data.initialThemeMode);
      }
    }
  }

  // ── Render Active Christmas Theme onto the Navbar ──
  function applyChristmasTheme(data, htmlEl, header) {
    cleanupDiwaliElements();
    cleanupNewYearElements();
    if (activeParticleEngine && activeParticleType !== "christmas") {
      activeParticleEngine.stop();
      activeParticleEngine = null;
      activeParticleType = null;
    }

    ensureStylesheet();

    // Ensure canvas exists
    let canvas = document.getElementById("festivalCanvas");
    if (!canvas && data.snowfall !== false) {
      canvas = document.createElement("canvas");
      canvas.id = "festivalCanvas";
      canvas.className = "festival-canvas";
      canvas.setAttribute("aria-hidden", "true");
      document.body.prepend(canvas);
    }

    // Set root & header attributes
    htmlEl.setAttribute("data-festival", "christmas");
    header.setAttribute("data-festival", "christmas");
    applyForcedMode(data, htmlEl);

    // Ensure brand-wrap helpers
    const { brandWrap, logo } = getFestivalBrandElements(header);

    // 1. Left glowing Christmas Tree
    const showTree = data.xmasTree !== false;
    let xmasLeft = document.getElementById("navXmasLeft");
    if (showTree && (brandWrap || logo)) {
      if (!xmasLeft) {
        xmasLeft = document.createElement("div");
        xmasLeft.id = "navXmasLeft";
        xmasLeft.className = "nav-xmas-left";
        xmasLeft.setAttribute("aria-hidden", "true");
        xmasLeft.title = "Merry Christmas! Click for snowburst ❄️";
        if (brandWrap) {
          brandWrap.prepend(xmasLeft);
        } else if (logo && logo.parentNode) {
          logo.parentNode.insertBefore(xmasLeft, logo);
        }
      }
      xmasLeft.innerHTML = FESTIVAL_ASSETS.xmasTree;
      xmasLeft.style.display = "flex";
      xmasLeft.onclick = () => {
        if (activeParticleEngine && typeof activeParticleEngine.burst === "function") {
          const rect = xmasLeft.getBoundingClientRect();
          activeParticleEngine.burst(rect.left + rect.width / 2, rect.top + rect.height / 2);
        }
      };
    } else if (xmasLeft) {
      xmasLeft.innerHTML = "";
      xmasLeft.onclick = null;
      xmasLeft.style.display = "none";
    }

    // 2. Santa Hat on Logo
    const showHat = data.xmasHat !== false && data.logoDecor !== false;
    let xmasHat = document.getElementById("navLogoSantaHat");
    if (showHat && logo) {
      if (!xmasHat) {
        xmasHat = document.createElement("span");
        xmasHat.id = "navLogoSantaHat";
        xmasHat.className = "nav-santa-hat";
        xmasHat.setAttribute("aria-hidden", "true");
        xmasHat.innerHTML = FESTIVAL_ASSETS.santaHat;
        logo.appendChild(xmasHat);
      }
      xmasHat.style.display = "block";
    } else if (xmasHat) {
      xmasHat.remove();
    }

    // 3. Merry Christmas Pill (Holly sprig + Dancing Script "Merry" + crisp "Christmas" + twinkling star)
    const showPill = data.xmasPill !== false;
    let xmasPill = document.getElementById("navXmasPill");
    if (showPill && (brandWrap || logo)) {
      if (!xmasPill) {
        xmasPill = document.createElement("div");
        xmasPill.id = "navXmasPill";
        xmasPill.className = "nav-xmas-pill";
        xmasPill.setAttribute("aria-label", "Merry Christmas");
        xmasPill.innerHTML = `
          <span class="xmas-badge-icon" aria-hidden="true">
            <svg viewBox="0 0 22 18" width="18" height="15" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M10.5 11.5C7 10.8 4.4 12.2 2.2 14.5C1.8 11.4 3.2 8.2 6.8 6.8C8.3 6.2 9.8 7 10.8 9.2Z" fill="#15803d"/>
              <path d="M11.5 11.5C15 10.8 17.6 12.2 19.8 14.5C20.2 11.4 18.8 8.2 15.2 6.8C13.7 6.2 12.2 7 11.2 9.2Z" fill="#16a34a"/>
              <path d="M10 10.6C7.8 9.4 5.4 9.5 3.6 10.8" stroke="#86efac" stroke-width="0.7" stroke-linecap="round" opacity="0.65"/>
              <path d="M12 10.6C14.2 9.4 16.6 9.5 18.4 10.8" stroke="#bbf7d0" stroke-width="0.7" stroke-linecap="round" opacity="0.65"/>
              <circle cx="9.2" cy="11.2" r="2.3" fill="#dc2626"/>
              <circle cx="12.8" cy="11.2" r="2.3" fill="#ef4444"/>
              <circle cx="11" cy="8.4" r="2.4" fill="#b91c1c"/>
              <circle cx="8.5" cy="10.4" r="0.65" fill="#fecaca" opacity="0.9"/>
              <circle cx="12.1" cy="10.4" r="0.65" fill="#fecaca" opacity="0.9"/>
              <circle cx="10.3" cy="7.6" r="0.7" fill="#fee2e2" opacity="0.95"/>
            </svg>
          </span>
          <span class="xmas-badge-text"><span class="badge-prefix xmas-badge-script">Merry</span><span class="xmas-badge-main">Christmas</span></span>
          <span class="xmas-badge-spark" aria-hidden="true">
            <svg viewBox="0 0 12 12" width="10" height="10" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M6 0.6C6.4 3.4 8.6 5.6 11.4 6C8.6 6.4 6.4 8.6 6 11.4C5.6 8.6 3.4 6.4 0.6 6C3.4 5.6 5.6 3.4 6 0.6Z" fill="currentColor"/>
            </svg>
          </span>
        `;
        if (brandWrap) {
          brandWrap.appendChild(xmasPill);
        } else if (logo && logo.parentNode) {
          logo.parentNode.insertBefore(xmasPill, logo.nextSibling);
        }
      }
      xmasPill.style.display = "inline-flex";
    } else if (xmasPill) {
      xmasPill.style.display = "none";
    }

    // 4. Right Interactive Gift Box
    const showGift = data.xmasGift !== false;
    const navRight = getFestivalNavRight(header);
    let xmasGift = document.getElementById("navXmasGiftSlot");
    if (showGift && navRight) {
      if (!xmasGift) {
        xmasGift = document.createElement("div");
        xmasGift.id = "navXmasGiftSlot";
        xmasGift.className = "nav-xmas-gift-slot";
        xmasGift.setAttribute("aria-hidden", "true");
        xmasGift.title = "Merry Christmas! Click to unwrap festive sparkles 🎁";
        navRight.prepend(xmasGift);
      }
      xmasGift.innerHTML = FESTIVAL_ASSETS.xmasGift;
      xmasGift.style.display = "flex";
      xmasGift.onclick = () => {
        if (activeParticleEngine && typeof activeParticleEngine.burst === "function") {
          const rect = xmasGift.getBoundingClientRect();
          activeParticleEngine.burst(rect.left + rect.width / 2, rect.top + rect.height / 2);
        }
      };
    } else if (xmasGift) {
      xmasGift.innerHTML = "";
      xmasGift.onclick = null;
      xmasGift.style.display = "none";
    }

    // 5. Hanging Evergreen & Fairy Lights Garland
    const showToran = data.xmasToran !== false;
    let xmasToran = document.getElementById("xmasToranBorder");
    if (showToran) {
      if (!xmasToran) {
        xmasToran = document.createElement("div");
        xmasToran.id = "xmasToranBorder";
        xmasToran.className = "xmas-toran-border";
        xmasToran.setAttribute("aria-hidden", "true");
        header.appendChild(xmasToran);
      }
      xmasToran.style.display = "flex";
      renderChristmasToran(xmasToran);
    } else {
      if (xmasToran) {
        xmasToran.innerHTML = "";
        xmasToran.style.display = "none";
      }
      if (window.__xmasToranResizeHandler) {
        window.removeEventListener("resize", window.__xmasToranResizeHandler);
        window.__xmasToranResizeHandler = null;
      }
    }

    // 6. Start 60fps Snowfall Engine (paused once user selects a file)
    lastAppliedConfig = data;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (canvas && data.snowfall !== false && !prefersReducedMotion && !particlesPausedByFile) {
      canvas.style.display = "block";
      if (!activeParticleEngine) {
        activeParticleEngine = new ChristmasSnowEngine(canvas);
        activeParticleType = "christmas";
      }
    } else {
      if (activeParticleEngine) {
        activeParticleEngine.stop();
        activeParticleEngine = null;
        activeParticleType = null;
      }
      if (canvas) canvas.style.display = "none";
    }
  }

  // ── Render Active New Year Theme onto the Navbar ──
  function applyNewYearTheme(data, htmlEl, header) {
    cleanupDiwaliElements();
    cleanupChristmasElements();
    if (activeParticleEngine && activeParticleType !== "newyear") {
      activeParticleEngine.stop();
      activeParticleEngine = null;
      activeParticleType = null;
    }

    ensureStylesheet();

    let canvas = document.getElementById("festivalCanvas");
    if (!canvas && data.snowfall !== false) {
      canvas = document.createElement("canvas");
      canvas.id = "festivalCanvas";
      canvas.className = "festival-canvas";
      canvas.setAttribute("aria-hidden", "true");
      document.body.prepend(canvas);
    }

    htmlEl.setAttribute("data-festival", "newyear");
    header.setAttribute("data-festival", "newyear");
    applyForcedMode(data, htmlEl);

    const { brandWrap, logo } = getFestivalBrandElements(header);
    const nyYear = getNewYearLabelYear();

    // 1. Left Animated Firework Starburst
    const showFirework = data.newyearFirework !== false;
    let nyLeft = document.getElementById("navNewYearLeft");
    if (showFirework && (brandWrap || logo)) {
      if (!nyLeft) {
        nyLeft = document.createElement("div");
        nyLeft.id = "navNewYearLeft";
        nyLeft.className = "nav-ny-left";
        nyLeft.setAttribute("aria-hidden", "true");
        nyLeft.title = `Happy New Year ${nyYear}! Click for fireworks 🎆`;
        if (brandWrap) {
          brandWrap.prepend(nyLeft);
        } else if (logo && logo.parentNode) {
          logo.parentNode.insertBefore(nyLeft, logo);
        }
      }
      nyLeft.innerHTML = FESTIVAL_ASSETS.nyFirework;
      nyLeft.style.display = "flex";
      nyLeft.onclick = () => {
        if (activeParticleEngine && typeof activeParticleEngine.burst === "function") {
          const rect = nyLeft.getBoundingClientRect();
          activeParticleEngine.burst(rect.left + rect.width / 2, rect.top + rect.height / 2);
        }
      };
    } else if (nyLeft) {
      nyLeft.innerHTML = "";
      nyLeft.onclick = null;
      nyLeft.style.display = "none";
    }

    // 2. Midnight-Gold Party Hat on Logo
    const showHat = data.newyearHat !== false && data.logoDecor !== false;
    let nyHat = document.getElementById("navLogoPartyHat");
    if (showHat && logo) {
      if (!nyHat) {
        nyHat = document.createElement("span");
        nyHat.id = "navLogoPartyHat";
        nyHat.className = "nav-ny-hat";
        nyHat.setAttribute("aria-hidden", "true");
        nyHat.innerHTML = FESTIVAL_ASSETS.nyPartyHat;
        logo.appendChild(nyHat);
      }
      nyHat.style.display = "block";
    } else if (nyHat) {
      nyHat.remove();
    }

    // 3. Happy New Year Greeting Pill (Dynamic year)
    const showPill = data.newyearPill !== false;
    let nyPill = document.getElementById("navNewYearPill");
    if (showPill && (brandWrap || logo)) {
      if (!nyPill) {
        nyPill = document.createElement("div");
        nyPill.id = "navNewYearPill";
        nyPill.className = "nav-ny-pill";
        nyPill.setAttribute("aria-label", `Happy New Year ${nyYear}`);
        nyPill.innerHTML = `
          <span class="ny-badge-icon" aria-hidden="true">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M10 1.5C10.9 6 14 9.1 18.5 10C14 10.9 10.9 14 10 18.5C9.1 14 6 10.9 1.5 10C6 9.1 9.1 6 10 1.5Z" fill="#fbbf24"/>
              <path d="M10 5C10.5 7.7 12.3 9.5 15 10C12.3 10.5 10.5 12.3 10 15C9.5 12.3 7.7 10.5 5 10C7.7 9.5 9.5 7.7 10 5Z" fill="#fef3c7"/>
              <circle cx="15.8" cy="4.2" r="1.4" fill="#38bdf8"/>
              <circle cx="4.2" cy="15.8" r="1.2" fill="#f472b6"/>
            </svg>
          </span>
          <span class="ny-badge-text"><span class="badge-prefix ny-badge-script">Happy</span><span class="ny-badge-main">New Year</span><span class="ny-badge-year">${nyYear}</span></span>
          <span class="ny-badge-spark" aria-hidden="true">
            <svg viewBox="0 0 12 12" width="10" height="10" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M6 0.6C6.4 3.4 8.6 5.6 11.4 6C8.6 6.4 6.4 8.6 6 11.4C5.6 8.6 3.4 6.4 0.6 6C3.4 5.6 5.6 3.4 6 0.6Z" fill="currentColor"/>
            </svg>
          </span>
        `;
        if (brandWrap) {
          brandWrap.appendChild(nyPill);
        } else if (logo && logo.parentNode) {
          logo.parentNode.insertBefore(nyPill, logo.nextSibling);
        }
      }
      nyPill.style.display = "inline-flex";
    } else if (nyPill) {
      nyPill.style.display = "none";
    }

    // 4. Right Interactive Party Popper / Sparkler Fountain
    const showFountain = data.newyearFountain !== false;
    const navRight = getFestivalNavRight(header);
    let nyPopper = document.getElementById("navNewYearPopperSlot");
    if (showFountain && navRight) {
      if (!nyPopper) {
        nyPopper = document.createElement("div");
        nyPopper.id = "navNewYearPopperSlot";
        nyPopper.className = "nav-ny-popper-slot";
        nyPopper.setAttribute("aria-hidden", "true");
        nyPopper.title = `Happy New Year ${nyYear}! Click to pop confetti & fireworks 🎉`;
        navRight.prepend(nyPopper);
      }
      nyPopper.innerHTML = FESTIVAL_ASSETS.nyPopper;
      nyPopper.style.display = "flex";
      nyPopper.onclick = () => {
        if (activeParticleEngine && typeof activeParticleEngine.burst === "function") {
          const rect = nyPopper.getBoundingClientRect();
          activeParticleEngine.burst(rect.left + rect.width / 2, rect.top + rect.height / 2);
        }
      };
    } else if (nyPopper) {
      nyPopper.innerHTML = "";
      nyPopper.onclick = null;
      nyPopper.style.display = "none";
    }

    // 5. Golden Starlight Garland along bottom edge of navbar
    const showToran = data.newyearToran !== false;
    let nyToran = document.getElementById("nyToranBorder");
    if (showToran) {
      if (!nyToran) {
        nyToran = document.createElement("div");
        nyToran.id = "nyToranBorder";
        nyToran.className = "ny-toran-border";
        nyToran.setAttribute("aria-hidden", "true");
        header.appendChild(nyToran);
      }
      nyToran.style.display = "flex";
      renderNewYearToran(nyToran);
    } else {
      if (nyToran) {
        nyToran.innerHTML = "";
        nyToran.style.display = "none";
      }
      if (window.__nyToranResizeHandler) {
        window.removeEventListener("resize", window.__nyToranResizeHandler);
        window.__nyToranResizeHandler = null;
      }
    }

    // 6. Start 60fps Metallic Confetti & Starlight Engine (paused once user selects a file)
    lastAppliedConfig = data;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (canvas && data.snowfall !== false && !prefersReducedMotion && !particlesPausedByFile) {
      canvas.style.display = "block";
      if (!activeParticleEngine) {
        activeParticleEngine = new NewYearConfettiEngine(canvas);
        activeParticleType = "newyear";
      }
    } else {
      if (activeParticleEngine) {
        activeParticleEngine.stop();
        activeParticleEngine = null;
        activeParticleType = null;
      }
      if (canvas) canvas.style.display = "none";
    }
  }

  // ── Render Active Festival Theme onto the Navbar ──
  function applyTheme(data) {
    if (!data || !data.active || !data.theme || data.theme === "none" || !isScheduleActive(data)) {
      cleanupTheme();
      return;
    }

    const htmlEl = document.documentElement;
    const header = getFestivalHeader();

    if (!header) return;

    if (data.theme === "christmas") {
      applyChristmasTheme(data, htmlEl, header);
      return;
    }

    if (data.theme === "newyear") {
      applyNewYearTheme(data, htmlEl, header);
      return;
    }

    // Switch cleanly from Christmas / New Year if previously active
    cleanupChristmasElements();
    cleanupNewYearElements();
    if (activeParticleEngine && activeParticleType !== "diwali") {
      activeParticleEngine.stop();
      activeParticleEngine = null;
      activeParticleType = null;
    }

    // Auto-ensure festival-theme.css stylesheet is loaded
    ensureStylesheet();

    // Auto-ensure Toran Border element exists in header
    let toran = document.getElementById("diwaliToranBorder");
    if (!toran) {
      toran = document.createElement("div");
      toran.id = "diwaliToranBorder";
      toran.className = "diwali-toran-border";
      toran.setAttribute("aria-hidden", "true");
      header.appendChild(toran);
    }

    // Auto-ensure falling sparkles canvas exists
    let canvas = document.getElementById("festivalCanvas");
    if (!canvas && data.snowfall !== false) {
      canvas = document.createElement("canvas");
      canvas.id = "festivalCanvas";
      canvas.className = "festival-canvas";
      canvas.setAttribute("aria-hidden", "true");
      document.body.prepend(canvas);
    }

    // Auto-ensure left diya and brand pill exist
    let diyaLeft = document.getElementById("navDiyaLeft");
    let pill = document.getElementById("navDiwaliPill");
    const { brandWrap, logo } = getFestivalBrandElements(header);

    if (!diyaLeft && (brandWrap || logo)) {
      diyaLeft = document.createElement("div");
      diyaLeft.id = "navDiyaLeft";
      diyaLeft.className = "nav-diya-left";
      diyaLeft.setAttribute("aria-hidden", "true");
      diyaLeft.title = "Happy Diwali";
      if (brandWrap) {
        brandWrap.prepend(diyaLeft);
      } else if (logo && logo.parentNode) {
        logo.parentNode.insertBefore(diyaLeft, logo);
      }
    }

    if (!pill && (brandWrap || logo)) {
      pill = document.createElement("div");
      pill.id = "navDiwaliPill";
      pill.className = "nav-diwali-pill";
      pill.setAttribute("aria-label", "Happy Diwali");
      pill.innerHTML = `
        <span class="diwali-badge-diya">🪔</span>
        <span class="diwali-badge-text"><span class="badge-prefix">Shubh </span>Deepawali</span>
      `;
      if (brandWrap) {
        brandWrap.appendChild(pill);
      } else if (logo && logo.parentNode) {
        logo.parentNode.insertBefore(pill, logo.nextSibling);
      }
    }

    // Auto-ensure right slots exist in nav-right
    let crackerSlot = document.getElementById("navCrackerSlot");
    let diyaRight = document.getElementById("navDiyaSlot");
    const navRight = getFestivalNavRight(header);

    if (navRight) {
      if (!crackerSlot) {
        crackerSlot = document.createElement("div");
        crackerSlot.id = "navCrackerSlot";
        crackerSlot.className = "nav-cracker-slot";
        crackerSlot.setAttribute("aria-hidden", "true");
        crackerSlot.title = "Diwali Sparkler Fountain ✨ Click to burst sparks!";
        navRight.prepend(crackerSlot);
      }
      if (!diyaRight) {
        diyaRight = document.createElement("div");
        diyaRight.id = "navDiyaSlot";
        diyaRight.className = "nav-diya-slot";
        diyaRight.setAttribute("aria-hidden", "true");
        diyaRight.title = "Happy Diwali";
        navRight.prepend(diyaRight);
      }
    }

    // 1. Set root & header attributes for CSS accents
    htmlEl.setAttribute("data-festival", data.theme);
    header.setAttribute("data-festival", data.theme);

    // Apply forced initial theme mode (dark/light) if visitor has not toggled during this session
    const userManuallyToggled = sessionStorage.getItem("pdfmaster_user_toggled_theme");
    if (!userManuallyToggled && data.initialThemeMode && (data.initialThemeMode === "dark" || data.initialThemeMode === "light")) {
      if (typeof window.PDFMasterApplyTheme === "function") {
        window.PDFMasterApplyTheme(data.initialThemeMode);
      } else {
        htmlEl.setAttribute("data-theme", data.initialThemeMode);
      }
    }

    // 2. Inject Dancing Diya on the LEFT side of the navbar (before logo)
    if (diyaLeft) {
      if (data.leftDiya !== false) {
        diyaLeft.innerHTML = FESTIVAL_ASSETS.diya;
        diyaLeft.style.display = "flex";
      } else {
        diyaLeft.innerHTML = "";
        diyaLeft.style.display = "none";
      }
    }

    // 3. Inject Dancing Diya on the RIGHT side of the navbar
    if (diyaRight) {
      if (data.mascotAnimation !== false) {
        diyaRight.innerHTML = FESTIVAL_ASSETS.diya;
        diyaRight.style.display = "flex";
      } else {
        diyaRight.innerHTML = "";
        diyaRight.style.display = "none";
      }
    }

    // 4. Inject Animated Anar Cracker Fountain in Nav
    if (crackerSlot) {
      if (data.crackerAnimation !== false) {
        crackerSlot.innerHTML = FESTIVAL_ASSETS.anarCracker;
        crackerSlot.style.display = "flex";

        // Interactive Click Pop for Cracker Sparks!
        crackerSlot.onclick = (e) => {
          if (activeParticleEngine) {
            const rect = crackerSlot.getBoundingClientRect();
            activeParticleEngine.burst(rect.left + rect.width / 2, rect.top + rect.height / 2);
          }
        };
      } else {
        crackerSlot.innerHTML = "";
        crackerSlot.style.display = "none";
      }
    }

    // 5. Show In-Nav Diwali Badge and Toran Border
    if (pill) pill.style.display = "inline-flex";
    if (toran) {
      toran.style.display = "flex";
      renderDiwaliToran(toran);
    }

    // 6. Start Cascading Golden Falling Sparkles Canvas (paused once user selects a file)
    lastAppliedConfig = data;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (canvas && data.snowfall !== false && !prefersReducedMotion && !particlesPausedByFile) {
      canvas.style.display = "block";
      if (!activeParticleEngine) {
        activeParticleEngine = new DiwaliParticleEngine(canvas);
        activeParticleType = "diwali";
      }
    } else {
      if (activeParticleEngine) {
        activeParticleEngine.stop();
        activeParticleEngine = null;
        activeParticleType = null;
      }
      if (canvas) canvas.style.display = "none";
    }
  }

  function cleanupTheme() {
    lastAppliedConfig = null;
    document.documentElement.classList.remove("fest-particles-paused");
    document.documentElement.removeAttribute("data-festival");
    const header = getFestivalHeader();
    if (header) header.removeAttribute("data-festival");
    const canvas = document.getElementById("festivalCanvas");
    if (canvas) canvas.style.display = "none";

    cleanupDiwaliElements();
    cleanupChristmasElements();
    cleanupNewYearElements();

    if (activeParticleEngine) {
      activeParticleEngine.stop();
      activeParticleEngine = null;
      activeParticleType = null;
    }

    const floatingBadge = document.getElementById("festPreviewFloatingBadge");
    if (floatingBadge) floatingBadge.remove();

    // Revert forced theme mode if user has not manually toggled
    const userManuallyToggled = sessionStorage.getItem("pdfmaster_user_toggled_theme");
    if (!userManuallyToggled) {
      const normalTheme = localStorage.getItem("pdfmaster-theme") || "light";
      if (typeof window.PDFMasterApplyTheme === "function") {
        window.PDFMasterApplyTheme(normalTheme);
      } else {
        document.documentElement.setAttribute("data-theme", normalTheme);
      }
    }
  }

  // ── Floating Badge for Live Preview Mode ──
  function renderFloatingPreviewBadge(theme = "diwali") {
    if (document.getElementById("festPreviewFloatingBadge")) return;
    const isDefault = (theme === "none" || theme === "default");
    const isXmas = theme === "christmas";
    const isNewYear = theme === "newyear";
    const label = isDefault
      ? `<span>⚡ <strong>Standard Clean Navbar Preview Active</strong></span>`
      : isXmas
        ? `<span>🎄 <strong>Christmas Festive Preview Active</strong> (Browsing Website)</span>`
        : isNewYear
          ? `<span>🎆 <strong>New Year ${getNewYearLabelYear()} Preview Active</strong> (Browsing Website)</span>`
          : `<span>🪔 <strong>Diwali Festive Preview Active</strong> (Browsing Website)</span>`;
    const badgeBg = isXmas ? "#0b1a16" : (isNewYear ? "#0f1029" : "#120a0e");
    const borderCol = isXmas
      ? "rgba(34, 197, 94, 0.6)"
      : isNewYear
        ? "rgba(251, 191, 36, 0.65)"
        : "rgba(255, 179, 0, 0.6)";
    const shadowCol = isXmas
      ? "rgba(22, 163, 74, 0.35)"
      : isNewYear
        ? "rgba(79, 70, 229, 0.4)"
        : "rgba(255, 145, 0, 0.35)";
    const btnBg = isXmas
      ? "rgba(220, 38, 38, 0.25)"
      : isNewYear
        ? "rgba(251, 191, 36, 0.2)"
        : "rgba(255, 179, 0, 0.25)";
    const btnBorder = isXmas
      ? "rgba(248, 113, 113, 0.55)"
      : isNewYear
        ? "rgba(253, 224, 71, 0.55)"
        : "rgba(255, 179, 0, 0.5)";
    const btnText = isXmas ? "#fecaca" : (isNewYear ? "#fef08a" : "#ffeb3b");
    const badge = document.createElement("div");
    badge.id = "festPreviewFloatingBadge";
    badge.innerHTML = `
      <div style="position: fixed; bottom: 18px; right: 18px; z-index: 99999; background: ${badgeBg}; color: #ffffff; padding: 9px 16px; border-radius: 999px; box-shadow: 0 8px 25px ${shadowCol}; display: flex; align-items: center; gap: 10px; font-size: 0.82rem; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; border: 1.5px solid ${borderCol};">
        ${label}
        <button id="festExitPreviewBtn" style="background: ${btnBg}; border: 1px solid ${btnBorder}; color: ${btnText}; padding: 3px 10px; border-radius: 6px; cursor: pointer; font-size: 0.74rem; font-weight: 700; transition: all 0.2s;">Exit Preview</button>
      </div>
    `;
    document.body.appendChild(badge);

    document.getElementById("festExitPreviewBtn")?.addEventListener("click", () => {
      try {
        sessionStorage.removeItem("pdfmaster_fest_preview_active");
        sessionStorage.removeItem("pdfmaster_fest_preview_theme");
        sessionStorage.removeItem("pdfmaster_fest_preview_cfg");
        localStorage.removeItem(STORAGE_KEY);
      } catch (_) {}
      const url = new URL(window.location.href);
      url.searchParams.delete("fest_preview");
      url.searchParams.delete("preview_theme");
      url.searchParams.delete("cfg");
      url.searchParams.delete("theme");
      window.location.href = url.pathname + (url.search ? url.search : "");
    });
  }

  // ── Sync with KV Worker Backend (Non-Blocking) ──
  async function syncTheme() {
    const urlParams = new URLSearchParams(window.location.search);
    const hasPreviewParam = urlParams.has("fest_preview") || urlParams.has("preview_theme");

    // 1. If in Preview Mode from Test Button or URL param:
    if (hasPreviewParam) {
      let previewConfig = {
        active: true,
        theme: "diwali",
        leftDiya: true,
        mascotAnimation: true,
        crackerAnimation: true,
        snowfall: true,
        logoDecor: true,
        xmasHat: true,
        xmasTree: true,
        xmasGift: true,
        xmasToran: true,
        xmasPill: true,
        newyearHat: true,
        newyearFirework: true,
        newyearFountain: true,
        newyearToran: true,
        newyearPill: true,
        initialThemeMode: "dark"
      };

      try {
        const rawCfg = urlParams.get("cfg") || urlParams.get("data");
        if (rawCfg) {
          let parsed = null;
          try {
            parsed = JSON.parse(rawCfg);
          } catch (_) {
            parsed = JSON.parse(decodeURIComponent(rawCfg));
          }
          if (parsed && typeof parsed === "object") {
            previewConfig = Object.assign(previewConfig, parsed);
          }
        }
      } catch (_) {}

      const themeParam = urlParams.get("theme");
      if (themeParam === "none" || themeParam === "default" || previewConfig.theme === "none" || previewConfig.active === false) {
        previewConfig.active = false;
        previewConfig.theme = "none";
      } else {
        previewConfig.active = true;
        previewConfig.theme = themeParam || previewConfig.theme || "diwali";
      }

      // Persist preview across the entire browsing session so navigating to other tools keeps preview active
      try {
        if (previewConfig.active) {
          sessionStorage.setItem("pdfmaster_fest_preview_active", "1");
          sessionStorage.setItem("pdfmaster_fest_preview_theme", previewConfig.theme);
          sessionStorage.setItem("pdfmaster_fest_preview_cfg", JSON.stringify(previewConfig));
        } else {
          sessionStorage.removeItem("pdfmaster_fest_preview_active");
          sessionStorage.removeItem("pdfmaster_fest_preview_theme");
          sessionStorage.removeItem("pdfmaster_fest_preview_cfg");
        }
      } catch (_) {}

      applyTheme(previewConfig);
      renderFloatingPreviewBadge(previewConfig.theme);
      return; // Do NOT let background fetch overwrite active preview
    }

    // 1b. Check if user is navigating around the site during an active preview session
    let isSessionPreview = false;
    try {
      isSessionPreview = sessionStorage.getItem("pdfmaster_fest_preview_active") === "1";
    } catch (_) {}

    if (isSessionPreview) {
      let sessionConfig = {
        active: true,
        theme: "diwali",
        leftDiya: true,
        mascotAnimation: true,
        crackerAnimation: true,
        snowfall: true,
        logoDecor: true,
        xmasHat: true,
        xmasTree: true,
        xmasGift: true,
        xmasToran: true,
        xmasPill: true,
        newyearHat: true,
        newyearFirework: true,
        newyearFountain: true,
        newyearToran: true,
        newyearPill: true,
        initialThemeMode: "dark"
      };
      try {
        const rawCfg = sessionStorage.getItem("pdfmaster_fest_preview_cfg");
        if (rawCfg) {
          sessionConfig = Object.assign(sessionConfig, JSON.parse(rawCfg));
        }
      } catch (_) {}

      applyTheme(sessionConfig);
      renderFloatingPreviewBadge(sessionConfig.theme);
      return;
    }

    // 2. Check localStorage (instant render for zero-CLS)
    let localData = null;
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        localData = JSON.parse(cached);
        if (localData && localData.active && localData.theme && localData.theme !== "none" && isScheduleActive(localData)) {
          applyTheme(localData);
        } else {
          cleanupTheme();
        }
      }
    } catch (_) {}

    // 3. Background Fetch to Cloudflare KV Edge (Authoritative Source of Truth)
    try {
      // Cache-busting timestamp guarantees a fresh network response on every visit without triggering CORS preflights
      const fetchUrl = `${WORKER_ENDPOINT}${WORKER_ENDPOINT.includes("?") ? "&" : "?"}_=${Date.now()}`;
      const res = await fetch(fetchUrl, {
        method: "GET",
        headers: {
          "Accept": "application/json"
        }
      });

      if (!res.ok) return;
      const remoteData = await res.json();

      if (remoteData && typeof remoteData === "object") {
        // Authoritative reconciliation: Edge response ALWAYS overrides local cache
        localStorage.setItem(STORAGE_KEY, JSON.stringify(remoteData));
        applyTheme(remoteData);
      }
    } catch (err) {
      console.debug("[Festival Theme] Edge sync skipped or offline:", err);
    }
  }

  // ── Pause falling sparkles/snow once a user selects, drops, or restores a file ──
  let particlesPausedByFile = false;
  let lastAppliedConfig = null;
  let workspaceObserver = null;

  const WORKSPACE_IDS = [
    "workspace",
    "reorderWorkspace",
    "workspaceView",
    "editor-wrap",
    "toolArea",
    "compareStudio",
    "scannerStudio",
    "previewSec"
  ];
  const HAS_FILE_IDS = ["uploadZone", "slotA", "slotB"];
  const HIDDEN_UPLOAD_IDS = ["uploadArea"];

  function isElVisible(el) {
    if (!el || el.hidden || (el.classList && el.classList.contains("hidden"))) return false;
    if (el.style && el.style.display === "none") return false;
    if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
      try {
        return window.getComputedStyle(el).display !== "none";
      } catch (_) {}
    }
    return Boolean(el.classList && el.classList.contains("active"));
  }

  function isWorkspaceActive() {
    for (let i = 0; i < WORKSPACE_IDS.length; i++) {
      const el = document.getElementById(WORKSPACE_IDS[i]);
      if (el && isElVisible(el)) return true;
    }
    for (let i = 0; i < HAS_FILE_IDS.length; i++) {
      const el = document.getElementById(HAS_FILE_IDS[i]);
      if (el && el.classList && el.classList.contains("has-file")) return true;
    }
    for (let i = 0; i < HIDDEN_UPLOAD_IDS.length; i++) {
      const el = document.getElementById(HIDDEN_UPLOAD_IDS[i]);
      if (el && (el.hidden || (el.style && el.style.display === "none"))) return true;
    }
    return false;
  }

  function disconnectWorkspaceObserver() {
    if (workspaceObserver) {
      workspaceObserver.disconnect();
      workspaceObserver = null;
    }
  }

  function pauseParticlesForFile() {
    if (particlesPausedByFile) return;
    particlesPausedByFile = true;
    disconnectWorkspaceObserver();
    document.documentElement.classList.add("fest-particles-paused");
    if (activeParticleEngine) {
      activeParticleEngine.stop();
      activeParticleEngine = null;
      activeParticleType = null;
    }
    const canvas = document.getElementById("festivalCanvas");
    if (canvas) canvas.style.display = "none";
  }

  function checkWorkspaceAndPause() {
    if (!particlesPausedByFile && isWorkspaceActive()) {
      pauseParticlesForFile();
      return true;
    }
    return false;
  }

  function observeToolWorkspaces() {
    if (particlesPausedByFile || workspaceObserver || typeof MutationObserver !== "function") return;
    if (checkWorkspaceAndPause()) return;

    const targets = [];
    WORKSPACE_IDS.concat(HAS_FILE_IDS, HIDDEN_UPLOAD_IDS).forEach((id) => {
      const el = document.getElementById(id);
      if (el && targets.indexOf(el) === -1) targets.push(el);
    });
    if (!targets.length) return;

    workspaceObserver = new MutationObserver(() => {
      checkWorkspaceAndPause();
    });
    targets.forEach((el) => {
      workspaceObserver.observe(el, {
        attributes: true,
        attributeFilter: ["class", "style", "hidden"]
      });
    });
  }

  function resumeParticles() {
    if (!particlesPausedByFile) return;
    particlesPausedByFile = false;
    document.documentElement.classList.remove("fest-particles-paused");
    if (lastAppliedConfig) {
      applyTheme(lastAppliedConfig);
    }
    observeToolWorkspaces();
  }

  function bindFileSelectionPause() {
    // Capture-phase listeners catch every tool's <input type="file"> and drag-and-drop
    document.addEventListener(
      "change",
      (e) => {
        const t = e.target;
        if (t && t.tagName === "INPUT" && t.type === "file" && t.files && t.files.length > 0) {
          pauseParticlesForFile();
        }
      },
      true
    );

    document.addEventListener(
      "drop",
      (e) => {
        const dt = e.dataTransfer;
        if (dt && dt.files && dt.files.length > 0) {
          pauseParticlesForFile();
        }
      },
      true
    );

    // Watch tool workspace visibility to also pause on IndexedDB session restore / recovery
    observeToolWorkspaces();
  }

  if (typeof window !== "undefined") {
    window.PDFMasterFestivalParticles = {
      pause: pauseParticlesForFile,
      resume: resumeParticles
    };
  }

  // Auto-init on DOM Ready
  bindFileSelectionPause();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      observeToolWorkspaces();
      syncTheme();
    });
  } else {
    syncTheme();
  }
})();
