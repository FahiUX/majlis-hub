import { useEffect, useState } from 'react';
import './splash.css';

/**
 * Launch splash: native vector WEEV wordmark choreography (docs/brand/LOGO.md §3 & §7).
 * Uses the exact brand-locked paths from public/brand/weev-wordmark.svg (never redrawn).
 * Plays once per browser session on Home (or anytime with ?splash=1). Tap to skip.
 */
const KEY = 'weev.splash.v3';
const AUTO_CLOSE_MS = 2250;
const EXIT_DURATION_MS = 440;

// Exact approved vector paths from public/brand/weev-wordmark.svg
const W_BODY_D =
  'M1444.0,3007.3C1414.4,3004.3 1396.1,2991.1 1351.6,2940.7C1329.2,2915.4 1329.9,2915.4 1309.9,2937.7C1261.5,2991.6 1242.9,3005.0 1214.0,3006.7C1178.1,3008.8 1154.7,2990.7 1092.1,2912.6C953.1,2738.9 933.6,2601.2 1037.8,2529.2C1103.4,2483.9 1214.1,2504.9 1224.0,2564.5C1229.6,2597.8 1203.1,2616.7 1169.9,2603.2C1140.4,2591.3 1118.6,2592.4 1098.9,2606.9C1048.5,2644.1 1077.2,2735.6 1176.9,2855.5C1205.4,2889.7 1205.4,2889.7 1226.6,2867.0C1265.0,2825.8 1264.8,2826.2 1255.5,2808.8C1213.4,2730.2 1202.6,2682.9 1217.0,2639.7C1252.2,2534.1 1383.9,2523.0 1433.0,2621.5C1456.6,2668.7 1449.2,2723.0 1409.0,2798.0C1395.6,2823.0 1395.6,2823.3 1416.8,2847.1C1451.3,2885.7 1454.3,2886.9 1470.8,2868.0C1553.7,2773.6 1595.4,2687.6 1581.9,2638.7C1571.2,2600.2 1533.7,2585.3 1490.5,2602.3C1463.9,2612.8 1446.7,2607.9 1437.2,2587.2C1425.6,2561.7 1444.8,2531.4 1483.1,2514.8C1559.2,2482.1 1652.3,2524.8 1678.9,2604.7C1704.1,2680.0 1670.3,2777.4 1576.4,2900.5C1511.9,2985.2 1479.8,3011.0 1444.0,3007.3ZM1336.3,2717.4C1344.3,2709.4 1354.4,2677.2 1352.5,2665.7C1349.8,2649.7 1335.8,2640.6 1321.3,2645.4C1302.4,2651.7 1301.2,2671.7 1317.6,2704.7C1325.2,2720.1 1330.2,2723.5 1336.3,2717.4Z';

const W_RIBBON_BORDER_D =
  'M1435.8,3004.5C1418.4,3000.6 1405.6,2991.1 1377.1,2961.0C1314.2,2894.6 1274.1,2840.0 1243.1,2778.5C1200.8,2694.6 1202.9,2641.8 1250.4,2593.2C1279.3,2563.6 1293.5,2557.5 1305.2,2569.7C1312.1,2576.8 1312.1,2577.9 1304.9,2592.5C1279.2,2644.9 1314.6,2732.5 1405.2,2840.6C1454.8,2899.7 1479.7,2916.7 1514.9,2915.8C1526.9,2915.5 1528.0,2915.9 1535.8,2924.4C1543.1,2932.3 1542.3,2934.5 1524.5,2955.0C1487.5,2997.6 1463.9,3010.8 1435.8,3004.5Z';

const W_RIBBON_FILL_D =
  'M1435.0,2991.5C1417.6,2987.6 1406.5,2978.9 1374.1,2944.0C1287.0,2850.4 1228.6,2746.6 1226.2,2681.4C1224.7,2638.2 1248.9,2596.0 1285.5,2578.4C1299.8,2571.4 1301.4,2573.9 1293.2,2590.3C1266.0,2644.8 1299.8,2730.3 1392.2,2840.6C1448.6,2907.9 1476.4,2928.3 1511.9,2928.4C1533.4,2928.5 1533.5,2928.8 1518.2,2947.3C1486.2,2985.8 1463.4,2997.9 1435.0,2991.5Z';

function shouldShow(): boolean {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const forced = location.search.includes('splash') || location.hash.includes('splash');
  if (forced) return true;
  try {
    if (sessionStorage.getItem(KEY)) return false;
    sessionStorage.setItem(KEY, '1');
  } catch {
    /* storage blocked: still show once per load */
  }
  // '#home' is the stakeholder link (prototype.html#home)
  return ['', '#', '#/', '#home', '#/home'].includes(location.hash);
}

export function Splash() {
  const [show, setShow] = useState(shouldShow);
  const [leaving, setLeaving] = useState(false);

  const close = () => setLeaving(true);

  useEffect(() => {
    if (!show) return;
    const t = setTimeout(close, AUTO_CLOSE_MS);
    return () => clearTimeout(t);
  }, [show]);

  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => setShow(false), EXIT_DURATION_MS);
    return () => clearTimeout(t);
  }, [leaving]);

  if (!show) return null;

  return (
    <button
      type="button"
      aria-label="Skip intro animation"
      onClick={close}
      className={`weev-splash absolute inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden px-8 select-none ${
        leaving ? 'is-leaving' : ''
      }`}
    >
      {/* Subtle warm celebratory aura */}
      <div
        aria-hidden="true"
        className="weev-aura pointer-events-none absolute w-[340px] h-[340px] rounded-full blur-3xl"
      />

      {/* Centered brand lockup */}
      <div className="weev-splash-stage relative z-10 flex w-full max-w-[300px] flex-col items-center">
        {/* Brand-locked wordmark (exact public/brand/weev-wordmark.svg geometry) */}
        <div className="weev-wordmark-wrap w-full">
          <svg
            viewBox="886 2380 2333 740"
            className="w-full h-auto block overflow-visible"
            role="img"
            aria-label="WEEV"
          >
            <defs>
              {/* Soft feathered diagonal silk-wipe for the ENTIRE unified W */}
              <linearGradient id="weev-w-wipe-grad" x1="0%" y1="0%" x2="100%" y2="20%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                <stop offset="82%" stopColor="#FFFFFF" stopOpacity="1" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
              <mask id="weev-m-w-unified" maskUnits="userSpaceOnUse" x="800" y="2350" width="1100" height="800">
                <rect className="weev-w-wipe" x="800" y="2350" width="1150" height="800" fill="url(#weev-w-wipe-grad)" />
              </mask>

              <clipPath id="weev-ribbon-clip">
                <path d={W_RIBBON_FILL_D} fillRule="evenodd" />
              </clipPath>

              <linearGradient id="weev-sheen-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>

              <clipPath id="weev-ec1933">
                <ellipse cx="1933.5" cy="2772.0" rx="229.5" ry="237.0" />
              </clipPath>
              <clipPath id="weev-ec2436">
                <ellipse cx="2436.5" cy="2772.0" rx="229.5" ry="237.0" />
              </clipPath>
            </defs>

            {/* 1. Unified Heart-Ribbon W (aubergine + pink ribbon locked together from frame 1) */}
            <g className="weev-w-group">
              <g mask="url(#weev-m-w-unified)">
                <path d={W_BODY_D} fill="#2E1741" fillRule="evenodd" />
                <path d={W_RIBBON_BORDER_D} fill="#2E1741" fillRule="evenodd" />
                <path d={W_RIBBON_FILL_D} fill="#DB619B" fillRule="evenodd" />
                <g clipPath="url(#weev-ribbon-clip)">
                  <rect
                    className="weev-ribbon-sheen"
                    x="1180"
                    y="2520"
                    width="420"
                    height="120"
                    transform="rotate(-38 1390 2780)"
                    fill="url(#weev-sheen-grad)"
                  />
                </g>
              </g>
            </g>

            {/* 2. Geometric eev */}
            <g id="weev-eev">
              <g className="weev-letter weev-e1">
                <g className="weev-e-bar">
                  <rect
                    x="1660.0"
                    y="2733.5"
                    width="547.0"
                    height="77.0"
                    fill="#2E1741"
                    clipPath="url(#weev-ec1933)"
                  />
                </g>
                <path
                  className="weev-e-ring"
                  pathLength={1}
                  d="M2119.0,2772.0 A185.5,193.0 0 1 0 2089.1,2877.1"
                  fill="none"
                  stroke="#2E1741"
                  strokeWidth={88.0}
                  strokeLinecap="butt"
                />
                <circle className="weev-e-dot" cx="2089.1" cy="2877.1" r="44.0" fill="#2E1741" />
              </g>

              <g className="weev-letter weev-e2">
                <g className="weev-e-bar">
                  <rect
                    x="2163.0"
                    y="2733.5"
                    width="547.0"
                    height="77.0"
                    fill="#2E1741"
                    clipPath="url(#weev-ec2436)"
                  />
                </g>
                <path
                  className="weev-e-ring"
                  pathLength={1}
                  d="M2622.0,2772.0 A185.5,193.0 0 1 0 2592.1,2877.1"
                  fill="none"
                  stroke="#2E1741"
                  strokeWidth={88.0}
                  strokeLinecap="butt"
                />
                <circle className="weev-e-dot" cx="2592.1" cy="2877.1" r="44.0" fill="#2E1741" />
              </g>

              <g className="weev-letter weev-v">
                <path
                  className="weev-v-stroke"
                  pathLength={1}
                  d="M2735.6,2591.5 L2908.5,2954.5 L3081.4,2591.5"
                  fill="none"
                  stroke="#2E1741"
                  strokeWidth={101.0}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </g>

            {/* 3. Celebratory editorial sparkles (outside clear space) */}
            <g aria-hidden="true">
              <path
                className="weev-spark weev-spark-1"
                d="M1678,2436 L1691,2468 L1723,2481 L1691,2494 L1678,2526 L1665,2494 L1633,2481 L1665,2468 Z"
                fill="#E8B536"
              />
              <path
                className="weev-spark weev-spark-2"
                d="M3125,2452 L3136,2478 L3162,2489 L3136,2500 L3125,2526 L3114,2500 L3088,2489 L3114,2478 Z"
                fill="#DB619B"
              />
              <circle className="weev-spark weev-spark-3" cx="932" cy="2968" r="22" fill="#E8B536" />
              <path
                className="weev-spark weev-spark-4"
                d="M1018,2448 L1034,2464 L1018,2480 L1002,2464 Z"
                fill="#DB619B"
              />
            </g>
          </svg>
        </div>

        {/* 4. Tagline lockup (LOGO.md §3.1: Nunito ExtraBold -0.04em & Bold -0.02em) */}
        <div className="mt-3 flex flex-col items-center gap-1 text-center">
          <div className="overflow-hidden py-0.5">
            <p className="weev-tag-line-1 flex items-center justify-center gap-2 text-[22px] font-extrabold tracking-[-0.04em] text-[#2E1741] leading-tight">
              <span>Wedding</span>
              <span className="weev-tag-dot h-2 w-2 rounded-full bg-[#E8B536]" aria-hidden="true" />
              <span>Event</span>
            </p>
          </div>
          <div className="overflow-hidden py-0.5">
            <p className="weev-tag-line-2 text-[13.5px] font-bold tracking-[-0.02em] text-[#4A3A57]">
              Find Your People. Make It Happen.
            </p>
          </div>
        </div>
      </div>

      {/* Subtle hairline progress bar at bottom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 left-1/2 h-[3px] w-16 -translate-x-1/2 overflow-hidden rounded-full bg-[#2E1741]/10"
      >
        <div className="weev-progress-bar h-full w-full rounded-full bg-gradient-to-r from-[#2E1741] via-[#DB619B] to-[#E8B536]" />
      </div>
    </button>
  );
}

export default Splash;
