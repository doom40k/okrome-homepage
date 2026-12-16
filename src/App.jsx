import { useEffect, useState } from 'react';
import {
  Aperture,
  ArrowDownToLine,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Cpu,
  Layers,
  Lock,
  Palette,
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
  REPO_URL,
  normalizeReleasePayload,
} from './data/releaseData.js';

const CORE_CAPABILITIES = [
  {
    icon: Sparkles,
    title: '两步审美审片，先定级再精修',
    desc: 'Rust 引擎先毫秒级测算 P1–P99 亮度分位、天空特征与镜头暗角，注入大模型提示词；AI 先判断原片底子（底子极佳 / 常规精修 / 明显缺陷），再返回每一项都可单独开关、调节 0%–150% 强度的结构化清单。',
    note: '原生支持 OpenAI 兼容（DeepSeek、Qwen-VL、Ollama）、Gemini 与 Claude，API Key 仅存本机。',
  },
  {
    icon: Layers,
    title: 'SAM 2.1 本地分割与零白边天空贴合',
    desc: '支持应用内一键下载或导入 SAM 2.1 Hiera ONNX 模型精准隔离人物与天空；针对低分辨率蒙版易在树梢、假山处留白的问题，引入 Trimap 测地线边缘吸附与 3 通道彩色导向滤波，未装模型时纯 Rust 自动兜底。',
    note: '悬停卡片上的「选区」按钮即可实时透视局部蒙版范围。',
  },
  {
    icon: Palette,
    title: 'Oklab · AgX · 3×3 摄影色彩科学',
    desc: '告别普通曲线的塑料高亮与偏色。采用 Oklab 减色法色彩密度、AgX 高光滚落与 3×3 原色矩阵，内置哈苏自然、富士经典正片、柯达 Portra、电影青橙、莱卡德味 5 套引擎，支持导入 .cube 3D LUT、3-Way 色轮、银盐颗粒与 Halation。',
    note: '所有色彩科学、8 通道 HSL 与局部图层在单遍并行管线中融合完成。',
  },
  {
    icon: ShieldCheck,
    title: '防废片安全护栏与无损原图直出',
    desc: 'Rust 解析层内置客观直方图防爆白护栏：晴朗蓝天防止过曝与偏青、夜景防止被拉成灰白天、黑白照严格禁止染色、人像肤色平滑保护，并针对 0–255 渐变消除一切阶跃色带。',
    note: '全分辨率本地导出 JPEG / WebP / PNG，完整保留 EXIF 与 ICC 色彩配置。',
  },
];

const PIPELINE_STEPS = [
  {
    step: '1',
    title: '本地直方图定量遥测',
    detail: '解码照片并重置方向后，毫秒级提取亮度分位、上部天空色度差、死黑/过曝占比与四角暗角衰减，避免大模型盲目估算曝光。',
  },
  {
    step: '2',
    title: '压缩预览图发送给你的 AI',
    detail: '仅将 1280px 预览图与直方图报告发往你配置的视觉大模型，生成全局与局部修图方案；你的原始大图永不离开本机。',
  },
  {
    step: '3',
    title: 'SAM 2.1 / MBD 边缘锁边蒙版',
    detail: '对天空、人物等局部建议在端侧生成高精度蒙版，结合 Fast Guided Filter 与 Trimap 吸附消除强反差边缘亮晕。',
  },
  {
    step: '4',
    title: '单遍并行渲染并无损导出',
    detail: '用户自由勾选与微调后，使用 Rayon 在本地多线程单遍融合白平衡、线性曝光、Oklab 色彩科学与 3D LUT 并写回 EXIF / ICC。',
  },
];

const COMPARISON_ROWS = [
  {
    dim: '修图启动方式',
    traditional: '面对几十个滑块从零手动摸索',
    cloudAi: '黑盒一键滤镜，无法知道改了什么',
    lumina: 'AI 诊断清单 + 每项独立开关与强度滑块',
  },
  {
    dim: '大模型可控性',
    traditional: '无审美分析能力',
    cloudAi: '容易用力过猛、夜景拉灰或胡乱裁切',
    lumina: 'Rust 直方图定量护栏，按原片质量分级克制调色',
  },
  {
    dim: '局部精修精度',
    traditional: '依赖手工画蒙版或昂贵订阅',
    cloudAi: '云端上传全图，存在隐私与带宽等待',
    lumina: '端侧 SAM 2.1 ONNX + 纯 Rust 导向滤波兜底',
  },
  {
    dim: '原图画质与隐私',
    traditional: '本地导出，无 AI 辅助',
    cloudAi: '常压缩分辨率或强制云端付费订阅',
    lumina: 'BYO API Key · 原图零上传 · 全分辨率保留 EXIF/ICC',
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

  const handleCopyXattr = () => {
    const cmd = 'xattr -cr /Applications/Lumina.app';
    navigator.clipboard?.writeText(cmd).then(() => {
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    });
  };

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      {/* Sticky Minimal Notion Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#E8E8E5] bg-white/88 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between px-5 sm:px-8">
          <a href="#top" className="flex items-center gap-2.5 text-[#111111]">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#111111] text-white">
              <Aperture className="h-4 w-4 stroke-[2]" />
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.02em]">Lumina</span>
            <span className="hidden rounded border border-[#E6E6E4] bg-[#F7F7F5] px-1.5 py-0.5 text-[10.5px] font-medium text-[#666666] sm:inline-block">
              {release.version}
            </span>
          </a>

          <nav className="hidden items-center gap-7 text-[13.5px] font-medium text-[#555555] md:flex">
            <a href="#capabilities" className="transition hover:text-[#111111]">
              核心能力
            </a>
            <a href="#architecture" className="transition hover:text-[#111111]">
              处理管线
            </a>
            <a href="#compare" className="transition hover:text-[#111111]">
              设计理念
            </a>
            <a href="#download" className="transition hover:text-[#111111]">
              下载安装包
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E2E2DF] bg-white px-2.5 text-[12.5px] font-medium text-[#333333] transition hover:border-[#111111] hover:text-[#111111]"
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <a
              href="#download"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#111111] px-3 text-[12.5px] font-medium text-white transition hover:bg-[#2b2b2b]"
            >
              <ArrowDownToLine className="h-3.5 w-3.5" />
              <span>下载</span>
            </a>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section (Notion Editorial Minimalism) */}
        <section className="mx-auto max-w-[1040px] px-5 pt-14 pb-10 sm:px-8 sm:pt-20 sm:pb-14">
          <div className="mx-auto max-w-[740px] text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#E6E6E4] bg-[#F7F7F5] px-3 py-1 text-[12px] font-medium text-[#444444]">
              <span>桌面端 AI 摄影精修工作台</span>
              <span className="text-[#BBBBBB]">·</span>
              <span>macOS &amp; Windows 免费开源</span>
            </div>

            <h1 className="text-[32px] leading-[1.14] font-bold tracking-[-0.035em] text-[#111111] sm:text-[50px]">
              让大模型看懂光影，
              <br />
              让本地引擎还原胶片质感
            </h1>

            <p className="mx-auto mt-5 max-w-[600px] text-[15.5px] leading-[1.68] text-[#555555] sm:text-[17px]">
              接入你自己的视觉大模型，基于 Rust 实测直方图生成结构化修图清单。
              由你自由勾选与微调强度，配合端侧 SAM 2.1 局部抠图与 Oklab 色彩科学，在本地完成无损高画质导出。
            </p>

            {/* Primary & Secondary Action Buttons */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a
                href={primaryAsset.url}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#111111] px-5 text-[14px] font-medium text-white shadow-[0_2px_8px_rgba(0,0,0,0.14)] transition hover:bg-[#2a2a2a]"
              >
                <ArrowDownToLine className="h-4 w-4" />
                <span>
                  下载 {primaryAsset.os} 版（{primaryAsset.arch}）
                </span>
              </a>

              <a
                href="#download"
                className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[#DCDCD8] bg-white px-4 text-[14px] font-medium text-[#111111] transition hover:border-[#111111] hover:bg-[#F7F7F5]"
              >
                <span>全部平台版本（{release.version}）</span>
              </a>
            </div>

            <p className="mt-3.5 text-[12px] text-[#777777]">
              最新版本 {release.version}（{release.publishedAt}）· Tauri v2 + Rust 原生构建 · 原图永不上传云端
            </p>
          </div>

          {/* Centerpiece Interactive Product Showcase */}
          <div className="mt-12 sm:mt-14">
            <InteractiveStudioPreview />
          </div>
        </section>

        {/* Notion Callout Strip: Key Philosophy */}
        <section className="mx-auto max-w-[1040px] px-5 py-4 sm:px-8">
          <div className="flex flex-col gap-3 rounded-xl border border-[#E6E6E4] bg-[#F7F7F5] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-[#111111] ring-1 ring-[#E2E2DF]">
                <Lock className="h-3.5 w-3.5" />
              </span>
              <div>
                <div className="text-[14px] font-semibold text-[#111111]">
                  不强制绑定订阅，不把原片交给黑盒滤镜
                </div>
                <p className="mt-0.5 text-[13px] leading-relaxed text-[#555555]">
                  审片仅发送 1280px 压缩预览图与直方图统计给自备 API（或本地 Ollama），全分辨率原图与 EXIF / ICC 色彩配置全程在本机完成渲染导出。
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 text-[12px] font-medium text-[#444444]">
              <span className="rounded-md bg-white px-2.5 py-1 ring-1 ring-[#E2E2DF]">
                JPEG · PNG · WebP · TIFF
              </span>
            </div>
          </div>
        </section>

        {/* Core Capabilities (Clean Notion 2x2 Grid) */}
        <section id="capabilities" className="mx-auto max-w-[1040px] px-5 py-14 sm:px-8 sm:py-20">
          <div className="mb-10 max-w-[620px]">
            <h2 className="text-[24px] font-bold tracking-[-0.025em] text-[#111111] sm:text-[32px]">
              为摄影师而设计的四个核心能力
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#555555]">
              将视觉大模型的看片审美、端侧语义分割与现代电影色彩科学融进一条轻量流畅的桌面端工作流。
            </p>
          </div>

          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-[#E6E6E4] bg-[#E6E6E4] md:grid-cols-2">
            {CORE_CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <article key={cap.title} className="flex flex-col justify-between bg-white p-6 sm:p-8">
                  <div>
                    <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6E6E4] bg-[#F7F7F5] text-[#111111]">
                      <Icon className="h-4 w-4 stroke-[1.9]" />
                    </div>
                    <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-[#111111]">
                      {cap.title}
                    </h3>
                    <p className="mt-2.5 text-[14px] leading-[1.72] text-[#555555]">{cap.desc}</p>
                  </div>
                  <p className="mt-5 border-t border-[#F0F0EE] pt-3.5 text-[12.5px] leading-relaxed text-[#777777]">
                    {cap.note}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Architecture Toggle Block (Authentic Notion Document Pattern) */}
        <section id="architecture" className="border-y border-[#E8E8E5] bg-[#FBFBFA] py-14 sm:py-20">
          <div className="mx-auto max-w-[1040px] px-5 sm:px-8">
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-[600px]">
                <h2 className="text-[24px] font-bold tracking-[-0.025em] text-[#111111] sm:text-[32px]">
                  端云协同的可控图像管线
                </h2>
                <p className="mt-2 text-[15px] leading-relaxed text-[#555555]">
                  大模型只负责出谋划策，真正的像素级运算、蒙版抠图与防毁片安全校验全部由本地 Rust 引擎确定性执行。
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPipelineOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 self-start rounded-md border border-[#DCDCD8] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#333333] transition hover:border-[#111111]"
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
                    className="flex flex-col justify-between rounded-xl border border-[#E6E6E4] bg-white p-5"
                  >
                    <div>
                      <span className="tabular-nums inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#111111] text-[12px] font-semibold text-white">
                        {item.step}
                      </span>
                      <h3 className="mt-3.5 text-[15px] font-semibold text-[#111111]">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-[13px] leading-[1.68] text-[#555555]">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Supporting Tech Spec Pill Strip */}
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { icon: Cpu, label: '推理后端', val: 'CoreML + ONNX Runtime' },
                { icon: SlidersHorizontal, label: '色彩空间', val: 'Linear sRGB · Oklab' },
                { icon: Palette, label: 'LUT 插值', val: '.cube 标准四面体' },
                { icon: ShieldCheck, label: '防断层机制', val: 'TPDF 抖动 + C1 连续曲线' },
              ].map((spec) => {
                const Icon = spec.icon;
                return (
                  <div
                    key={spec.label}
                    className="flex items-center gap-2.5 rounded-lg border border-[#E6E6E4] bg-white px-3.5 py-2.5"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#555555]" />
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#888888]">{spec.label}</div>
                      <div className="truncate text-[12.5px] font-semibold text-[#111111]">
                        {spec.val}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Notion-Style Comparison Table */}
        <section id="compare" className="mx-auto max-w-[1040px] px-5 py-14 sm:px-8 sm:py-20">
          <div className="mb-8 max-w-[600px]">
            <h2 className="text-[24px] font-bold tracking-[-0.025em] text-[#111111] sm:text-[32px]">
              为什么与众不同
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[#555555]">
              既不需要面对满屏专业术语手足无措，也不必忍受「一键变味」的盲盒修图。
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E6E6E4]">
            <table className="w-full min-w-[640px] border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-[#E6E6E4] bg-[#F7F7F5] text-[#444444]">
                  <th className="px-4 py-3 font-semibold">对比维度</th>
                  <th className="px-4 py-3 font-semibold">传统专业软件</th>
                  <th className="px-4 py-3 font-semibold">云端一键 AI 修图</th>
                  <th className="px-4 py-3 font-semibold text-[#111111]">Lumina</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECEA] bg-white">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.dim} className="transition hover:bg-[#FBFBFA]">
                    <td className="px-4 py-3.5 font-medium text-[#111111]">{row.dim}</td>
                    <td className="px-4 py-3.5 text-[#666666]">{row.traditional}</td>
                    <td className="px-4 py-3.5 text-[#666666]">{row.cloudAi}</td>
                    <td className="px-4 py-3.5 font-medium text-[#111111]">{row.lumina}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Dedicated Download Section */}
        <section id="download" className="border-t border-[#E8E8E5] bg-[#F7F7F5] py-16 sm:py-20">
          <div className="mx-auto max-w-[1040px] px-5 sm:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-[26px] font-bold tracking-[-0.025em] text-[#111111] sm:text-[34px]">
                  下载 Lumina {release.version}
                </h2>
                <p className="mt-2 text-[14.5px] text-[#555555]">
                  选择对应桌面平台安装包，安装后填入自己的大模型 API Key（或连接本地 Ollama）即可开修。
                </p>
              </div>
              <a
                href={release.releaseUrl || RELEASES_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[13px] font-medium text-[#111111] underline underline-offset-4 hover:text-[#555555]"
              >
                <span>查看 GitHub Releases 历史版本</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {release.assets.map((asset) => {
                const isRecommended = asset.id === preferredId;
                return (
                  <a
                    key={asset.id}
                    href={asset.url}
                    className={`group flex items-center justify-between rounded-xl border p-5 transition ${
                      isRecommended
                        ? 'border-[#111111] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.06)]'
                        : 'border-[#E2E2DF] bg-white hover:border-[#111111]'
                    }`}
                  >
                    <div className="min-w-0 pr-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-semibold text-[#111111]">
                          {asset.os} · {asset.arch}
                        </span>
                        {isRecommended && (
                          <span className="rounded bg-[#111111] px-1.5 py-0.5 text-[10px] font-medium text-white">
                            本机推荐
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[12.5px] text-[#666666]">{asset.note}</p>
                      <div className="tabular-nums mt-2 font-mono text-[11.5px] text-[#888888]">
                        {asset.fileName} · {asset.sizeText}
                      </div>
                    </div>

                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                        isRecommended
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#E2E2DF] bg-[#F7F7F5] text-[#111111] group-hover:border-[#111111] group-hover:bg-[#111111] group-hover:text-white'
                      }`}
                    >
                      <ArrowDownToLine className="h-4 w-4" />
                    </span>
                  </a>
                );
              })}
            </div>

            {/* Notion-style Code Block for macOS Gatekeeper Tip */}
            <div className="mt-6 rounded-xl border border-[#E2E2DF] bg-white p-4 sm:p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="text-[13px] font-semibold text-[#111111]">
                    macOS 首次打开若提示「无法验证开发者」或「已损坏」
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-[#666666]">
                    开源构建未配置 Apple 付费公证签名，拖入「应用程序」后在终端执行一次以下命令即可正常打开：
                  </p>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-[#E6E6E4] bg-[#F7F7F5] px-3 py-2">
                  <code className="font-mono text-[12px] text-[#111111]">
                    xattr -cr /Applications/Lumina.app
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
        <div className="mx-auto flex max-w-[1040px] flex-col items-start justify-between gap-4 px-5 text-[12.5px] text-[#777777] sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-2 text-[#111111]">
            <Aperture className="h-4 w-4" />
            <span className="font-semibold">Lumina</span>
            <span className="text-[#888888]">· Built with Tauri v2, Rust &amp; SAM 2.1</span>
          </div>
          <div className="flex items-center gap-5">
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="hover:text-[#111111]">
              源代码仓库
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
