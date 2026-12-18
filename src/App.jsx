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
  RELEASES_URL,
  normalizeReleasePayload,
} from './data/releaseData.js';

const AUDIENCE_CARDS = [
  {
    audience: '致「不知道怎么调参数」的新手',
    headline: '像请了一位专业修图师，先看片诊断、再帮你在本地把关',
    points: [
      '不用看懂直方图或曲线术语，AI 会结合画面数据列出清晰的问题清单与建议强度',
      '每条建议都能单独勾选、拖动 0%–150% 滑块，随时按住空格对比原图效果',
      '出片前引擎会自动进行本地预检，拦截高光溢出、天空压灰与过度饱和，怎么调都不容易废片',
    ],
  },
  {
    audience: '致「追求精确控制」的摄影爱好者',
    headline: 'AI 负责策划分色，底层交由桌面级高精色彩引擎执行',
    points: [
      '全链路广色域色彩管理，自动识别 Display P3 / Adobe RGB 照片，导出可选目标色彩配置',
      '内置多款相机与电影级色彩风格、支持外部 .cube 3D LUT、3-Way 色轮与 8 通道 HSL 分色',
      '高精度本地智能抠图与景深分离，原分辨率直出 JPEG / WebP / PNG 并完整保留 EXIF 信息',
    ],
  },
];

const THREE_PILLARS = [
  {
    icon: Sparkles,
    label: '01 · AI 审片诊断与智能选区',
    title: '精准区分画面主体，出片前先做本地验片',
    desc: '在调用视觉大模型前，本地先完成主体识别、前后景层次分析与亮度分布测量；大模型返回调色建议后，引擎还会自动完成一次快速预审，确认画面健康不过曝再呈现给你。',
    bullets: [
      '智能主体定位：AI 自动锁定人物、花鸟、建筑或天空等关键区域，告别框选偏移与错位误调',
      '多维度场景感知：协同区分前景、中景、远景、人像肤色与天空边缘，选区干净服帖',
      '预渲染画质守门：兼容主流视觉大模型，自动拦截过曝高光与灰暗塌陷，稳住出片底线',
    ],
  },
  {
    icon: Palette,
    label: '02 · 线性光色彩科学与广色域管理',
    title: '在线性光下调影调，把色彩交给专业管线',
    desc: '摒弃直接套在 8-bit 画面上的生硬滤镜。从读取照片内嵌色彩配置开始，全部曝光、去雾与风格化都在宽容度更高的线性光与感知均匀空间中平滑运算。',
    bullets: [
      '全链路色彩管理：原生识别 Display P3 / Adobe RGB，导出支持嵌入 sRGB、Display P3 或 Adobe RGB',
      '内置 5 套经典色彩科学（哈苏自然、富士经典正片、柯达 Portra、电影青橙、莱卡德味）',
      '支持导入专业 .cube 3D LUT 与阴影/中间调/高光三段式色轮，色度变换不发灰、不断层',
    ],
  },
  {
    icon: SlidersHorizontal,
    label: '03 · 完备的基础与质感微调台',
    title: '从一站式影调平衡到暗房全参数精修',
    desc: '既可以用 AI 生成的局部与全局条目一键出片，也可以随时切换到「手动微调」面板叠加完整参数组，所有调整在高性能原生管线中一次无损合成。',
    bullets: [
      '基础影调与色阶：曝光、高光/阴影、白场/黑场/伽马、白平衡与顺滑色调曲线',
      '高频质感与氛围：自然去雾（Dehaze）、微纹理增强、防光晕清晰度、高光柔光与边缘保护锐化',
      '人像与风光专项保护：大面积天空无缝贴合，人像皮肤独立润饰不连带背景变色',
    ],
  },
];

const ALGORITHM_SPECS = [
  {
    code: 'COLOR-01',
    name: '宽容度高光滚落保护',
    english: 'Highlight Roll-Off Protection',
    summary:
      '在线性光学模型下处理曝光、色温与反差，针对接近过曝的高亮区域提前做平滑压缩与色彩收敛，让逆光天空、云层与强光灯牌保留空气感与细节。',
    benefit: '强光逆光顺滑自然，不死白也不泛灰',
  },
  {
    code: 'COLOR-02',
    name: '感知色彩密度与白点守恒',
    english: 'Perceptual Color Density',
    summary:
      '模拟胶片在深色区域的染料厚重感，在人眼视觉均匀空间内适度加深饱和色彩厚度，同时严格守恒纯白与中性灰基准，调偏色相时白墙与云彩绝不染脏。',
    benefit: '色彩饱满油润，告别数码高饱和的塑料感',
  },
  {
    code: 'COLOR-03',
    name: '全链路广色域管理与抗断层',
    english: 'Wide-Gamut Color Management',
    summary:
      '自动读取原片内嵌的 Display P3 或 Adobe RGB 描述文件进行色彩空间校准，并在最终输出前通过精细平滑算法处理过渡灰阶，防止大面积渐变天空出现色带。',
    benefit: '广色域原片不偏色，渐变天空零色带断层',
  },
  {
    code: 'MASK-01',
    name: '多维端侧智能抠图与轮廓贴合',
    english: 'Adaptive Local Masking',
    summary:
      '针对风景、人像与微距等常见主题优化局部识别策略，结合景深分布与边缘引导将选区精准吸合至高塔、发丝、树梢与花瓣边缘，减少白边与误选。',
    benefit: '主体与背景干脆分离，复杂边缘不留光晕',
  },
  {
    code: 'AGENT-01',
    name: 'AI 空间理解与出片闭环自检',
    english: 'Closed-Loop Quality Guard',
    summary:
      '在诊断阶段为大模型提供客观光影与主体分布参考，拿到方案后先由本地引擎预检验成片亮度、高光与饱和度变化，拦截过激参数后再交由用户预览确认。',
    benefit: '有效降低 AI 选错区域或手重调废片的概率',
  },
  {
    code: 'DETAIL-01',
    name: '去雾、Texture 与边缘保护锐化',
    english: 'Edge-Aware Detail Engine',
    summary:
      '智能区分真实物体轮廓与天空等平滑区域，在不产生黑白光晕的前提下独立强化材质纹理、通透去灰并柔化高光氛围，同时避免放大平滑区域的颗粒噪点。',
    benefit: '细节立体通透，暗部与天空依然纯净细腻',
  },
];

const PIPELINE_STEPS = [
  {
    step: '1',
    title: '色彩解码 + 本地画面感知',
    detail: '读取原图色彩配置并测量全局影调分布，同时完成画面主体、前后景深度与人像区域识别。',
  },
  {
    step: '2',
    title: '智能审片 + 结构化调色建议',
    detail: '仅将压缩后的预览图与影调统计发送给你的视觉大模型，生成可解释的分级调色清单，原图始终留在本机。',
  },
  {
    step: '3',
    title: '精细选区 + 本地效果核验',
    detail: '对天空、人物、花鸟或建筑生成边缘干净的局部蒙版，并通过内部预检修正潜在过曝或偏色，保证成片稳定耐看。',
  },
  {
    step: '4',
    title: '原生并行渲染 + 广色域无损导出',
    detail: '利用多核性能在原图分辨率上一次性融合局部与全局调色，无损导出 JPEG / WebP / PNG 并保留完整 EXIF 与色彩配置。',
  },
];

const COMPARISON_ROWS = [
  {
    dim: '上手与可控性',
    traditional: '几十个专业面板，新手难以判断先调哪一项',
    cloudAi: '黑盒一键滤镜，不能看清细节也难局部修改',
    okrome: 'AI 给原因与分级清单，新手一键勾选、老手可精调全参数',
  },
  {
    dim: '色彩科学工程',
    traditional: '全靠手动经验控高光、防过饱和',
    cloudAi: '重手滤镜常见饱和溢出与天空色带断层',
    okrome: '线性光色彩管线 + 广色域全链路管理，出片通透耐看',
  },
  {
    dim: '局部选区精度',
    traditional: '需手工画蒙版或订阅高价云端选区服务',
    cloudAi: '往往只做全局滤镜，或将原图传至云端识别',
    okrome: '本地多维度智能选区，精准区分天空、人像、花鸟与前后景',
  },
  {
    dim: '防翻车与隐私',
    traditional: '需要长期订阅，全靠人眼把关',
    cloudAi: '按张付费或强制上传，存在原图留存云端风险',
    okrome: '本地预检防翻车 · 原生桌面级性能 · 原图始终留在本机',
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
              专业特性
            </a>
            <a href="#architecture" className="transition hover:text-[#111111]">
              工作流程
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
              <span>桌面级 AI 影像工作站 · 本地高精度色彩引擎 · macOS &amp; Windows 原生应用</span>
            </div>

            <h1 className="text-[32px] leading-[1.15] font-bold tracking-[-0.035em] text-[#111111] sm:text-[52px]">
              AI 智能分析影像问题，
              <br />
              以现代色彩科学实现本地无损精修
            </h1>

            <p className="mx-auto mt-5 max-w-[720px] text-[15.5px] leading-[1.7] text-[#555555] sm:text-[17px]">
              AI 自动读懂画面问题并给出分项建议，搭配本地智能主体识别与高精色彩管理引擎，在你的电脑上直接完成精修与无损导出。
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

            {/* Notion-style Code Block for macOS Gatekeeper Tip */}
            <div className="mt-5 rounded-xl border border-[#E6E6E4] bg-[#F7F7F5] px-4 py-3.5 text-left sm:px-5">
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[#111111]">
                    macOS 首次打开若提示「无法验证开发者」或「已损坏」
                  </div>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-[#666666]">
                    当前安装包暂未配置 Apple 商店公证签名，拖入「应用程序」后在终端执行一次以下命令即可正常打开：
                  </p>
                </div>
                <div className="flex shrink-0 items-center justify-between gap-2 rounded-lg border border-[#E2E2DF] bg-white px-3 py-2">
                  <code className="overflow-x-auto font-mono text-[12px] whitespace-nowrap text-[#111111]">
                    {xattrCommand}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyXattr}
                    className="inline-flex shrink-0 items-center gap-1 rounded border border-[#DCDCD8] bg-[#F7F7F5] px-2 py-0.5 text-[11px] font-medium text-[#333333] transition hover:border-[#111111] hover:bg-white"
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
                  <span>CORE IMAGING CAPABILITIES</span>
                </div>
                <h2 className="text-[26px] font-bold tracking-[-0.025em] text-[#111111] sm:text-[34px]">
                  专业级影像处理能力
                </h2>
                <p className="mt-2 text-[15.5px] leading-relaxed text-[#555555]">
                  从高光动态压缩、广色域管理到边缘贴合选区，兼顾新手的省心直出与专业用户的画质苛求。
                </p>
              </div>
              <div className="shrink-0 rounded-lg border border-[#E2E2DF] bg-white px-3.5 py-2 text-[12px] text-[#555555]">
                全流程 <strong className="text-[#111111]">平滑影调与广色域管理</strong> · 拒绝断层与色偏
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
                四步完成高画质本地精修
              </h2>
              <p className="mt-2 text-[15.5px] leading-relaxed text-[#555555]">
                云端大模型负责看懂摄影意图，本地桌面引擎负责精准执行，兼顾智能审片、数据隐私与原生性能。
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
                  AI 审片仅上传轻量压缩预览图与基本亮度信息；最终导出时在本机对原始高清图像做全分辨率渲染，完整保留机身 EXIF 与 ICC 色彩配置。
                </p>
              </div>
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-2 text-[11.5px] font-medium text-[#333333] sm:flex">
              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1.5 ring-1 ring-[#E2E2DF]">
                <Cpu className="h-3.5 w-3.5" /> 本地硬件加速
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1.5 ring-1 ring-[#E2E2DF]">
                <Layers className="h-3.5 w-3.5" /> 广色域 ICC 管理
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
          </div>
        </section>
      </main>

      {/* Minimal Notion Footer */}
      <footer className="border-t border-[#E8E8E5] bg-white py-8">
        <div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-4 px-6 text-[12.5px] text-[#777777] sm:flex-row sm:items-center sm:px-10">
          <div className="flex items-center gap-2 text-[#111111]">
            <img src="./logo.png" alt="Okrome" className="h-5 w-5 shrink-0 object-contain" />
            <span className="font-semibold">Okrome</span>
            <span className="text-[#888888]">· Desktop AI Darkroom &amp; Color Lab</span>
          </div>
          <div className="flex items-center gap-5">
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
