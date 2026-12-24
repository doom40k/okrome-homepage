import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronsUpDown,
  Columns2,
  Cpu,
  Download,
  Eye,
  FolderOpen,
  FolderUp,
  Layers,
  Maximize2,
  MessageSquare,
  Moon,
  Palette,
  RotateCcw,
  Scan,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

const INITIAL_ITEMS = [
  {
    id: 'global_tone',
    title: '全局影调与通透度平衡',
    scope: 'global',
    regionLabel: '全局',
    category: '色阶动态',
    chips: ['曝光 +0.05 EV', '高光 -18', '白场 +10', '黑场 -6'],
    enabled: true,
    strength: 1.0,
    recommended: true,
  },
  {
    id: 'pavilion_subject',
    title: '古亭主体暗部层次提亮',
    scope: 'region',
    regionLabel: '局部 · 主体',
    category: '光影氛围',
    chips: ['阴影 +26', '清晰度 +16', '减色密度 +18'],
    enabled: true,
    strength: 1.0,
    recommended: true,
  },
  {
    id: 'sky_protect',
    title: '天空高光保护与空气通透',
    scope: 'region',
    regionLabel: '局部 · 天空',
    category: '天空层次',
    chips: ['高光 -24', '自然饱和 +14', '色温 -12'],
    enabled: true,
    strength: 0.85,
    recommended: true,
  },
];

const COLOR_PROFILES = [
  {
    id: 'none',
    label: '标准直出',
    badge: 'sRGB',
    swatches: ['#555555', '#999999', '#E5E5E5'],
    contrast: 1.0,
    brightness: 1.0,
    mono: false,
  },
  {
    id: 'hncs',
    label: '哈苏自然',
    badge: '推荐',
    swatches: ['#2E2E2E', '#757575', '#DFDFDD'],
    contrast: 1.06,
    brightness: 1.02,
    mono: false,
  },
  {
    id: 'cc',
    label: '富士经典正片',
    badge: 'CC',
    swatches: ['#1F1F1F', '#5C5C5C', '#D4D4D0'],
    contrast: 1.1,
    brightness: 0.99,
    mono: false,
  },
  {
    id: 'portra',
    label: '柯达 Portra',
    badge: '400',
    swatches: ['#484848', '#8D8D8D', '#F0F0EC'],
    contrast: 1.02,
    brightness: 1.04,
    mono: false,
  },
  {
    id: 'cine',
    label: '电影青橙',
    badge: '2383',
    swatches: ['#171717', '#555555', '#CFCFCC'],
    contrast: 1.12,
    brightness: 0.98,
    mono: false,
  },
  {
    id: 'leica',
    label: '莱卡德味',
    badge: 'Look',
    swatches: ['#111111', '#444444', '#C4C4C0'],
    contrast: 1.16,
    brightness: 0.97,
    mono: true,
  },
];

export default function InteractiveStudioPreview() {
  const [items, setItems] = useState(INITIAL_ITEMS);
  const [inspectorTab, setInspectorTab] = useState('agent'); // 'agent' | 'ai' | 'manual'
  const [compareMode, setCompareMode] = useState('split'); // 'split' | 'edited' | 'original'
  const [profileId, setProfileId] = useState('hncs');
  const [profileStrength, setProfileStrength] = useState(0.7);
  const [splitPos, setSplitPos] = useState(50);
  const [zoom, setZoom] = useState(1);
  const [hoveredMaskId, setHoveredMaskId] = useState(null);
  const [peekOriginal, setPeekOriginal] = useState(false);

  // Interactive Agent Demo conversation state
  const [demoTurns, setDemoTurns] = useState([
    {
      id: 'demo-1',
      prompt: '把古亭主体再提亮一点，天空保持通透不要发灰',
      reply: '已更新「古亭主体暗部层次提亮」（阴影 +26）并启用「天空高光保护」，512px 自检高光溢出 0.0%。',
      actions: ['局部 · 主体（阴影 +26）', '局部 · 天空（高光 -24）'],
      regionId: 'pavilion_subject',
    },
  ]);

  const applyDemoPrompt = (preset) => {
    if (preset === 'sky') {
      setItems((prev) =>
        prev.map((it) =>
          it.id === 'sky_protect' ? { ...it, enabled: true, strength: 1.3 } : it,
        ),
      );
      setDemoTurns((prev) => [
        ...prev.slice(-1),
        {
          id: `demo-${Date.now()}`,
          prompt: '天空再压一点层次，让云层更立体',
          reply: '已将「天空高光保护与空气通透」强度提升至 130%，前景古亭亮度保持不变。',
          actions: ['局部 · 天空（强度 130%）'],
          regionId: 'sky_protect',
        },
      ]);
    } else if (preset === 'leica') {
      setProfileId('leica');
      setProfileStrength(0.85);
      setDemoTurns((prev) => [
        ...prev.slice(-1),
        {
          id: `demo-${Date.now()}`,
          prompt: '切换为莱卡德味，增强明暗厚重感',
          reply: '已切换内置色彩科学引擎为「莱卡德味（85%）」，并保留现有 3 个调色图层。',
          actions: ['色彩科学：莱卡德味 85%'],
          regionId: null,
        },
      ]);
    } else if (preset === 'reset') {
      setItems(INITIAL_ITEMS);
      setProfileId('hncs');
      setProfileStrength(0.7);
      setDemoTurns((prev) => [
        ...prev.slice(-1),
        {
          id: `demo-${Date.now()}`,
          prompt: '恢复哈苏自然均衡方案',
          reply: '已恢复「哈苏自然（70%）」与默认推荐图层强度，所有调整均可一键撤销。',
          actions: ['色彩科学：哈苏自然 70%'],
          regionId: null,
        },
      ]);
    }
  };

  // Manual preview sliders when switching to 手动微调 tab
  const [manualExposure, setManualExposure] = useState(0);
  const [manualContrast, setManualContrast] = useState(0);
  const [manualDensity, setManualDensity] = useState(20);

  const stageRef = useRef(null);
  const draggingRef = useRef(false);

  const updateSplit = useCallback((clientX) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPos(Math.max(5, Math.min(95, pct)));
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

  const selectAll = () => {
    setItems((prev) => prev.map((it) => ({ ...it, enabled: true })));
  };

  const selectRecommended = () => {
    setItems((prev) => prev.map((it) => ({ ...it, enabled: it.recommended, strength: 1.0 })));
  };

  const resetAll = () => {
    setItems((prev) => prev.map((it) => ({ ...it, enabled: false })));
  };

  const globalPower = useMemo(() => {
    const it = items.find((x) => x.id === 'global_tone');
    return it?.enabled ? it.strength : 0;
  }, [items]);

  const subjectPower = useMemo(() => {
    const it = items.find((x) => x.id === 'pavilion_subject');
    return it?.enabled ? it.strength : 0;
  }, [items]);

  const skyPower = useMemo(() => {
    const it = items.find((x) => x.id === 'sky_protect');
    return it?.enabled ? it.strength : 0;
  }, [items]);

  const activeProfile = COLOR_PROFILES.find((p) => p.id === profileId) || COLOR_PROFILES[1];
  const enabledCount = items.filter((i) => i.enabled).length;

  const showingOriginalOnly = peekOriginal || compareMode === 'original';
  const showingSplit = !peekOriginal && compareMode === 'split';

  const editedFilter = useMemo(() => {
    const profScale = profileId === 'none' ? 0 : profileStrength;
    const b =
      (0.98 + globalPower * 0.03 + subjectPower * 0.04 + manualExposure * 0.14) *
      (1 + (activeProfile.brightness - 1) * profScale);
    const c =
      (0.96 + globalPower * 0.1 + subjectPower * 0.05 + manualContrast * 0.004) *
      (1 + (activeProfile.contrast - 1) * profScale);
    const sat = 1 + (manualDensity / 100) * 0.12 - (activeProfile.mono ? 0.35 * profScale : 0);
    return `brightness(${b.toFixed(2)}) contrast(${c.toFixed(2)}) saturate(${Math.max(0.2, sat).toFixed(2)})`;
  }, [
    profileId,
    profileStrength,
    globalPower,
    subjectPower,
    manualExposure,
    manualContrast,
    manualDensity,
    activeProfile,
  ]);

  // Dynamic live histogram SVG path reflecting active edits
  const histogramPath = useMemo(() => {
    const bins = [12, 24, 48, 62, 54, 42, 34, 28, 30, 36, 48, 64, 78, 86, 60, 24];
    const pts = bins.map((v, i) => {
      const x = (i / (bins.length - 1)) * 240;
      const shift =
        i < 5
          ? subjectPower * 7 - globalPower * 4
          : i > 10
            ? skyPower * -12 + globalPower * 5
            : globalPower * 5;
      const h = Math.max(4, Math.min(44, v * 0.45 + shift * 0.32));
      return `${x.toFixed(1)},${(48 - h).toFixed(1)}`;
    });
    return {
      line: pts.join(' '),
      area: `0,48 ${pts.join(' ')} 240,48`,
    };
  }, [globalPower, subjectPower, skyPower]);

  // Classical garden pavilion + stone arch bridge lakeside composition matching user screenshot
  const renderLandscape = (isEdited) => {
    const skyTop = isEdited && skyPower > 0.05 ? '#8f98a0' : '#d5d8dc';
    const skyMid = isEdited && skyPower > 0.05 ? '#c6ccd2' : '#eceef0';
    const skyLow = isEdited && skyPower > 0.05 ? '#e8eaec' : '#f7f8f9';
    const foliageDark = isEdited && subjectPower > 0.05 ? '#1b1d1f' : '#2e3134';
    const foliageMid = isEdited && subjectPower > 0.05 ? '#35393d' : '#4d5155';
    const pavilionBody = isEdited && subjectPower > 0.05 ? '#232629' : '#181a1c';
    const pavilionStone = isEdited && subjectPower > 0.05 ? '#b4b7ba' : '#8e9195';
    const bridgeStone = isEdited ? '#c8cacd' : '#aeb1b5';
    const waterTop = isEdited ? '#9aa1a8' : '#d0d3d6';
    const waterBot = isEdited ? '#2a2e32' : '#585c60';

    const gradSuffix = isEdited ? 'Ed' : 'Or';

    return (
      <svg
        viewBox="0 0 720 460"
        preserveAspectRatio="xMidYMid slice"
        className="block h-full w-full select-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`sky${gradSuffix}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skyTop} />
            <stop offset="52%" stopColor={skyMid} />
            <stop offset="100%" stopColor={skyLow} />
          </linearGradient>
          <linearGradient id={`water${gradSuffix}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={waterTop} />
            <stop offset="100%" stopColor={waterBot} />
          </linearGradient>
        </defs>

        {/* Airy Sky */}
        <rect x="0" y="0" width="720" height="275" fill={`url(#sky${gradSuffix})`} />

        {/* Subtle cloud gradation */}
        <ellipse
          cx="220"
          cy="82"
          rx="165"
          ry="26"
          fill="#ffffff"
          opacity={isEdited ? 0.14 + skyPower * 0.2 : 0.08}
        />
        <ellipse
          cx="540"
          cy="104"
          rx="140"
          ry="22"
          fill="#ffffff"
          opacity={isEdited ? 0.1 + skyPower * 0.18 : 0.06}
        />

        {/* Lake Surface */}
        <rect x="0" y="275" width="720" height="185" fill={`url(#water${gradSuffix})`} />

        {/* Left & Mid Weeping Willows / Shoreline Foliage */}
        <path
          d="M0 275 L0 190 Q24 162 48 188 Q74 150 105 182 Q132 195 148 228 L175 236 Q205 180 242 204 Q274 176 312 208 Q345 196 376 232 L390 275 Z"
          fill={foliageMid}
        />
        <path
          d="M0 275 L0 218 Q36 196 72 222 Q112 208 145 245 L210 245 Q248 205 292 230 Q332 222 365 258 L385 275 Z"
          fill={foliageDark}
          opacity="0.78"
        />

        {/* Stone Arch Bridge (Left) */}
        <path
          d="M95 275 Q148 214 202 275 L182 275 Q148 242 114 275 Z"
          fill={bridgeStone}
        />
        <path
          d="M114 275 Q148 242 182 275 Z"
          fill={waterTop}
          opacity="0.85"
        />

        {/* Right Shoreline Tall Trees */}
        <path
          d="M555 275 L575 186 Q602 128 638 158 Q666 116 702 146 L720 158 L720 275 Z"
          fill={foliageMid}
        />
        <path
          d="M585 275 L610 175 Q642 142 680 170 L720 185 L720 275 Z"
          fill={foliageDark}
          opacity="0.85"
        />

        {/* Classical Two-Tier Chinese Garden Pavilion (Right Hero Subject) */}
        {/* Stone Platform & Balustrade */}
        <rect x="405" y="250" width="166" height="25" rx="2" fill={pavilionStone} />
        <rect x="402" y="246" width="172" height="5" fill="#d9dbde" />
        {/* Lower Tier Columns & Hall */}
        <rect x="424" y="206" width="136" height="40" fill={pavilionBody} />
        {[438, 464, 492, 520, 544].map((x) => (
          <line key={x} x1={x} y1="206" x2={x} y2="246" stroke={pavilionStone} strokeWidth="1.6" opacity="0.55" />
        ))}
        {/* Lower Upturned Eaves Roof */}
        <path
          d="M388 206 Q435 202 492 184 Q548 202 598 204 L574 212 L408 212 Z"
          fill={pavilionBody}
        />
        {/* Upper Tier & Sweeping Gable Roof */}
        <rect x="444" y="166" width="96" height="24" fill={pavilionBody} />
        <path
          d="M412 168 Q452 162 492 132 Q532 162 574 166 L552 174 L430 174 Z"
          fill={pavilionBody}
        />
        <circle cx="492" cy="129" r="3" fill={pavilionBody} />

        {/* Lake Reflections */}
        <g opacity={isEdited ? 0.42 : 0.32}>
          <path
            d="M405 276 L571 276 L556 355 L492 396 L422 346 Z"
            fill={pavilionBody}
          />
          <path
            d="M0 276 L375 276 L340 326 Q240 338 150 324 Q70 338 0 326 Z"
            fill={foliageDark}
          />
          <path
            d="M105 276 Q148 312 192 276 Z"
            fill={bridgeStone}
            opacity="0.7"
          />
        </g>

        {/* Crisp Water Ripples */}
        {[294, 316, 340, 368, 398, 428].map((y, idx) => (
          <line
            key={y}
            x1={32 + idx * 28}
            y1={y}
            x2={684 - idx * 20}
            y2={y}
            stroke="#ffffff"
            strokeOpacity={isEdited ? 0.24 : 0.13}
            strokeWidth="1"
            strokeDasharray="24 14"
          />
        ))}
      </svg>
    );
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[#DFDFDC] bg-white shadow-[0_24px_64px_rgba(0,0,0,0.08)]">
      {/* 1. Top Toolbar — Matching Real App Layout */}
      <div className="flex h-11 items-center justify-between border-b border-[#E8E8E5] bg-[#FAFAFA] px-3.5">
        {/* Left: Window traffic dots + Open Photo button */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D6D6D2]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#D6D6D2]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#D6D6D2]" />
          </div>
          <span className="inline-flex h-6 items-center gap-1 rounded-[6px] border border-[#E2E2DF] bg-white px-2 text-[11px] font-medium text-[#222222]">
            <FolderOpen className="h-3 w-3 text-[#555555]" />
            <span>打开照片</span>
          </span>
        </div>

        {/* Center: Filename + Camera EXIF strip */}
        <div className="hidden flex-col items-center text-center md:flex">
          <span className="text-[11.5px] font-semibold tracking-[-0.01em] text-[#111111]">
            20260504_091747_BFD45D67.jpg
          </span>
          <span className="tabular-nums text-[9.5px] text-[#888888]">
            7952×5304 · 40 mm · f/5 · 1/1000 s · ISO 250
          </span>
        </div>

        {/* Right: Smart Selection pill, Theme, Settings, Export */}
        <div className="flex items-center gap-1.5">
          <span className="hidden items-center gap-1.5 rounded-full border border-[#E4E4E0] bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#444444] sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#111111]" />
            <Cpu className="h-3 w-3 opacity-70" />
            <span>智能选区</span>
          </span>
          <span className="hidden h-6 w-6 items-center justify-center rounded-[6px] text-[#666666] sm:inline-flex">
            <Moon className="h-3.5 w-3.5" />
          </span>
          <span className="hidden h-6 w-6 items-center justify-center rounded-[6px] text-[#666666] sm:inline-flex">
            <Settings className="h-3.5 w-3.5" />
          </span>
          <a
            href="#download"
            className="inline-flex h-6 items-center gap-1 rounded-[6px] bg-[#111111] px-2.5 text-[11px] font-medium text-white transition hover:bg-[#2b2b2b]"
          >
            <Download className="h-3 w-3" />
            <span>导出</span>
          </a>
        </div>
      </div>

      {/* 2. Workspace Body: Left Canvas Stage + Right 370px Darkroom Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_370px]">
        {/* Left: Studio Canvas + Floating Bottom HUD */}
        <div className="relative flex flex-col items-center justify-center border-b border-[#E8E8E5] bg-[#EFEFED] px-5 pt-6 pb-16 sm:px-9 lg:border-r lg:border-b-0">
          <div
            ref={stageRef}
            style={{ transform: `scale(${zoom})` }}
            className="relative aspect-[16/10] w-full overflow-hidden rounded-[6px] border border-[#D4D4D0] bg-white shadow-[0_16px_42px_rgba(0,0,0,0.14)] transition-transform duration-150"
          >
            {/* Edited Layer */}
            <div
              style={{ filter: showingOriginalOnly ? 'none' : editedFilter }}
              className="absolute inset-0 transition-[filter] duration-150"
            >
              {renderLandscape(!showingOriginalOnly)}
            </div>

            {/* Split Original Overlay */}
            {showingSplit && (
              <div
                style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                className="pointer-events-none absolute inset-0"
              >
                {renderLandscape(false)}
              </div>
            )}

            {/* Hover Region Mask Overlay */}
            {hoveredMaskId && (
              <svg
                viewBox="0 0 720 460"
                preserveAspectRatio="xMidYMid slice"
                className="pointer-events-none absolute inset-0 z-20 h-full w-full"
              >
                {hoveredMaskId === 'sky_protect' ? (
                  <path
                    d="M0 0 L720 0 L720 158 L702 146 Q666 116 638 158 Q602 128 575 186 L555 275 L574 166 Q532 162 492 132 Q452 162 412 168 L390 275 L376 232 Q345 196 312 208 Q274 176 242 204 Q205 180 175 236 L148 228 Q132 195 105 182 Q74 150 48 188 Q24 162 0 190 Z"
                    fill="rgba(17, 17, 17, 0.32)"
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                ) : (
                  <path
                    d="M388 275 L405 250 L424 246 L424 206 L388 206 Q435 202 492 184 L444 166 L412 168 Q452 162 492 132 Q532 162 574 166 L540 166 L540 190 L598 204 L574 212 L560 212 L560 246 L571 250 L571 275 Z"
                    fill="rgba(17, 17, 17, 0.38)"
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                )}
              </svg>
            )}

            {/* Split Divider & Handle */}
            {showingSplit && (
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
                <div className="h-full w-px bg-white/95 shadow-[0_0_6px_rgba(0,0,0,0.65)]" />
                <div className="absolute flex h-7 w-7 items-center justify-center rounded-full border border-white/50 bg-[#111111]/75 text-white shadow-md backdrop-blur-xs">
                  <Columns2 className="h-3.5 w-3.5" />
                </div>
              </div>
            )}

            {/* Top Corner Pills inside Photo */}
            {showingSplit && splitPos > 16 && (
              <span className="pointer-events-none absolute top-2.5 left-2.5 z-10 rounded-full bg-[#111111]/65 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
                原图
              </span>
            )}
            {showingSplit && splitPos < 84 && (
              <span className="pointer-events-none absolute top-2.5 right-2.5 z-10 rounded-full bg-[#111111]/90 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
                优化预览
              </span>
            )}
            {peekOriginal && (
              <span className="pointer-events-none absolute top-2.5 left-1/2 z-10 -translate-x-1/2 rounded-full bg-[#111111]/85 px-2.5 py-0.5 text-[10px] font-medium text-white">
                原图对比中
              </span>
            )}
          </div>

          {/* Floating Bottom Canvas HUD (Exact match to real app) */}
          <div className="absolute bottom-3.5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[#DCDCD8] bg-white/92 px-2 py-1 shadow-[0_8px_24px_rgba(0,0,0,0.1)] backdrop-blur-md">
            <div className="flex items-center rounded-full bg-[#F2F2EF] p-0.5 text-[10.5px]">
              {[
                { id: 'split', label: '分屏对比' },
                { id: 'edited', label: '优化后' },
                { id: 'original', label: '原图' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCompareMode(tab.id)}
                  className={`rounded-full px-2 py-0.5 font-medium transition ${
                    compareMode === tab.id
                      ? 'bg-white text-[#111111] shadow-2xs'
                      : 'text-[#666666] hover:text-[#111111]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mx-0.5 h-3.5 w-px bg-[#E4E4E0]" />

            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
              aria-label="缩小"
              className="flex h-6 w-6 items-center justify-center rounded-full text-[#555555] hover:bg-[#F2F2EF] hover:text-[#111111]"
            >
              <ZoomOut className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="tabular-nums min-w-[36px] text-center text-[10.5px] font-medium text-[#111111]"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.3, Number((z + 0.15).toFixed(2))))}
              aria-label="放大"
              className="flex h-6 w-6 items-center justify-center rounded-full text-[#555555] hover:bg-[#F2F2EF] hover:text-[#111111]"
            >
              <ZoomIn className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => (z === 1 ? 1.15 : 1))}
              aria-label="切换缩放"
              className="hidden h-6 w-6 items-center justify-center rounded-full text-[#555555] hover:bg-[#F2F2EF] hover:text-[#111111] sm:flex"
            >
              <Maximize2 className="h-3 w-3" />
            </button>

            <div className="mx-0.5 h-3.5 w-px bg-[#E4E4E0]" />

            <button
              type="button"
              onPointerDown={() => setPeekOriginal(true)}
              onPointerUp={() => setPeekOriginal(false)}
              onPointerLeave={() => setPeekOriginal(false)}
              className={`inline-flex h-6 items-center gap-1 rounded-full px-2 text-[10.5px] font-medium whitespace-nowrap transition ${
                peekOriginal
                  ? 'bg-[#111111] text-white'
                  : 'text-[#555555] hover:bg-[#F2F2EF] hover:text-[#111111]'
              }`}
            >
              <Eye className="h-3 w-3" />
              <span>按住看原图</span>
            </button>
          </div>
        </div>

        {/* Right: Darkroom Inspector Sidebar (Exact match to real app structure) */}
        <div className="flex flex-col justify-between bg-[#FBFBFA]">
          {/* Inspector Top Controls */}
          <div className="border-b border-[#E8E8E5] px-3.5 pt-3 pb-2.5">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#111111]">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#111111]" />
                <span>暗房精修面板</span>
              </div>
              <span className="tabular-nums rounded-full border border-[#E6E6E4] bg-white px-2 py-0.5 text-[9.5px] font-medium text-[#555555]">
                已启用 {enabledCount}/{items.length}
              </span>
            </div>

            <div className="mb-2 flex h-7 items-center justify-between rounded-[7px] border border-[#E4E4E0] bg-white px-2.5 text-[11px] font-medium text-[#222222]">
              <span className="truncate">OpenAI / 兼容接口 · deepseek-flash</span>
              <ChevronsUpDown className="h-3 w-3 shrink-0 text-[#888888]" />
            </div>

            <div className="flex h-7 w-full items-center justify-center gap-1.5 rounded-[7px] bg-[#111111] text-[11.5px] font-medium text-white">
              <Sparkles className="h-3 w-3" />
              <span>重新 AI 审片</span>
            </div>

            {/* Segmented Mode Tabs */}
            <div className="mt-2 grid grid-cols-3 gap-1 rounded-[7px] bg-[#EFEFED] p-0.5 text-[10.5px]">
              <button
                type="button"
                onClick={() => setInspectorTab('agent')}
                className={`rounded-[5px] py-1 font-medium transition ${
                  inspectorTab === 'agent'
                    ? 'bg-white text-[#111111] shadow-2xs'
                    : 'text-[#666666] hover:text-[#111111]'
                }`}
              >
                AI 对话
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('ai')}
                className={`rounded-[5px] py-1 font-medium transition ${
                  inspectorTab === 'ai'
                    ? 'bg-white text-[#111111] shadow-2xs'
                    : 'text-[#666666] hover:text-[#111111]'
                }`}
              >
                AI 诊断 {enabledCount}/{items.length}
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('manual')}
                className={`rounded-[5px] py-1 font-medium transition ${
                  inspectorTab === 'manual'
                    ? 'bg-white text-[#111111] shadow-2xs'
                    : 'text-[#666666] hover:text-[#111111]'
                }`}
              >
                手动微调
              </button>
            </div>
          </div>

          {/* Inspector Scroll Body */}
          <div className="flex-1 space-y-2.5 p-3.5">
            {/* Live Histogram */}
            <div className="rounded-xl border border-[#E6E6E4] bg-white p-2.5">
              <div className="mb-1 flex items-center justify-between text-[10px]">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-[#333333]">直方图</span>
                  <span className="rounded-full bg-[#F2F2EF] px-1.5 py-[1px] text-[9px] font-medium text-[#111111]">
                    实时
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="inline-block h-0 w-0 border-r-[3.5px] border-b-[5px] border-l-[3.5px] border-r-transparent border-b-[#111111] border-l-transparent" />
                  <span className="inline-block h-0 w-0 border-r-[3.5px] border-b-[5px] border-l-[3.5px] border-r-transparent border-b-[#CCCCCC] border-l-transparent" />
                </div>
              </div>
              <svg viewBox="0 0 240 48" className="block h-11 w-full rounded bg-[#F7F7F5]">
                <polygon fill="#111111" fillOpacity="0.1" points={histogramPath.area} />
                <polyline
                  fill="none"
                  stroke="#111111"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                  points={histogramPath.line}
                />
              </svg>
              <div className="tabular-nums mt-1 flex justify-between text-[9px] text-[#888888]">
                <span>暗部 P5 · 16</span>
                <span>中位 · 172</span>
                <span>亮部 P99 · 235</span>
              </div>
            </div>

            {/* Color Science 3x2 Matrix */}
            <div className="rounded-xl border border-[#E6E6E4] bg-white p-2.5">
              <div className="mb-1.5 flex items-center justify-between text-[10px]">
                <span className="inline-flex items-center gap-1 font-semibold text-[#333333]">
                  <Palette className="h-3 w-3 text-[#111111]" />
                  <span>色彩科学引擎</span>
                </span>
                <span className="text-[9px] text-[#888888]">线性光 · 广色域</span>
              </div>

              <div className="grid grid-cols-3 gap-1">
                {COLOR_PROFILES.map((prof) => {
                  const active = prof.id === profileId;
                  return (
                    <button
                      key={prof.id}
                      type="button"
                      onClick={() => setProfileId(prof.id)}
                      className={`flex flex-col items-start rounded-[7px] border px-1.5 py-1.5 text-left transition ${
                        active
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#E6E6E4] bg-[#FBFBFA] text-[#333333] hover:border-[#BDBDB8]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="inline-flex h-1 w-5 overflow-hidden rounded-full ring-1 ring-black/10">
                          {prof.swatches.map((hex, idx) => (
                            <span key={idx} className="h-full flex-1" style={{ backgroundColor: hex }} />
                          ))}
                        </span>
                        <span
                          className={`text-[8px] font-medium ${
                            active ? 'text-white/75' : 'text-[#888888]'
                          }`}
                        >
                          {prof.badge}
                        </span>
                      </div>
                      <span className="mt-1 w-full truncate text-[9.5px] font-medium">
                        {prof.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {profileId !== 'none' && (
                <div className="mt-2 border-t border-[#EFEFED] pt-1.5">
                  <div className="mb-0.5 flex items-center justify-between text-[9.5px]">
                    <span className="text-[#777777]">色彩科学强度</span>
                    <span className="tabular-nums font-medium text-[#111111]">
                      {Math.round(profileStrength * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1.2"
                    step="0.05"
                    value={profileStrength}
                    onChange={(e) => setProfileStrength(parseFloat(e.target.value))}
                    className="notion-slider"
                  />
                </div>
              )}

              <div className="mt-2 flex items-center justify-center gap-1 rounded-[6px] border border-dashed border-[#D6D6D2] py-1 text-[9.5px] font-medium text-[#666666]">
                <FolderUp className="h-2.5 w-2.5" />
                <span>导入外部 3D LUT（.cube）</span>
              </div>
            </div>

            {inspectorTab === 'agent' ? (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 rounded-xl border border-[#E6E6E4] bg-white px-2.5 py-2">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#111111]" />
                  <div className="min-w-0">
                    <div className="truncate text-[10px] font-semibold text-[#111111]">
                      沙盒受控 · 仅编辑当前照片
                    </div>
                    <div className="truncate text-[9px] text-[#777777]">
                      零磁盘写入 · 执行前越权过滤 · 一键撤销
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {demoTurns.map((turn) => (
                    <div key={turn.id} className="space-y-1.5">
                      <div className="flex justify-end">
                        <div className="max-w-[88%] rounded-xl rounded-br-[4px] bg-[#111111] px-2.5 py-1.5 text-[10.5px] leading-snug text-white">
                          {turn.prompt}
                        </div>
                      </div>
                      <div className="space-y-1.5 rounded-xl rounded-bl-[4px] border border-[#E6E6E4] bg-white p-2.5 text-[10.5px]">
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#F2F2EF] px-1.5 py-[1px] text-[9px] font-semibold text-[#111111]">
                            <MessageSquare className="h-2.5 w-2.5" />
                            <span>已无损应用</span>
                          </span>
                          {turn.regionId && (
                            <button
                              type="button"
                              onMouseEnter={() => setHoveredMaskId(turn.regionId)}
                              onMouseLeave={() => setHoveredMaskId(null)}
                              className="inline-flex items-center gap-0.5 rounded border border-[#E2E2DF] bg-[#F7F7F5] px-1.5 py-0.5 text-[9px] font-medium text-[#333333] hover:border-[#111111] hover:bg-[#111111] hover:text-white"
                            >
                              <Eye className="h-2.5 w-2.5" />
                              <span>蒙版</span>
                            </button>
                          )}
                        </div>
                        <p className="leading-relaxed text-[#444444]">{turn.reply}</p>
                        <div className="flex flex-wrap gap-1">
                          {turn.actions.map((a) => (
                            <span
                              key={a}
                              className="rounded bg-[#F7F7F5] px-1.5 py-[1px] text-[9px] text-[#555555]"
                            >
                              {a}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-[#E6E6E4] bg-white p-2">
                  <div className="mb-1.5 text-[9.5px] font-medium text-[#777777]">
                    点选体验对话修图指令（实时联动左侧画布）：
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => applyDemoPrompt('sky')}
                      className="rounded-full border border-[#E2E2DF] bg-[#F7F7F5] px-2 py-0.5 text-[9.5px] font-medium text-[#222222] transition hover:border-[#111111] hover:bg-[#111111] hover:text-white"
                    >
                      天空层次再压一点
                    </button>
                    <button
                      type="button"
                      onClick={() => applyDemoPrompt('leica')}
                      className="rounded-full border border-[#E2E2DF] bg-[#F7F7F5] px-2 py-0.5 text-[9.5px] font-medium text-[#222222] transition hover:border-[#111111] hover:bg-[#111111] hover:text-white"
                    >
                      切换莱卡德味
                    </button>
                    <button
                      type="button"
                      onClick={() => applyDemoPrompt('reset')}
                      className="rounded-full border border-[#E2E2DF] bg-[#F7F7F5] px-2 py-0.5 text-[9.5px] font-medium text-[#222222] transition hover:border-[#111111] hover:bg-[#111111] hover:text-white"
                    >
                      恢复均衡方案
                    </button>
                  </div>
                </div>
              </div>
            ) : inspectorTab === 'ai' ? (
              <>
                {/* AI Summary Card */}
                <div className="rounded-xl border border-[#E6E6E4] bg-white p-2.5">
                  <div className="mb-1 flex items-center justify-between text-[10px]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-[#333333]">AI 审片总评</span>
                      <span className="rounded-full bg-[#F2F2EF] px-1.5 py-[1px] text-[9px] font-medium text-[#111111]">
                        常规精修
                      </span>
                    </div>
                    <span className="font-mono text-[9px] text-[#888888]">deepseek-flash</span>
                  </div>
                  <div className="mb-1 rounded bg-[#F7F7F5] px-2 py-1 text-[9.5px] text-[#444444]">
                    <span className="text-[#888888]">光影特征：</span>
                    <span className="font-medium text-[#111111]">
                      晴朗侧逆光 · 淡雅蓝天与园林倒影反差
                    </span>
                  </div>
                  <p className="text-[10.5px] leading-relaxed text-[#555555]">
                    保持天空空气通透不压灰，重点提亮古亭主体层次并微调湖面倒影通透感。
                  </p>
                </div>

                {/* Checklist Cards */}
                <div className="space-y-1.5">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className={`relative overflow-hidden rounded-xl border p-2.5 transition ${
                        item.enabled
                          ? 'border-[#111111]/35 bg-white'
                          : 'border-[#E6E6E4] bg-[#FBFBFA] opacity-65'
                      }`}
                    >
                      {item.enabled && (
                        <div className="pointer-events-none absolute top-2 bottom-2 left-0 w-[2.5px] rounded-r-full bg-[#111111]" />
                      )}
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
                          {item.enabled && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <button
                              type="button"
                              onClick={() => toggleItem(item.id)}
                              className="truncate text-left text-[11px] font-semibold text-[#111111]"
                            >
                              {item.title}
                            </button>
                            {item.scope === 'region' && (
                              <button
                                type="button"
                                onMouseEnter={() => setHoveredMaskId(item.id)}
                                onMouseLeave={() => setHoveredMaskId(null)}
                                onFocus={() => setHoveredMaskId(item.id)}
                                onBlur={() => setHoveredMaskId(null)}
                                className="inline-flex shrink-0 items-center gap-0.5 rounded border border-[#E2E2DF] bg-[#F7F7F5] px-1.5 py-0.5 text-[9.5px] font-medium text-[#333333] transition hover:border-[#111111] hover:bg-[#111111] hover:text-white"
                              >
                                <Eye className="h-2.5 w-2.5" />
                                <span>选区</span>
                              </button>
                            )}
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#F2F2EF] px-1.5 py-[1px] text-[9px] font-medium text-[#444444]">
                              {item.scope === 'region' ? (
                                <Scan className="h-2.5 w-2.5" />
                              ) : (
                                <Layers className="h-2.5 w-2.5" />
                              )}
                              <span>{item.regionLabel}</span>
                            </span>
                            {item.chips.slice(0, 3).map((chip) => (
                              <span
                                key={chip}
                                className="tabular-nums rounded bg-[#F7F7F5] px-1 py-[1px] text-[9px] text-[#666666]"
                              >
                                {chip}
                              </span>
                            ))}
                          </div>

                          {item.enabled && (
                            <div className="mt-1.5 flex items-center gap-2">
                              <input
                                type="range"
                                min="0"
                                max="1.5"
                                step="0.05"
                                value={item.strength}
                                onChange={(e) => setStrength(item.id, parseFloat(e.target.value))}
                                className="notion-slider"
                              />
                              <span className="tabular-nums w-8 text-right text-[9.5px] font-medium text-[#111111]">
                                {Math.round(item.strength * 100)}%
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              /* Interactive Manual Sliders View */
              <div className="space-y-2.5 rounded-xl border border-[#E6E6E4] bg-white p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#111111]">
                    基础光影 · 色彩科学微调
                  </span>
                  <span className="text-[9.5px] text-[#888888]">实时渲染</span>
                </div>
                <div className="space-y-2">
                  <div>
                    <div className="mb-0.5 flex justify-between text-[10px]">
                      <span className="text-[#555555]">曝光（Exposure）</span>
                      <span className="tabular-nums font-medium text-[#111111]">
                        {manualExposure > 0 ? '+' : ''}
                        {manualExposure.toFixed(2)} EV
                      </span>
                    </div>
                    <input
                      type="range"
                      min="-1"
                      max="1"
                      step="0.05"
                      value={manualExposure}
                      onChange={(e) => setManualExposure(parseFloat(e.target.value))}
                      className="notion-slider"
                    />
                  </div>
                  <div>
                    <div className="mb-0.5 flex justify-between text-[10px]">
                      <span className="text-[#555555]">对比度（Contrast）</span>
                      <span className="tabular-nums font-medium text-[#111111]">
                        {manualContrast > 0 ? '+' : ''}
                        {Math.round(manualContrast)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="-40"
                      max="40"
                      step="1"
                      value={manualContrast}
                      onChange={(e) => setManualContrast(parseFloat(e.target.value))}
                      className="notion-slider"
                    />
                  </div>
                  <div>
                    <div className="mb-0.5 flex justify-between text-[10px]">
                      <span className="text-[#555555]">减色密度（感知色度）</span>
                      <span className="tabular-nums font-medium text-[#111111]">
                        {manualDensity > 0 ? '+' : ''}
                        {Math.round(manualDensity)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="-20"
                      max="60"
                      step="1"
                      value={manualDensity}
                      onChange={(e) => setManualDensity(parseFloat(e.target.value))}
                      className="notion-slider"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1 border-t border-[#F0F0EE] pt-2 text-[9px] text-[#666666]">
                  {['高光/阴影', '色温/色调', '白场/黑场', '8通道 HSL', '3-Way 色轮', '清晰度/去朦胧'].map(
                    (tag) => (
                      <span key={tag} className="rounded bg-[#F7F7F5] px-1.5 py-0.5">
                        {tag}
                      </span>
                    ),
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Inspector Footer */}
          {inspectorTab === 'ai' && (
            <div className="border-t border-[#E8E8E5] px-3.5 py-2">
              <div className="grid grid-cols-3 gap-1 rounded-[7px] bg-[#EFEFED] p-0.5 text-[10.5px]">
                <button
                  type="button"
                  onClick={selectRecommended}
                  className="rounded-[5px] py-1 font-medium text-[#555555] transition hover:bg-white hover:text-[#111111]"
                >
                  仅推荐
                </button>
                <button
                  type="button"
                  onClick={selectAll}
                  className="rounded-[5px] py-1 font-medium text-[#555555] transition hover:bg-white hover:text-[#111111]"
                >
                  全选
                </button>
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex items-center justify-center gap-1 rounded-[5px] py-1 font-medium text-[#555555] transition hover:bg-white hover:text-[#111111]"
                >
                  <RotateCcw className="h-2.5 w-2.5" />
                  <span>重置</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
