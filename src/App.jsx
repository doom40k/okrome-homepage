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
    headline: '像请了一位商业修图师，先看片诊断、再帮你在本地把关',
    points: [
      '不用看懂直方图或曲线术语，AI 会结合画面数据列出清晰的问题清单与建议强度',
      '每条建议都能单独勾选、拖动 0%–150% 滑块，随时按住空格对比原图效果',
      '出片前引擎会自动预渲染检验直方图，拦截高光溢出、天空压灰与过度饱和，不怕修废片',
    ],
  },
  {
    audience: '致「追求精确控制」的摄影爱好者',
    headline: 'AI 负责策划分色，底层交由线性光与 ICC 色彩引擎精确执行',
    points: [
      '全链路 ICC 色彩管理，自动转换 Display P3 / Adobe RGB 广色域照片，导出可选目标色域',
      '支持线性光 AgX 高光滚落、6 套相机色彩引擎、.cube 3D LUT、3-Way 色轮与 8 通道 HSL',
      '四模型本地协同选区（SAM 2.1 + YOLOE + 景深 + 人像解析），原分辨率直出保留完整 EXIF',
    ],
  },
];

const THREE_PILLARS = [
  {
    icon: Sparkles,
    label: '01 · AI 审片闭环与多模型选区',
    title: '看清编号再定位，出片前先做本地验片',
    desc: '在调用视觉大模型前，本地先完成目标检测、景深估算与直方图测量，并将物体编号标在分析图上；大模型返回结构化方案后，引擎还会先本地试渲染一遍，确认画面健康再呈现给你。',
    bullets: [
      'Set-of-Mark 视觉编号定位：AI 直接按 #1/#2 编号点选人物、花鸟或建筑，告别框选偏移',
      '四模型端侧协同抠图：YOLOE 认物体、Depth Anything V2 分前后景、SegFormer 专精人像皮肤、SAM 2.1 精细分割',
      'Actor-Critic 预渲染自检：兼容 OpenAI / Gemini / Claude 原生结构化输出，过曝或偏灰自动回调',
    ],
  },
  {
    icon: Palette,
    label: '02 · 线性光色彩科学与广色域管理',
    title: '在线性光下调影调，把色彩空间交给专业管线',
    desc: '摒弃直接套在 8-bit 画面上的生硬滤镜。从解码阶段读取内嵌 ICC 描述文件开始，全部曝光、去雾与风格化都在线性光和 Oklab 感知空间中平滑运算。',
    bullets: [
      '全链路 ICC 色彩管理：原生识别 Display P3 / Adobe RGB，导出支持嵌入 sRGB、Display P3 或 Adobe RGB',
      '内置 5 套相机/电影色彩科学（哈苏自然、富士经典正片、柯达 Portra、电影青橙、莱卡德味）',
      '支持导入专业 .cube 3D LUT 与 Oklab 3-Way 阴影/中间调/高光色轮，色度变化不发灰',
    ],
  },
  {
    icon: SlidersHorizontal,
    label: '03 · 完备的基础与质感微调台',
    title: '从一站式影调平衡到暗房全参数精修',
    desc: '既可以用 AI 生成的局部与全局条目一键出片，也可以随时切换到「手动微调」叠加完整参数组，所有操作在单遍多线程管线里一次合成。',
    bullets: [
      '基础影调与色阶：曝光、高光/阴影、白场/黑场/伽马、白平衡与保单调色调曲线',
      '高频质感与氛围：暗通道去雾（Dehaze）、Texture 微结构、防光晕清晰度、高光柔光（Glow）与边缘保护锐化',
      '人像与风光专项保护：天空全天穹无缝贴合，人像皮肤独立解析不连带背景误调',
    ],
  },
];

const ALGORITHM_SPECS = [
  {
    code: 'COLOR-01',
    name: '线性光工作流与 AgX 高光滚落',
    english: 'Scene-Referred Linear + AgX Highlight Inset',
    summary:
      '将图片转换到线性空间后再进行曝光、色温与对比度运算，并借鉴电影工业 AgX 思路，在强高光接近过曝前提前做平滑压缩与色彩收敛，让逆光天空和霓虹灯牌不再惨白死硬。',
    benefit: '逆光高亮保留空气感与细节，不泛灰也不刺眼',
  },
  {
    code: 'COLOR-02',
    name: 'Oklab 减色密度与白点守恒校准',
    english: 'Oklab Dye Density + Exact White-Point Matrix',
    summary:
      '在更贴近人眼视觉的 Oklab 空间里适当加深高饱和色彩的厚度，让红黄绿更有胶片质感；三原色校准矩阵严格保持白点守恒，调偏色相时纯白高光与中性灰不会跟着染色。',
    benefit: '色彩厚重通透，告别数码高饱和的塑料感',
  },
  {
    code: 'COLOR-03',
    name: '全链路 ICC 广色域管理与抗断层抖动',
    english: 'moxcms ICC Pipeline + 8-bit Smooth Dither',
    summary:
      '通过 moxcms 自动解析相机或手机直出的 Display P3 / Adobe RGB 配置并对齐色彩基准，输出回转 8-bit 前加入极轻微的无色偏随机抖动，防止平滑渐变出现一圈圈色带。',
    benefit: 'P3 / Adobe RGB 广色域不偏色，渐变天空零色带',
  },
  {
    code: 'MASK-01',
    name: '四模型融合抠图与全天穹无缝贴合',
    english: 'YOLOE + Depth + FaceParsing + SAM 2.1',
    summary:
      '针对常见拍摄主题各司其职：YOLOE 精准框定飞鸟、花卉与建筑，SegFormer 专盯面部皮肤，Depth Anything V2 按前后景景深隔离虚化背景，天空选区还会自动桥接被高塔或树干隔断的区域。',
    benefit: '主体与背景分离干净，高塔树梢旁不留缺口与白边',
  },
  {
    code: 'AGENT-01',
    name: 'Set-of-Mark 编号与预渲染闭环校验',
    english: 'SoM Grounding + 512px Critic Loop',
    summary:
      '先由本地 ONNX 识别画面主体并在预览图上标注编号，让大模型“看号点菜”而非盲猜坐标；收到方案后本地立即按 512px 试渲染并对比直方图变化，一旦发现过曝或压灰立即自动修正或复审。',
    benefit: '大幅减少 AI 选错区域或手重调废片的概率',
  },
  {
    code: 'DETAIL-01',
    name: '暗通道去雾、Texture 与边缘保护锐化',
    english: 'Guided Dehaze + Texture + Edge-Masked Sharpen',
    summary:
      '结合引导滤波估算雾霾透射率实现通透去灰，用带通滤镜独立刻画建筑与风光纹理（Texture），再搭配边缘遮罩的清晰度与锐化算法，只强化真实轮廓而跳过天空等平滑噪点区。',
    benefit: '画面通透立体，明暗交界与天空始终保持干净',
  },
];

const PIPELINE_STEPS = [
  {
    step: '1',
    title: '直方图测量 + 本地物体与景深感知',
    detail: '解码 ICC 色彩配置并并行运行 YOLOE 与 Depth Anything V2，生成亮度分布遥测与带编号的物体层次清单。',
  },
  {
    step: '2',
    title: 'SoM 编号发给 AI · 原生结构化返回',
    detail: '只将带编号的 1280px 压缩图与直方图发给你的视觉大模型，按协议严格输出稀疏调色方案，原始大图不离开电脑。',
  },
  {
    step: '3',
    title: '四模型本地抠图 + 预渲染自检',
    detail: 'SAM 2.1、人像解析与天空贴合生成精准蒙版后，立即做一次 512px 快速试渲染检验成片直方图，确保色彩和曝光稳妥。',
  },
  {
    step: '4',
    title: '单遍并行渲染 + 广色域无损导出',
    detail: '利用多核在原图分辨率上一次性融合所有局部与全局调色，无损导出 JPEG / WebP / PNG 并写回 EXIF 与目标 ICC。',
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
    okrome: '线性光 + AgX + Oklab + 完整 ICC 管理，出片稳且耐看',
  },
  {
    dim: '局部选区精度',
    traditional: '需手工画蒙版或订阅高价云端选区服务',
    cloudAi: '往往只做全局滤镜，或将原图传至云端识别',
    okrome: '本地四模型协同 + SoM 编号点选，精准区分天空、人像、花鸟与前后景',
  },
  {
    dim: '防翻车与隐私',
    traditional: '需要长期订阅或买断，全靠人眼把关',
    cloudAi: '按张付费或会员制，存在原图留存云端风险',
    okrome: '本地预渲染闭环自检 · 开源免费 · 原图始终留在本机',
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
              <span>Tauri v2 · 线性光色彩引擎 · 四模型 ONNX 协同选区</span>
              <span className="text-[#BBBBBB]">·</span>
              <span>macOS &amp; Windows 免费开源</span>
            </div>

            <h1 className="text-[32px] leading-[1.15] font-bold tracking-[-0.035em] text-[#111111] sm:text-[52px]">
              AI 智能分析影像问题，
              <br />
              以现代色彩科学实现本地无损精修
            </h1>

            <p className="mx-auto mt-5 max-w-[720px] text-[15.5px] leading-[1.7] text-[#555555] sm:text-[17px]">
              用本地识别与编号标记引导大模型精准看片，再通过线性光引擎、全链路 ICC 色彩管理与本地预渲染自检，在你的电脑上直接完成高画质精修与广色域导出。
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
                  用经过验证的视觉与色彩工程打底——新手看到的是自然不翻车的成片，进阶用户看到的是经得起放大的边缘和过渡。
                </p>
              </div>
              <div className="shrink-0 rounded-lg border border-[#E2E2DF] bg-white px-3.5 py-2 text-[12px] text-[#555555]">
                全流程 <strong className="text-[#111111]">平滑连续映射 + ICC 管理</strong> · 拒绝断层与色偏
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
                <Cpu className="h-3.5 w-3.5" /> 4× ONNX + CoreML
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1.5 ring-1 ring-[#E2E2DF]">
                <Layers className="h-3.5 w-3.5" /> 线性光 + moxcms ICC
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
            <span className="text-[#888888]">· Built with Tauri v2, Rust &amp; Local ONNX</span>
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
