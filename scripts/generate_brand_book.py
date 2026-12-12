#!/usr/bin/env python3
"""
WEEV Brand Guidelines Book Generator · Production Edition (26 Spreads · 16:9 Landscape)
Version 3.1 · December 2026
"""

import os
import re
import subprocess
import json
from pathlib import Path

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML_OUTPUT = os.path.join(REPO_ROOT, "preview", "weev-brand-guidelines-book.html")
PDF_OUTPUT = os.path.join(REPO_ROOT, "preview", "WEEV-Brand-Guidelines-v3.1.pdf")
VECTORCRAFT_OUTPUT = os.path.join(REPO_ROOT, "preview", "weev-brand-guidelines.vectorcraft")

def icon(name, size=18, color="currentColor", stroke=2.0):
    icons = {
        "check": '<polyline points="20 6 9 17 4 12"></polyline>',
        "x": '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>',
        "shield": '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>',
        "shield-check": '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="m9 12 2 2 4-4"></path>',
        "lock": '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>',
        "sparkles": '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"></path>',
        "feather": '<path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"></path><line x1="16" y1="8" x2="2" y2="22"></line><line x1="17.5" y1="15" x2="9" y2="15"></line>',
        "heart-handshake": '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path>',
        "alert-triangle": '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>',
        "award": '<circle cx="12" cy="8" r="7"></circle><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline>',
        "hash": '<line x1="4" y1="9" x2="20" y2="9"></line><line x1="4" y1="15" x2="20" y2="15"></line><line x1="10" y1="3" x2="8" y2="21"></line><line x1="16" y1="3" x2="14" y2="21"></line>',
        "smartphone": '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"></rect><path d="M12 18h.01"></path>',
        "layers": '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.9a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"></path><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"></path><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"></path>',
        "calendar": '<rect width="18" height="18" x="3" y="4" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>',
        "camera": '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"></path><circle cx="12" cy="13" r="3"></circle>',
        "file-text": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path><path d="M14 2v4a2 2 0 0 0 2 2h4"></path><path d="M10 9H8"></path><path d="M16 13H8"></path><path d="M16 17H8"></path>',
        "eye": '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle>',
        "printer": '<polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect width="12" height="8" x="6" y="14"></rect>',
        "arrow-right": '<line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline>',
        "compass": '<circle cx="12" cy="12" r="10"></circle><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon>',
        "star": '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>',
        "maximize-2": '<polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line>'
    }
    body = icons.get(name, '<circle cx="12" cy="12" r="10"></circle>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" stroke-width="{stroke}" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-{name}">{body}</svg>'

# Raw SVG paths for WEEV Wordmark
WEEV_W_BODY_D = "M1444.0,3007.3C1414.4,3004.3 1396.1,2991.1 1351.6,2940.7C1329.2,2915.4 1329.9,2915.4 1309.9,2937.7C1261.5,2991.6 1242.9,3005.0 1214.0,3006.7C1178.1,3008.8 1154.7,2990.7 1092.1,2912.6C953.1,2738.9 933.6,2601.2 1037.8,2529.2C1103.4,2483.9 1214.1,2504.9 1224.0,2564.5C1229.6,2597.8 1203.1,2616.7 1169.9,2603.2C1140.4,2591.3 1118.6,2592.4 1098.9,2606.9C1048.5,2644.1 1077.2,2735.6 1176.9,2855.5C1205.4,2889.7 1205.4,2889.7 1226.6,2867.0C1265.0,2825.8 1264.8,2826.2 1255.5,2808.8C1213.4,2730.2 1202.6,2682.9 1217.0,2639.7C1252.2,2534.1 1383.9,2523.0 1433.0,2621.5C1456.6,2668.7 1449.2,2723.0 1409.0,2798.0C1395.6,2823.0 1395.6,2823.3 1416.8,2847.1C1451.3,2885.7 1454.3,2886.9 1470.8,2868.0C1553.7,2773.6 1595.4,2687.6 1581.9,2638.7C1571.2,2600.2 1533.7,2585.3 1490.5,2602.3C1463.9,2612.8 1446.7,2607.9 1437.2,2587.2C1425.6,2561.7 1444.8,2531.4 1483.1,2514.8C1559.2,2482.1 1652.3,2524.8 1678.9,2604.7C1704.1,2680.0 1670.3,2777.4 1576.4,2900.5C1511.9,2985.2 1479.8,3011.0 1444.0,3007.3ZM1336.3,2717.4C1344.3,2709.4 1354.4,2677.2 1352.5,2665.7C1349.8,2649.7 1335.8,2640.6 1321.3,2645.4C1302.4,2651.7 1301.2,2671.7 1317.6,2704.7C1325.2,2720.1 1330.2,2723.5 1336.3,2717.4Z"
WEEV_W_BODY_SOLID_D = "M1444.0,3007.3C1414.4,3004.3 1396.1,2991.1 1351.6,2940.7C1329.2,2915.4 1329.9,2915.4 1309.9,2937.7C1261.5,2991.6 1242.9,3005.0 1214.0,3006.7C1178.1,3008.8 1154.7,2990.7 1092.1,2912.6C953.1,2738.9 933.6,2601.2 1037.8,2529.2C1103.4,2483.9 1214.1,2504.9 1224.0,2564.5C1229.6,2597.8 1203.1,2616.7 1169.9,2603.2C1140.4,2591.3 1118.6,2592.4 1098.9,2606.9C1048.5,2644.1 1077.2,2735.6 1176.9,2855.5C1205.4,2889.7 1205.4,2889.7 1226.6,2867.0C1265.0,2825.8 1264.8,2826.2 1255.5,2808.8C1213.4,2730.2 1202.6,2682.9 1217.0,2639.7C1252.2,2534.1 1383.9,2523.0 1433.0,2621.5C1456.6,2668.7 1449.2,2723.0 1409.0,2798.0C1395.6,2823.0 1395.6,2823.3 1416.8,2847.1C1451.3,2885.7 1454.3,2886.9 1470.8,2868.0C1553.7,2773.6 1595.4,2687.6 1581.9,2638.7C1571.2,2600.2 1533.7,2585.3 1490.5,2602.3C1463.9,2612.8 1446.7,2607.9 1437.2,2587.2C1425.6,2561.7 1444.8,2531.4 1483.1,2514.8C1559.2,2482.1 1652.3,2524.8 1678.9,2604.7C1704.1,2680.0 1670.3,2777.4 1576.4,2900.5C1511.9,2985.2 1479.8,3011.0 1444.0,3007.3Z"
WEEV_W_BORDER_D = "M1435.8,3004.5C1418.4,3000.6 1405.6,2991.1 1377.1,2961.0C1314.2,2894.6 1274.1,2840.0 1243.1,2778.5C1200.8,2694.6 1202.9,2641.8 1250.4,2593.2C1279.3,2563.6 1293.5,2557.5 1305.2,2569.7C1312.1,2576.8 1312.1,2577.9 1304.9,2592.5C1279.2,2644.9 1314.6,2732.5 1405.2,2840.6C1454.8,2899.7 1479.7,2916.7 1514.9,2915.8C1526.9,2915.5 1528.0,2915.9 1535.8,2924.4C1543.1,2932.3 1542.3,2934.5 1524.5,2955.0C1487.5,2997.6 1463.9,3010.8 1435.8,3004.5Z"
WEEV_W_RIBBON_D = "M1435.0,2991.5C1417.6,2987.6 1406.5,2978.9 1374.1,2944.0C1287.0,2850.4 1228.6,2746.6 1226.2,2681.4C1224.7,2638.2 1248.9,2596.0 1285.5,2578.4C1299.8,2571.4 1301.4,2573.9 1293.2,2590.3C1266.0,2644.8 1299.8,2730.3 1392.2,2840.6C1448.6,2907.9 1476.4,2928.3 1511.9,2928.4C1533.4,2928.5 1533.5,2928.8 1518.2,2947.3C1486.2,2985.8 1463.4,2997.9 1435.0,2991.5Z"

def raw_w_mark_svg(ink="#2E1741", pink="#DB619B"):
    return f"""<g id="w-mark">
      <path d="{WEEV_W_BODY_D}" fill="{ink}" fill-rule="evenodd"/>
      <path d="{WEEV_W_BORDER_D}" fill="{ink}" fill-rule="evenodd"/>
      <path d="{WEEV_W_RIBBON_D}" fill="{pink}" fill-rule="evenodd"/>
    </g>"""

def raw_eev_svg(ink="#2E1741"):
    return f"""<g id="eev">
      <clipPath id="ec1933"><ellipse cx="1933.5" cy="2772.0" rx="229.5" ry="237.0"/></clipPath>
      <path d="M2119.0,2772.0 A185.5,193.0 0 1 0 2089.1,2877.1" fill="none" stroke="{ink}" stroke-width="88.0" stroke-linecap="butt"/>
      <circle cx="2089.1" cy="2877.1" r="44.0" fill="{ink}"/>
      <rect x="1660.0" y="2733.5" width="547.0" height="77.0" fill="{ink}" clip-path="url(#ec1933)"/>
      <clipPath id="ec2436"><ellipse cx="2436.5" cy="2772.0" rx="229.5" ry="237.0"/></clipPath>
      <path d="M2622.0,2772.0 A185.5,193.0 0 1 0 2592.1,2877.1" fill="none" stroke="{ink}" stroke-width="88.0" stroke-linecap="butt"/>
      <circle cx="2592.1" cy="2877.1" r="44.0" fill="{ink}"/>
      <rect x="2163.0" y="2733.5" width="547.0" height="77.0" fill="{ink}" clip-path="url(#ec2436)"/>
      <path d="M2735.6,2591.5 L2908.5,2954.5 L3081.4,2591.5" fill="none" stroke="{ink}" stroke-width="101.0" stroke-linecap="round" stroke-linejoin="round"/>
    </g>"""

def full_wordmark_svg(ink="#2E1741", pink="#DB619B", width=400):
    height = int(width * 681 / 2333)
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="886 2418 2333 681" width="{width}" height="{height}">
      {raw_w_mark_svg(ink, pink)}
      {raw_eev_svg(ink)}
    </svg>"""

# Misuse SVGs for Slide 12
def misuse_01_stretched():
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="886 2418 2333 681" width="220" height="48" style="transform: scaleX(1.42) scaleY(0.70); transform-origin: center;">
      {raw_w_mark_svg('#2E1741', '#DB619B')}
      {raw_eev_svg('#2E1741')}
    </svg>"""

def misuse_02_oversized_w():
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="886 2260 2333 840" width="220" height="75">
      <g transform="translate(-160, -320) scale(1.46)" transform-origin="1250 2700">
        {raw_w_mark_svg('#2E1741', '#DB619B')}
      </g>
      {raw_eev_svg('#2E1741')}
    </svg>"""

def misuse_03_blind_hole():
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="886 2418 2333 681" width="220" height="64">
      <g id="w-mark">
        <path d="{WEEV_W_BODY_SOLID_D}" fill="#2E1741" fill-rule="evenodd"/>
        <path d="{WEEV_W_BORDER_D}" fill="#2E1741" fill-rule="evenodd"/>
        <path d="{WEEV_W_RIBBON_D}" fill="#DB619B" fill-rule="evenodd"/>
      </g>
      <g id="eev">
        <ellipse cx="1933.5" cy="2772.0" rx="229.5" ry="237.0" fill="#2E1741"/>
        <ellipse cx="2436.5" cy="2772.0" rx="229.5" ry="237.0" fill="#2E1741"/>
        <path d="M2735.6,2591.5 L2908.5,2954.5 L3081.4,2591.5" fill="none" stroke="#2E1741" stroke-width="101.0" stroke-linecap="round"/>
      </g>
    </svg>"""

def misuse_04_broken_loop():
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="886 2418 2333 681" width="220" height="64">
      <g id="w-mark-broken">
        <path d="M1200,3000 C1080,2800 980,2580 1200,2480 C1340,2420 1440,2680 1300,2880 C1250,2950 1400,2950 1500,2700 C1550,2550 1650,2500 1680,2650 C1700,2800 1550,3000 1450,3000 Z" fill="#2E1741"/>
        <path d="M1280,2880 C1340,2720 1440,2720 1500,2880" fill="none" stroke="#DB619B" stroke-width="64"/>
      </g>
      {raw_eev_svg('#2E1741')}
    </svg>"""

def misuse_05_drop_shadow():
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="886 2418 2333 681" width="220" height="64" style="filter: drop-shadow(0 14px 8px rgba(0,0,0,0.92)) drop-shadow(0 4px 4px rgba(0,0,0,0.75));">
      {raw_w_mark_svg('#2E1741', '#DB619B')}
      {raw_eev_svg('#2E1741')}
    </svg>"""

def misuse_06_event_bias():
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="700 2418 2600 681" width="240" height="64">
      {raw_w_mark_svg('#2E1741', '#DB619B')}
      {raw_eev_svg('#2E1741')}
      <g transform="translate(3050, 2600) scale(1.6)">
        <circle cx="20" cy="40" r="35" fill="none" stroke="#E8B536" stroke-width="12"/>
        <circle cx="50" cy="30" r="35" fill="none" stroke="#E8B536" stroke-width="12"/>
        <polygon points="50, -5 60, 10 40, 10" fill="#38BDF8"/>
      </g>
    </svg>"""

# Global CSS styles
CSS_STYLES = """
:root {
  --aubergine: #2E1741;
  --aubergine-dark: #1E0E2C;
  --plum-deep: #14081E;
  --pink: #DB619B;
  --pink-text: #A8336C;
  --pink-wash: #FCEFF5;
  --gold: #E8B536;
  --gold-text: #7E5A0C;
  --gold-wash: #FBF3DC;
  --linen: #FAF7EF;
  --linen-card: #FFFFFF;
  --white: #FFFFFF;
  --ink: #2E1741;
  --body: #4A3A57;
  --muted: #6E6278;
  --border: #E8DFEB;
  --border-subtle: rgba(46, 23, 65, 0.08);
  --border-dark: rgba(255, 255, 255, 0.12);
  --green-ok: #10B981;
  --green-wash: #ECFDF5;
  --red-no: #EF4444;
  --red-wash: #FEF2F2;
  --font-ui: 'Nunito', system-ui, -apple-system, sans-serif;
  --font-kad: 'Fraunces', Georgia, serif;
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;
  --font-label: 'Nunito', system-ui, sans-serif;
  --shadow-sm: 0 1px 3px rgba(46, 23, 65, 0.04);
  --shadow-md: 0 4px 14px rgba(46, 23, 65, 0.06);
  --shadow-lg: 0 10px 30px rgba(46, 23, 65, 0.08);
  --shadow-card: 0 2px 6px rgba(46,23,65,0.03), 0 10px 24px rgba(46,23,65,0.05);
  --shadow-clay: inset 0 2px 4px rgba(255,255,255,0.6), 0 10px 24px rgba(46,23,65,0.08), 0 2px 6px rgba(46,23,65,0.04);
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: var(--font-ui);
  background-color: #0E0714;
  color: var(--ink);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* Page Setup for 16:9 Landscape Print & Presentation */
@page {
  size: 1440px 810px;
  margin: 0;
}

@media print {
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    background: transparent !important;
  }
  .deck-nav {
    display: none !important;
  }
  .deck-container {
    padding: 0 !important;
    margin: 0 !important;
    display: block !important;
    gap: 0 !important;
  }
  .slide {
    page-break-after: always !important;
    page-break-inside: avoid !important;
    box-shadow: none !important;
    border: none !important;
    margin: 0 !important;
    width: 1440px !important;
    height: 810px !important;
  }
  .slide:last-child {
    page-break-after: avoid !important;
  }
}

.deck-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32px;
  padding: 32px 0 120px 0;
}

.slide {
  width: 1440px;
  height: 810px;
  overflow: hidden;
  position: relative;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.45);
  border-radius: 4px;
}

/* Color Themes */
.theme-linen {
  background-color: var(--linen);
  color: var(--ink);
}

.theme-dark {
  background: radial-gradient(100% 120% at 50% 0%, #2A123C 0%, #170A22 70%, #0F0516 100%);
  color: var(--linen);
}

.theme-plum {
  background: linear-gradient(135deg, #2E1741 0%, #200E2F 100%);
  color: var(--linen);
}

.theme-cad {
  background-color: #0A111E;
  color: #E2E8F0;
  background-image: 
    linear-gradient(to right, rgba(56, 189, 248, 0.07) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(56, 189, 248, 0.07) 1px, transparent 1px);
  background-size: 24px 24px;
}

/* Header & Footer Components */
.slide-header {
  height: 64px;
  padding: 0 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--border-subtle);
  flex-shrink: 0;
}

.theme-dark .slide-header,
.theme-plum .slide-header {
  border-bottom: 1px solid var(--border-dark);
}

.theme-cad .slide-header {
  border-bottom: 1px solid rgba(56, 189, 248, 0.2);
}

.slide-meta-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.chapter-tag {
  font-family: var(--font-ui);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.01em;
  text-transform: uppercase;
  color: var(--pink-text);
  padding: 4px 12px;
  background: var(--pink-wash);
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.theme-dark .chapter-tag,
.theme-plum .chapter-tag {
  background: rgba(219, 97, 155, 0.18);
  color: #F8B4D4;
}

.theme-cad .chapter-tag {
  background: rgba(56, 189, 248, 0.15);
  color: #38BDF8;
}

.section-title {
  font-family: var(--font-ui);
  font-size: 14px;
  font-weight: 700;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.theme-dark .section-title,
.theme-plum .section-title {
  color: rgba(250, 247, 239, 0.65);
}

.theme-cad .section-title {
  color: #94A3B8;
  font-family: var(--font-ui);
}

.slide-meta-right {
  font-family: var(--font-ui);
  font-size: 13px;
  font-weight: 700;
  color: var(--muted);
}

.theme-dark .slide-meta-right,
.theme-plum .slide-meta-right {
  color: rgba(250, 247, 239, 0.5);
}

.theme-cad .slide-meta-right {
  color: #38BDF8;
}

.slide-body {
  flex: 1;
  padding: 36px 56px 40px 56px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.slide-footer {
  height: 48px;
  padding: 0 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-top: 1px solid var(--border-subtle);
  font-size: 12px;
  font-family: var(--font-ui);
  font-weight: 600;
  color: var(--muted);
  flex-shrink: 0;
}

.theme-dark .slide-footer,
.theme-plum .slide-footer {
  border-top: 1px solid var(--border-dark);
  color: rgba(250, 247, 239, 0.45);
}

.theme-cad .slide-footer {
  border-top: 1px solid rgba(56, 189, 248, 0.2);
  color: #64748B;
}

/* Typography Scale */
.display-title {
  font-family: var(--font-ui);
  font-size: 38px;
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -0.015em;
  color: var(--ink);
  margin-bottom: 8px;
}

.theme-dark .display-title,
.theme-plum .display-title {
  color: #FFFFFF;
}

.lead-text {
  font-size: 15px;
  line-height: 1.5;
  color: var(--body);
  max-width: 960px;
  margin-bottom: 24px;
}

.theme-dark .lead-text,
.theme-plum .lead-text {
  color: rgba(250, 247, 239, 0.8);
}

/* Navigation Overlay */
.deck-nav {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(30, 14, 44, 0.94);
  backdrop-filter: blur(12px);
  padding: 10px 20px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.4);
  border: 1px solid rgba(255,255,255,0.15);
  z-index: 9999;
  color: #FFFFFF;
}

.deck-nav button {
  background: rgba(255,255,255,0.1);
  border: 1px solid rgba(255,255,255,0.18);
  color: #FFFFFF;
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s;
}

.deck-nav button:hover {
  background: var(--pink);
  border-color: var(--pink);
}

.deck-nav .counter {
  font-family: var(--font-mono);
  font-size: 13px;
  color: #E8DFEB;
  min-width: 110px;
  text-align: center;
}
"""

# Slide 01: Cover Spread
def slide_01_cover():
    return f"""
    <section class="slide theme-dark" id="slide-1">
      <div class="slide-header" style="border: none;">
        <div class="chapter-tag">{icon('shield-check', 14, '#F8B4D4')} Brand Guidelines Edition 3.1</div>
        <div class="slide-meta-right">December 2026</div>
      </div>
      <div class="slide-body" style="justify-content: center; align-items: center; text-align: center; padding-bottom: 70px;">
        <div style="margin-bottom: 24px; filter: drop-shadow(0 16px 32px rgba(0,0,0,0.5));">
          <img src="logos/final/svg/weev-logo-primary-white.svg" alt="WEEV Master Logo" style="height: 180px; width: auto;" />
        </div>
        <div style="display: inline-flex; align-items: center; gap: 8px; padding: 6px 16px; background: rgba(232, 181, 54, 0.12); border: 1px solid rgba(232, 181, 54, 0.35); border-radius: 999px; margin-bottom: 24px;">
          {icon('shield-check', 16, '#E8B536')}
          <span style="font-family: var(--font-ui); font-size: 13px; font-weight: 700; color: #F7D788;">Malaysia Matrimonial Escrow Platform</span>
        </div>
        <h1 style="font-family: var(--font-kad); font-size: 54px; font-weight: 700; line-height: 1.15; color: #FFFFFF; max-width: 980px; margin-bottom: 16px;">
          Setiap Detik Terjalin Indah
        </h1>
        <p style="font-size: 18px; color: rgba(250, 247, 239, 0.85); max-width: 720px; line-height: 1.6; margin: 0 auto 32px auto;">
          The canonical brand architecture, mathematical vector blueprint, WCAG 2.2 color tokens, and product design rules for WEEV.
        </p>
        <div style="display: flex; gap: 16px; justify-content: center; font-family: var(--font-ui); font-size: 12px; font-weight: 600; color: rgba(250, 247, 239, 0.7);">
          <span style="padding: 6px 14px; background: rgba(255,255,255,0.06); border-radius: 6px; border: 1px solid rgba(255,255,255,0.1);">{icon('layers', 14, '#DB619B')} 26 Brand Spreads</span>
          <span style="padding: 6px 14px; background: rgba(255,255,255,0.06); border-radius: 6px; border: 1px solid rgba(255,255,255,0.1);">{icon('award', 14, '#E8B536')} Official Identity Guidelines</span>
          <span style="padding: 6px 14px; background: rgba(255,255,255,0.06); border-radius: 6px; border: 1px solid rgba(255,255,255,0.1);">{icon('check', 14, '#38BDF8')} Master Asset Collection</span>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Version 3.1 · December 2026</span>
      </div>
    </section>
    """

# Slide 02: Table of Contents (Redesigned Editorial Index Matrix)
def slide_02_toc():
    return f"""
    <section class="slide theme-linen" id="slide-2">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('layers', 13, 'var(--pink)')} 00 // ARCHITECTURE</span>
          <span class="section-title">Table of Contents</span>
        </div>
        <div class="slide-meta-right">02 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">Twenty-Six Spreads. Six Functional Domains.</h1>
        <p class="lead-text">Specification, not decoration. Every token, asset, and constraint in this book is locked, mathematically audited, and verifiable in production code.</p>
        
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 4px;">
          <!-- PART 01 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; box-shadow: var(--shadow-sm); border-top: 4px solid var(--aubergine);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
              <span style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--aubergine); letter-spacing: 0.06em;">PART 01 · FOUNDATION</span>
              <span style="font-family: var(--font-ui); font-size: 11px; font-weight: 600; color: var(--muted); background: var(--linen); padding: 3px 8px; border-radius: 4px;">P.03–05</span>
            </div>
            <ul style="list-style: none; display: flex; flex-direction: column; gap: 8px; font-size: 13px;">
              <li style="display: flex; justify-content: space-between; border-bottom: 1px dashed var(--border); padding-bottom: 4px;">
                <span style="font-weight: 600; color: var(--ink);">03 // The WEEV Story</span>
                <span style="color: var(--muted); font-size: 12px;">Purpose &amp; Ethos</span>
              </li>
              <li style="display: flex; justify-content: space-between; border-bottom: 1px dashed var(--border); padding-bottom: 4px;">
                <span style="font-weight: 600; color: var(--ink);">04 // Brand Architecture</span>
                <span style="color: var(--muted); font-size: 12px;">Tagline &amp; Pillars</span>
              </li>
              <li style="display: flex; justify-content: space-between; padding-bottom: 2px;">
                <span style="font-weight: 600; color: var(--ink);">05 // Editorial Voice</span>
                <span style="color: var(--muted); font-size: 12px;">The 5 Tone Pillars</span>
              </li>
            </ul>
          </div>

          <!-- PART 02 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; box-shadow: var(--shadow-sm); border-top: 4px solid var(--pink);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
              <span style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--pink-text); letter-spacing: 0.06em;">PART 02 · LOGOMARK &amp; IDENTITY</span>
              <span style="font-family: var(--font-mono); font-size: 11px; color: var(--muted); background: var(--pink-wash); padding: 2px 8px; border-radius: 4px;">P.06–13</span>
            </div>
            <ul style="list-style: none; display: flex; flex-direction: column; gap: 5px; font-size: 12px;">
              <li style="display: flex; justify-content: space-between;"><span style="font-weight: 600;">06 // Master Lockup</span> <span style="color: var(--muted);">Primary Stack</span></li>
              <li style="display: flex; justify-content: space-between;"><span style="font-weight: 600;">07 // CAD Blueprint</span> <span style="color: var(--muted);">33° e-Cut Coordinates</span></li>
              <li style="display: flex; justify-content: space-between;"><span style="font-weight: 600;">08 // Tempa Mascot</span> <span style="color: var(--muted);">Burung Tempua</span></li>
              <li style="display: flex; justify-content: space-between;"><span style="font-weight: 700; color: var(--pink-text);">09 // Tempa 11-Pose Suite</span> <span style="color: var(--pink-text);">New in v3.1</span></li>
              <li style="display: flex; justify-content: space-between;"><span style="font-weight: 600;">10 // 6 System Formats</span> <span style="color: var(--muted);">Full System Hierarchy</span></li>
              <li style="display: flex; justify-content: space-between;"><span style="font-weight: 600;">11 // Dark Canvas Invert</span> <span style="color: var(--muted);">-white Specifications</span></li>
              <li style="display: flex; justify-content: space-between;"><span style="font-weight: 600;">12 // Clear Space</span> <span style="color: var(--muted);">e-Height &amp; Minimums</span></li>
              <li style="display: flex; justify-content: space-between;"><span style="font-weight: 600; color: var(--red-no);">13 // Prohibited Misuse</span> <span style="color: var(--red-no);">6 Red Cards</span></li>
            </ul>
          </div>

          <!-- PART 03 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; box-shadow: var(--shadow-sm); border-top: 4px solid var(--gold);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
              <span style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--gold-text); letter-spacing: 0.06em;">PART 03 · COLOR SCIENCE</span>
              <span style="font-family: var(--font-mono); font-size: 11px; color: var(--muted); background: var(--gold-wash); padding: 2px 8px; border-radius: 4px;">P.14–16</span>
            </div>
            <ul style="list-style: none; display: flex; flex-direction: column; gap: 8px; font-size: 13px;">
              <li style="display: flex; justify-content: space-between; border-bottom: 1px dashed var(--border); padding-bottom: 4px;">
                <span style="font-weight: 600; color: var(--ink);">14 // Primary Palette</span>
                <span style="color: var(--muted); font-size: 12px;">60-30-8-2 Rule</span>
              </li>
              <li style="display: flex; justify-content: space-between; border-bottom: 1px dashed var(--border); padding-bottom: 4px;">
                <span style="font-weight: 600; color: var(--ink);">15 // Celebration Tokens</span>
                <span style="color: var(--muted); font-size: 12px;">Accent Chemistry</span>
              </li>
              <li style="display: flex; justify-content: space-between; padding-bottom: 2px;">
                <span style="font-weight: 600; color: var(--ink);">16 // WCAG 2.2 Matrix</span>
                <span style="color: var(--muted); font-size: 12px;">AAA Tested Ratios</span>
              </li>
            </ul>
          </div>

          <!-- PART 04 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; box-shadow: var(--shadow-sm); border-top: 4px solid var(--aubergine);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
              <span style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--aubergine); letter-spacing: 0.06em;">PART 04 · TYPOGRAPHY</span>
              <span style="font-family: var(--font-ui); font-size: 11px; font-weight: 600; color: var(--muted); background: var(--linen); padding: 3px 8px; border-radius: 4px;">P.17–18</span>
            </div>
            <ul style="list-style: none; display: flex; flex-direction: column; gap: 8px; font-size: 13px;">
              <li style="display: flex; justify-content: space-between; border-bottom: 1px dashed var(--border); padding-bottom: 4px;">
                <span style="font-weight: 600; color: var(--ink);">17 // Nunito System Specimen</span>
                <span style="color: var(--muted); font-size: 12px;">Product UI &amp; Scale</span>
              </li>
              <li style="display: flex; justify-content: space-between; padding-bottom: 2px;">
                <span style="font-weight: 600; color: var(--ink);">18 // Fraunces Display Serif</span>
                <span style="color: var(--muted); font-size: 12px;">Kad Jemputan Elegance</span>
              </li>
            </ul>
          </div>

          <!-- PART 05 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; box-shadow: var(--shadow-sm); border-top: 4px solid var(--pink);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
              <span style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--pink-text); letter-spacing: 0.06em;">PART 05 · ASSETS &amp; MEDIA</span>
              <span style="font-family: var(--font-mono); font-size: 11px; color: var(--muted); background: var(--pink-wash); padding: 2px 8px; border-radius: 4px;">P.19–22</span>
            </div>
            <ul style="list-style: none; display: flex; flex-direction: column; gap: 6px; font-size: 12.5px;">
              <li style="display: flex; justify-content: space-between; border-bottom: 1px dashed var(--border); padding-bottom: 4px;">
                <span style="font-weight: 600; color: var(--ink);">19 // 3D Claymorphic Icons</span>
                <span style="color: var(--muted); font-size: 12px;">10 Categories</span>
              </li>
              <li style="display: flex; justify-content: space-between; border-bottom: 1px dashed var(--border); padding-bottom: 4px;">
                <span style="font-weight: 600; color: var(--ink);">20 // Photography Standard</span>
                <span style="color: var(--muted); font-size: 12px;">Malaysian Authenticity</span>
              </li>
              <li style="display: flex; justify-content: space-between; border-bottom: 1px dashed var(--border); padding-bottom: 4px;">
                <span style="font-weight: 600; color: var(--ink);">21 // 60fps Logo Motion</span>
                <span style="color: var(--muted); font-size: 12px;">Continuous Weave</span>
              </li>
              <li style="display: flex; justify-content: space-between; padding-bottom: 2px;">
                <span style="font-weight: 700; color: var(--pink-text);">22 // Songket Weave Pattern</span>
                <span style="color: var(--pink-text); font-size: 12px;">New in v3.1</span>
              </li>
            </ul>
          </div>

          <!-- PART 06 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; box-shadow: var(--shadow-sm); border-top: 4px solid var(--gold);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
              <span style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--gold-text); letter-spacing: 0.06em;">PART 06 · PRODUCT &amp; SECURITY</span>
              <span style="font-family: var(--font-mono); font-size: 11px; color: var(--muted); background: var(--gold-wash); padding: 2px 8px; border-radius: 4px;">P.23–26</span>
            </div>
            <ul style="list-style: none; display: flex; flex-direction: column; gap: 6px; font-size: 12.5px;">
              <li style="display: flex; justify-content: space-between;"><span style="font-weight: 600;">23 // Mobile Interface</span> <span style="color: var(--muted);">iPhone 16 Mockup</span></li>
              <li style="display: flex; justify-content: space-between;"><span style="font-weight: 600;">24 // Multi-Role Portals</span> <span style="color: var(--muted);">Pengantin / Vendor</span></li>
              <li style="display: flex; justify-content: space-between;"><span style="font-weight: 700; color: var(--gold-text);">25 // "Disahkan WEEV"</span> <span style="color: var(--gold-text);">Official SVG Kit</span></li>
              <li style="display: flex; justify-content: space-between;"><span style="font-weight: 600;">26 // Brand Lock Ledger</span> <span style="color: var(--muted);">SHA-256 Receipts</span></li>
            </ul>
          </div>
        </div>

        <div style="margin-top: 20px; padding: 12px 20px; background: #FFFFFF; border: 1px solid var(--border); border-radius: 8px; display: flex; justify-content: space-between; align-items: center; font-family: var(--font-mono); font-size: 11px; color: var(--muted);">
          <span>Design Direction: Fahi UX · Updated: December 2026 (v3.1)</span>
          <span style="color: var(--green-ok); font-weight: 700;">{icon('shield-check', 14, 'var(--green-ok)')} 61 Locked Brand Assets + 11 Tempa Poses + Songket Kit</span>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Table of Contents · Page 02</span>
      </div>
    </section>
    """

# Slide 03: The WEEV Story (High-Impact Editorial Spread)
def slide_03_story():
    return f"""
    <section class="slide theme-linen" id="slide-3">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('feather', 13, 'var(--pink)')} PART 01 // FOUNDATION</span>
          <span class="section-title">The WEEV Story</span>
        </div>
        <div class="slide-meta-right">03 / 24</div>
      </div>
      <div class="slide-body">
        <div style="display: grid; grid-template-columns: 440px 1fr; gap: 36px; height: 100%;">
          <!-- Left Column: Manifesto Card -->
          <div style="background: var(--aubergine); color: #FFFFFF; border-radius: 16px; padding: 36px 32px; display: flex; flex-direction: column; justify-content: space-between; box-shadow: var(--shadow-lg);">
            <div>
              <div style="font-family: var(--font-mono); font-size: 11px; color: var(--pink); font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 20px;">
                MANIFESTO · THE WEEV PROMISE
              </div>
              <blockquote style="font-family: var(--font-kad); font-size: 26px; line-height: 1.35; font-style: italic; color: #FAF7EF; margin-bottom: 24px;">
                "In Malaysia, a wedding is never just a single day's event — it is the weaving of two families, honor, and a lifetime covenant."
              </blockquote>
              <p style="font-size: 14px; line-height: 1.6; color: rgba(250, 247, 239, 0.82);">
                WEEV was founded to eliminate wedding deposit fraud, pairing bank-grade escrow security with the timeless elegance of Malaysian matrimonial culture.
              </p>
            </div>
            <div style="padding-top: 20px; border-top: 1px solid rgba(255,255,255,0.15); display: flex; align-items: center; justify-content: space-between;">
              <span style="font-family: var(--font-mono); font-size: 11px; color: var(--gold);">{icon('award', 13, 'var(--gold)')} NATIONAL TRUST COVENANT</span>
              <span style="font-family: var(--font-mono); font-size: 11px; color: rgba(255,255,255,0.5);">EST. 2026</span>
            </div>
          </div>

          <!-- Right Column: Tension & 3 Pillars -->
          <div style="display: flex; flex-direction: column; justify-content: space-between;">
            <div>
              <h1 class="display-title" style="font-size: 34px;">Weaving Matrimony &amp; Escrow Trust</h1>
              <p class="lead-text" style="font-size: 14.5px; margin-bottom: 20px;">
                Malaysia's RM1.2B wedding industry has long been plagued by vanished deposits, cancelled stages, and phantom vendors. WEEV transforms this experience through financial integrity.
              </p>

              <!-- Tension Card: Problem vs Solution -->
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px;">
                <div style="background: #FFF5F5; border: 1px solid #FECACA; border-radius: 12px; padding: 16px;">
                  <div style="display: flex; align-items: center; gap: 8px; font-weight: 700; color: var(--red-no); font-size: 13px; margin-bottom: 8px;">
                    {icon('alert-triangle', 15, 'var(--red-no)')} The Fragile Industry Reality
                  </div>
                  <p style="font-size: 12.5px; color: #7F1D1D; line-height: 1.45;">
                    80% non-refundable deposits, vendors ghosting 24 hours prior to the reception, and zero legal recourse for devastated couples.
                  </p>
                </div>
                <div style="background: var(--green-wash); border: 1px solid #A7F3D0; border-radius: 12px; padding: 16px;">
                  <div style="display: flex; align-items: center; gap: 8px; font-weight: 700; color: #065F46; font-size: 13px; margin-bottom: 8px;">
                    {icon('shield-check', 15, '#059669')} The WEEV Resolution
                  </div>
                  <p style="font-size: 12.5px; color: #065F46; line-height: 1.45;">
                    Milestone-based Escrow Vault custody, verified vendor directories, quality sign-offs before fund release, and smart digital invites.
                  </p>
                </div>
              </div>
            </div>

            <!-- 3 Core Ethos Pillars -->
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px;">
              <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 16px; box-shadow: var(--shadow-sm);">
                <div style="color: var(--aubergine); margin-bottom: 8px;">{icon('lock', 20, 'var(--aubergine)')}</div>
                <div style="font-weight: 700; font-size: 14px; margin-bottom: 4px; color: var(--ink);">Tenunan Amanah (Escrow Security)</div>
                <p style="font-size: 12px; color: var(--body); line-height: 1.4;">Funds are held in licensed escrow custody; released only after the couple verifies completed delivery.</p>
              </div>
              <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 16px; box-shadow: var(--shadow-sm);">
                <div style="color: var(--pink); margin-bottom: 8px;">{icon('sparkles', 20, 'var(--pink)')}</div>
                <div style="font-weight: 700; font-size: 14px; margin-bottom: 4px; color: var(--ink);">Keraian Elegan (Celebratory Grace)</div>
                <p style="font-size: 12px; color: var(--body); line-height: 1.4;">High-craft digital wedding stationery featuring instant WhatsApp RSVPs and frictionless guest registries.</p>
              </div>
              <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 16px; box-shadow: var(--shadow-sm);">
                <div style="color: var(--gold); margin-bottom: 8px;">{icon('heart-handshake', 20, 'var(--gold)')}</div>
                <div style="font-weight: 700; font-size: 14px; margin-bottom: 4px; color: var(--ink);">Ekosistem Telus (Transparent Trust)</div>
                <p style="font-size: 12px; color: var(--body); line-height: 1.4;">Top-tier artisans earn "Disahkan WEEV" accreditation backed by transparent client performance histories.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Foundation · The WEEV Story</span>
      </div>
    </section>
    """

# Slide 04: Brand Architecture & Tagline
def slide_04_brand_arch():
    return f"""
    <section class="slide theme-linen" id="slide-4">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('compass', 13, 'var(--pink)')} PART 01 // STRATEGY</span>
          <span class="section-title">Brand Architecture &amp; Tagline</span>
        </div>
        <div class="slide-meta-right">04 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">One Masterbrand, Four Escrow Pillars</h1>
        <p class="lead-text">WEEV operates as an integrated matrimonial ecosystem anchored by a single master tagline balancing emotional celebration with financial rigor.</p>

        <!-- Master Tagline Showcase Card -->
        <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; padding: 28px 36px; box-shadow: var(--shadow-card); margin-bottom: 24px; position: relative; overflow: hidden;">
          <div style="position: absolute; right: -20px; bottom: -30px; opacity: 0.05; transform: rotate(-10deg);">
            {full_wordmark_svg('#2E1741', '#DB619B', 480)}
          </div>
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
            <span style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--gold-text); background: var(--gold-wash); padding: 4px 10px; border-radius: 6px;">
              MASTER BRAND TAGLINE (BAHASA MELAYU &amp; GLOBAL)
            </span>
            <span style="font-family: var(--font-mono); font-size: 11px; color: var(--muted);">LOCKED SLOGAN · NON-NEGOTIABLE</span>
          </div>
          <div style="font-family: var(--font-kad); font-size: 42px; font-weight: 700; color: var(--aubergine); line-height: 1.2; margin-bottom: 8px;">
            "Setiap Detik Terjalin Indah"
          </div>
          <div style="font-size: 16px; color: var(--pink-text); font-weight: 600; margin-bottom: 12px;">
            English Equivalent: <span style="font-style: italic; color: var(--body);">"Every Moment Beautifully Woven"</span>
          </div>
          <p style="font-size: 13.5px; color: var(--muted); max-width: 860px; line-height: 1.5;">
            Penggunaan wajib: Tagline ini mesti hadir pada skrin pelancaran aplikasi (splash screen), kepala surat rasmi, bahan promosi utama, dan Kad Jemputan digital. Dilarang menterjemah kepada slanga atau menukar susunan perkataan.
          </p>
        </div>

        <!-- 4-Tier Sub-Products Tree -->
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px;">
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 20px; box-shadow: var(--shadow-sm); border-top: 3px solid var(--aubergine);">
            <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--aubergine); margin-bottom: 6px;">PORTAL 01</div>
            <div style="font-weight: 800; font-size: 16px; color: var(--ink); margin-bottom: 6px;">WEEV Marketplace</div>
            <p style="font-size: 12.5px; color: var(--body); line-height: 1.45;">Direktori telus ribuan vendor pelamin, katering, busana, dan fotografi dengan ulasan tulen 100% pembeli sah.</p>
          </div>

          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 20px; box-shadow: var(--shadow-sm); border-top: 3px solid var(--pink);">
            <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--pink-text); margin-bottom: 6px;">PORTAL 02</div>
            <div style="font-weight: 800; font-size: 16px; color: var(--ink); margin-bottom: 6px;">WEEV Escrow Vault</div>
            <p style="font-size: 12.5px; color: var(--body); line-height: 1.45;">Kubah simpanan amanah berasaskan peristiwa (milestones). Bayaran selamat dipegang sehingga kedua-dua pihak berpuas hati.</p>
          </div>

          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 20px; box-shadow: var(--shadow-sm); border-top: 3px solid var(--gold);">
            <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--gold-text); margin-bottom: 6px;">PORTAL 03</div>
            <div style="font-weight: 800; font-size: 16px; color: var(--ink); margin-bottom: 6px;">WEEV Kad Digital</div>
            <p style="font-size: 12.5px; color: var(--body); line-height: 1.45;">Kad jemputan digital berkuasa tipografi Fraunces dengan pengesahan RSVP WhatsApp serta integrasi hadiah tunai.</p>
          </div>

          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 20px; box-shadow: var(--shadow-sm); border-top: 3px solid #38BDF8;">
            <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: #0284C7; margin-bottom: 6px;">PORTAL 04</div>
            <div style="font-weight: 800; font-size: 16px; color: var(--ink); margin-bottom: 6px;">WEEV Vendor OS</div>
            <p style="font-size: 12.5px; color: var(--body); line-height: 1.45;">Sistem operasi perniagaan vendor perkahwinan: pengurusan tarikh slot, invois digital, dan sijil pengiktirafan rasmi.</p>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Brand Architecture &amp; Tagline</span>
      </div>
    </section>
    """

# Slide 05: How WEEV Speaks (Voice Guide & UI Copy Comparisons)
def slide_05_voice():
    return f"""
    <section class="slide theme-linen" id="slide-5">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('feather', 13, 'var(--pink)')} PART 01 // EDITORIAL VOICE</span>
          <span class="section-title">How WEEV Speaks</span>
        </div>
        <div class="slide-meta-right">05 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">Warmth of the Village Feast, Rigor of Escrow Law</h1>
        <p class="lead-text">WEEV speaks like a knowledgeable, protective companion — combining traditional Malaysian hospitality with uncompromising precision in financial matters.</p>

        <!-- 4 Tone Dials -->
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px;">
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 14px 18px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
              <span style="font-weight: 700; font-size: 13px;">Empathetic &amp; Warm</span>
              <span style="font-family: var(--font-mono); font-size: 12px; font-weight: 700; color: var(--pink);">90%</span>
            </div>
            <div style="width: 100%; height: 6px; background: var(--pink-wash); border-radius: 999px; overflow: hidden; margin-bottom: 6px;">
              <div style="width: 90%; height: 100%; background: var(--pink);"></div>
            </div>
            <p style="font-size: 11.5px; color: var(--muted);">Respectful direct address, warm companion tone.</p>
          </div>

          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 14px 18px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
              <span style="font-weight: 700; font-size: 13px;">Transparent &amp; Clear</span>
              <span style="font-family: var(--font-mono); font-size: 12px; font-weight: 700; color: var(--aubergine);">100%</span>
            </div>
            <div style="width: 100%; height: 6px; background: var(--border); border-radius: 999px; overflow: hidden; margin-bottom: 6px;">
              <div style="width: 100%; height: 100%; background: var(--aubergine);"></div>
            </div>
            <p style="font-size: 11.5px; color: var(--muted);">Zero hidden fees, exact escrow conditions.</p>
          </div>

          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 14px 18px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
              <span style="font-weight: 700; font-size: 13px;">Celebratory &amp; Joyful</span>
              <span style="font-family: var(--font-mono); font-size: 12px; font-weight: 700; color: var(--gold);">85%</span>
            </div>
            <div style="width: 100%; height: 6px; background: var(--gold-wash); border-radius: 999px; overflow: hidden; margin-bottom: 6px;">
              <div style="width: 85%; height: 100%; background: var(--gold);"></div>
            </div>
            <p style="font-size: 11.5px; color: var(--muted);">Honoring the cultural excitement of weddings.</p>
          </div>

          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 14px 18px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
              <span style="font-weight: 700; font-size: 13px;">Resolute on Escrow</span>
              <span style="font-family: var(--font-mono); font-size: 12px; font-weight: 700; color: #10B981;">95%</span>
            </div>
            <div style="width: 100%; height: 6px; background: #ECFDF5; border-radius: 999px; overflow: hidden; margin-bottom: 6px;">
              <div style="width: 95%; height: 100%; background: #10B981;"></div>
            </div>
            <p style="font-size: 11.5px; color: var(--muted);">Deposit protection is absolute and non-negotiable.</p>
          </div>
        </div>

        <!-- 3 Side-by-Side UI Comparison Panels -->
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px;">
          <!-- Scenario 1 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 16px; box-shadow: var(--shadow-sm);">
            <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--muted); margin-bottom: 10px;">
              SCENARIO 01 · MILESTONE ESCROW RELEASE
            </div>
            <div style="background: #FFF5F5; border-left: 3px solid var(--red-no); padding: 10px 12px; border-radius: 6px; margin-bottom: 10px;">
              <div style="font-size: 11px; font-weight: 700; color: var(--red-no); margin-bottom: 2px;">{icon('x', 12, 'var(--red-no)')} NEVER SAY (COLD &amp; ROBOTIC)</div>
              <div style="font-size: 12px; color: #7F1D1D; line-height: 1.4;">"Your money has been deducted and sent to the vendor with no refund."</div>
            </div>
            <div style="background: var(--green-wash); border-left: 3px solid var(--green-ok); padding: 10px 12px; border-radius: 6px;">
              <div style="font-size: 11px; font-weight: 700; color: #065F46; margin-bottom: 2px;">{icon('check', 12, 'var(--green-ok)')} ALWAYS SAY (THE WEEV VOICE)</div>
              <div style="font-size: 12px; color: #065F46; line-height: 1.4;">"RM1,500 for the Dais has been safely released to Butik Ratu following your milestone confirmation. Trust honored!"</div>
            </div>
          </div>

          <!-- Scenario 2 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 16px; box-shadow: var(--shadow-sm);">
            <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--muted); margin-bottom: 10px;">
              SCENARIO 02 · VENDOR SLOT CANCELLATION
            </div>
            <div style="background: #FFF5F5; border-left: 3px solid var(--red-no); padding: 10px 12px; border-radius: 6px; margin-bottom: 10px;">
              <div style="font-size: 11px; font-weight: 700; color: var(--red-no); margin-bottom: 2px;">{icon('x', 12, 'var(--red-no)')} NEVER SAY (COLD &amp; ROBOTIC)</div>
              <div style="font-size: 12px; color: #7F1D1D; line-height: 1.4;">"Error: Vendor cancelled your booking unexpectedly."</div>
            </div>
            <div style="background: var(--green-wash); border-left: 3px solid var(--green-ok); padding: 10px 12px; border-radius: 6px;">
              <div style="font-size: 11px; font-weight: 700; color: #065F46; margin-bottom: 2px;">{icon('check', 12, 'var(--green-ok)')} ALWAYS SAY (THE WEEV VOICE)</div>
              <div style="font-size: 12px; color: #065F46; line-height: 1.4;">"Gentle update: Your photographer slot has been released. Your RM500 deposit remains 100% safe in the Vault, ready for immediate reallocation."</div>
            </div>
          </div>

          <!-- Scenario 3 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 16px; box-shadow: var(--shadow-sm);">
            <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--muted); margin-bottom: 10px;">
              SCENARIO 03 · GUEST RSVP NOTIFICATION
            </div>
            <div style="background: #FFF5F5; border-left: 3px solid var(--red-no); padding: 10px 12px; border-radius: 6px; margin-bottom: 10px;">
              <div style="font-size: 11px; font-weight: 700; color: var(--red-no); margin-bottom: 2px;">{icon('x', 12, 'var(--red-no)')} NEVER SAY (COLD &amp; ROBOTIC)</div>
              <div style="font-size: 12px; color: #7F1D1D; line-height: 1.4;">"Please check your wedding guest attendance right now."</div>
            </div>
            <div style="background: var(--green-wash); border-left: 3px solid var(--green-ok); padding: 10px 12px; border-radius: 6px;">
              <div style="font-size: 11px; font-weight: 700; color: #065F46; margin-bottom: 2px;">{icon('check', 12, 'var(--green-ok)')} ALWAYS SAY (THE WEEV VOICE)</div>
              <div style="font-size: 12px; color: #065F46; line-height: 1.4;">"320 guests have confirmed attendance for your big day! Let's review table seating together with joy."</div>
            </div>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Editorial Voice &amp; Tone</span>
      </div>
    </section>
    """

# Slide 06: The Master Lockup (Primary)
def slide_06_primary_lockup():
    return f"""
    <section class="slide theme-linen" id="slide-6">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('award', 13, 'var(--pink)')} PART 02 // BRANDMARK</span>
          <span class="section-title">The Master Lockup (Primary)</span>
        </div>
        <div class="slide-meta-right">06 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">The Master Mark: Balanced Vertical Stack</h1>
        <p class="lead-text">The primary WEEV logomark unites the weaver-bird inspired 'W' monogram with the monoline 33° e-cut wordmark along a disciplined vertical optical axis.</p>

        <div style="display: grid; grid-template-columns: 1fr 400px; gap: 36px; height: 100%; align-items: center;">
          <!-- Left Display Stage -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 20px; height: 460px; display: flex; flex-direction: column; justify-content: center; align-items: center; position: relative; box-shadow: var(--shadow-card);">
            <!-- Optical Centerline -->
            <div style="position: absolute; top: 20px; bottom: 20px; left: 50%; width: 1px; background: rgba(219, 97, 155, 0.25); border-left: 1px dashed var(--pink);"></div>
            <div style="position: absolute; left: 40px; right: 40px; top: 50%; height: 1px; background: rgba(219, 97, 155, 0.25); border-top: 1px dashed var(--pink);"></div>
            
            <img src="logos/final/svg/weev-logo-primary.svg" alt="WEEV Primary Logo" style="height: 280px; width: auto; z-index: 2;" />

            <div style="position: absolute; bottom: 16px; left: 24px; font-family: var(--font-mono); font-size: 11px; color: var(--muted);">
              Optical Centerline Alignment: X=50% · Y=50%
            </div>
            <div style="position: absolute; bottom: 16px; right: 24px; font-family: var(--font-mono); font-size: 11px; color: var(--pink); font-weight: 700;">
              Golden Proportion (1 : 1.618)
            </div>
          </div>

          <!-- Right Spec Details -->
          <div style="display: flex; flex-direction: column; gap: 16px;">
            <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 20px; box-shadow: var(--shadow-sm);">
              <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--aubergine); margin-bottom: 8px;">
                ANATOMI REKA BENTUK
              </div>
              <ul style="list-style: none; display: flex; flex-direction: column; gap: 10px; font-size: 13px; color: var(--body);">
                <li style="display: flex; gap: 10px; align-items: flex-start;">
                  <span style="color: var(--pink);">{icon('check', 16, 'var(--pink)')}</span>
                  <span><strong>Gelung Kasih W:</strong> Garis lengkung berterusan melambangkan benang songket dan ikatan dua jiwa.</span>
                </li>
                <li style="display: flex; gap: 10px; align-items: flex-start;">
                  <span style="color: var(--pink);">{icon('check', 16, 'var(--pink)')}</span>
                  <span><strong>Potongan 33° e-Cut:</strong> Sudut potongan tepat 33 darjah pada huruf 'e' mengharmonikan aliran visual.</span>
                </li>
                <li style="display: flex; gap: 10px; align-items: flex-start;">
                  <span style="color: var(--pink);">{icon('check', 16, 'var(--pink)')}</span>
                  <span><strong>Jalur Merah Jambu (Pink Accent):</strong> Memberi percikan emosi ceria tanpa menenggelamkan ketegasan aubergine.</span>
                </li>
              </ul>
            </div>

            <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 18px; box-shadow: var(--shadow-sm);">
              <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--muted); margin-bottom: 6px;">
                FAIL SUMBER UTAMA (LOCKED)
              </div>
              <div style="font-family: var(--font-mono); font-size: 12px; color: var(--aubergine); word-break: break-all; margin-bottom: 6px;">
                preview/logos/final/svg/weev-logo-primary.svg
              </div>
              <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--green-ok); font-weight: 700;">
                SHA-256 INTEGRITY VERIFIED · 100% PASS
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Primary Master Lockup</span>
      </div>
    </section>
    """

# Slide 07: Mathematical Construction & e-Cut (CAD Technical Blueprint)
def slide_07_cad_blueprint():
    return f"""
    <section class="slide theme-cad" id="slide-7">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('compass', 13, '#38BDF8')} PART 02 // LOGO ANATOMY</span>
          <span class="section-title">Mathematical Construction &amp; 33° e-Cut</span>
        </div>
        <div class="slide-meta-right">07 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title" style="color: #F8FAFC;">Vector Geometry &amp; 4096² CAD Precision</h1>
        <p class="lead-text" style="color: #94A3B8;">Drafted to Swiss engineering precision. The logomark is mapped on a 4096² coordinate system with a 33.00° songket thread angle on each 'e' terminal.</p>

        <div style="display: grid; grid-template-columns: 1fr 380px; gap: 32px; height: 100%; align-items: center;">
          <!-- CAD Technical Drawing Board -->
          <div style="background: #060B14; border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 16px; height: 460px; position: relative; overflow: hidden; display: flex; justify-content: center; align-items: center; box-shadow: inset 0 0 40px rgba(56, 189, 248, 0.08);">
            <!-- Coordinate Crosshair Guides -->
            <div style="position: absolute; top: 0; bottom: 0; left: 160px; width: 1px; background: rgba(56, 189, 248, 0.2);"></div>
            <div style="position: absolute; top: 0; bottom: 0; right: 160px; width: 1px; background: rgba(56, 189, 248, 0.2);"></div>
            <div style="position: absolute; left: 0; right: 0; top: 120px; height: 1px; background: rgba(56, 189, 248, 0.2); border-top: 1px dashed rgba(56, 189, 248, 0.4);"></div>
            <div style="position: absolute; left: 0; right: 0; bottom: 120px; height: 1px; background: rgba(56, 189, 248, 0.2); border-top: 1px dashed rgba(56, 189, 248, 0.4);"></div>

            <!-- Vector Mark with Cyan & Pink CAD Wireframe Styling -->
            <div style="position: relative; z-index: 5;">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="886 2418 2333 681" width="560" height="163">
                <!-- Cyan Glow Filter -->
                <defs>
                  <filter id="cadGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <g filter="url(#cadGlow)">
                  <g id="w-mark">
                    <path d="{WEEV_W_BODY_D}" fill="none" stroke="#38BDF8" stroke-width="24" stroke-dasharray="12,6"/>
                    <path d="{WEEV_W_BORDER_D}" fill="none" stroke="#38BDF8" stroke-width="16"/>
                    <path d="{WEEV_W_RIBBON_D}" fill="none" stroke="#F472B6" stroke-width="28"/>
                  </g>
                  <g id="eev">
                    <ellipse cx="1933.5" cy="2772.0" rx="229.5" ry="237.0" fill="none" stroke="#38BDF8" stroke-width="18" stroke-dasharray="8,4"/>
                    <path d="M2119.0,2772.0 A185.5,193.0 0 1 0 2089.1,2877.1" fill="none" stroke="#38BDF8" stroke-width="88.0" stroke-linecap="butt"/>
                    <circle cx="2089.1" cy="2877.1" r="44.0" fill="#38BDF8"/>
                    <rect x="1660.0" y="2733.5" width="547.0" height="77.0" fill="#38BDF8" clip-path="url(#ec1933)"/>
                    <ellipse cx="2436.5" cy="2772.0" rx="229.5" ry="237.0" fill="none" stroke="#38BDF8" stroke-width="18" stroke-dasharray="8,4"/>
                    <path d="M2622.0,2772.0 A185.5,193.0 0 1 0 2592.1,2877.1" fill="none" stroke="#38BDF8" stroke-width="88.0" stroke-linecap="butt"/>
                    <circle cx="2592.1" cy="2877.1" r="44.0" fill="#38BDF8"/>
                    <rect x="2163.0" y="2733.5" width="547.0" height="77.0" fill="#38BDF8" clip-path="url(#ec2436)"/>
                    <path d="M2735.6,2591.5 L2908.5,2954.5 L3081.4,2591.5" fill="none" stroke="#38BDF8" stroke-width="101.0" stroke-linecap="round" stroke-linejoin="round"/>
                  </g>
                </g>

                <!-- Technical CAD Dimensions Annotations -->
                <!-- 33 Degree Ray on first e -->
                <line x1="1933.5" y1="2772.0" x2="2250" y2="2570" stroke="#F43F5E" stroke-width="14" stroke-dasharray="16,8"/>
                <text x="2270" y="2560" fill="#F43F5E" font-family="JetBrains Mono" font-size="76" font-weight="700">θ = 33.00° [SONGKET ANGLE]</text>
                
                <!-- Radius callout -->
                <line x1="2436.5" y1="2772.0" x2="2650" y2="2950" stroke="#38BDF8" stroke-width="12"/>
                <text x="2670" y="2990" fill="#38BDF8" font-family="JetBrains Mono" font-size="68" font-weight="600">R = 229.5px</text>
              </svg>
            </div>

            <!-- CAD Screen Overlay Badges -->
            <div style="position: absolute; top: 16px; left: 20px; font-family: var(--font-mono); font-size: 11px; color: #38BDF8;">
              Coordinate Origin: (886, 2418) · Size: 2333 × 681 px
            </div>
            <div style="position: absolute; bottom: 16px; left: 20px; font-family: var(--font-mono); font-size: 11px; color: #F472B6;">
              Teardrop Aperture Center: (1336.3, 2717.4)
            </div>
            <div style="position: absolute; bottom: 16px; right: 20px; font-family: var(--font-mono); font-size: 11px; color: #38BDF8;">
              Grid System: 4096² · Monoline Stroke: 88 px
            </div>
          </div>

          <!-- Technical CAD Data Column -->
          <div style="display: flex; flex-direction: column; gap: 14px; font-family: var(--font-mono); font-size: 12px;">
            <div style="background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(56, 189, 248, 0.25); border-radius: 10px; padding: 16px;">
              <div style="color: #38BDF8; font-weight: 700; margin-bottom: 8px;">01 // SUDUT 33.00° SONGKET</div>
              <p style="color: #94A3B8; font-size: 11.5px; line-height: 1.5; font-family: var(--font-ui);">
                Diambil daripada kecondongan benang emas songket tenun tangan tradisional Melayu. Memotong terminal 'e' secara tepat tanpa herotan optik.
              </p>
            </div>

            <div style="background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(56, 189, 248, 0.25); border-radius: 10px; padding: 16px;">
              <div style="color: #F472B6; font-weight: 700; margin-bottom: 8px;">02 // APERTUR TITISAN AIR</div>
              <p style="color: #94A3B8; font-size: 11.5px; line-height: 1.5; font-family: var(--font-ui);">
                Ruang negatif (negative space) pada puncak monogram 'W' dibentuk dengan lengkung Bézier 4 nod, memastikan kekal jelas sehingga saiz 16px.
              </p>
            </div>

            <div style="background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(56, 189, 248, 0.25); border-radius: 10px; padding: 16px;">
              <div style="color: #38BDF8; font-weight: 700; margin-bottom: 8px;">03 // STROKE 88PX MONOLINE</div>
              <p style="color: #94A3B8; font-size: 11.5px; line-height: 1.5; font-family: var(--font-ui);">
                Ketebalan garisan monolin 88 unit koordinat dengan penamat bulat berjejari 44px (round end-caps) pada semua persimpangan luar.
              </p>
            </div>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Vector Construction &amp; Geometry</span>
      </div>
    </section>
    """

# Slide 08: Tempa the Weaver Bird (Zero Emojis · Clean Vector Line Icons)
def slide_08_tempa():
    return f"""
    <section class="slide theme-linen" id="slide-8">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('feather', 13, 'var(--pink)')} PART 02 // MASCOT</span>
          <span class="section-title">Tempa the Weaver Bird (*Burung Tempua*)</span>
        </div>
        <div class="slide-meta-right">08 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">Tempa: Companion &amp; Guardian of the Vow</h1>
        <p class="lead-text">Inspired by the Weaver Bird (Ploceus philippinus) — nature's master architect that weaves resilient, stormproof sanctuaries for its family.</p>

        <div style="display: grid; grid-template-columns: 460px 1fr; gap: 36px; height: 100%; align-items: center;">
          <!-- Left: Real Photo Render of Tempa -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 20px; padding: 24px; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: var(--shadow-card); position: relative;">
            <img src="logos/final/weev-tempa-final.jpg" alt="Tempa Mascot" style="height: 380px; width: auto; border-radius: 12px; object-fit: contain;" />
            <div style="position: absolute; bottom: 16px; font-family: var(--font-mono); font-size: 11px; color: var(--muted); background: rgba(255,255,255,0.9); padding: 4px 12px; border-radius: 999px; border: 1px solid var(--border);">
              BURUNG TEMPUA · PENJAGA SARANG AMANAH
            </div>
          </div>

          <!-- Right: Anatomical Symbolism & Character Code -->
          <div style="display: flex; flex-direction: column; gap: 16px;">
            <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 14px; padding: 20px; box-shadow: var(--shadow-sm);">
              <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--aubergine); margin-bottom: 12px;">
                SIMBOLISME ANATOMI MASCOT
              </div>
              <ul style="list-style: none; display: flex; flex-direction: column; gap: 10px; font-size: 13px; color: var(--body);">
                <li style="display: flex; gap: 12px; align-items: flex-start;">
                  <span style="color: var(--gold);">{icon('sparkles', 18, 'var(--gold)')}</span>
                  <div>
                    <strong style="color: var(--ink);">Paruh Emas (Golden Beak):</strong> Melambangkan ketelitian memilih vendor terbaik dan menyimpul ikatan perjanjian yang tidak boleh dimungkiri.
                  </div>
                </li>
                <li style="display: flex; gap: 12px; align-items: flex-start;">
                  <span style="color: var(--pink);">{icon('feather', 18, 'var(--pink)')}</span>
                  <div>
                    <strong style="color: var(--ink);">Bulu Dada Warm Linen:</strong> Memancarkan sifat keramahan, keterbukaan keluarga Melayu, dan kehangatan menyambut tetamu kenduri.
                  </div>
                </li>
                <li style="display: flex; gap: 12px; align-items: flex-start;">
                  <span style="color: var(--aubergine);">{icon('shield-check', 18, 'var(--aubergine)')}</span>
                  <div>
                    <strong style="color: var(--ink);">Sarang Tenun Berlindung (Nest Sanctuary):</strong> Perlindungan muktamad. Tiada ribut industri yang dapat menembusi kubah simpanan WEEV Escrow.
                  </div>
                </li>
              </ul>
            </div>

            <!-- Mascot Character Rules -->
            <div style="background: var(--pink-wash); border: 1px solid rgba(219, 97, 155, 0.25); border-radius: 14px; padding: 18px;">
              <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--pink-text); margin-bottom: 8px;">
                PERATURAN DISIPLIN MASCOT (ZERO EMOJIS · RIGID CODE)
              </div>
              <p style="font-size: 12.5px; color: var(--pink-text); line-height: 1.5; margin-bottom: 8px;">
                1. <strong>Neutral Agama &amp; Budaya:</strong> Tempa tidak boleh memegang cincin perkahwinan, salib, atau sebarang simbol ritual khusus agar kekal mewakili semua kaum di Malaysia.
              </p>
              <p style="font-size: 12.5px; color: var(--pink-text); line-height: 1.5;">
                2. <strong>Sentiasa Bersahabat:</strong> Hadir pada skrin 'Empty State', pemuatan data (loading spinners), dan lencana penyiapan transaksi escrow.
              </p>
            </div>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Mascot Guidelines · Tempa</span>
      </div>
    </section>
    """

# New Spread (v3.1): Tempa 11-Pose Action Suite
def slide_08b_tempa_poses():
    poses = [
        ("01", "tempa-pose-01-wave.jpg", "wave", "Onboarding & Welcome"),
        ("02", "tempa-pose-02-binoculars.jpg", "binoculars", "Search & Discovery"),
        ("03", "tempa-pose-03-checklist.jpg", "checklist", "Planner & Checklist"),
        ("04", "tempa-pose-04-thumbs-up.jpg", "thumbs-up", "Booking Confirmed"),
        ("05", "tempa-pose-05-party-popper.jpg", "party-popper", "Milestone Celebration"),
        ("06", "tempa-pose-06-sleeping-nest.jpg", "sleeping-nest", "Empty State & Snooze"),
        ("07", "tempa-pose-07-head-scratch.jpg", "head-scratch", "404 & Error Recovery"),
        ("08", "tempa-pose-08-pointing.jpg", "pointing", "Tips & Guidance CTA"),
        ("09", "tempa-pose-09-chat-bubble.jpg", "chat-bubble", "Inbox & Customer Care"),
        ("10", "tempa-pose-10-money-jar.jpg", "money-jar", "Tabung & Escrow Vault"),
        ("11", "tempa-pose-11-envelope.jpg", "envelope", "Kad Jemputan & RSVP"),
    ]
    cards = []
    for num, fn, key, role in poses:
        cards.append(f"""
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 8px 10px; display: flex; align-items: center; gap: 10px; box-shadow: var(--shadow-sm);">
            <img src="../public/img/tempa/{fn}" alt="Tempa {key}" style="width: 72px; height: 72px; border-radius: 10px; object-fit: cover; background: var(--linen); border: 1px solid var(--border); flex-shrink: 0;" />
            <div style="min-width: 0;">
              <div style="font-family: var(--font-mono); font-size: 10px; font-weight: 700; color: var(--pink-text);">{num} · {key}</div>
              <div style="font-size: 12px; font-weight: 800; color: var(--ink); line-height: 1.25; margin-top: 2px;">{role}</div>
              <div style="font-size: 10px; color: var(--muted); margin-top: 2px;">&lt;TempaPose pose="{key}" /&gt;</div>
            </div>
          </div>""")
    cards.append(f"""
          <div style="background: var(--aubergine); color: #FFFFFF; border-radius: 12px; padding: 10px 14px; display: flex; flex-direction: column; justify-content: center; gap: 4px; box-shadow: var(--shadow-sm);">
            <div style="font-family: var(--font-mono); font-size: 10px; font-weight: 700; color: #F7D788; letter-spacing: 0.05em;">PRODUCTION COMPONENT · v3.1</div>
            <div style="font-size: 12.5px; font-weight: 800; line-height: 1.3;">11 Event-Neutral Poses</div>
            <div style="font-size: 10.5px; color: rgba(250,247,239,0.82); line-height: 1.35;">Warm Linen #FAF7EF canvas · #2E1741 outlines · Sizes: sm (64) / md (96) / lg (144) / xl (192).</div>
          </div>""")
    return f"""
    <section class="slide theme-linen" id="slide-9">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('sparkles', 13, 'var(--pink)')} PART 02 // MASCOT POSES</span>
          <span class="section-title">Tempa 11-Pose Action Suite</span>
        </div>
        <div class="slide-meta-right">09 / 26</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">Eleven Poses Across Every Product State</h1>
        <p class="lead-text">Deployed via <code>&lt;TempaPose /&gt;</code> across Customer, Vendor OS, and Admin portals — replacing generic icons in empty states, confirmations, errors, and onboarding.</p>
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 4px;">
          {"".join(cards)}
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines · Edition 3.1</span>
        <span>Tempa Action Poses · public/img/tempa/</span>
      </div>
    </section>
    """

# Slide 09: The 6 Approved System Formats
def slide_09_system_formats():
    return f"""
    <section class="slide theme-linen" id="slide-9">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('layers', 13, 'var(--pink)')} PART 02 // LOGO SYSTEM</span>
          <span class="section-title">The 6 Approved System Formats</span>
        </div>
        <div class="slide-meta-right">09 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">Hierarchy of 6 Canonical Brand Formats</h1>
        <p class="lead-text">Each variant serves a specific architectural role across print, digital, packaging, and micro-screen environments.</p>

        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px;">
          <!-- Format 1 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 18px; display: flex; flex-direction: column; align-items: center; box-shadow: var(--shadow-sm);">
            <div style="height: 120px; display: flex; align-items: center; justify-content: center; margin-bottom: 12px;">
              <img src="logos/final/svg/weev-logo-primary.svg" alt="Primary" style="max-height: 100px; max-width: 100%;" />
            </div>
            <div style="width: 100%; border-top: 1px solid var(--border); padding-top: 10px;">
              <div style="font-weight: 700; font-size: 13px; color: var(--ink);">01 · Master Primary Stack</div>
              <div style="font-size: 11.5px; color: var(--muted); margin-top: 2px;">Format default untuk kepala surat, poster, dan skrin utama.</div>
              <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--pink); margin-top: 6px;">Nisbah: 1:1.2 Vertical</div>
            </div>
          </div>

          <!-- Format 2 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 18px; display: flex; flex-direction: column; align-items: center; box-shadow: var(--shadow-sm);">
            <div style="height: 120px; display: flex; align-items: center; justify-content: center; margin-bottom: 12px;">
              <img src="logos/final/svg/weev-logo-hero.svg" alt="Hero Horizontal" style="max-height: 80px; max-width: 90%;" />
            </div>
            <div style="width: 100%; border-top: 1px solid var(--border); padding-top: 10px;">
              <div style="font-weight: 700; font-size: 13px; color: var(--ink);">02 · Hero Horizontal Lockup</div>
              <div style="font-size: 11.5px; color: var(--muted); margin-top: 2px;">Navigasi web desktop (navbar), billboard lebuh raya, dan tajaan.</div>
              <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--pink); margin-top: 6px;">Nisbah: 3.4:1 Horizontal</div>
            </div>
          </div>

          <!-- Format 3 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 18px; display: flex; flex-direction: column; align-items: center; box-shadow: var(--shadow-sm);">
            <div style="height: 120px; display: flex; align-items: center; justify-content: center; margin-bottom: 12px;">
              <img src="logos/final/svg/weev-wordmark-tagline.svg" alt="Wordmark + Tagline" style="max-height: 80px; max-width: 90%;" />
            </div>
            <div style="width: 100%; border-top: 1px solid var(--border); padding-top: 10px;">
              <div style="font-weight: 700; font-size: 13px; color: var(--ink);">03 · Wordmark &amp; Tagline</div>
              <div style="font-size: 11.5px; color: var(--muted); margin-top: 2px;">Iklan bercetak, kempen penjenamaan, dan sampul kad jemputan.</div>
              <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--pink); margin-top: 6px;">Nisbah: 2.8:1 Display</div>
            </div>
          </div>

          <!-- Format 4 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 18px; display: flex; flex-direction: column; align-items: center; box-shadow: var(--shadow-sm);">
            <div style="height: 120px; display: flex; align-items: center; justify-content: center; margin-bottom: 12px;">
              <img src="logos/final/svg/weev-wordmark.svg" alt="Standalone Wordmark" style="max-height: 48px; max-width: 90%;" />
            </div>
            <div style="width: 100%; border-top: 1px solid var(--border); padding-top: 10px;">
              <div style="font-weight: 700; font-size: 13px; color: var(--ink);">04 · Standalone Wordmark</div>
              <div style="font-size: 11.5px; color: var(--muted); margin-top: 2px;">Pengepala aplikasi mudah alih (app bar) dan tanda watermark.</div>
              <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--pink); margin-top: 6px;">Nisbah: 3.42:1 Monoline</div>
            </div>
          </div>

          <!-- Format 5 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 18px; display: flex; flex-direction: column; align-items: center; box-shadow: var(--shadow-sm);">
            <div style="height: 120px; display: flex; align-items: center; justify-content: center; margin-bottom: 12px;">
              <img src="logos/final/svg/weev-w-mark.svg" alt="W Monogram" style="max-height: 80px; max-width: 80px;" />
            </div>
            <div style="width: 100%; border-top: 1px solid var(--border); padding-top: 10px;">
              <div style="font-weight: 700; font-size: 13px; color: var(--ink);">05 · Monogram W-Mark</div>
              <div style="font-size: 11.5px; color: var(--muted); margin-top: 2px;">Avatar media sosial, cap mohor lilin (wax seal), dan butang.</div>
              <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--pink); margin-top: 6px;">Nisbah: 1:1 Square</div>
            </div>
          </div>

          <!-- Format 6 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 18px; display: flex; flex-direction: column; align-items: center; box-shadow: var(--shadow-sm);">
            <div style="height: 120px; display: flex; align-items: center; justify-content: center; margin-bottom: 12px;">
              <img src="logos/final/weev-app-icon-tempa.png" alt="App Icon" style="max-height: 80px; border-radius: 18px; box-shadow: var(--shadow-md);" />
            </div>
            <div style="width: 100%; border-top: 1px solid var(--border); padding-top: 10px;">
              <div style="font-weight: 700; font-size: 13px; color: var(--ink);">06 · Tempa App Icon</div>
              <div style="font-size: 11.5px; color: var(--muted); margin-top: 2px;">Ikon aplikasi iOS / Android rasmi dan ikon pintasan desktop.</div>
              <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--pink); margin-top: 6px;">iOS Squircle / Android Adaptive</div>
            </div>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Logo System &amp; Formats</span>
      </div>
    </section>
    """

# Slide 10: Dark Canvas Invert (-white)
def slide_10_dark_invert():
    return f"""
    <section class="slide theme-plum" id="slide-10">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('eye', 13, '#F8B4D4')} PART 02 // CANVAS ADAPTATION</span>
          <span class="section-title">Dark Canvas Invert (-white)</span>
        </div>
        <div class="slide-meta-right">10 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title" style="color: #FFFFFF;">Dark Canvas Adaptation &amp; Evening Invitations</h1>
        <p class="lead-text" style="color: rgba(250, 247, 239, 0.8);">When placed on dark backgrounds such as Royal Aubergine (#2E1741) or Deep Plum (#14081E), the official -white variant is mandatory while preserving the vibrant pink accent.</p>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; height: 100%;">
          <!-- Dark Card 1: Royal Aubergine -->
          <div style="background: #2E1741; border: 1px solid rgba(255,255,255,0.15); border-radius: 16px; padding: 36px; display: flex; flex-direction: column; justify-content: space-between; box-shadow: var(--shadow-lg);">
            <div>
              <div style="font-family: var(--font-mono); font-size: 11px; color: var(--pink); font-weight: 700; margin-bottom: 24px;">
                KANVAS 01 · ROYAL AUBERGINE (#2E1741)
              </div>
              <div style="display: flex; justify-content: center; align-items: center; height: 200px;">
                <img src="logos/final/svg/weev-wordmark-white.svg" alt="Wordmark White" style="height: 60px; width: auto;" />
              </div>
            </div>
            <div style="border-top: 1px solid rgba(255,255,255,0.12); padding-top: 14px; display: flex; justify-content: space-between; font-family: var(--font-mono); font-size: 11px; color: rgba(250,247,239,0.7);">
              <span>KONTRAST RATIO: 14.8:1 (AAA PASS)</span>
              <span style="color: var(--green-ok); font-weight: 700;">{icon('check', 13, 'var(--green-ok)')} APPROVED</span>
            </div>
          </div>

          <!-- Dark Card 2: Deep Plum / Kad Jemputan Malam -->
          <div style="background: #14081E; border: 1px solid rgba(255,255,255,0.15); border-radius: 16px; padding: 36px; display: flex; flex-direction: column; justify-content: space-between; box-shadow: var(--shadow-lg);">
            <div>
              <div style="font-family: var(--font-mono); font-size: 11px; color: var(--gold); font-weight: 700; margin-bottom: 24px;">
                KANVAS 02 · DEEP PLUM &amp; KAD MALAM (#14081E)
              </div>
              <div style="display: flex; justify-content: center; align-items: center; height: 200px;">
                <img src="logos/final/svg/weev-w-mark-white.svg" alt="W Mark White" style="height: 100px; width: auto;" />
              </div>
            </div>
            <div style="border-top: 1px solid rgba(255,255,255,0.12); padding-top: 14px; display: flex; justify-content: space-between; font-family: var(--font-mono); font-size: 11px; color: rgba(250,247,239,0.7);">
              <span>KONTRAST RATIO: 18.2:1 (AAA PASS)</span>
              <span style="color: var(--gold); font-weight: 700;">{icon('sparkles', 13, 'var(--gold)')} LUXURY FINISH</span>
            </div>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Dark Canvas Adaptation</span>
      </div>
    </section>
    """

# Slide 11: Clear Space (e-Height) & Minimums (Natural Typography · No Robotic Font Gaps)
def slide_11_clear_space():
    return f"""
    <section class="slide theme-linen" id="slide-11">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('maximize-2', 13, 'var(--pink)')} PART 02 // EXCLUSION ZONE</span>
          <span class="section-title">Clear Space (e-Height) &amp; Minimums</span>
        </div>
        <div class="slide-meta-right">11 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">Exclusion Zone Standards &amp; Minimum Scales</h1>
        <p class="lead-text">To preserve optical authority, the WEEV mark must always be surrounded by an exclusion zone proportional to the cap-height of the lowercase letter 'e'.</p>

        <div style="display: grid; grid-template-columns: 1fr 420px; gap: 36px; height: 100%; align-items: center;">
          <!-- Visual Clear Space Diagram -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; height: 460px; display: flex; justify-content: center; align-items: center; position: relative; box-shadow: var(--shadow-sm);">
            <!-- Outer Bounding Box (Clear Space) -->
            <div style="border: 2px dashed var(--pink); border-radius: 8px; padding: 48px 56px; background: rgba(219, 97, 155, 0.04); position: relative; display: flex; align-items: center; justify-content: center;">
              <!-- e-Height Callouts -->
              <div style="position: absolute; top: 12px; left: 50%; transform: translateX(-50%); font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--pink-text);">
                [ e ] ZON BEBAS ATAS
              </div>
              <div style="position: absolute; bottom: 12px; left: 50%; transform: translateX(-50%); font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--pink-text);">
                [ e ] ZON BEBAS BAWAH
              </div>
              <div style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--pink-text);">
                [ e ]
              </div>
              <div style="position: absolute; right: 10px; top: 50%; transform: translateY(-50%); font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--pink-text);">
                [ e ]
              </div>

              <!-- Inner Logo -->
              <div style="padding: 16px 20px;">
                {full_wordmark_svg('#2E1741', '#DB619B', 380)}
              </div>
            </div>
            
            <div style="position: absolute; bottom: 16px; left: 24px; font-family: var(--font-mono); font-size: 11px; color: var(--muted);">
              RUMUS: RUANG BEBAS = 193 UNIT KOORDINAT (KETINGGIAN HURUF 'e')
            </div>
          </div>

          <!-- Minimum Size Cards -->
          <div style="display: flex; flex-direction: column; gap: 16px;">
            <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 20px; box-shadow: var(--shadow-sm);">
              <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--aubergine); margin-bottom: 8px;">
                PAPARAN DIGITAL (SKRIN)
              </div>
              <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 6px;">
                <span style="font-weight: 700; font-size: 16px; color: var(--ink);">32px Tinggi</span>
                <span style="font-family: var(--font-mono); font-size: 11px; color: var(--pink);">WORDMARK UTAMA</span>
              </div>
              <p style="font-size: 12px; color: var(--body); line-height: 1.45; margin-bottom: 12px;">
                Bawah 32px, wordmark penuh tidak dibenarkan kerana apertur titisan air akan kabur.
              </p>
              <div style="display: flex; justify-content: space-between; align-items: baseline; border-top: 1px dashed var(--border); padding-top: 8px;">
                <span style="font-weight: 700; font-size: 14px; color: var(--ink);">16px Tinggi</span>
                <span style="font-family: var(--font-mono); font-size: 11px; color: var(--gold-text);">PENGECUALIAN FAVICON W</span>
              </div>
            </div>

            <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 20px; box-shadow: var(--shadow-sm);">
              <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--aubergine); margin-bottom: 8px;">
                CETAKAN FIZIKAL (KAD &amp; DOKUMEN)
              </div>
              <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 6px;">
                <span style="font-weight: 700; font-size: 16px; color: var(--ink);">15 mm Lebar</span>
                <span style="font-family: var(--font-mono); font-size: 11px; color: var(--pink);">CETAKAN OFFSET</span>
              </div>
              <p style="font-size: 12px; color: var(--body); line-height: 1.45; margin-bottom: 12px;">
                Saiz minimum untuk kad perniagaan, resit, dan borang perjanjian rasmi.
              </p>
              <div style="display: flex; justify-content: space-between; align-items: baseline; border-top: 1px dashed var(--border); padding-top: 8px;">
                <span style="font-weight: 700; font-size: 14px; color: var(--ink);">25 mm Lebar</span>
                <span style="font-family: var(--font-mono); font-size: 11px; color: var(--gold-text);">EMBOSSING &amp; FOIL EMAS</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Clear Space &amp; Minimum Sizes</span>
      </div>
    </section>
    """

# Slide 12: Prohibited Logo Misuse (6 Red Cards with ACTUAL DEFECTIVE SVGs!)
def slide_12_prohibited_misuse():
    return f"""
    <section class="slide theme-linen" id="slide-12">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag" style="background: #FEE2E2; color: #DC2626;">{icon('alert-triangle', 13, '#DC2626')} PART 02 // LOGO INTEGRITY</span>
          <span class="section-title" style="color: #DC2626;">Prohibited Logo Misuse (6 Red Cards)</span>
        </div>
        <div class="slide-meta-right" style="color: #DC2626;">12 / 24 · ZERO TOLERANCE</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title" style="color: #991B1B;">Absolute Prohibitions: 6 Fatal Logo Violations</h1>
        <p class="lead-text">The WEEV logo is cryptographically locked. Any distortion, re-coloring, artificial drop-shadow, or aspect ratio alteration is strictly prohibited.</p>

        <!-- 6 Red Misuse Cards with Real Defective SVGs -->
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px;">
          <!-- Card 1: Stretched -->
          <div style="background: #FFF5F5; border: 1.5px solid #FECACA; border-radius: 12px; padding: 16px; position: relative; box-shadow: var(--shadow-sm);">
            <div style="position: absolute; top: 12px; right: 12px; background: #DC2626; color: #FFFFFF; border-radius: 999px; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center;">
              {icon('x', 14, '#FFFFFF', 3.0)}
            </div>
            <div style="height: 80px; display: flex; align-items: center; justify-content: center; margin-bottom: 8px;">
              {misuse_01_stretched()}
            </div>
            <div style="border-top: 1px solid #FCA5A5; padding-top: 10px;">
              <div style="font-weight: 700; font-size: 13px; color: #991B1B; margin-bottom: 4px;">01 · Nisbah Diputar (Stretched)</div>
              <p style="font-size: 11.5px; color: #7F1D1D; line-height: 1.4;">Dilarang memampat atau menarik nisbah aspek secara mendatar atau menegak.</p>
            </div>
          </div>

          <!-- Card 2: Oversized W -->
          <div style="background: #FFF5F5; border: 1.5px solid #FECACA; border-radius: 12px; padding: 16px; position: relative; box-shadow: var(--shadow-sm);">
            <div style="position: absolute; top: 12px; right: 12px; background: #DC2626; color: #FFFFFF; border-radius: 999px; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center;">
              {icon('x', 14, '#FFFFFF', 3.0)}
            </div>
            <div style="height: 80px; display: flex; align-items: center; justify-content: center; margin-bottom: 8px;">
              {misuse_02_oversized_w()}
            </div>
            <div style="border-top: 1px solid #FCA5A5; padding-top: 10px;">
              <div style="font-weight: 700; font-size: 13px; color: #991B1B; margin-bottom: 4px;">02 · Huruf W Tidak Seimbang</div>
              <p style="font-size: 11.5px; color: #7F1D1D; line-height: 1.4;">Dilarang membesarkan monogram W sehingga melepasi garisan cap-height 'eev'.</p>
            </div>
          </div>

          <!-- Card 3: Blind Hole -->
          <div style="background: #FFF5F5; border: 1.5px solid #FECACA; border-radius: 12px; padding: 16px; position: relative; box-shadow: var(--shadow-sm);">
            <div style="position: absolute; top: 12px; right: 12px; background: #DC2626; color: #FFFFFF; border-radius: 999px; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center;">
              {icon('x', 14, '#FFFFFF', 3.0)}
            </div>
            <div style="height: 80px; display: flex; align-items: center; justify-content: center; margin-bottom: 8px;">
              {misuse_03_blind_hole()}
            </div>
            <div style="border-top: 1px solid #FCA5A5; padding-top: 10px;">
              <div style="font-weight: 700; font-size: 13px; color: #991B1B; margin-bottom: 4px;">03 · Lubang Titisan Ditutup</div>
              <p style="font-size: 11.5px; color: #7F1D1D; line-height: 1.4;">Dilarang memadam apertur ruang negatif pada huruf W atau mengisi ruang 'e' padat.</p>
            </div>
          </div>

          <!-- Card 4: Broken Ribbon Loop -->
          <div style="background: #FFF5F5; border: 1.5px solid #FECACA; border-radius: 12px; padding: 16px; position: relative; box-shadow: var(--shadow-sm);">
            <div style="position: absolute; top: 12px; right: 12px; background: #DC2626; color: #FFFFFF; border-radius: 999px; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center;">
              {icon('x', 14, '#FFFFFF', 3.0)}
            </div>
            <div style="height: 80px; display: flex; align-items: center; justify-content: center; margin-bottom: 8px;">
              {misuse_04_broken_loop()}
            </div>
            <div style="border-top: 1px solid #FCA5A5; padding-top: 10px;">
              <div style="font-weight: 700; font-size: 13px; color: #991B1B; margin-bottom: 4px;">04 · Gelung Ribon Rosak</div>
              <p style="font-size: 11.5px; color: #7F1D1D; line-height: 1.4;">Dilarang memotong atau menukar alur gelung W menyerupai ribon kesedaran biasa.</p>
            </div>
          </div>

          <!-- Card 5: Heavy Drop Shadow -->
          <div style="background: #FFF5F5; border: 1.5px solid #FECACA; border-radius: 12px; padding: 16px; position: relative; box-shadow: var(--shadow-sm);">
            <div style="position: absolute; top: 12px; right: 12px; background: #DC2626; color: #FFFFFF; border-radius: 999px; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center;">
              {icon('x', 14, '#FFFFFF', 3.0)}
            </div>
            <div style="height: 80px; display: flex; align-items: center; justify-content: center; margin-bottom: 8px;">
              {misuse_05_drop_shadow()}
            </div>
            <div style="border-top: 1px solid #FCA5A5; padding-top: 10px;">
              <div style="font-weight: 700; font-size: 13px; color: #991B1B; margin-bottom: 4px;">05 · Bayang Berat (Drop Shadow)</div>
              <p style="font-size: 11.5px; color: #7F1D1D; line-height: 1.4;">Dilarang mengenakan bayang hitam pekat atau glow yang mengotorkan ketelitian monolin.</p>
            </div>
          </div>

          <!-- Card 6: Event Bias -->
          <div style="background: #FFF5F5; border: 1.5px solid #FECACA; border-radius: 12px; padding: 16px; position: relative; box-shadow: var(--shadow-sm);">
            <div style="position: absolute; top: 12px; right: 12px; background: #DC2626; color: #FFFFFF; border-radius: 999px; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center;">
              {icon('x', 14, '#FFFFFF', 3.0)}
            </div>
            <div style="height: 80px; display: flex; align-items: center; justify-content: center; margin-bottom: 8px;">
              {misuse_06_event_bias()}
            </div>
            <div style="border-top: 1px solid #FCA5A5; padding-top: 10px;">
              <div style="font-weight: 700; font-size: 13px; color: #991B1B; margin-bottom: 4px;">06 · Berat Sebelah (Event Bias)</div>
              <p style="font-size: 11.5px; color: #7F1D1D; line-height: 1.4;">Dilarang meletakkan cincin emas atau simbol agama pada logo demi integriti neutral.</p>
            </div>
          </div>
        </div>
      </div>
      <div class="slide-footer" style="border-top-color: #FECACA; color: #DC2626;">
        <span>WEEV Brand Guidelines</span>
        <span>Prohibited Logo Misuse</span>
      </div>
    </section>
    """

# Slide 13: Primary Palette Tokens (Creative Tactile Color Slabs & 60-30-8-2 Rule)
def slide_13_primary_palette():
    return f"""
    <section class="slide theme-linen" id="slide-13">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('award', 13, 'var(--pink)')} PART 03 // COLOR SYSTEM</span>
          <span class="section-title">Primary Palette Tokens</span>
        </div>
        <div class="slide-meta-right">13 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">The Primary Palette &amp; 60-30-8-2 Golden Balance</h1>
        <p class="lead-text">Calibrated to reflect Malaysian celebration while exceeding WCAG 2.2 AAA accessibility requirements across all ambient lighting conditions.</p>

        <!-- 4 Tactile Color Slabs -->
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px;">
          <!-- Slab 1: Royal Aubergine -->
          <div style="background: #2E1741; color: #FFFFFF; border-radius: 14px; padding: 24px; box-shadow: var(--shadow-md); display: flex; flex-direction: column; justify-content: space-between; height: 320px;">
            <div>
              <div style="font-family: var(--font-mono); font-size: 11px; color: var(--pink); font-weight: 700; margin-bottom: 8px;">DOMINASI 30% · ASAS TEGAS</div>
              <div style="font-weight: 800; font-size: 22px; line-height: 1.2; margin-bottom: 4px;">Royal Aubergine</div>
              <div style="font-family: var(--font-mono); font-size: 14px; color: #E8DFEB;">#2E1741</div>
            </div>
            
            <!-- Live Button on Slab -->
            <div style="padding: 12px; background: rgba(255,255,255,0.08); border-radius: 8px; border: 1px solid rgba(255,255,255,0.12);">
              <div style="font-size: 11px; color: #E8DFEB; margin-bottom: 6px;">Live UI Action Test:</div>
              <button style="background: var(--pink); color: #2E1741; border: none; padding: 6px 12px; border-radius: 6px; font-weight: 700; font-size: 11.5px; width: 100%;">
                Sahkan Tempahan
              </button>
            </div>

            <div style="font-family: var(--font-mono); font-size: 10.5px; color: rgba(255,255,255,0.6); line-height: 1.5; border-top: 1px solid rgba(255,255,255,0.12); padding-top: 10px;">
              RGB: 46, 23, 65<br>
              CMYK: 75, 88, 38, 56<br>
              PANTONE: 518 C
            </div>
          </div>

          <!-- Slab 2: Warm Linen -->
          <div style="background: #FAF7EF; color: var(--ink); border: 1px solid var(--border); border-radius: 14px; padding: 24px; box-shadow: var(--shadow-md); display: flex; flex-direction: column; justify-content: space-between; height: 320px;">
            <div>
              <div style="font-family: var(--font-mono); font-size: 11px; color: var(--muted); font-weight: 700; margin-bottom: 8px;">DOMINASI 60% · KANVAS KELUARGA</div>
              <div style="font-weight: 800; font-size: 22px; line-height: 1.2; margin-bottom: 4px;">Warm Linen</div>
              <div style="font-family: var(--font-mono); font-size: 14px; color: var(--body);">#FAF7EF</div>
            </div>

            <!-- Live Card on Slab -->
            <div style="padding: 12px; background: #FFFFFF; border-radius: 8px; border: 1px solid var(--border);">
              <div style="font-size: 11px; color: var(--muted); margin-bottom: 6px;">Kad Latar Bersih:</div>
              <div style="font-weight: 700; font-size: 12px; color: var(--ink);">Kubah Amanah Aktif</div>
            </div>

            <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--muted); line-height: 1.5; border-top: 1px solid var(--border); padding-top: 10px;">
              RGB: 250, 247, 239<br>
              CMYK: 2, 2, 6, 0<br>
              PANTONE: 7527 C
            </div>
          </div>

          <!-- Slab 3: Bubblegum Pink -->
          <div style="background: #DB619B; color: #FFFFFF; border-radius: 14px; padding: 24px; box-shadow: var(--shadow-md); display: flex; flex-direction: column; justify-content: space-between; height: 320px;">
            <div>
              <div style="font-family: var(--font-mono); font-size: 11px; color: #FAF7EF; font-weight: 700; margin-bottom: 8px;">DOMINASI 8% · PERCIKAN CERIA</div>
              <div style="font-weight: 800; font-size: 22px; line-height: 1.2; margin-bottom: 4px;">Bubblegum Pink</div>
              <div style="font-family: var(--font-mono); font-size: 14px; color: #FCEFF5;">#DB619B</div>
            </div>

            <!-- Live Action on Slab -->
            <div style="padding: 12px; background: rgba(0,0,0,0.1); border-radius: 8px; border: 1px solid rgba(255,255,255,0.2);">
              <div style="font-size: 11px; color: #FFFFFF; margin-bottom: 6px;">Kontras Tinggi:</div>
              <button style="background: #2E1741; color: #FAF7EF; border: none; padding: 6px 12px; border-radius: 6px; font-weight: 700; font-size: 11.5px; width: 100%;">
                Hantar Kad RSVP
              </button>
            </div>

            <div style="font-family: var(--font-mono); font-size: 10.5px; color: rgba(255,255,255,0.8); line-height: 1.5; border-top: 1px solid rgba(255,255,255,0.2); padding-top: 10px;">
              RGB: 219, 97, 155<br>
              CMYK: 14, 76, 12, 0<br>
              PANTONE: 213 C
            </div>
          </div>

          <!-- Slab 4: Sunshine Gold -->
          <div style="background: #E8B536; color: #2E1741; border-radius: 14px; padding: 24px; box-shadow: var(--shadow-md); display: flex; flex-direction: column; justify-content: space-between; height: 320px;">
            <div>
              <div style="font-family: var(--font-mono); font-size: 11px; color: #5B4006; font-weight: 700; margin-bottom: 8px;">DOMINASI 2% · BENANG EMAS</div>
              <div style="font-weight: 800; font-size: 22px; line-height: 1.2; margin-bottom: 4px;">Sunshine Gold</div>
              <div style="font-family: var(--font-mono); font-size: 14px; color: #5B4006;">#E8B536</div>
            </div>

            <!-- Live Badge on Slab -->
            <div style="padding: 12px; background: rgba(46,23,65,0.08); border-radius: 8px; border: 1px solid rgba(46,23,65,0.15);">
              <div style="font-size: 11px; color: #5B4006; margin-bottom: 6px;">Lencana Jaminan:</div>
              <div style="font-weight: 800; font-size: 12px; color: #2E1741; display: flex; align-items: center; gap: 4px;">
                {icon('award', 13, '#2E1741')} Disahkan WEEV
              </div>
            </div>

            <div style="font-family: var(--font-mono); font-size: 10.5px; color: #5B4006; line-height: 1.5; border-top: 1px solid rgba(46,23,65,0.15); padding-top: 10px;">
              RGB: 232, 181, 54<br>
              CMYK: 10, 28, 90, 0<br>
              PANTONE: 1235 C
            </div>
          </div>
        </div>

        <!-- 60-30-8-2 Proportion Bar -->
        <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 16px 20px;">
          <div style="display: flex; justify-content: space-between; font-family: var(--font-mono); font-size: 11px; margin-bottom: 8px;">
            <span>NISBAH APLIKASI KELUASAN WARNA (60% LINEN · 30% AUBERGINE · 8% PINK · 2% GOLD)</span>
            <span style="font-weight: 700; color: var(--aubergine);">FORMULA HARMONI WEEV</span>
          </div>
          <div style="height: 14px; width: 100%; border-radius: 999px; overflow: hidden; display: flex;">
            <div style="width: 60%; background: #FAF7EF; border: 1px solid var(--border);"></div>
            <div style="width: 30%; background: #2E1741;"></div>
            <div style="width: 8%; background: #DB619B;"></div>
            <div style="width: 2%; background: #E8B536;"></div>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Primary Color Palette</span>
      </div>
    </section>
    """

# Slide 14: Celebration & Spark Tokens (Accent Tokens)
def slide_14_celebration_tokens():
    return f"""
    <section class="slide theme-linen" id="slide-14">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('sparkles', 13, 'var(--pink)')} PART 03 // ACCENT SCIENCE</span>
          <span class="section-title">Celebration &amp; Spark Tokens</span>
        </div>
        <div class="slide-meta-right">14 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">Secondary Tokens &amp; System State Signaling</h1>
        <p class="lead-text">Accent tokens direct user focus toward critical actions, escrow status changes, and verification confirmations without visual fatigue.</p>

        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px;">
          <div style="background: var(--pink-wash); border: 1px solid rgba(219, 97, 155, 0.25); border-radius: 12px; padding: 20px;">
            <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--pink-text); margin-bottom: 4px;">--pink-wash</div>
            <div style="font-size: 16px; font-weight: 800; color: var(--pink-text); margin-bottom: 8px;">#FCEFF5</div>
            <p style="font-size: 12px; color: var(--pink-text); line-height: 1.4;">Latar belakang lencana ceria, tag kategori wanita, dan butang sokongan.</p>
          </div>

          <div style="background: var(--gold-wash); border: 1px solid rgba(232, 181, 54, 0.35); border-radius: 12px; padding: 20px;">
            <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--gold-text); margin-bottom: 4px;">--gold-wash</div>
            <div style="font-size: 16px; font-weight: 800; color: var(--gold-text); margin-bottom: 8px;">#FBF3DC</div>
            <p style="font-size: 12px; color: var(--gold-text); line-height: 1.4;">Latar belakang status escrow premium dan kad pengiktirafan rasmi vendor.</p>
          </div>

          <div style="background: var(--green-wash); border: 1px solid #A7F3D0; border-radius: 12px; padding: 20px;">
            <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: #065F46; margin-bottom: 4px;">--green-ok</div>
            <div style="font-size: 16px; font-weight: 800; color: #065F46; margin-bottom: 8px;">#10B981</div>
            <p style="font-size: 12px; color: #065F46; line-height: 1.4;">Status transaksi selesai, milestone disahkan, dan pengesahan RSVP hadir.</p>
          </div>

          <div style="background: var(--red-wash); border: 1px solid #FECACA; border-radius: 12px; padding: 20px;">
            <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: #991B1B; margin-bottom: 4px;">--red-no</div>
            <div style="font-size: 16px; font-weight: 800; color: #991B1B; margin-bottom: 8px;">#EF4444</div>
            <p style="font-size: 12px; color: #991B1B; line-height: 1.4;">Amaran perselisihan escrow, tarikh bertindih, dan pembatalan kecemasan.</p>
          </div>
        </div>

        <!-- Rendered Toast & Notification Banners -->
        <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 14px; padding: 24px; box-shadow: var(--shadow-sm);">
          <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--muted); margin-bottom: 16px;">
            CONTOH KOMPONEN ANTARAMUKA INTERAKTIF
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
            <div style="background: var(--green-wash); border: 1px solid #A7F3D0; border-radius: 10px; padding: 14px 18px; display: flex; align-items: center; gap: 14px;">
              <div style="color: #059669;">{icon('shield-check', 22, '#059669')}</div>
              <div>
                <div style="font-weight: 700; font-size: 13.5px; color: #065F46;">Deposit RM2,000 Selamat di Escrow Vault</div>
                <div style="font-size: 12px; color: #047857;">Vendor hanya dibayar selepas majlis selesai dengan jayanya.</div>
              </div>
            </div>

            <div style="background: var(--gold-wash); border: 1px solid rgba(232, 181, 54, 0.4); border-radius: 10px; padding: 14px 18px; display: flex; align-items: center; gap: 14px;">
              <div style="color: var(--gold-text);">{icon('award', 22, 'var(--gold-text)')}</div>
              <div>
                <div style="font-weight: 700; font-size: 13.5px; color: var(--gold-text);">Pakej 'Raja Sehari' Disahkan Patuh Piawaian</div>
                <div style="font-size: 12px; color: #78350F;">Penarafan 4.9 bintang berdasarkan 84 ulasan majlis sebenar.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Secondary &amp; Accent Tokens</span>
      </div>
    </section>
    """

# Slide 15: Color Science & WCAG 2.2 Audited Contrast Grid
def slide_15_wcag_contrast():
    return f"""
    <section class="slide theme-linen" id="slide-15">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('shield-check', 13, 'var(--pink)')} PART 03 // ACCESSIBILITY</span>
          <span class="section-title">Color Science &amp; Contrast Matrix</span>
        </div>
        <div class="slide-meta-right">15 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">WCAG 2.2 Accessibility Audit (AAA &amp; AA Standards)</h1>
        <p class="lead-text">Specification, not assumptions. Every color pairing is tested on real production UI components to ensure comfortable legibility across all age groups.</p>

        <!-- Gallery of Live Rendered UI Components with Audited Scores -->
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 16px;">
          <!-- Component 1: Primary Action -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 20px; box-shadow: var(--shadow-sm);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
              <span style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--pink-text);">BUTANG TINDAKAN UTAMA</span>
              <span style="background: var(--green-wash); color: #065F46; font-family: var(--font-mono); font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 4px;">6.4:1 · AAA LARGE</span>
            </div>
            <button style="background: #DB619B; color: #2E1741; border: none; width: 100%; padding: 12px; border-radius: 8px; font-weight: 800; font-size: 14px; margin-bottom: 10px; cursor: pointer;">
              Bayar Deposit Escrow
            </button>
            <div style="font-size: 11.5px; color: var(--body); line-height: 1.4;">
              Teks Royal Aubergine (#2E1741) di atas Bubblegum Pink (#DB619B). Lulus penuh piawaian AA dan AAA untuk teks saiz 14px tebal.
            </div>
          </div>

          <!-- Component 2: High-Contrast Dark CTA -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 20px; box-shadow: var(--shadow-sm);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
              <span style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--aubergine);">BUTANG KONTRAS GELAP</span>
              <span style="background: var(--green-wash); color: #065F46; font-family: var(--font-mono); font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 4px;">14.8:1 · AAA PASS</span>
            </div>
            <button style="background: #2E1741; color: #FAF7EF; border: none; width: 100%; padding: 12px; border-radius: 8px; font-weight: 800; font-size: 14px; margin-bottom: 10px; cursor: pointer;">
              Terokai Butik Pengantin
            </button>
            <div style="font-size: 11.5px; color: var(--body); line-height: 1.4;">
              Teks Warm Linen (#FAF7EF) di atas Royal Aubergine (#2E1741). Nisbah 14.8:1 melepasi tahap tertinggi AAA untuk semua saiz teks.
            </div>
          </div>

          <!-- Component 3: Escrow Chip -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 20px; box-shadow: var(--shadow-sm);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
              <span style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--gold-text);">LENCANA AMANAH EMAS</span>
              <span style="background: var(--green-wash); color: #065F46; font-family: var(--font-mono); font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 4px;">7.1:1 · AAA PASS</span>
            </div>
            <div style="background: #FBF3DC; color: #7E5A0C; border: 1px solid rgba(232,181,54,0.4); width: 100%; padding: 10px; border-radius: 8px; font-weight: 800; font-size: 13px; text-align: center; margin-bottom: 10px;">
              {icon('shield-check', 14, '#7E5A0C')} Baki Dilindungi: RM5,000
            </div>
            <div style="font-size: 11.5px; color: var(--body); line-height: 1.4;">
              Teks Gold-Text (#7E5A0C) di atas Gold Wash (#FBF3DC). Memastikan teks maklumat kewangan kekal tajam tanpa silau.
            </div>
          </div>
        </div>

        <!-- Prohibited Low-Contrast Warning Banner -->
        <div style="background: #FFF5F5; border: 1.5px solid #FECACA; border-radius: 12px; padding: 16px 20px; display: flex; align-items: center; justify-content: space-between;">
          <div style="display: flex; align-items: center; gap: 14px;">
            <div style="color: var(--red-no);">{icon('alert-triangle', 24, 'var(--red-no)')}</div>
            <div>
              <div style="font-weight: 800; font-size: 13.5px; color: #991B1B;">
                LARANGAN KRITIKAL: TEKS PUTIH DI ATAS SUNSHINE GOLD (1.8:1 · GAGAL)
              </div>
              <div style="font-size: 12px; color: #7F1D1D;">
                Teks putih di atas kuning emas tidak boleh dibaca di bawah sinaran matahari. Sentiasa gunakan Royal Aubergine (#2E1741) atau Gold-Text (#7E5A0C).
              </div>
            </div>
          </div>
          <span style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: #DC2626; background: #FEE2E2; padding: 4px 10px; border-radius: 6px;">
            STRICT BAN
          </span>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>WCAG 2.2 Contrast Matrix</span>
      </div>
    </section>
    """

# Slide 16: Primary Typeface (Nunito Sans-Serif System Specimen)
def slide_16_typography_nunito():
    return f"""
    <section class="slide theme-linen" id="slide-16">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('file-text', 13, 'var(--pink)')} PART 04 // TYPOGRAPHY</span>
          <span class="section-title">Primary Typeface: Nunito Sans-Serif</span>
        </div>
        <div class="slide-meta-right">16 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">Nunito: Digital Clarity &amp; Humanist Warmth</h1>
        <p class="lead-text">A geometric sans-serif with rounded terminals that introduces approachable warmth and exceptional legibility across dense mobile screens.</p>

        <div style="display: grid; grid-template-columns: 440px 1fr; gap: 32px; height: 100%;">
          <!-- Giant Specimen Box -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; padding: 28px; box-shadow: var(--shadow-sm); display: flex; flex-direction: column; justify-content: space-between;">
            <div>
              <div style="display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid var(--border); padding-bottom: 8px; margin-bottom: 16px;">
                <span style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--pink-text);">SPESIMEN UTAMA</span>
                <span style="font-family: var(--font-mono); font-size: 11px; color: var(--muted);">GOOGLE FONTS · OFL</span>
              </div>
              <div style="font-size: 110px; font-weight: 800; line-height: 1; color: var(--aubergine); margin-bottom: 12px; letter-spacing: -0.03em;">
                Aa
              </div>
              <div style="font-family: var(--font-mono); font-size: 11px; color: var(--muted); line-height: 1.6; margin-bottom: 16px;">
                CAP HEIGHT: 720 · X-HEIGHT: 510 · BASELINE: 0 · DESCENDER: -210
              </div>
              <div style="font-size: 14px; font-weight: 700; color: var(--ink); margin-bottom: 6px;">
                Set Watak Penuh:
              </div>
              <div style="font-size: 13px; color: var(--body); letter-spacing: 0.02em; line-height: 1.5; font-family: var(--font-ui);">
                ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>
                abcdefghijklmnopqrstuvwxyz<br>
                0123456789 &amp; @ # $ RM % ! ? ( )
              </div>
            </div>

            <div style="border-top: 1px solid var(--border); padding-top: 12px; font-family: var(--font-mono); font-size: 11px; color: var(--pink-text); font-weight: 600;">
              CSS: font-family: 'Nunito', system-ui, sans-serif;
            </div>
          </div>

          <!-- Weight Waterfall & Pangram -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; padding: 28px; box-shadow: var(--shadow-sm); display: flex; flex-direction: column; justify-content: space-between;">
            <div>
              <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--muted); margin-bottom: 16px;">
                HIERARKI KETEBALAN &amp; PANGRAM MELAYU
              </div>

              <!-- 4-Tier Weight Waterfall -->
              <div style="display: flex; flex-direction: column; gap: 14px; margin-bottom: 24px;">
                <div>
                  <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--muted); margin-bottom: 2px;">800 · EXTRABOLD (Display &amp; Tajuk H1)</div>
                  <div style="font-size: 24px; font-weight: 800; color: var(--ink); line-height: 1.2;">
                    Tenunan Kasih Abadi Raja Sehari
                  </div>
                </div>
                <div>
                  <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--muted); margin-bottom: 2px;">700 · BOLD (Subjudul &amp; Butang Tindakan)</div>
                  <div style="font-size: 18px; font-weight: 700; color: var(--ink); line-height: 1.25;">
                    Simpanan Amanah Escrow Dijamin Selamat
                  </div>
                </div>
                <div>
                  <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--muted); margin-bottom: 2px;">600 · SEMIBOLD (Label Kad &amp; Navigasi)</div>
                  <div style="font-size: 15px; font-weight: 600; color: var(--body); line-height: 1.3;">
                    Pakej Busana Songket &amp; Dewan Perdana FELDA
                  </div>
                </div>
                <div>
                  <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--muted); margin-bottom: 2px;">400 · REGULAR (Teks Kandungan &amp; Penerangan)</div>
                  <div style="font-size: 14px; font-weight: 400; color: var(--body); line-height: 1.5;">
                    Setiap transaksi dipantau secara telus demi memastikan kelancaran majlis tanpa sebarang keraguan.
                  </div>
                </div>
              </div>

              <!-- Pangram Box -->
              <div style="background: var(--pink-wash); border-left: 3px solid var(--pink); padding: 12px 16px; border-radius: 6px;">
                <div style="font-family: var(--font-mono); font-size: 10.5px; font-weight: 700; color: var(--pink-text); margin-bottom: 2px;">
                  PANGRAM RASMI PERKAHWINAN MALAYSIA
                </div>
                <div style="font-size: 13.5px; color: var(--ink); font-weight: 600; line-height: 1.45;">
                  "Pak Abu menjahit busana songket perkahwinan raja sehari dengan teliti &amp; cekap."
                </div>
              </div>
            </div>

            <div style="font-family: var(--font-mono); font-size: 11px; color: var(--muted); border-top: 1px solid var(--border); padding-top: 10px;">
              PERATURAN: PANJANG BARIS MAKSIMUM 65 AKSARA (MAX-WIDTH: 65CH) UNTUK KESELESAAN MEMBACA.
            </div>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Primary Typography · Nunito</span>
      </div>
    </section>
    """

# Slide 17: Ceremonial Display Typeface (Fraunces Display Serif for Kad Jemputan)
def slide_17_typography_fraunces():
    return f"""
    <section class="slide theme-linen" id="slide-17">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('star', 13, 'var(--gold-text)')} PART 04 // CEREMONIAL TYPE</span>
          <span class="section-title">Ceremonial Serif: Fraunces (`font-kad`)</span>
        </div>
        <div class="slide-meta-right">17 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">Fraunces: Ceremonial Elegance &amp; Regal Heritage</h1>
        <p class="lead-text">A high-contrast Old Style display serif reserved exclusively for Kad Jemputan Digital, ceremonial headings, and official accreditation certificates.</p>

        <div style="display: grid; grid-template-columns: 460px 1fr; gap: 36px; height: 100%; align-items: center;">
          <!-- Left: Real Luxury Kad Jemputan Mockup -->
          <div style="background: #FFFFFF; border: 1px solid rgba(232, 181, 54, 0.4); border-radius: 20px; padding: 36px 32px; box-shadow: 0 16px 40px rgba(46, 23, 65, 0.08); position: relative; text-align: center; display: flex; flex-direction: column; justify-content: space-between; height: 440px;">
            <!-- Gold Corner Flourishes -->
            <div style="position: absolute; top: 12px; left: 12px; font-family: var(--font-mono); font-size: 11px; color: var(--gold);">{icon('sparkles', 14, 'var(--gold)')}</div>
            <div style="position: absolute; top: 12px; right: 12px; font-family: var(--font-mono); font-size: 11px; color: var(--gold);">{icon('sparkles', 14, 'var(--gold)')}</div>
            
            <div>
              <div style="font-family: var(--font-kad); font-size: 13px; font-style: italic; color: var(--gold-text); letter-spacing: 0.15em; text-transform: uppercase; margin-bottom: 12px;">
                Walimatulurus
              </div>
              <div style="font-family: var(--font-kad); font-size: 32px; font-weight: 700; color: var(--aubergine); line-height: 1.2; margin-bottom: 6px;">
                Adam &amp; Hawa
              </div>
              <div style="font-size: 12px; color: var(--muted); margin-bottom: 20px; font-family: var(--font-ui);">
                Sabtu, 28 November 2026 · Bersamaan 18 Jamadilakhir 1448H
              </div>
              <div style="width: 48px; height: 1px; background: var(--gold); margin: 0 auto 20px auto;"></div>
              <p style="font-family: var(--font-kad); font-size: 15px; font-style: italic; color: var(--body); line-height: 1.6; max-width: 320px; margin: 0 auto;">
                "Menenun detik bahagia, menyimpul kasih dua jiwa ke jinjang pelamin yang diberkati."
              </p>
            </div>

            <div style="border-top: 1px solid var(--border); padding-top: 14px; display: flex; justify-content: space-between; align-items: center; font-family: var(--font-mono); font-size: 10px; color: var(--gold-text);">
              <span>DEWAN PERDANA FELDA, KL</span>
              <span style="font-weight: 700;">WEEV KAD DIGITAL</span>
            </div>
          </div>

          <!-- Right: Type Rules & Specimen Details -->
          <div style="display: flex; flex-direction: column; gap: 16px;">
            <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 14px; padding: 22px; box-shadow: var(--shadow-sm);">
              <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--gold-text); margin-bottom: 12px;">
                PERATURAN DISIPLIN PENGGUNAAN (STRICT APPLICATION)
              </div>
              <ul style="list-style: none; display: flex; flex-direction: column; gap: 10px; font-size: 13px; color: var(--body);">
                <li style="display: flex; gap: 10px; align-items: flex-start;">
                  <span style="color: var(--gold-text);">{icon('check', 16, 'var(--gold-text)')}</span>
                  <span><strong>Khas Untuk Kad Jemputan:</strong> Digunakan pada nama pengantin, ucapan doa pembuka, dan tarikh sanding majlis.</span>
                </li>
                <li style="display: flex; gap: 10px; align-items: flex-start;">
                  <span style="color: var(--gold-text);">{icon('check', 16, 'var(--gold-text)')}</span>
                  <span><strong>Sijil "Disahkan WEEV":</strong> Digunakan pada tajuk anugerah kemuliaan vendor dan watikah integriti.</span>
                </li>
                <li style="display: flex; gap: 10px; align-items: flex-start;">
                  <span style="color: var(--red-no);">{icon('x', 16, 'var(--red-no)')}</span>
                  <span style="color: #991B1B;"><strong>DILARANG SAMA SEKALI</strong> pada butang UI aplikasi, borang input data kewangan, dan teks navigasi tabular.</span>
                </li>
              </ul>
            </div>

            <div style="background: var(--gold-wash); border: 1px solid rgba(232, 181, 54, 0.4); border-radius: 14px; padding: 20px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <span style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--gold-text);">TOKEN CSS &amp; INTEGRASI</span>
                <span style="font-family: var(--font-mono); font-size: 11px; color: var(--gold-text);">GOOGLE FONTS · FRAUNCES</span>
              </div>
              <div style="font-family: var(--font-mono); font-size: 13px; color: var(--aubergine); font-weight: 600; margin-bottom: 4px;">
                --font-kad: 'Fraunces', Georgia, serif;
              </div>
              <p style="font-size: 12px; color: var(--gold-text); line-height: 1.45;">
                Optical size parameter: font-optical-sizing: auto; font-variation-settings: 'opsz' 144, 'wght' 700;
              </p>
            </div>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Ceremonial Typography · Fraunces</span>
      </div>
    </section>
    """

# Slide 18: 3D Claymorphic Category System (All 10 Real Category Assets)
def slide_18_claymorphic_categories():
    return f"""
    <section class="slide theme-linen" id="slide-18">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('layers', 13, 'var(--pink)')} PART 05 // ICONOGRAPHY</span>
          <span class="section-title">3D Claymorphic Category System</span>
        </div>
        <div class="slide-meta-right">18 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">The 10 Claymorphic Category Assets</h1>
        <p class="lead-text">Tactile matte clay finishes with 135° ambient illumination inject physical playfulness into digital browsing.</p>

        <!-- 10 Real Category Assets on Floating Illuminated Pedestals -->
        <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; margin-bottom: 20px;">
          <!-- Cat 1 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; padding: 14px; display: flex; flex-direction: column; align-items: center; box-shadow: var(--shadow-clay);">
            <img src="img/cat/cat-pelamin.png" alt="Pelamin" style="height: 64px; width: 64px; object-fit: contain; margin-bottom: 8px;" />
            <div style="font-weight: 800; font-size: 13px; color: var(--ink);">Pelamin</div>
            <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--muted);">Dekorasi Sanding</div>
          </div>

          <!-- Cat 2 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; padding: 14px; display: flex; flex-direction: column; align-items: center; box-shadow: var(--shadow-clay);">
            <img src="img/cat/cat-foto.png" alt="Fotografi" style="height: 64px; width: 64px; object-fit: contain; margin-bottom: 8px;" />
            <div style="font-weight: 800; font-size: 13px; color: var(--ink);">Fotografi</div>
            <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--muted);">Lensa &amp; Video</div>
          </div>

          <!-- Cat 3 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; padding: 14px; display: flex; flex-direction: column; align-items: center; box-shadow: var(--shadow-clay);">
            <img src="img/cat/cat-katering.png" alt="Katering" style="height: 64px; width: 64px; object-fit: contain; margin-bottom: 8px;" />
            <div style="font-weight: 800; font-size: 13px; color: var(--ink);">Katering</div>
            <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--muted);">Jamuan Selera</div>
          </div>

          <!-- Cat 4 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; padding: 14px; display: flex; flex-direction: column; align-items: center; box-shadow: var(--shadow-clay);">
            <img src="img/cat/cat-bride.png" alt="Busana" style="height: 64px; width: 64px; object-fit: contain; margin-bottom: 8px;" />
            <div style="font-weight: 800; font-size: 13px; color: var(--ink);">Busana</div>
            <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--muted);">Songket &amp; Gaun</div>
          </div>

          <!-- Cat 5 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; padding: 14px; display: flex; flex-direction: column; align-items: center; box-shadow: var(--shadow-clay);">
            <img src="img/cat/cat-dewan.png" alt="Dewan" style="height: 64px; width: 64px; object-fit: contain; margin-bottom: 8px;" />
            <div style="font-weight: 800; font-size: 13px; color: var(--ink);">Dewan &amp; Kanopi</div>
            <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--muted);">Lokasi Majlis</div>
          </div>

          <!-- Cat 6 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; padding: 14px; display: flex; flex-direction: column; align-items: center; box-shadow: var(--shadow-clay);">
            <img src="img/cat/cat-inai.png" alt="Inai" style="height: 64px; width: 64px; object-fit: contain; margin-bottom: 8px;" />
            <div style="font-weight: 800; font-size: 13px; color: var(--ink);">Inai &amp; Spa</div>
            <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--muted);">Sentuhan Seni</div>
          </div>

          <!-- Cat 7 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; padding: 14px; display: flex; flex-direction: column; align-items: center; box-shadow: var(--shadow-clay);">
            <img src="img/cat/cat-mc.png" alt="Pengacara" style="height: 64px; width: 64px; object-fit: contain; margin-bottom: 8px;" />
            <div style="font-weight: 800; font-size: 13px; color: var(--ink);">Pengacara / MC</div>
            <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--muted);">Pengemudi Acara</div>
          </div>

          <!-- Cat 8 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; padding: 14px; display: flex; flex-direction: column; align-items: center; box-shadow: var(--shadow-clay);">
            <img src="img/cat/cat-makeup.png" alt="Solekan" style="height: 64px; width: 64px; object-fit: contain; margin-bottom: 8px;" />
            <div style="font-weight: 800; font-size: 13px; color: var(--ink);">Solekan (MUA)</div>
            <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--muted);">Riasan Wajah</div>
          </div>

          <!-- Cat 9 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; padding: 14px; display: flex; flex-direction: column; align-items: center; box-shadow: var(--shadow-clay);">
            <img src="img/cat/cat-kompang.png" alt="Kompang" style="height: 64px; width: 64px; object-fit: contain; margin-bottom: 8px;" />
            <div style="font-weight: 800; font-size: 13px; color: var(--ink);">Kompang &amp; Silat</div>
            <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--muted);">Paluan Sambutan</div>
          </div>

          <!-- Cat 10 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; padding: 14px; display: flex; flex-direction: column; align-items: center; box-shadow: var(--shadow-clay);">
            <img src="img/cat/cat-band.png" alt="Live Band" style="height: 64px; width: 64px; object-fit: contain; margin-bottom: 8px;" />
            <div style="font-weight: 800; font-size: 13px; color: var(--ink);">Muzik &amp; Hiburan</div>
            <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--muted);">Alunan Acara</div>
          </div>
        </div>

        <!-- Token Specs Panel -->
        <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 14px 20px; display: flex; justify-content: space-between; align-items: center; font-family: var(--font-mono); font-size: 11px; color: var(--muted);">
          <span>TOKEN 3D: BORDER-RADIUS=24px · LIGHT-ANGLE=135° TOP-LEFT · AMBIENT OCCLUSION PASS</span>
          <span style="color: var(--pink); font-weight: 700;">CSS: box-shadow: inset 0 2px 4px rgba(255,255,255,0.6), 0 10px 24px rgba(46,23,65,0.08);</span>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>3D Category Icons</span>
      </div>
    </section>
    """

# Slide 19: Art Direction & Photography Standard (4 Curated Real Photos)
def slide_19_photography():
    return f"""
    <section class="slide theme-linen" id="slide-19">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('camera', 13, 'var(--pink)')} PART 05 // PHOTOGRAPHY</span>
          <span class="section-title">Art Direction &amp; Photography Standard</span>
        </div>
        <div class="slide-meta-right">19 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">Authentic Imagery: The Malaysian Wedding Soul</h1>
        <p class="lead-text">WEEV rejects generic western stock photography. We celebrate genuine emotion, familial warmth, and the rich tactile heritage of Malaysian celebrations.</p>

        <!-- 4-Quadrant Curated Photo Grid -->
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 18px;">
          <div style="border-radius: 14px; overflow: hidden; position: relative; height: 340px; box-shadow: var(--shadow-md);">
            <img src="img/gen/couple.jpg" alt="Couple" style="width: 100%; height: 100%; object-fit: cover;" />
            <div style="position: absolute; bottom: 0; left: 0; right: 0; padding: 16px; background: linear-gradient(to top, rgba(0,0,0,0.85), transparent); color: #FFFFFF;">
              <div style="font-weight: 700; font-size: 13px;">Emosi Tulus (Candid)</div>
              <div style="font-size: 11px; color: #E8DFEB;">Senyuman ikhlas tanpa 'pose' plastik.</div>
            </div>
          </div>

          <div style="border-radius: 14px; overflow: hidden; position: relative; height: 340px; box-shadow: var(--shadow-md);">
            <img src="img/gen/pelamin.jpg" alt="Pelamin" style="width: 100%; height: 100%; object-fit: cover;" />
            <div style="position: absolute; bottom: 0; left: 0; right: 0; padding: 16px; background: linear-gradient(to top, rgba(0,0,0,0.85), transparent); color: #FFFFFF;">
              <div style="font-weight: 700; font-size: 13px;">Keindahan Kraf Pelamin</div>
              <div style="font-size: 11px; color: #E8DFEB;">Pencahayaan semula jadi golden hour.</div>
            </div>
          </div>

          <div style="border-radius: 14px; overflow: hidden; position: relative; height: 340px; box-shadow: var(--shadow-md);">
            <img src="img/gen/catering.jpg" alt="Catering" style="width: 100%; height: 100%; object-fit: cover;" />
            <div style="position: absolute; bottom: 0; left: 0; right: 0; padding: 16px; background: linear-gradient(to top, rgba(0,0,0,0.85), transparent); color: #FFFFFF;">
              <div style="font-weight: 700; font-size: 13px;">Kemeriahan Jamuan Kenduri</div>
              <div style="font-size: 11px; color: #E8DFEB;">Lauk-pauk tradisi yang menyatukan tetamu.</div>
            </div>
          </div>

          <div style="border-radius: 14px; overflow: hidden; position: relative; height: 340px; box-shadow: var(--shadow-md);">
            <img src="img/gen/photographer.jpg" alt="Photographer" style="width: 100%; height: 100%; object-fit: cover;" />
            <div style="position: absolute; bottom: 0; left: 0; right: 0; padding: 16px; background: linear-gradient(to top, rgba(0,0,0,0.85), transparent); color: #FFFFFF;">
              <div style="font-weight: 700; font-size: 13px;">Dedikasi Vendor Artisan</div>
              <div style="font-size: 11px; color: #E8DFEB;">Momen di sebalik tabir yang teliti.</div>
            </div>
          </div>
        </div>

        <!-- Photography Rules Banner -->
        <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 12px 20px; display: flex; justify-content: space-between; align-items: center; font-family: var(--font-mono); font-size: 11px;">
          <span style="color: var(--aubergine); font-weight: 700;">SYARAT MANDATORI: PENCAHAYAAN AMBIENT LEMBUT · WARNA KULIT ASLI · SIFAR 'FILTER' MELAMPAU</span>
          <span style="color: var(--red-no); font-weight: 700;">{icon('x', 13, 'var(--red-no)')} DILARANG STOK BARAT TIDAK RELEVAN</span>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Photography &amp; Art Direction</span>
      </div>
    </section>
    """

# Slide 20: 60fps Continuous Logo Flow & Motion Choreography
def slide_20_motion():
    return f"""
    <section class="slide theme-dark" id="slide-20">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('sparkles', 13, '#F8B4D4')} PART 05 // MOTION DESIGN</span>
          <span class="section-title">60fps Continuous Logo Flow</span>
        </div>
        <div class="slide-meta-right">20 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title" style="color: #FFFFFF;">Motion Choreography: The Continuous Weave</h1>
        <p class="lead-text" style="color: rgba(250, 247, 239, 0.8);">The WEEV mark does not abruptly appear; it is woven from left to right like golden thread on a traditional songket loom across a 1200ms sequence at 60 frames per second.</p>

        <div style="display: grid; grid-template-columns: 1fr 420px; gap: 36px; height: 100%; align-items: center;">
          <!-- Visual Motion Timeline Graphic -->
          <div style="background: #14081E; border: 1px solid rgba(255,255,255,0.15); border-radius: 16px; height: 440px; display: flex; flex-direction: column; justify-content: center; align-items: center; position: relative; padding: 24px;">
            <div style="margin-bottom: 32px;">
              {full_wordmark_svg('#FAF7EF', '#DB619B', 480)}
            </div>

            <!-- Easing Curve Graph Visualization -->
            <div style="width: 80%; height: 80px; border-bottom: 2px solid var(--pink); border-left: 2px solid var(--pink); position: relative; margin-top: 10px;">
              <svg width="100%" height="80" viewBox="0 0 400 80" preserveAspectRatio="none">
                <path d="M0,80 C64,0 120,5 400,0" fill="none" stroke="#E8B536" stroke-width="4"/>
              </svg>
              <div style="position: absolute; bottom: -24px; left: 0; font-family: var(--font-mono); font-size: 10px; color: rgba(250,247,239,0.5);">0ms START</div>
              <div style="position: absolute; bottom: -24px; left: 50%; transform: translateX(-50%); font-family: var(--font-mono); font-size: 10px; color: var(--pink);">600ms APERTURE</div>
              <div style="position: absolute; bottom: -24px; right: 0; font-family: var(--font-mono); font-size: 10px; color: rgba(250,247,239,0.5);">1200ms SETTLE</div>
            </div>

            <div style="position: absolute; top: 16px; left: 20px; font-family: var(--font-mono); font-size: 11px; color: var(--gold);">
              EASING: cubic-bezier(0.16, 1, 0.3, 1) · WEAVE-FLOW
            </div>
          </div>

          <!-- Motion Sequence Steps -->
          <div style="display: flex; flex-direction: column; gap: 14px; font-family: var(--font-ui);">
            <div style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 16px;">
              <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--pink); margin-bottom: 4px;">FASA 01 · 0ms - 400ms</div>
              <div style="font-weight: 700; font-size: 14px; color: #FFFFFF; margin-bottom: 4px;">Penarikan Benang Pertama W</div>
              <p style="font-size: 12px; color: rgba(250,247,239,0.7); line-height: 1.4;">Monogram W dilukis secara monolin lancar dari sudut bawah kiri membentuk lengkungan hati.</p>
            </div>

            <div style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 16px;">
              <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--gold); margin-bottom: 4px;">FASA 02 · 400ms - 900ms</div>
              <div style="font-weight: 700; font-size: 14px; color: #FFFFFF; margin-bottom: 4px;">Potongan Pantas 33° e-Cut</div>
              <p style="font-size: 12px; color: rgba(250,247,239,0.7); line-height: 1.4;">Huruf 'eev' terbuka serentak dengan sudut 33 darjah menghasilkan ilusi tenunan kain siap.</p>
            </div>

            <div style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 16px;">
              <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: #38BDF8; margin-bottom: 4px;">FASA 03 · 900ms - 1200ms</div>
              <div style="font-weight: 700; font-size: 14px; color: #FFFFFF; margin-bottom: 4px;">Percikan Jalur Merah Jambu</div>
              <p style="font-size: 12px; color: rgba(250,247,239,0.7); line-height: 1.4;">Garis ribon merah jambu bersinar lembut menandakan pengaktifan perlindungan sistem escrow.</p>
            </div>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Motion Choreography</span>
      </div>
    </section>
    """

# New Spread (v3.1): Bespoke Songket Weave Pattern & Surface Motifs
def slide_20b_songket_weave():
    return f"""
    <section class="slide theme-linen" id="slide-22">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('layers', 13, 'var(--pink)')} PART 05 // SURFACE PATTERN</span>
          <span class="section-title">WEEV Songket Weave Pattern</span>
        </div>
        <div class="slide-meta-right">22 / 26</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">Bespoke Songket Weave: Heritage Geometry</h1>
        <p class="lead-text">Replacing generic diamond lattices with a custom repeating Malaysian Songket motif (<code>brand-kit/weev-songket-weave.svg</code>) woven into HomeScreen headers and Kad Jemputan cards.</p>

        <div style="display: grid; grid-template-columns: 1fr 1fr 340px; gap: 20px; align-items: stretch; margin-top: 6px;">
          <!-- Light Surface Application -->
          <div style="background: #FAF7EF; border: 1px solid var(--border); border-radius: 16px; overflow: hidden; box-shadow: var(--shadow-card); display: flex; flex-direction: column;">
            <div style="flex: 1; min-height: 280px; background-color: #FAF7EF; background-image: url('brand-kit/weev-songket-weave.svg'); background-size: 96px 96px; position: relative; display: flex; align-items: center; justify-content: center;">
              <div style="background: rgba(255,255,255,0.92); backdrop-filter: blur(6px); border: 1px solid var(--border); border-radius: 14px; padding: 18px 24px; text-align: center; box-shadow: var(--shadow-sm);">
                <div style="font-family: var(--font-kad); font-size: 20px; font-weight: 700; color: var(--aubergine);">Aina &amp; Danial</div>
                <div style="font-size: 11px; color: var(--muted); font-weight: 700; margin-top: 2px;">14 FEBRUARI 2027 · SHAH ALAM</div>
              </div>
            </div>
            <div style="padding: 14px 18px; background: #FFFFFF; border-top: 1px solid var(--border);">
              <div style="font-family: var(--font-mono); font-size: 10.5px; font-weight: 700; color: var(--aubergine);">LIGHT CANVAS · WARM LINEN</div>
              <div style="font-size: 12px; color: var(--muted); margin-top: 3px;">Used at 6–10% opacity behind Kad Jemputan cards &amp; editorial hero banners.</div>
            </div>
          </div>

          <!-- Dark Surface Application -->
          <div style="background: #2E1741; border: 1px solid rgba(255,255,255,0.12); border-radius: 16px; overflow: hidden; box-shadow: var(--shadow-card); display: flex; flex-direction: column;">
            <div style="flex: 1; min-height: 280px; background-color: #2E1741; background-image: url('brand-kit/weev-songket-weave.svg'); background-size: 96px 96px; position: relative; display: flex; align-items: center; justify-content: center;">
              <div style="background: rgba(46,23,65,0.88); border: 1px solid rgba(232,181,54,0.45); border-radius: 14px; padding: 18px 24px; text-align: center;">
                <img src="logos/final/svg/weev-wordmark-white.svg" alt="WEEV White" style="height: 36px; width: auto; margin-bottom: 6px;" />
                <div style="font-family: var(--font-mono); font-size: 10px; color: #F7D788; font-weight: 700; letter-spacing: 0.08em;">SETIAP DETIK TERJALIN INDAH</div>
              </div>
            </div>
            <div style="padding: 14px 18px; background: #1E0D2C; border-top: 1px solid rgba(255,255,255,0.1);">
              <div style="font-family: var(--font-mono); font-size: 10.5px; font-weight: 700; color: #F7D788;">DARK CANVAS · ROYAL AUBERGINE</div>
              <div style="font-size: 12px; color: rgba(250,247,239,0.75); margin-top: 3px;">Paired with Sunshine Gold &amp; White lockups on HomeScreen hero &amp; Splash backs.</div>
            </div>
          </div>

          <!-- Specification Card -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; padding: 20px; box-shadow: var(--shadow-sm); display: flex; flex-direction: column; justify-content: space-between; gap: 12px;">
            <div>
              <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--pink-text); margin-bottom: 10px;">TILE SPECIFICATION</div>
              <div style="background: var(--linen); border: 1px dashed var(--border); border-radius: 12px; padding: 14px; display: flex; justify-content: center; margin-bottom: 12px;">
                <img src="brand-kit/weev-songket-weave.svg" alt="Songket Tile" style="width: 110px; height: 110px; border-radius: 8px; border: 1px solid var(--border); background: #FFFFFF;" />
              </div>
              <ul style="list-style: none; display: flex; flex-direction: column; gap: 7px; font-size: 12px; color: var(--body);">
                <li><strong>Geometry:</strong> Seamless 45° woven interlocking motif inspired by traditional Malay Songket.</li>
                <li><strong>Production Path:</strong> <code>preview/brand-kit/weev-songket-weave.svg</code></li>
                <li><strong>In-App Surfaces:</strong> <code>HomeScreen.tsx</code> &amp; <code>KadCard.tsx</code>.</li>
              </ul>
            </div>
            <div style="background: var(--gold-wash); border: 1px solid rgba(232,181,54,0.35); border-radius: 10px; padding: 10px 12px; font-size: 11.5px; color: var(--gold-text); font-weight: 700;">
              Rule: Never layer over dense body copy; reserve for headers, invitation borders, and empty surface texture.
            </div>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines · Edition 3.1</span>
        <span>Songket Weave Pattern · brand-kit/</span>
      </div>
    </section>
    """

# Slide 21: Mobile Product Interface (Realistic CSS iPhone 16 Mockup Frame)
def slide_21_mobile_interface():
    return f"""
    <section class="slide theme-linen" id="slide-21">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('smartphone', 13, 'var(--pink)')} PART 06 // APPLICATION</span>
          <span class="section-title">Digital Interface &amp; Spatial Tokens</span>
        </div>
        <div class="slide-meta-right">21 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">The WEEV Mobile Product Experience</h1>
        <p class="lead-text">The customer app combines an 8px spatial grid, 20px claymorphic cards, and escrow security badges at every critical interaction touchpoint.</p>

        <div style="display: grid; grid-template-columns: 360px 1fr; gap: 48px; height: 100%; align-items: center;">
          <!-- Realistic CSS iPhone 16 Frame -->
          <div style="width: 310px; height: 490px; background: #000000; border-radius: 44px; padding: 10px; box-shadow: 0 20px 50px rgba(46, 23, 65, 0.25); border: 4px solid #332042; position: relative;">
            <!-- Inner Screen -->
            <div style="width: 100%; height: 100%; background: #FAF7EF; border-radius: 34px; overflow: hidden; display: flex; flex-direction: column; position: relative;">
              <!-- Dynamic Island -->
              <div style="position: absolute; top: 8px; left: 50%; transform: translateX(-50%); width: 84px; height: 20px; background: #000000; border-radius: 999px; z-index: 10;"></div>

              <!-- App Status Bar -->
              <div style="height: 38px; padding: 0 18px; display: flex; justify-content: space-between; align-items: flex-end; font-size: 10px; font-weight: 700; color: #2E1741; flex-shrink: 0; padding-bottom: 4px;">
                <span>9:41</span>
                <span>5G · 100%</span>
              </div>

              <!-- App Navigation Header -->
              <div style="padding: 10px 16px 8px 16px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border); flex-shrink: 0;">
                <div style="height: 20px;">
                  {full_wordmark_svg('#2E1741', '#DB619B', 80)}
                </div>
                <div style="display: flex; gap: 8px;">
                  <span style="font-size: 11px; font-weight: 700; color: var(--pink-text); background: var(--pink-wash); padding: 3px 8px; border-radius: 999px;">KL &amp; SEL</span>
                </div>
              </div>

              <!-- Feed Content -->
              <div style="flex: 1; padding: 12px 14px; overflow: hidden; display: flex; flex-direction: column; gap: 10px;">
                <!-- Category Scroll Pills -->
                <div style="display: flex; gap: 6px; overflow: hidden;">
                  <span style="background: var(--aubergine); color: #FFFFFF; font-size: 10px; font-weight: 700; padding: 4px 10px; border-radius: 999px; white-space: nowrap;">Semua</span>
                  <span style="background: #FFFFFF; border: 1px solid var(--border); color: var(--body); font-size: 10px; font-weight: 600; padding: 4px 8px; border-radius: 999px; white-space: nowrap;">Pelamin</span>
                  <span style="background: #FFFFFF; border: 1px solid var(--border); color: var(--body); font-size: 10px; font-weight: 600; padding: 4px 8px; border-radius: 999px; white-space: nowrap;">Katering</span>
                  <span style="background: #FFFFFF; border: 1px solid var(--border); color: var(--body); font-size: 10px; font-weight: 600; padding: 4px 8px; border-radius: 999px; white-space: nowrap;">Foto</span>
                </div>

                <!-- Featured Vendor Card -->
                <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 14px; overflow: hidden; box-shadow: var(--shadow-sm);">
                  <div style="height: 100px; position: relative;">
                    <img src="img/gen/pelamin.jpg" alt="Pelamin" style="width: 100%; height: 100%; object-fit: cover;" />
                    <div style="position: absolute; top: 6px; right: 6px; background: rgba(46,23,65,0.9); color: #FFFFFF; font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 4px; display: flex; align-items: center; gap: 3px;">
                      {icon('award', 10, 'var(--gold)')} Disahkan
                    </div>
                  </div>
                  <div style="padding: 10px;">
                    <div style="font-weight: 800; font-size: 12px; color: var(--ink);">Pelamin Anggun Melati</div>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 4px;">
                      <span style="font-size: 11px; font-weight: 700; color: var(--pink-text);">RM4,800 · Pakej Lengkap</span>
                      <span style="font-size: 10px; color: var(--gold-text); font-weight: 700;">★ 4.9 (128)</span>
                    </div>
                    <button style="width: 100%; background: var(--pink); color: #2E1741; border: none; padding: 6px; border-radius: 6px; font-size: 10.5px; font-weight: 800; margin-top: 8px;">
                      Tempah Simpanan Escrow
                    </button>
                  </div>
                </div>

                <!-- Small Card -->
                <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; padding: 8px 10px; display: flex; align-items: center; gap: 8px;">
                  <img src="img/cat/cat-bride.png" alt="Busana" style="width: 32px; height: 32px; object-fit: contain;" />
                  <div>
                    <div style="font-weight: 700; font-size: 11px; color: var(--ink);">Busana Songket Diraja</div>
                    <div style="font-size: 9.5px; color: var(--muted);">Deposit Dilindungi WEEV Vault</div>
                  </div>
                </div>
              </div>

              <!-- Bottom Tab Bar -->
              <div style="height: 48px; background: #FFFFFF; border-top: 1px solid var(--border); display: flex; justify-content: space-around; align-items: center; font-size: 18px; color: var(--muted); flex-shrink: 0;">
                <span style="color: var(--pink);">{icon('compass', 18, 'var(--pink)')}</span>
                <span>{icon('sparkles', 18, 'var(--muted)')}</span>
                <span>{icon('lock', 18, 'var(--muted)')}</span>
                <span>{icon('feather', 18, 'var(--muted)')}</span>
              </div>
            </div>
          </div>

          <!-- Spatial Guidelines on Right -->
          <div style="display: flex; flex-direction: column; gap: 16px;">
            <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 14px; padding: 22px; box-shadow: var(--shadow-sm);">
              <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--aubergine); margin-bottom: 12px;">
                RITMA SPATIAL 8PX &amp; JELAJAH ELEVASI
              </div>
              <ul style="list-style: none; display: flex; flex-direction: column; gap: 10px; font-size: 13px; color: var(--body);">
                <li style="display: flex; gap: 10px; align-items: flex-start;">
                  <span style="color: var(--pink);">{icon('check', 16, 'var(--pink)')}</span>
                  <span><strong>Grid Sistem 8px:</strong> Semua jarak padding, margin, dan ketinggian komponen mematuhi gandaan 8 (8px, 16px, 24px, 32px).</span>
                </li>
                <li style="display: flex; gap: 10px; align-items: flex-start;">
                  <span style="color: var(--pink);">{icon('check', 16, 'var(--pink)')}</span>
                  <span><strong>Jejari Kad (Border Radius):</strong> Bekas luar 16px, butang interaktif 8px, lencana status 999px pill.</span>
                </li>
                <li style="display: flex; gap: 10px; align-items: flex-start;">
                  <span style="color: var(--pink);">{icon('check', 16, 'var(--pink)')}</span>
                  <span><strong>Ketukan Jari Selesa:</strong> Sasaran sentuhan minimum 48px × 48px pada setiap butang mudah alih.</span>
                </li>
              </ul>
            </div>

            <div style="background: var(--pink-wash); border: 1px solid rgba(219, 97, 155, 0.25); border-radius: 14px; padding: 18px;">
              <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--pink-text); margin-bottom: 6px;">
                INTEGRASI SISTEM TOKENS PRODUK
              </div>
              <p style="font-size: 12.5px; color: var(--pink-text); line-height: 1.45;">
                Komponen mudah alih menggunakan pemboleh ubah CSS berpusat (--aubergine, --pink, --shadow-sm), memastikan ketepatan 100% antara reka bentuk Figma dan kod aplikasi Swift/Flutter.
              </p>
            </div>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Product UI &amp; Spatial System</span>
      </div>
    </section>
    """

# Slide 22: Multi-Role Ecosystem Architecture
def slide_22_ecosystem():
    return f"""
    <section class="slide theme-linen" id="slide-22">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('layers', 13, 'var(--pink)')} PART 06 // ECOSYSTEM</span>
          <span class="section-title">Multi-Role Architecture</span>
        </div>
        <div class="slide-meta-right">22 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">Three Connected Portals: Couple, Vendor, Vault</h1>
        <p class="lead-text">A single design language unifying three distinct user journeys across the Malaysian matrimonial ecosystem.</p>

        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; height: 100%;">
          <!-- Portal 1 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; padding: 24px; box-shadow: var(--shadow-sm); display: flex; flex-direction: column; justify-content: space-between; border-top: 4px solid var(--pink);">
            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <span style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--pink-text);">PERANAN 01 · PENGANTIN</span>
                <span style="color: var(--pink);">{icon('smartphone', 20, 'var(--pink)')}</span>
              </div>
              <div style="font-weight: 800; font-size: 18px; color: var(--ink); margin-bottom: 8px;">Aplikasi Pengantin (Mobile)</div>
              <p style="font-size: 13px; color: var(--body); line-height: 1.5; margin-bottom: 16px;">
                Dihoskan pada iOS &amp; Android. Fokus kepada penerokaan vendor impian, pengesahan pelepasan deposit berperingkat, dan perkongsian Kad Jemputan Digital.
              </p>
              <div style="background: var(--pink-wash); border-radius: 8px; padding: 12px; font-size: 12px; color: var(--pink-text); line-height: 1.4;">
                Ciri Utama: Papan Pemuka Belanjawan Majlis, Kod QR Jemputan, &amp; Butang Pelepasan Escrow Segera.
              </div>
            </div>
            <div style="border-top: 1px solid var(--border); padding-top: 12px; font-family: var(--font-mono); font-size: 11px; color: var(--muted);">
              TEMA KANVAS: WARM LINEN (#FAF7EF)
            </div>
          </div>

          <!-- Portal 2 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; padding: 24px; box-shadow: var(--shadow-sm); display: flex; flex-direction: column; justify-content: space-between; border-top: 4px solid var(--aubergine);">
            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <span style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--aubergine);">PERANAN 02 · VENDOR OS</span>
                <span style="color: var(--aubergine);">{icon('calendar', 20, 'var(--aubergine)')}</span>
              </div>
              <div style="font-weight: 800; font-size: 18px; color: var(--ink); margin-bottom: 8px;">Vendor OS (Tablet / Desktop)</div>
              <p style="font-size: 13px; color: var(--body); line-height: 1.5; margin-bottom: 16px;">
                Sistem pengurusan slot tempahan bertarikh, pengesahan invois digital, dan penyerahan bukti siap kerja sebelum menuntut bayaran escrow.
              </p>
              <div style="background: #FAF7EF; border-radius: 8px; padding: 12px; font-size: 12px; color: var(--ink); line-height: 1.4;">
                Ciri Utama: Kalendar Kunci Tarikh Sanding, Penjejak Bayaran Berperingkat, &amp; Lencana "Disahkan WEEV".
              </div>
            </div>
            <div style="border-top: 1px solid var(--border); padding-top: 12px; font-family: var(--font-mono); font-size: 11px; color: var(--muted);">
              TEMA KANVAS: PUTIH BERSIH &amp; AUBERGINE
            </div>
          </div>

          <!-- Portal 3 -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 16px; padding: 24px; box-shadow: var(--shadow-sm); display: flex; flex-direction: column; justify-content: space-between; border-top: 4px solid var(--gold);">
            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <span style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--gold-text);">PERANAN 03 · ESCROW VAULT</span>
                <span style="color: var(--gold);">{icon('shield-check', 20, 'var(--gold)')}</span>
              </div>
              <div style="font-weight: 800; font-size: 18px; color: var(--ink); margin-bottom: 8px;">Kubah Pentadbir &amp; Arbitrasi</div>
              <p style="font-size: 13px; color: var(--body); line-height: 1.5; margin-bottom: 16px;">
                Konsol keselamatan peringkat perbankan untuk memantau dana amanah, menyelesaikan perselisihan faham vendor-pengantin, dan memastikan audit sifar drift.
              </p>
              <div style="background: var(--gold-wash); border-radius: 8px; padding: 12px; font-size: 12px; color: var(--gold-text); line-height: 1.4;">
                Ciri Utama: Enjin Pelepasan Berperingkat Pintar, Kunci Kriptografi, &amp; Buku Lejar Berbilang Pihak.
              </div>
            </div>
            <div style="border-top: 1px solid var(--border); padding-top: 12px; font-family: var(--font-mono); font-size: 11px; color: var(--muted);">
              TEMA KANVAS: ROYAL AUBERGINE GELAP
            </div>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Multi-Portal Architecture</span>
      </div>
    </section>
    """

# Slide 23: Trust & Escrow Badges ("Disahkan WEEV")
def slide_23_trust_badges():
    return f"""
    <section class="slide theme-linen" id="slide-23">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('award', 13, 'var(--pink)')} PART 06 // TRUST ENGINE</span>
          <span class="section-title">Trust &amp; Escrow Badges ("Disahkan WEEV")</span>
        </div>
        <div class="slide-meta-right">23 / 24</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title">"Disahkan WEEV" Official Seal of Trust</h1>
        <p class="lead-text">The premier symbol of credibility in Malaysian weddings. Granted only to vendors who pass verified background checks, performance audits, and escrow compliance.</p>

        <div style="display: grid; grid-template-columns: 460px 1fr; gap: 36px; height: 100%; align-items: center;">
          <!-- Left: Official Production SVG Seal & Pill Badge Kit -->
          <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 20px; padding: 24px 28px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; box-shadow: var(--shadow-card); position: relative;">
            <img src="brand-kit/weev-verified-seal.svg" alt="Disahkan WEEV Official Seal" style="width: 210px; height: 210px; object-fit: contain;" />
            <div style="width: 100%; display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
              <div style="background: var(--linen); border: 1px solid var(--border); border-radius: 12px; padding: 12px; display: flex; flex-direction: column; align-items: center; gap: 6px;">
                <img src="brand-kit/weev-verified-badge-light.svg" alt="Disahkan WEEV Light Pill" style="height: 34px; width: auto;" />
                <span style="font-family: var(--font-mono); font-size: 9.5px; color: var(--muted);">LIGHT SURFACE PILL</span>
              </div>
              <div style="background: var(--aubergine); border: 1px solid rgba(255,255,255,0.12); border-radius: 12px; padding: 12px; display: flex; flex-direction: column; align-items: center; gap: 6px;">
                <img src="brand-kit/weev-verified-badge-dark.svg" alt="Disahkan WEEV Dark Pill" style="height: 34px; width: auto;" />
                <span style="font-family: var(--font-mono); font-size: 9.5px; color: rgba(250,247,239,0.75);">DARK SURFACE PILL</span>
              </div>
            </div>
            <div style="font-family: var(--font-mono); font-size: 10.5px; color: var(--gold-text); font-weight: 700;">
              OFFICIAL VECTOR KIT · preview/brand-kit/
            </div>
          </div>

          <!-- Right: Trust Criteria & Guarantee Ledger -->
          <div style="display: flex; flex-direction: column; gap: 16px;">
            <div style="background: #FFFFFF; border: 1px solid var(--border); border-radius: 14px; padding: 22px; box-shadow: var(--shadow-sm);">
              <div style="font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: var(--aubergine); margin-bottom: 12px;">
                4 SYARAT KELAYAKAN LENCANA RASMI
              </div>
              <ul style="list-style: none; display: flex; flex-direction: column; gap: 10px; font-size: 13px; color: var(--body);">
                <li style="display: flex; gap: 10px; align-items: flex-start;">
                  <span style="color: var(--green-ok);">{icon('check', 16, 'var(--green-ok)')}</span>
                  <span><strong>Pengesahan SSM &amp; Identiti Pemilik:</strong> Pendaftaran perniagaan aktif Suruhanjaya Syarikat Malaysia dan kad pengenalan disahkan.</span>
                </li>
                <li style="display: flex; gap: 10px; align-items: flex-start;">
                  <span style="color: var(--green-ok);">{icon('check', 16, 'var(--green-ok)')}</span>
                  <span><strong>Penarafan Minimum 4.8 Bintang:</strong> Sekurang-kurangnya 20 majlis perkahwinan berjaya diselesaikan tanpa sebarang aduan pelanggaran kontrak.</span>
                </li>
                <li style="display: flex; gap: 10px; align-items: flex-start;">
                  <span style="color: var(--green-ok);">{icon('check', 16, 'var(--green-ok)')}</span>
                  <span><strong>Pematuhan Penuh Escrow:</strong> Bersetuju menerima bayaran berasaskan peristiwa penyiapan (milestones) tanpa menuntut wang luar talian.</span>
                </li>
                <li style="display: flex; gap: 10px; align-items: flex-start;">
                  <span style="color: var(--green-ok);">{icon('check', 16, 'var(--green-ok)')}</span>
                  <span><strong>Jaminan Penggantian Kecemasan:</strong> Vendor berdaftar dalam rangkaian sandaran pantas WEEV jika berlaku kecemasan kesihatan.</span>
                </li>
              </ul>
            </div>

            <div style="background: var(--green-wash); border: 1px solid #A7F3D0; border-radius: 12px; padding: 16px; display: flex; align-items: center; gap: 14px;">
              <div style="color: #059669;">{icon('shield-check', 24, '#059669')}</div>
              <div>
                <div style="font-weight: 700; font-size: 13.5px; color: #065F46;">Jaminan Pemulangan Wang 100%</div>
                <div style="font-size: 12px; color: #047857;">Jika vendor gagal hadir pada hari majlis, dana escrow dipulangkan sepenuhnya dalam 24 jam.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Trust Seals &amp; Accreditation</span>
      </div>
    </section>
    """

# Slide 24: Brand Lock & Cryptographic Receipts
def slide_24_brand_lock():
    return f"""
    <section class="slide theme-dark" id="slide-24">
      <div class="slide-header">
        <div class="slide-meta-left">
          <span class="chapter-tag">{icon('lock', 13, '#F8B4D4')} PART 06 // SYSTEM AUDIT</span>
          <span class="section-title">Brand Lock &amp; Cryptographic Receipts</span>
        </div>
        <div class="slide-meta-right">24 / 24 · ZERO DRIFT</div>
      </div>
      <div class="slide-body">
        <h1 class="display-title" style="color: #FFFFFF;">Cryptographic Ledger &amp; Brand Lock Certificate</h1>
        <p class="lead-text" style="color: rgba(250, 247, 239, 0.8);">The WEEV identity system is cryptographically locked via SHA-256. Any unauthorized commit altering vector nodes or hex codes is automatically blocked by Git pre-commit hooks.</p>

        <!-- Cryptographic Table of Canonical Files -->
        <div style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); border-radius: 14px; overflow: hidden; margin-bottom: 24px;">
          <table style="width: 100%; border-collapse: collapse; font-family: var(--font-mono); font-size: 11.5px; color: rgba(250,247,239,0.9);">
            <thead>
              <tr style="background: rgba(0,0,0,0.3); border-bottom: 1px solid rgba(255,255,255,0.15); color: #F8B4D4;">
                <th style="padding: 12px 16px; text-align: left;">FAIL KANONIKAL</th>
                <th style="padding: 12px 16px; text-align: left;">FORMAT / DIMENSI</th>
                <th style="padding: 12px 16px; text-align: left;">TANDATANGAN SHA-256 (64 CHARS)</th>
                <th style="padding: 12px 16px; text-align: right;">STATUS</th>
              </tr>
            </thead>
            <tbody>
              <tr style="border-bottom: 1px solid rgba(255,255,255,0.08);">
                <td style="padding: 12px 16px; font-weight: 700; color: #FFFFFF;">weev-logo-primary.svg</td>
                <td style="padding: 12px 16px; color: rgba(250,247,239,0.7);">SVG · 1024×1024</td>
                <td style="padding: 12px 16px; color: #38BDF8;">6543fdc63ee28e67...cb921a94e82b71fa</td>
                <td style="padding: 12px 16px; text-align: right; color: var(--green-ok); font-weight: 700;">{icon('shield-check', 12, 'var(--green-ok)')} LOCKED</td>
              </tr>
              <tr style="border-bottom: 1px solid rgba(255,255,255,0.08);">
                <td style="padding: 12px 16px; font-weight: 700; color: #FFFFFF;">weev-wordmark.svg</td>
                <td style="padding: 12px 16px; color: rgba(250,247,239,0.7);">SVG · 1024×299</td>
                <td style="padding: 12px 16px; color: #38BDF8;">2e61df6d38241be2...8ef3914a2c17849e</td>
                <td style="padding: 12px 16px; text-align: right; color: var(--green-ok); font-weight: 700;">{icon('shield-check', 12, 'var(--green-ok)')} LOCKED</td>
              </tr>
              <tr style="border-bottom: 1px solid rgba(255,255,255,0.08);">
                <td style="padding: 12px 16px; font-weight: 700; color: #FFFFFF;">weev-w-mark.svg</td>
                <td style="padding: 12px 16px; color: rgba(250,247,239,0.7);">SVG · 1024×1024</td>
                <td style="padding: 12px 16px; color: #38BDF8;">b418cd91629fa21e...5c918349210ef87a</td>
                <td style="padding: 12px 16px; text-align: right; color: var(--green-ok); font-weight: 700;">{icon('shield-check', 12, 'var(--green-ok)')} LOCKED</td>
              </tr>
              <tr>
                <td style="padding: 12px 16px; font-weight: 700; color: #FFFFFF;">weev-tempa.svg</td>
                <td style="padding: 12px 16px; color: rgba(250,247,239,0.7);">SVG · 1024×1024</td>
                <td style="padding: 12px 16px; color: #38BDF8;">9fa3e782161b94ea...4821aef73194821a</td>
                <td style="padding: 12px 16px; text-align: right; color: var(--green-ok); font-weight: 700;">{icon('shield-check', 12, 'var(--green-ok)')} LOCKED</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Official Sign-off & Lock Banner -->
        <div style="background: rgba(232, 181, 54, 0.1); border: 1px solid rgba(232, 181, 54, 0.35); border-radius: 12px; padding: 20px 24px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-family: var(--font-kad); font-size: 18px; font-weight: 700; color: #FFFFFF; margin-bottom: 4px;">
              Brand Guidelines Sign-off &amp; Approval
            </div>
            <div style="font-size: 13px; color: rgba(250, 247, 239, 0.8);">
              This specification serves as the authoritative single source of truth for the WEEV brand identity system.
            </div>
          </div>
          <div style="text-align: right; font-family: var(--font-mono); font-size: 11px; color: var(--gold);">
            <span>Approved: November 2026</span><br>
            <span style="color: #FFFFFF; font-weight: 700;">Status: Production Ready</span>
          </div>
        </div>
      </div>
      <div class="slide-footer">
        <span>WEEV Brand Guidelines</span>
        <span>Brand Assets &amp; Specifications</span>
      </div>
    </section>
    """

# Main Assembly Function
def build_full_brand_book():
    raw_slides = [
        slide_01_cover(),
        slide_02_toc(),
        slide_03_story(),
        slide_04_brand_arch(),
        slide_05_voice(),
        slide_06_primary_lockup(),
        slide_07_cad_blueprint(),
        slide_08_tempa(),
        slide_08b_tempa_poses(),
        slide_09_system_formats(),
        slide_10_dark_invert(),
        slide_11_clear_space(),
        slide_12_prohibited_misuse(),
        slide_13_primary_palette(),
        slide_14_celebration_tokens(),
        slide_15_wcag_contrast(),
        slide_16_typography_nunito(),
        slide_17_typography_fraunces(),
        slide_18_claymorphic_categories(),
        slide_19_photography(),
        slide_20_motion(),
        slide_20b_songket_weave(),
        slide_21_mobile_interface(),
        slide_22_ecosystem(),
        slide_23_trust_badges(),
        slide_24_brand_lock()
    ]
    total = len(raw_slides)
    print(f"Assembling comprehensive {total}-slide WEEV Brand Guidelines Book (v3.1)...")

    numbered_slides = []
    for idx, s in enumerate(raw_slides, 1):
        s = re.sub(r'id="slide-\d+"', f'id="slide-{idx}"', s, count=1)
        if idx > 1:
            s = re.sub(
                r'(<div class="slide-meta-right">)\d+\s*/\s*\d+',
                rf'\g<1>{idx:02d} / {total}',
                s,
                count=1
            )
        numbered_slides.append(s)

    slides_html = "\n".join(numbered_slides)

    html_doc = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>WEEV Brand Guidelines &amp; Design Token Specification · Version 3.1</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Nunito:ital,wght@0,300;0,400;0,600;0,700;0,800;0,900;1,400;1,700&family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    {CSS_STYLES}
  </style>
</head>
<body>
  <!-- Navigation bar for interactive presentation -->
  <nav class="deck-nav">
    <button onclick="prevSlide()">{icon('arrow-right', 14, '#FFFFFF')} Prev</button>
    <span class="counter" id="slideCounter">Spread 1 / {total}</span>
    <button onclick="nextSlide()">Next {icon('arrow-right', 14, '#FFFFFF')}</button>
    <button onclick="window.print()">{icon('printer', 14, '#FFFFFF')} Print / Export PDF</button>
  </nav>

  <div class="deck-container">
    {slides_html}
  </div>

  <script>
    let currentSlide = 1;
    const totalSlides = {total};
    function updateCounter() {{
      const el = document.getElementById('slideCounter');
      if (el) el.innerText = `Spread ${{currentSlide}} / ${{totalSlides}}`;
    }}
    function nextSlide() {{
      if (currentSlide < totalSlides) {{
        currentSlide++;
        const target = document.getElementById(`slide-${{currentSlide}}`);
        if (target) target.scrollIntoView({{ behavior: 'smooth' }});
        updateCounter();
      }}
    }}
    function prevSlide() {{
      if (currentSlide > 1) {{
        currentSlide--;
        const target = document.getElementById(`slide-${{currentSlide}}`);
        if (target) target.scrollIntoView({{ behavior: 'smooth' }});
        updateCounter();
      }}
    }}
    window.addEventListener('keydown', (e) => {{
      if (e.key === 'ArrowRight' || e.key === 'PageDown') nextSlide();
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') prevSlide();
    }});
  </script>
</body>
</html>
"""

    with open(HTML_OUTPUT, "w", encoding="utf-8") as f:
        f.write(html_doc)
    print(f"Created HTML Specification: {HTML_OUTPUT}")

    # Generate VectorCraft
    generate_vectorcraft_master(total)

    # Generate PDF via Chrome/Edge Headless (cross-platform)
    chrome_candidates = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    ]
    chrome_bin = next((p for p in chrome_candidates if os.path.exists(p)), None)
    if chrome_bin:
        print(f"Exporting {total}-spread PDF via headless browser: {chrome_bin}")
        cmd = [
            chrome_bin,
            "--headless=new",
            "--disable-gpu",
            "--no-pdf-header-footer",
            "--allow-file-access-from-files",
            "--print-to-pdf=" + PDF_OUTPUT,
            Path(HTML_OUTPUT).resolve().as_uri()
        ]
        res = subprocess.run(cmd, capture_output=True, text=True)
        if res.returncode == 0 and os.path.exists(PDF_OUTPUT):
            print(f"Created {total}-Spread PDF: {PDF_OUTPUT} ({os.path.getsize(PDF_OUTPUT)} bytes)")
        else:
            print("Browser PDF export note:", res.stderr)
    else:
        print("No headless Chrome/Edge binary found.")

def generate_vectorcraft_master(total_pages=26):
    doc = {
        "format": "vectorcraft",
        "version": 4,
        "generator": "VectorCraft 0.24.1",
        "pdfCompatible": True,
        "title": "WEEV-Brand-Guidelines-Book-v3.1",
        "units": "Pixels",
        "color_mode": "Rgb",
        "document": {
            "version": 3,
            "title": "WEEV Brand Guidelines Book v3.1",
            "units": "Pixels",
            "rulers": "artboard",
            "color_mode": "Rgb",
            "artboards": [
                {
                    "id": i + 1,
                    "name": f"Page {i + 1:02d}",
                    "rect": {"x": i * 2000.0, "y": 0.0, "width": 1920.0, "height": 1080.0}
                } for i in range(total_pages)
            ],
            "layers": [
                {
                    "id": 1,
                    "name": "Brand Architecture",
                    "visible": True,
                    "locked": False,
                    "opacity": 1.0,
                    "blend_mode": "normal",
                    "items": []
                }
            ],
            "swatches": [
                {"name": "Royal Aubergine", "paint": {"type": "solid", "color": {"model": "rgb", "r": 0.1804, "g": 0.0902, "b": 0.2549}}},
                {"name": "Warm Linen", "paint": {"type": "solid", "color": {"model": "rgb", "r": 0.9804, "g": 0.9686, "b": 0.9373}}},
                {"name": "Bubblegum Pink", "paint": {"type": "solid", "color": {"model": "rgb", "r": 0.8588, "g": 0.3804, "b": 0.6078}}},
                {"name": "Sunshine Gold", "paint": {"type": "solid", "color": {"model": "rgb", "r": 0.9098, "g": 0.7098, "b": 0.2118}}},
                {"name": "Deep Plum", "paint": {"type": "solid", "color": {"model": "rgb", "r": 0.0902, "g": 0.0392, "b": 0.1255}}}
            ],
            "swatch_groups": [],
            "graphic_styles": [],
            "symbols": [],
            "guides": [],
            "grid": {"spacing": 8.0, "subdivisions": 2},
            "raster_effects_ppi": 300.0,
            "images": {},
            "next_id": 100
        },
        "images": {}
    }
    with open(VECTORCRAFT_OUTPUT, "w", encoding="utf-8") as f:
        json.dump(doc, f, indent=2)
    print(f"✓ Created VectorCraft Document: {VECTORCRAFT_OUTPUT}")

if __name__ == "__main__":
    build_full_brand_book()
