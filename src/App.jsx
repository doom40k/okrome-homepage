import { useEffect, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Copy,
  Cpu,
  Layers,
  Lock,
  Palette,
  Scan,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import InteractiveStudioPreview from './components/InteractiveStudioPreview.jsx';
import {
  detectPreferredAssetId,
  FALLBACK_RELEASE,
  GITHUB_REPO,
  HOMEPAGE_REPO_URL,
  RELEASES_URL,
  normalizeReleasePayload,
} from './data/releaseData.js';

const AUDIENCE_CARDS = [
  {
    audience: '致「不知道怎么调参数」的新手',
    headline: '像请了一位商业修图师，手把手告诉你改哪里',
    points: [
      '不用看懂直方图或曲线术语，AI 先评估原片成色并列出清晰的问题清单',
      '每条建议都能单独勾选、拖动 0%–150% 强度滑块，随时按住空格对比原图',
      '内置晴天防爆白、夜景防提灰、黑白防染色护栏，放心大胆调也不怕调成废片',
    ],
  },
  {
    audience: '致「追求精确控制」的摄影爱好者',
    headline: '大模型只做策划，像素交给确定性 Rust 色彩管线',
    points: [
      '支持 6 套 Oklab + AgX + 3×3 色彩科学引擎、外部 .cube 3D LUT（17³–65³ 四面体插值）',
      '提供曝光、色阶、单调三次样条曲线、8 通道 HSL、Oklab 3-Way 色轮与局部蒙版',
      '本地多核单遍并行渲染，原分辨率直出 JPEG / WebP / PNG 并完整保留 EXIF 与 ICC',
    ],
  },
];

const THREE_PILLARS = [
  {
    icon: Sparkles,
    label: '01 · AI 智能审片与局部分割',
    title: '定量直方图驱动的两步审美诊断',
    desc: '拒绝凭空瞎编参数。Rust 引擎先毫秒级测算 P1–P99 亮度分位、上部天空色度差与暗角衰减，注入视觉大模型后先定级原片风格，再拆解全局与局部精修项。',
    bullets: [
      '兼容 OpenAI 协议（DeepSeek / Qwen-VL / Ollama）、Gemini 与 Claude，API Key 仅存本机',
      '本地运行 SAM 2.1 Hiera ONNX 语义分割，精准分离人物面部与天空，无模型时纯 Rust 自动兜底',
      '悬停清单卡片「选区」按钮即可实时透视蓝绿色遮罩边界，做到每一处局部调整都心中有数',
    ],
  },
  {
    icon: Palette,
    label: '02 · 现代电影与相机色彩科学',
    title: 'Oklab 减色密度 × AgX 高光滚落',
    desc: '摒弃廉价滤镜的干瘪高饱和。全链路基于线性光与 Björn Ottosson Oklab 感知色彩空间构建，还原高端机身与电影流程的油润染料密度与洁净高光。',
    bullets: [
      '内置 5 套色彩科学矩阵（哈苏自然 HNCS、富士经典正片、柯达 Portra、电影青橙、莱卡德味）',
      '严格白点守恒 3×3 原色校准矩阵（行和恒等于 1.0），调偏色相时 D65 纯白与中性灰零偏移',
      '支持导入工业标准 .cube 3D LUT 与 Oklab 3-Way 阴影/中间调/高光色轮，色度变化不拉灰亮度',
    ],
  },
  {
    icon: SlidersHorizontal,
    label: '03 · 完备的基础与高阶精修台',
    title: '从一站式基础微调到暗房全参控制',
    desc: '既能直接用 AI 推荐的参数一步到位，也能随时切换到「手动微调」面板叠加完整专业工具组，所有调节在单遍管线中无损融合。',
    bullets: [
      '基础光影与白平衡：曝光肩部保护、色温/色调、对比度、白点锚定高光恢复与阴影细节提亮',
      '高阶影调与色彩：黑白色阶（Whites / Blacks / Gamma）、8 通道 HSL 分色混合、色调曲线与分离色调',
      '质感与空间细节：防光晕清晰度、保亮度去朦胧、镜头暗角反向补偿与全分辨率 EXIF / ICC 保留导出',
    ],
  },
];

const ALGORITHM_SPECS = [
  {
    code: 'COLOR-01',
    name: 'Oklab / OkLCh 减色法色彩密度模型',
    english: 'Perceptual Subtractive Dye Density',
    summary:
      '在线性 sRGB 与 Oklab 感知空间之间做高精度立方根映射，随色度平滑加深浓郁色素的感知明度 L，让高饱和红/绿/蓝呈现厚重油润质感，同时 100% 保护中性灰与纯白亮部不被染脏。',
    benefit: '彻底消除数码照片高饱和时的荧光塑料感',
  },
  {
    code: 'COLOR-02',
    name: 'AgX 高光滚落与白点守恒 3×3 校准',
    english: 'AgX Highlight Inset & White-Point Exact Matrix',
    summary:
      '引入受 Troy Sobotka AgX 启发的线性光高光矩阵，对峰值 >0.56 的过曝倾向色相做柔和向心滚落；三原色旋转矩阵逐行严格归一化，确保 D65 白场在任意校准下绝对不变色。',
    benefit: '强光逆光高光顺滑如奶油，晴朗蓝天不发青',
  },
  {
    code: 'MASK-01',
    name: '最小势垒测地距离与 Trimap 天空贴合',
    english: 'Min-Barrier Distance (MBD) + Trimap Sky Matting',
    summary:
      '针对 256×256 分辨率分割掩膜在松树枝、假山等复杂轮廓外回缩留白的痛点，构建边缘 Trimap 过渡带，用四向扫描 MBD 测地连通性结合绿叶防护将天空蒙版严丝合缝吸至 1px 轮廓边缘。',
    benefit: '压暗天空绝不给树梢、建筑与假山镶白边',
  },
  {
    code: 'FILTER-01',
    name: '3 通道彩色导向滤波与快速导向重构',
    english: '3-Ch Color Guided Filter & Fast Guided Filter',
    summary:
      '对蒙版执行 O(N) 3×3 彩色协方差求逆导向滤波，实现等亮度异色边界锁边；清晰度（Clarity）采用 He & Sun 快速导向滤波仅放大线性系数并在全分辨率重构均值，彻底杜绝光晕溢光。',
    benefit: '清晰度拉高细节更锐，明暗交界绝无白晕',
  },
  {
    code: 'TONE-01',
    name: 'Fritsch–Carlson 保单调三次埃尔米特样条',
    english: 'Monotone Cubic Hermite Spline + Anti-Crush Guard',
    summary:
      '自动识别 0–1 / 0–100 / 0–255 多种曲线尺度并严格约束导数切线，构建永不反转过冲的 256 级查找表；附加动态范围保护包络，从数学上封死「曲线失控拉成惨白灰」的可能。',
    benefit: '拉出扎实高级反差，同时锁死黑场与高光底线',
  },
  {
    code: 'QUANT-01',
    name: '四面体 3D LUT 插值与 1-LSB 无色偏抖动',
    english: 'Tetrahedral Simplex LUT & Achromatic TPDF Dither',
    summary:
      '将 .cube 立方体切分为 6 个四面体单形做重心插值，大幅降低传统三线性插值的色相斜率误差；输出量化前叠加确定性无色偏三角概率密度分布（TPDF）空间抖动，抹平 8-bit 色阶断层。',
    benefit: '大面积天空平滑过渡，零色彩断层与阶跃色带',
  },
];

const PIPELINE_STEPS = [
  {
    step: '1',
    title: '本地直方图定量遥测',
    detail: '解码照片并重置方向后，毫秒级提取 P1–P99 亮度分位、上部天空色度差、死黑/过曝占比与四角暗角衰减，避免大模型盲目估算曝光。',
  },
  {
    step: '2',
    title: '压缩预览图发送给你的 AI',
    detail: '仅将 1280px 预览图与直方图报告发往你配置的视觉大模型，由模型判定成色等级并输出结构化方案；原始大图全程留在本地。',
  },
  {
    step: '3',
    title: '端侧蒙版 + Rust 安全护栏',
    detail: 'SAM 2.1 与 MBD Trimap 在本地贴合局部选区；Rust 解析层按夜景、晴天、黑白照与肤色特征自动限幅，防止任何参数过激或错位。',
  },
  {
    step: '4',
    title: '单遍并行渲染与无损导出',
    detail: '基于 Rayon 多核单遍融合白平衡、线性曝光、Oklab 色彩科学、3D LUT 与 1-LSB TPDF 抖动，最终全分辨率直出并写回 EXIF / ICC。',
  },
];

const COMPARISON_ROWS = [
  {
    dim: '上手难度',
    traditional: '几十个专业参数面板，小白不知从何下手',
    cloudAi: '黑盒一键滤镜，无法理解也无法局部微调',
    okrome: 'AI 先看懂问题给清单，新手勾选即出片、老手精调全参',
  },
  {
    dim: '色彩与画质工程',
    traditional: '全靠手工经验平衡高光色偏与饱和度溢出',
    cloudAi: '重手套滤镜，常出现高饱和塑料感与天空断层',
    okrome: 'Oklab + AgX + 3×3 矩阵 + TPDF 抖动 + C1 连续防断层护栏',
  },
  {
    dim: '局部精修能力',
    traditional: '需要手动涂抹蒙版或付费订阅高级 AI 选区',
    cloudAi: '上传原图到云端处理，受限带宽与隐私顾虑',
    okrome: '端侧 SAM 2.1 ONNX + MBD Trimap 锁边，树梢假山零白边',
  },
  {
    dim: '成本与数据隐私',
    traditional: '需长期付费订阅或复杂买断软件',
    cloudAi: '按张收费或会员订阅，云端留存照片风险',
    okrome: '开源免费 · 自备 API Key / 本地 Ollama · 原图永不离开本机',
  },
];

export default function App() {
  const [release, setRelease] = useState(FALLBACK_RELEASE);
  const [preferredId, setPreferredId] = useState('macos-arm64');
  const [pipelineOpen, setPipelineOpen] = useState(true);
  const [copiedCmd, setCopiedCmd] = useState(false);

  useEffect(() => {
    setPreferredId(detectPreferredAssetId());

    const controller = new AbortController();
    fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setRelease(normalizeReleasePayload(data));
        }
      })
      .catch(() => {
        // Keep bundled v0.1.1 fallback silently on offline / rate-limited environments
      });

    return () => controller.abort();
  }, []);

  const primaryAsset =
    release.assets.find((a) => a.id === preferredId) || release.assets[0];
  const appBundleName = primaryAsset?.fileName?.startsWith('Lumina_')
    ? 'Lumina.app'
    : 'okrome.app';
  const xattrCommand = `xattr -cr /Applications/${appBundleName}`;

  const handleCopyXattr = () => {
    navigator.clipboard?.writeText(xattrCommand).then(() => {
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    });
  };

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      {/* Sticky Minimal Notion Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#E8E8E5] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between px-6 sm:px-10">
          <a href="#top" className="flex items-center gap-2 text-[#111111]">
            <img
              src="./logo.png"
              alt="Okrome"
              className="h-8 w-8 shrink-0 object-contain"
            />
            <span className="text-[15.5px] font-semibold tracking-[-0.02em]">Okrome</span>
            <span className="hidden rounded border border-[#E6E6E4] bg-[#F7F7F5] px-1.5 py-0.5 text-[10.5px] font-medium text-[#666666] sm:inline-block">
              {release.version}
            </span>
          </a>

          <nav className="hidden items-center gap-7 text-[13.5px] font-medium text-[#555555] md:flex">
            <a href="#audience" className="transition hover:text-[#111111]">
              适用人群
            </a>
            <a href="#capabilities" className="transition hover:text-[#111111]">
              核心能力
            </a>
            <a href="#algorithms" className="transition hover:text-[#111111]">
              核心算法
            </a>
            <a href="#architecture" className="transition hover:text-[#111111]">
              管线架构
            </a>
            <a href="#download" className="transition hover:text-[#111111]">
              下载安装包
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={RELEASES_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E2E2DF] bg-white px-3 text-[12.5px] font-medium text-[#333333] transition hover:border-[#111111] hover:text-[#111111]"
            >
              <span>Releases</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <a
              href="#download"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#111111] px-3.5 text-[12.5px] font-medium text-white transition hover:bg-[#2b2b2b]"
            >
              <ArrowDownToLine className="h-3.5 w-3.5" />
              <span>下载</span>
            </a>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section (Wide Notion Editorial Layout) */}
        <section className="mx-auto max-w-[1320px] px-6 pt-14 pb-10 sm:px-10 sm:pt-20 sm:pb-14">
          <div className="mx-auto max-w-[840px] text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#E6E6E4] bg-[#F7F7F5] px-3.5 py-1 text-[12px] font-medium text-[#444444]">
              <span>Tauri v2 · Rust 确定性色彩引擎 · SAM 2.1</span>
              <span className="text-[#BBBBBB]">·</span>
              <span>macOS &amp; Windows 免费开源</span>
            </div>

            <h1 className="text-[32px] leading-[1.15] font-bold tracking-[-0.035em] text-[#111111] sm:text-[52px]">
              AI 智能分析影像问题，
              <br />
              以现代色彩科学实现本地无损精修
            </h1>

            <p className="mx-auto mt-5 max-w-[720px] text-[15.5px] leading-[1.7] text-[#555555] sm:text-[17px]">
              由视觉大模型结合定量直方图诊断曝光、色彩与主体光影缺陷，配合端侧局部语义分割、Oklab 减色密度与 AgX 高光滚落引擎，
              在本地完成高画质渲染与无损导出。
            </p>

            {/* Primary & Secondary Action Buttons */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a
                href={primaryAsset.url}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#111111] px-6 text-[14px] font-medium text-white shadow-[0_2px_8px_rgba(0,0,0,0.14)] transition hover:bg-[#2a2a2a]"
              >
                <ArrowDownToLine className="h-4 w-4" />
                <span>
                  下载 {primaryAsset.os} 版（{primaryAsset.arch}）
                </span>
              </a>

              <a
                href="#download"
                className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[#DCDCD8] bg-white px-5 text-[14px] font-medium text-[#111111] transition hover:border-[#111111] hover:bg-[#F7F7F5]"
              >
                <span>全部平台版本（{release.version}）</span>
              </a>
            </div>

            <p className="mt-3.5 text-[12.5px] text-[#777777]">
              最新版本 {release.version}（{release.publishedAt}）· 原图零上传 · 支持 DeepSeek / Gemini / Claude / 本地 Ollama
            </p>
          </div>

          {/* Spacious 1320px Interactive Product Showcase */}
          <div className="mt-12 sm:mt-14">
            <InteractiveStudioPreview />
          </div>
        </section>

        {/* Dual Audience Block: Beginners vs Enthusiasts */}
        <section id="audience" className="mx-auto max-w-[1320px] px-6 py-8 sm:px-10">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {AUDIENCE_CARDS.map((card) => (
              <div
                key={card.audience}
                className="rounded-2xl border border-[#E6E6E4] bg-[#F7F7F5] p-6 sm:p-8"
              >
                <div className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2DF] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#444444]">
                  <Compass className="h-3.5 w-3.5 text-[#111111]" />
                  <span>{card.audience}</span>
                </div>
                <h2 className="mt-3.5 text-[20px] font-bold tracking-[-0.02em] text-[#111111] sm:text-[22px]">
                  {card.headline}
                </h2>
                <ul className="mt-4 space-y-2.5">
                  {card.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5 text-[14px] leading-relaxed text-[#444444]">
                      <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Three Core Pillars: AI + Color Science + Parameter Editing */}
        <section id="capabilities" className="mx-auto max-w-[1320px] px-6 py-14 sm:px-10 sm:py-20">
          <div className="mb-10 max-w-[740px]">
            <h2 className="text-[26px] font-bold tracking-[-0.025em] text-[#111111] sm:text-[34px]">
              三大核心支柱：AI 审美 · 色彩科学 · 专业微调
            </h2>
            <p className="mt-2.5 text-[15.5px] leading-relaxed text-[#555555]">
              不把修图交给神秘黑盒，也不止于简单的滤镜叠加——从看片诊断、端侧抠图到每一格直方图与色轮响应都清晰可控。
            </p>
          </div>

          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-[#E6E6E4] bg-[#E6E6E4] lg:grid-cols-3">
            {THREE_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <article key={pillar.title} className="flex flex-col justify-between bg-white p-6 sm:p-8">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11.5px] font-semibold tracking-[0.02em] text-[#666666]">
                        {pillar.label}
                      </span>
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6E6E4] bg-[#F7F7F5] text-[#111111]">
                        <Icon className="h-4 w-4 stroke-[1.9]" />
                      </div>
                    </div>

                    <h3 className="mt-4 text-[19px] font-bold tracking-[-0.015em] text-[#111111]">
                      {pillar.title}
                    </h3>
                    <p className="mt-2.5 text-[14px] leading-[1.72] text-[#555555]">
                      {pillar.desc}
                    </p>
                  </div>

                  <ul className="mt-6 space-y-2 border-t border-[#F0F0EE] pt-4">
                    {pillar.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-[#555555]">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#111111]" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>

        {/* Core Algorithms Matrix (High-Craft Technical Packaging) */}
        <section id="algorithms" className="border-y border-[#E8E8E5] bg-[#FBFBFA] py-14 sm:py-20">
          <div className="mx-auto max-w-[1320px] px-6 sm:px-10">
            <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-[740px]">
                <div className="mb-2 inline-flex items-center gap-1.5 rounded border border-[#E2E2DF] bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#444444]">
                  <span>PURE RUST IMAGING ENGINE</span>
                </div>
                <h2 className="text-[26px] font-bold tracking-[-0.025em] text-[#111111] sm:text-[34px]">
                  底层图像算法矩阵
                </h2>
                <p className="mt-2 text-[15.5px] leading-relaxed text-[#555555]">
                  用现代计算机视觉与电影工业级数学模型保驾护航——新手看到的是自然不翻车的成片，专业玩家看到的是经得起放大的边缘与过渡。
                </p>
              </div>
              <div className="shrink-0 rounded-lg border border-[#E2E2DF] bg-white px-3.5 py-2 text-[12px] text-[#555555]">
                全流程 <strong className="text-[#111111]">C1 连续平滑护栏</strong> · 消除渐变阶跃断层
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {ALGORITHM_SPECS.map((algo) => (
                <div
                  key={algo.code}
                  className="flex flex-col justify-between rounded-xl border border-[#E6E6E4] bg-white p-6 transition hover:border-[#BDBDB8]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#888888]">
                        {algo.code}
                      </span>
                      <span className="truncate font-mono text-[10.5px] text-[#777777]">
                        {algo.english}
                      </span>
                    </div>
                    <h3 className="mt-3 text-[16.5px] font-bold tracking-[-0.015em] text-[#111111]">
                      {algo.name}
                    </h3>
                    <p className="mt-2.5 text-[13.5px] leading-[1.72] text-[#555555]">
                      {algo.summary}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center gap-2 rounded-lg bg-[#F7F7F5] px-3 py-2 text-[12px] font-medium text-[#111111]">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#111111]" />
                    <span>{algo.benefit}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Architecture & Privacy Pipeline Toggle Block */}
        <section id="architecture" className="mx-auto max-w-[1320px] px-6 py-14 sm:px-10 sm:py-20">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-[700px]">
              <h2 className="text-[26px] font-bold tracking-[-0.025em] text-[#111111] sm:text-[34px]">
                端云协同的确定性精修管线
              </h2>
              <p className="mt-2 text-[15.5px] leading-relaxed text-[#555555]">
                大模型负责语义判断，本地 Rust + ONNX 负责像素执行，兼顾智能洞察、隐私安全与原生性能。
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPipelineOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 self-start rounded-md border border-[#DCDCD8] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#333333] transition hover:border-[#111111]"
            >
              {pipelineOpen ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span>{pipelineOpen ? '收起管线详情' : '展开管线详情'}</span>
            </button>
          </div>

          {pipelineOpen && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PIPELINE_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="flex flex-col justify-between rounded-xl border border-[#E6E6E4] bg-white p-5 sm:p-6"
                >
                  <div>
                    <span className="tabular-nums inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#111111] text-[12px] font-semibold text-white">
                      {item.step}
                    </span>
                    <h3 className="mt-3.5 text-[15.5px] font-semibold text-[#111111]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-[13.5px] leading-[1.68] text-[#555555]">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Callout + Tech Spec Strip */}
          <div className="mt-6 flex flex-col gap-4 rounded-xl border border-[#E6E6E4] bg-[#F7F7F5] p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-[#111111] ring-1 ring-[#E2E2DF]">
                <Lock className="h-3.5 w-3.5" />
              </span>
              <div>
                <div className="text-[14px] font-semibold text-[#111111]">
                  隐私零妥协：原始照片永不上传云端
                </div>
                <p className="mt-0.5 text-[13px] leading-relaxed text-[#555555]">
                  AI 审片仅上传 1280px 压缩预览图与直方图摘要；最终导出时在本地回溯原始图像做全分辨率并行渲染，完整保留机身镜头 EXIF 与 ICC 色彩配置。
                </p>
              </div>
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-2 text-[11.5px] font-medium text-[#333333] sm:flex">
              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1.5 ring-1 ring-[#E2E2DF]">
                <Cpu className="h-3.5 w-3.5" /> CoreML + ONNX
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1.5 ring-1 ring-[#E2E2DF]">
                <Layers className="h-3.5 w-3.5" /> Rayon 单遍融合
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1.5 ring-1 ring-[#E2E2DF]">
                <Scan className="h-3.5 w-3.5" /> JPEG · PNG · WebP · TIFF
              </span>
            </div>
          </div>
        </section>

        {/* Notion-Style Comparison Table */}
        <section id="compare" className="mx-auto max-w-[1320px] px-6 pb-16 sm:px-10 sm:pb-20">
          <div className="mb-8 max-w-[680px]">
            <h2 className="text-[26px] font-bold tracking-[-0.025em] text-[#111111] sm:text-[34px]">
              为什么 Okrome 更适合大多数摄影人
            </h2>
            <p className="mt-2 text-[15.5px] leading-relaxed text-[#555555]">
              兼顾零基础用户的「低决策成本」与资深玩家的「高画质掌控感」。
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E6E6E4]">
            <table className="w-full min-w-[760px] border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-[#E6E6E4] bg-[#F7F7F5] text-[#444444]">
                  <th className="px-5 py-3.5 font-semibold">对比维度</th>
                  <th className="px-5 py-3.5 font-semibold">传统专业软件</th>
                  <th className="px-5 py-3.5 font-semibold">云端一键 AI 修图</th>
                  <th className="px-5 py-3.5 font-semibold text-[#111111]">Okrome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECEA] bg-white">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.dim} className="transition hover:bg-[#FBFBFA]">
                    <td className="px-5 py-4 font-semibold text-[#111111]">{row.dim}</td>
                    <td className="px-5 py-4 text-[#666666]">{row.traditional}</td>
                    <td className="px-5 py-4 text-[#666666]">{row.cloudAi}</td>
                    <td className="px-5 py-4 font-medium text-[#111111]">{row.okrome}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Dedicated Download Section */}
        <section id="download" className="border-t border-[#E8E8E5] bg-[#F7F7F5] py-16 sm:py-20">
          <div className="mx-auto max-w-[1320px] px-6 sm:px-10">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-[28px] font-bold tracking-[-0.025em] text-[#111111] sm:text-[36px]">
                  下载 Okrome {release.version}
                </h2>
                <p className="mt-2 text-[15px] text-[#555555]">
                  选择对应桌面平台安装包，安装后填入自己的视觉大模型 API Key（或连接本地 Ollama）即可开修。
                </p>
              </div>
              <a
                href={release.releaseUrl || RELEASES_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[13.5px] font-medium text-[#111111] underline underline-offset-4 hover:text-[#555555]"
              >
                <span>查看 GitHub Releases 历史版本</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {release.assets.map((asset) => {
                const isRecommended = asset.id === preferredId;
                return (
                  <a
                    key={asset.id}
                    href={asset.url}
                    className={`group flex flex-col justify-between rounded-xl border p-5 transition ${
                      isRecommended
                        ? 'border-[#111111] bg-white shadow-[0_10px_28px_rgba(0,0,0,0.07)]'
                        : 'border-[#E2E2DF] bg-white hover:border-[#111111]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded border border-[#E6E6E4] bg-[#F7F7F5] px-2 py-0.5 text-[11px] font-semibold text-[#111111]">
                          {asset.os}
                        </span>
                        {isRecommended && (
                          <span className="rounded bg-[#111111] px-2 py-0.5 text-[10px] font-medium text-white">
                            本机推荐
                          </span>
                        )}
                      </div>
                      <div className="mt-3 text-[15.5px] font-semibold text-[#111111]">
                        {asset.arch}
                      </div>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-[#666666]">
                        {asset.note}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[#F0F0EE] pt-3.5">
                      <span className="tabular-nums truncate pr-2 font-mono text-[11px] text-[#777777]">
                        {asset.sizeText} · {asset.ext}
                      </span>
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition ${
                          isRecommended
                            ? 'border-[#111111] bg-[#111111] text-white'
                            : 'border-[#E2E2DF] bg-[#F7F7F5] text-[#111111] group-hover:border-[#111111] group-hover:bg-[#111111] group-hover:text-white'
                        }`}
                      >
                        <ArrowDownToLine className="h-4 w-4" />
                      </span>
                    </div>
                  </a>
                );
              })}
            </div>

            {/* Notion-style Code Block for macOS Gatekeeper Tip */}
            <div className="mt-6 rounded-xl border border-[#E2E2DF] bg-white p-5">
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                <div>
                  <div className="text-[13.5px] font-semibold text-[#111111]">
                    macOS 首次打开若提示「无法验证开发者」或「已损坏」
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-[#666666]">
                    开源构建未配置 Apple 付费公证签名，拖入「应用程序」后在终端执行一次以下命令即可正常打开：
                  </p>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-[#E6E6E4] bg-[#F7F7F5] px-3.5 py-2">
                  <code className="font-mono text-[12px] text-[#111111]">
                    {xattrCommand}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyXattr}
                    className="inline-flex items-center gap-1 rounded border border-[#DCDCD8] bg-white px-2 py-0.5 text-[11px] font-medium text-[#333333] transition hover:border-[#111111]"
                  >
                    {copiedCmd ? (
                      <>
                        <Check className="h-3 w-3" />
                        <span>已复制</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>复制</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Notion Footer */}
      <footer className="border-t border-[#E8E8E5] bg-white py-8">
        <div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-4 px-6 text-[12.5px] text-[#777777] sm:flex-row sm:items-center sm:px-10">
          <div className="flex items-center gap-2 text-[#111111]">
            <img src="./logo.png" alt="Okrome" className="h-5 w-5 shrink-0 object-contain" />
            <span className="font-semibold">Okrome</span>
            <span className="text-[#888888]">· Built with Tauri v2, Rust &amp; SAM 2.1</span>
          </div>
          <div className="flex items-center gap-5">
            <a href={HOMEPAGE_REPO_URL} target="_blank" rel="noreferrer" className="hover:text-[#111111]">
              官网仓库
            </a>
            <a href={RELEASES_URL} target="_blank" rel="noreferrer" className="hover:text-[#111111]">
              版本发布
            </a>
            <a href="#top" className="hover:text-[#111111]">
              返回顶部
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
