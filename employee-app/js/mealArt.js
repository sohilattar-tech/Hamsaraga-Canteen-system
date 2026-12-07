/**
 * Bespoke crisp SVG meal illustrations for Dashboard tiles and GPay-style Step 4 badge.
 * Includes subtle animated steam wisps for Breakfast & Coffee / Tea to visually prove live rendering.
 */

const MEAL_SVGS = {
  Breakfast: `
    <svg class="meal-svg meal-svg-breakfast" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- Rising steam curls -->
      <g class="steam-group">
        <path class="steam-path steam-1" d="M56 54C50 45 62 36 55 27" stroke="#C4B699" stroke-width="3" stroke-linecap="round"/>
        <path class="steam-path steam-2" d="M80 48C74 38 87 30 80 20" stroke="#C4B699" stroke-width="3" stroke-linecap="round"/>
        <path class="steam-path steam-3" d="M104 54C98 45 110 36 103 27" stroke="#C4B699" stroke-width="3" stroke-linecap="round"/>
      </g>
      <!-- Plate shadow -->
      <ellipse cx="80" cy="116" rx="58" ry="16" fill="rgba(26,56,28,0.16)" />
      <!-- Dark green ceramic plate -->
      <ellipse cx="80" cy="108" rx="56" ry="22" fill="#2F5E34" />
      <ellipse cx="80" cy="106" rx="52" ry="19" fill="#3D7543" />
      <ellipse cx="80" cy="105" rx="41" ry="13.5" fill="#2A542E" />
      <!-- Two soft steamed idlis -->
      <g>
        <ellipse cx="64" cy="96" rx="20" ry="13" fill="#EAE3D2"/>
        <ellipse cx="64" cy="93" rx="19" ry="12" fill="#FAF6EB"/>
        <circle cx="57" cy="90" r="1.1" fill="#D5CCB8"/>
        <circle cx="66" cy="87" r="1" fill="#D5CCB8"/>
        <circle cx="71" cy="93" r="1.2" fill="#D5CCB8"/>
      </g>
      <g>
        <ellipse cx="96" cy="98" rx="20" ry="13" fill="#E6DFCD"/>
        <ellipse cx="96" cy="95" rx="19" ry="12" fill="#FFFDF7"/>
        <circle cx="89" cy="91" r="1.1" fill="#D5CCB8"/>
        <circle cx="99" cy="90" r="1" fill="#D5CCB8"/>
        <circle cx="104" cy="96" r="1.2" fill="#D5CCB8"/>
      </g>
    </svg>
  `,

  Lunch: `
    <svg class="meal-svg meal-svg-lunch" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g class="steam-group">
        <path class="steam-path steam-1" d="M62 46C57 38 67 31 61 23" stroke="#C4B699" stroke-width="2.6" stroke-linecap="round"/>
        <path class="steam-path steam-2" d="M96 44C91 36 101 29 95 21" stroke="#C4B699" stroke-width="2.6" stroke-linecap="round"/>
      </g>
      <!-- Thali shadow -->
      <circle cx="80" cy="96" r="56" fill="rgba(26,56,28,0.12)" />
      <!-- Steel / Cream rimmed thali plate -->
      <circle cx="80" cy="92" r="54" fill="#CBD5E1" stroke="#94A3B8" stroke-width="2.5"/>
      <circle cx="80" cy="92" r="47" fill="#E2E8F0"/>
      <!-- Banana leaf insert -->
      <circle cx="80" cy="92" r="43" fill="#3C8D40"/>
      <!-- Steamed rice mound -->
      <ellipse cx="78" cy="108" rx="20" ry="14" fill="#FFFFFF"/>
      <ellipse cx="78" cy="104" rx="16" ry="10" fill="#F8FAFC"/>
      <!-- Sambar / Dal katori -->
      <circle cx="56" cy="76" r="13" fill="#94A3B8"/>
      <circle cx="56" cy="76" r="10.5" fill="#EA580C"/>
      <circle cx="54" cy="74" r="2.5" fill="#FDBA74" opacity="0.65"/>
      <!-- Curd / Raita katori -->
      <circle cx="83" cy="68" r="11" fill="#94A3B8"/>
      <circle cx="83" cy="68" r="8.8" fill="#FFFBEB"/>
      <circle cx="83" cy="68" r="2" fill="#16A34A"/>
      <!-- Poriyal / Sabzi katori -->
      <circle cx="106" cy="80" r="12" fill="#94A3B8"/>
      <circle cx="106" cy="80" r="9.5" fill="#CA8A04"/>
      <!-- Papad / Chapati fold -->
      <ellipse cx="104" cy="106" rx="11" ry="8" transform="rotate(-18 104 106)" fill="#FDE68A" stroke="#D97706" stroke-width="1.2"/>
    </svg>
  `,

  Dinner: `
    <svg class="meal-svg meal-svg-dinner" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g class="steam-group">
        <path class="steam-path steam-1" d="M64 49C59 41 69 34 63 26" stroke="#C4B699" stroke-width="2.8" stroke-linecap="round"/>
        <path class="steam-path steam-2" d="M92 47C87 39 97 32 91 24" stroke="#C4B699" stroke-width="2.8" stroke-linecap="round"/>
      </g>
      <ellipse cx="80" cy="116" rx="56" ry="15" fill="rgba(26,56,28,0.14)"/>
      <!-- Warm dark slate dinner plate -->
      <ellipse cx="80" cy="100" rx="52" ry="30" fill="#1E293B"/>
      <ellipse cx="80" cy="98" rx="46" ry="25" fill="#334155"/>
      <ellipse cx="80" cy="98" rx="40" ry="20" fill="#F8FAFC"/>
      <!-- Two warm rotis / chapatis -->
      <circle cx="67" cy="98" r="17" fill="#E6B87D" stroke="#C99352" stroke-width="1.5"/>
      <circle cx="63" cy="95" r="2.2" fill="#A16207" opacity="0.55"/>
      <circle cx="71" cy="102" r="1.8" fill="#A16207" opacity="0.45"/>
      <circle cx="75" cy="94" r="16" fill="#ECC38A" stroke="#C99352" stroke-width="1.5"/>
      <circle cx="79" cy="91" r="2" fill="#A16207" opacity="0.5"/>
      <!-- Rich curry bowl -->
      <ellipse cx="101" cy="96" rx="15" ry="12" fill="#94A3B8"/>
      <ellipse cx="101" cy="95" rx="12.5" ry="9.5" fill="#C2410C"/>
      <circle cx="98" cy="94" r="2.3" fill="#22C55E"/>
      <circle cx="104" cy="96" r="1.8" fill="#FDE047"/>
    </svg>
  `,

  "Coffee / Tea": `
    <svg class="meal-svg meal-svg-coffee" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- Rising steam curls -->
      <g class="steam-group">
        <path class="steam-path steam-1" d="M64 50C58 41 70 32 63 23" stroke="#C4B699" stroke-width="3" stroke-linecap="round"/>
        <path class="steam-path steam-2" d="M80 45C74 35 87 27 80 17" stroke="#C4B699" stroke-width="3" stroke-linecap="round"/>
        <path class="steam-path steam-3" d="M96 50C90 41 102 32 95 23" stroke="#C4B699" stroke-width="3" stroke-linecap="round"/>
      </g>
      <!-- Saucer / davara shadow -->
      <ellipse cx="80" cy="124" rx="44" ry="11" fill="rgba(26,56,28,0.14)"/>
      <!-- Steel Davara saucer -->
      <path d="M44 106 C44 122, 116 122, 116 106 Z" fill="#94A3B8"/>
      <ellipse cx="80" cy="106" rx="36" ry="9" fill="#CBD5E1"/>
      <ellipse cx="80" cy="106" rx="28" ry="6" fill="#64748B"/>
      <!-- Classic steel filter-coffee tumbler -->
      <path d="M55 62 L61 110 C61 114, 99 114, 99 110 L105 62 Z" fill="#E2E8F0" stroke="#94A3B8" stroke-width="2"/>
      <path d="M58 64 L63 108 L74 109 L71 64 Z" fill="#FFFFFF" opacity="0.45"/>
      <!-- Frothy Coffee / Chai inside -->
      <ellipse cx="80" cy="63" rx="25" ry="7.5" fill="#78350F"/>
      <ellipse cx="80" cy="62.5" rx="22" ry="5.5" fill="#B45309"/>
      <ellipse cx="76" cy="62" rx="10" ry="2.6" fill="#FDE68A" opacity="0.6"/>
      <!-- Cup rim -->
      <ellipse cx="80" cy="62" rx="25" ry="7.5" stroke="#CBD5E1" stroke-width="2.5"/>
    </svg>
  `,
};

export function getMealSvg(category) {
  return MEAL_SVGS[category] || MEAL_SVGS.Lunch;
}
