import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Columns2, Eye, Layers, Scan, Sparkles } from 'lucide-react';

const INITIAL_ITEMS = [
  {
    id: 'sky',
    title: '天空局部压高光并恢复空气层次',
    scope: 'region',
    regionLabel: '天空 · SAM 2.1',
    chips: ['高光 -28', '曝光 -0.10 EV', '色温 -18'],
    enabled: true,
    strength: 1.0,
  },
  {
    id: 'foreground',
    title: '提亮前景山石与林木立体层次',
    scope: 'region',
    regionLabel: '前景主体 · SAM 2.1',
    chips: ['阴影 +22', '清晰度 +18', '自然饱和 +14'],
    enabled: true,
    strength: 1.0,
  },
  {
    id: 'density',
    title: '全局动态范围与减色质感微润',
    scope: 'global',
    regionLabel: '全局',
    chips: ['白场 +12', '黑场 -8', '减色密度 +26'],
    enabled: true,
    strength: 0.9,
  },
];

const PROFILES = [
  { id: 'cc', label: '富士经典正片', badge: 'CC', contrast: 1.08, tint: 'sepia(0.06) saturate(1.06)' },
  { id: 'hncs', label: '哈苏自然', badge: 'HNCS', contrast: 1.04, tint: 'saturate(1.02)' },
  { id: 'leica', label: '莱卡高反差', badge: 'Look', contrast: 1.15, tint: 'contrast(1.08) grayscale(0.18)' },
  { id: 'mono', label: '银盐黑白', badge: 'B&W', contrast: 1.18, tint: 'grayscale(1)' },
];

export default function InteractiveStudioPreview() {
  const [items, setItems] = useState(INITIAL_ITEMS);
  const [profileId, setProfileId] = useState('cc');
  const [splitPos, setSplitPos] = useState(50);
  const [hoverSkyMask, setHoverSkyMask] = useState(false);
  const [peekOriginal, setPeekOriginal] = useState(false);

  const stageRef = useRef(null);
  const draggingRef = useRef(false);

  const updateSplit = useCallback((clientX) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPos(Math.max(6, Math.min(94, pct)));
  }, []);

  useEffect(() => {
    const onMove = (e) => {
      if (!draggingRef.current) return;
      updateSplit(e.clientX);
    };
    const onUp = () => {
      draggingRef.current = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [updateSplit]);

  const toggleItem = (id) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, enabled: !it.enabled } : it)));
  };

  const setStrength = (id, strength) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, strength } : it)));
  };

  const skyPower = useMemo(() => {
    const it = items.find((x) => x.id === 'sky');
    return it?.enabled ? it.strength : 0;
  }, [items]);

  const fgPower = useMemo(() => {
    const it = items.find((x) => x.id === 'foreground');
    return it?.enabled ? it.strength : 0;
  }, [items]);

  const globalPower = useMemo(() => {
    const it = items.find((x) => x.id === 'density');
    return it?.enabled ? it.strength : 0;
  }, [items]);

  const activeProfile = PROFILES.find((p) => p.id === profileId) || PROFILES[0];
  const enabledCount = items.filter((i) => i.enabled).length;

  // Dynamic CSS grading simulation reflecting checklist toggles + profile
  const editedFilter = useMemo(() => {
    const brightness = 0.98 + fgPower * 0.06 + globalPower * 0.04;
    const contrast =
      (0.96 + globalPower * 0.14 + fgPower * 0.06) * activeProfile.contrast;
    return `brightness(${brightness.toFixed(2)}) contrast(${contrast.toFixed(2)}) ${activeProfile.tint}`;
  }, [fgPower, globalPower, activeProfile]);

  // Dynamic histogram polyline points reacting to edits
  const histogramPoints = useMemo(() => {
    const base = [18, 28, 42, 55, 62, 58, 46, 38, 44, 52, 68, 84, 72, 48, 26, 12];
    return base
      .map((val, idx) => {
        const x = (idx / (base.length - 1)) * 240;
        const shift =
          idx < 5
            ? fgPower * 6 - globalPower * 5
            : idx > 10
              ? skyPower * -14 + globalPower * 6
              : (fgPower + globalPower) * 4;
        const y = Math.max(4, Math.min(44, 46 - Math.max(4, Math.min(42, val * 0.44 + shift * 0.3))));
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [skyPower, fgPower, globalPower]);

  // Helper to render the photographic scenic SVG (shared between Original & Edited layers)
  const renderScene = (isEdited) => {
    const skyTop = isEdited
      ? skyPower > 0.1
        ? profileId === 'mono'
          ? '#6f7378'
          : '#7d92a6'
        : '#c8cdd2'
      : '#dcdfe2';
    const skyMid = isEdited
      ? skyPower > 0.1
        ? profileId === 'mono'
          ? '#a9adb2'
          : '#b7c4d0'
        : '#e7e9eb'
      : '#eceeef';
    const skyHorizon = isEdited
      ? skyPower > 0.1
        ? profileId === 'mono'
          ? '#d6d8db'
          : '#dee4ea'
        : '#f4f5f6'
      : '#f7f8f9';

    const farMtn = isEdited ? (fgPower > 0.1 ? '#575c62' : '#4a4e53') : '#7b8086';
    const rockFill = isEdited ? (fgPower > 0.1 ? '#36393e' : '#2b2e32') : '#45484c';
    const treeFill = isEdited ? (fgPower > 0.1 ? '#1e2220' : '#171918') : '#292b2a';
    const waterTop = isEdited ? '#8d9ba8' : '#d2d5d8';
    const waterBot = isEdited ? '#3e464e' : '#6f7377';

    return (
      <svg
        viewBox="0 0 640 400"
        preserveAspectRatio="xMidYMid slice"
        className="block h-full w-full select-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={isEdited ? 'skyEdit' : 'skyOrig'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skyTop} />
            <stop offset="55%" stopColor={skyMid} />
            <stop offset="100%" stopColor={skyHorizon} />
          </linearGradient>
          <linearGradient id={isEdited ? 'waterEdit' : 'waterOrig'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={waterTop} />
            <stop offset="100%" stopColor={waterBot} />
          </linearGradient>
        </defs>

        {/* Sky */}
        <rect x="0" y="0" width="640" height="255" fill={`url(#${isEdited ? 'skyEdit' : 'skyOrig'})`} />

        {/* Subtle cloud band visible when sky highlights are recovered */}
        <ellipse
          cx="185"
          cy="86"
          rx="125"
          ry="22"
          fill="#ffffff"
          opacity={isEdited ? 0.12 + skyPower * 0.24 : 0.08}
        />
        <ellipse
          cx="465"
          cy="112"
          rx="110"
          ry="18"
          fill="#ffffff"
          opacity={isEdited ? 0.1 + skyPower * 0.2 : 0.06}
        />

        {/* Far distant mountain ridge */}
        <path
          d="M0 245 L75 182 L150 206 L235 162 L325 198 L410 156 L515 196 L640 168 L640 255 L0 255 Z"
          fill={farMtn}
          opacity="0.72"
        />

        {/* Midground rockery & jagged pines silhouette */}
        <path
          d="M0 255 L0 218 Q40 205 88 220 L132 184 L156 196 L186 146 L216 168 L244 132 L272 152 L298 118 L322 146 L348 164 L388 128 L412 152 L442 138 L466 168 L510 182 Q568 175 640 198 L640 255 Z"
          fill={rockFill}
        />

        {/* Pine crowns & foreground foliage crisp silhouette */}
        <path
          d="M98 255 L114 210 L130 225 L146 195 L164 255 Z M278 255 L292 178 L304 195 L318 166 L332 198 L345 255 Z M374 255 L390 156 L406 184 L424 148 L442 186 L460 255 Z"
          fill={treeFill}
        />

        {/* Lake surface + mirrored silhouette */}
        <rect x="0" y="255" width="640" height="145" fill={`url(#${isEdited ? 'waterEdit' : 'waterOrig'})`} />
        <path
          d="M160 255 L244 335 L298 352 L388 342 L442 325 L490 255 Z"
          fill={rockFill}
          opacity="0.34"
        />
        {/* Water ripples */}
        {[275, 294, 316, 342, 370].map((y, idx) => (
          <line
            key={y}
            x1={40 + idx * 24}
            y1={y}
            x2={590 - idx * 18}
            y2={y}
            stroke="#ffffff"
            strokeOpacity={isEdited ? 0.22 : 0.12}
            strokeWidth="1"
            strokeDasharray="18 12"
          />
        ))}
      </svg>
    );
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E2E2DF] bg-white shadow-[0_24px_60px_rgba(0,0,0,0.08)]">
      {/* Notion-style Window Chrome Bar */}
      <div className="flex items-center justify-between border-b border-[#E8E8E5] bg-[#FBFBFA] px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#D8D8D4]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#D8D8D4]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#D8D8D4]" />
        </div>
        <div className="tabular-nums hidden text-[11.5px] font-medium text-[#555555] sm:block">
          L2000481.JPG · 7952×5304 · 35mm f/2.8 · ISO 100
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={() => setPeekOriginal(true)}
            onPointerUp={() => setPeekOriginal(false)}
            onPointerLeave={() => setPeekOriginal(false)}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition ${
              peekOriginal
                ? 'border-[#111111] bg-[#111111] text-white'
                : 'border-[#E2E2DF] bg-white text-[#444444] hover:border-[#111111]'
            }`}
          >
            <Eye className="h-3 w-3" />
            <span>按住看原图</span>
          </button>
        </div>
      </div>

      {/* Main Split Preview + Interactive Diagnosis Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Interactive Before/After Photo Stage */}
        <div className="notion-grid-bg relative flex min-h-[290px] items-center justify-center border-b border-[#E8E8E5] p-4 sm:p-6 lg:col-span-7 lg:border-r lg:border-b-0">
          <div
            ref={stageRef}
            className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-[#D8D8D4] bg-white shadow-[0_12px_32px_rgba(0,0,0,0.12)]"
          >
            {/* Edited Layer */}
            <div
              style={{ filter: peekOriginal ? 'none' : editedFilter }}
              className="absolute inset-0 transition-[filter] duration-150"
            >
              {renderScene(!peekOriginal)}
            </div>

            {/* Original Split Overlay (Left) */}
            {!peekOriginal && (
              <div
                style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                className="pointer-events-none absolute inset-0"
              >
                {renderScene(false)}
              </div>
            )}

            {/* Interactive SAM 2.1 Trimap Sky Mask Overlay when hovering "选区" button */}
            {hoverSkyMask && (
              <svg
                viewBox="0 0 640 400"
                preserveAspectRatio="xMidYMid slice"
                className="pointer-events-none absolute inset-0 z-20 h-full w-full"
              >
                <path
                  d="M0 0 L640 0 L640 198 Q568 175 510 182 L466 168 L442 138 L412 152 L388 128 L348 164 L322 146 L298 118 L272 152 L244 132 L216 168 L186 146 L156 196 L132 184 L88 220 Q40 205 0 218 Z"
                  fill="rgba(17, 17, 17, 0.36)"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
                <text
                  x="22"
                  y="34"
                  fill="#FFFFFF"
                  fontSize="12"
                  fontWeight="600"
                >
                  SAM 2.1 + Trimap 天空锁边蒙版（零树梢白边）
                </text>
              </svg>
            )}

            {/* Split Divider Handle */}
            {!peekOriginal && (
              <div
                style={{ left: `${splitPos}%` }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  draggingRef.current = true;
                  updateSplit(e.clientX);
                }}
                onDoubleClick={() => setSplitPos(50)}
                className="absolute top-0 bottom-0 z-30 -ml-3 flex w-6 cursor-ew-resize items-center justify-center"
              >
                <div className="h-full w-px bg-white shadow-[0_0_6px_rgba(0,0,0,0.65)]" />
                <div className="absolute flex h-7 w-7 items-center justify-center rounded-full border border-white/60 bg-[#111111]/85 text-white shadow-md">
                  <Columns2 className="h-3.5 w-3.5" />
                </div>
              </div>
            )}

            {/* Minimal Monochrome Corner Labels */}
            {!peekOriginal && splitPos > 16 && (
              <span className="pointer-events-none absolute top-2.5 left-2.5 z-10 rounded bg-white/88 px-2 py-0.5 text-[10.5px] font-medium text-[#111111] backdrop-blur-xs">
                原图
              </span>
            )}
            {!peekOriginal && splitPos < 84 && (
              <span className="pointer-events-none absolute top-2.5 right-2.5 z-10 rounded bg-[#111111]/88 px-2 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-xs">
                精修预览
              </span>
            )}
            {peekOriginal && (
              <span className="pointer-events-none absolute top-2.5 left-1/2 z-10 -translate-x-1/2 rounded bg-[#111111] px-2.5 py-0.5 text-[10.5px] font-medium text-white">
                正在速览原图
              </span>
            )}
          </div>
        </div>

        {/* Right: Interactive Notion-style Inspector */}
        <div className="flex flex-col justify-between bg-white p-4 sm:p-5 lg:col-span-5">
          <div className="space-y-3">
            {/* Live Monochrome Histogram */}
            <div className="rounded-lg border border-[#E6E6E4] bg-[#F7F7F5] px-3 py-2">
              <div className="mb-1 flex items-center justify-between text-[10.5px]">
                <span className="font-semibold text-[#111111]">实时直方图</span>
                <span className="tabular-nums text-[#777777]">
                  已启用 {enabledCount}/{items.length} 项优化
                </span>
              </div>
              <svg viewBox="0 0 240 46" className="block h-10 w-full rounded bg-white">
                <polyline
                  fill="none"
                  stroke="#111111"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                  points={histogramPoints}
                />
                <polygon
                  fill="#111111"
                  fillOpacity="0.08"
                  points={`0,46 ${histogramPoints} 240,46`}
                />
              </svg>
            </div>

            {/* Color Science Switcher */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[#111111]">色彩科学引擎</span>
                <span className="text-[10px] text-[#888888]">Oklab · AgX · 3×3</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-2">
                {PROFILES.map((p) => {
                  const active = p.id === profileId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setProfileId(p.id)}
                      className={`flex items-center justify-between rounded-md border px-2 py-1.5 text-left text-[11px] font-medium transition ${
                        active
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#E6E6E4] bg-white text-[#444444] hover:border-[#C8C8C4] hover:text-[#111111]'
                      }`}
                    >
                      <span className="truncate">{p.label}</span>
                      <span
                        className={`ml-1 text-[9.5px] ${
                          active ? 'text-white/70' : 'text-[#888888]'
                        }`}
                      >
                        {p.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Checklist Items */}
            <div className="space-y-2">
              {items.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-lg border p-2.5 transition ${
                    item.enabled
                      ? 'border-[#111111]/35 bg-[#F7F7F5]'
                      : 'border-[#E6E6E4] bg-white opacity-70'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      aria-label={`切换 ${item.title}`}
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition ${
                        item.enabled
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#CCCCCC] bg-white'
                      }`}
                    >
                      {item.enabled && <Check className="h-3 w-3 stroke-[3]" />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleItem(item.id)}
                          className="truncate text-left text-[12px] font-semibold text-[#111111]"
                        >
                          {item.title}
                        </button>
                        {item.id === 'sky' && (
                          <button
                            type="button"
                            onMouseEnter={() => setHoverSkyMask(true)}
                            onMouseLeave={() => setHoverSkyMask(false)}
                            onFocus={() => setHoverSkyMask(true)}
                            onBlur={() => setHoverSkyMask(false)}
                            className="inline-flex shrink-0 items-center gap-1 rounded border border-[#D4D4D0] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#333333] transition hover:border-[#111111] hover:bg-[#111111] hover:text-white"
                          >
                            <Eye className="h-2.5 w-2.5" />
                            <span>选区</span>
                          </button>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        <span className="inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#555555] ring-1 ring-[#E6E6E4]">
                          {item.scope === 'region' ? (
                            <Scan className="h-2.5 w-2.5" />
                          ) : (
                            <Layers className="h-2.5 w-2.5" />
                          )}
                          <span>{item.regionLabel}</span>
                        </span>
                        {item.chips.map((c) => (
                          <span
                            key={c}
                            className="tabular-nums rounded bg-white px-1.5 py-0.5 text-[10px] text-[#666666]"
                          >
                            {c}
                          </span>
                        ))}
                      </div>

                      {item.enabled && (
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="range"
                            min="0"
                            max="1.5"
                            step="0.05"
                            value={item.strength}
                            onChange={(e) => setStrength(item.id, parseFloat(e.target.value))}
                            className="notion-slider"
                          />
                          <span className="tabular-nums w-9 text-right text-[10.5px] font-medium text-[#111111]">
                            {Math.round(item.strength * 100)}%
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[#E8E8E5] pt-2.5 text-[11px] text-[#777777]">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-[#111111]" />
              <span>可直接在上方拖动分屏线、开关条目或悬停「选区」体验</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
