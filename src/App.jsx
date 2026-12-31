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
  Globe,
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
import {
  getInitialLang,
  syncLangMetadata,
  TRANSLATIONS,
} from './i18n/translations.js';

const PILLAR_ICONS = {
  agent: Sparkles,
  color: Palette,
  manual: SlidersHorizontal,
};

export default function App() {
  const [lang, setLang] = useState(getInitialLang);
  const [release, setRelease] = useState(FALLBACK_RELEASE);
  const [preferredId, setPreferredId] = useState('macos-arm64');
  const [pipelineOpen, setPipelineOpen] = useState(true);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const t = TRANSLATIONS[lang] || TRANSLATIONS.zh;

  useEffect(() => {
    syncLangMetadata(lang, t);
  }, [lang, t]);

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
        // Keep bundled fallback silently on offline / rate-limited environments
      });

    return () => controller.abort();
  }, []);

  const localizedAssets = release.assets.map((asset) => {
    const localized = t.downloadSection.assets[asset.id];
    if (!localized) return asset;
    return {
      ...asset,
      arch: localized.arch,
      note: localized.note,
    };
  });

  const primaryAsset =
    localizedAssets.find((a) => a.id === preferredId) || localizedAssets[0];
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
        <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-3 px-6 sm:px-10">
          <a
            href="#top"
            className="flex shrink-0 items-center gap-2 text-[#111111] lg:w-[152px] xl:w-[322px]"
          >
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

          <nav className="hidden shrink-0 grid-cols-5 items-center text-center text-[13.5px] font-medium text-[#555555] lg:grid lg:w-[446px] xl:w-[500px]">
            <a href="#audience" className="whitespace-nowrap transition hover:text-[#111111]">
              {t.nav.audience}
            </a>
            <a href="#capabilities" className="whitespace-nowrap transition hover:text-[#111111]">
              {t.nav.capabilities}
            </a>
            <a href="#algorithms" className="whitespace-nowrap transition hover:text-[#111111]">
              {t.nav.algorithms}
            </a>
            <a href="#architecture" className="whitespace-nowrap transition hover:text-[#111111]">
              {t.nav.architecture}
            </a>
            <a href="#download" className="whitespace-nowrap transition hover:text-[#111111]">
              {t.nav.download}
            </a>
          </nav>

          <div className="flex shrink-0 items-center justify-end gap-2 sm:w-[322px]">
            {/* Top Language Switcher (中文 / EN) */}
            <div
              role="group"
              aria-label={t.nav.langSwitchAria}
              className="inline-flex h-8 shrink-0 items-center rounded-md border border-[#E2E2DF] bg-[#F7F7F5] p-0.5 text-[12px]"
            >
              <Globe className="mr-1 ml-1.5 hidden h-3.5 w-3.5 shrink-0 text-[#777777] sm:inline-block" />
              <button
                type="button"
                onClick={() => setLang('zh')}
                aria-pressed={lang === 'zh'}
                className={`h-full w-11 cursor-pointer rounded-[4px] text-center font-medium transition ${
                  lang === 'zh'
                    ? 'bg-white text-[#111111] shadow-2xs'
                    : 'text-[#666666] hover:text-[#111111]'
                }`}
              >
                中文
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`h-full w-11 cursor-pointer rounded-[4px] text-center font-medium transition ${
                  lang === 'en'
                    ? 'bg-white text-[#111111] shadow-2xs'
                    : 'text-[#666666] hover:text-[#111111]'
                }`}
              >
                EN
              </button>
            </div>

            <a
              href={RELEASES_URL}
              target="_blank"
              rel="noreferrer"
              className="hidden h-8 w-[90px] shrink-0 items-center justify-center gap-1 rounded-md border border-[#E2E2DF] bg-white text-[12.5px] font-medium whitespace-nowrap text-[#333333] transition hover:border-[#111111] hover:text-[#111111] sm:inline-flex"
            >
              <span>{t.nav.releases}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
            </a>
            <a
              href="#download"
              className="inline-flex h-8 w-[104px] shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#111111] text-[12.5px] font-medium whitespace-nowrap text-white transition hover:bg-[#2b2b2b]"
            >
              <ArrowDownToLine className="h-3.5 w-3.5 shrink-0" />
              <span>{t.nav.downloadCta}</span>
            </a>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section (Wide Notion Editorial Layout) */}
        <section className="mx-auto max-w-[1320px] px-6 pt-14 pb-10 sm:px-10 sm:pt-20 sm:pb-14">
          <div className="mx-auto max-w-[860px] text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#E6E6E4] bg-[#F7F7F5] px-3.5 py-1 text-[12px] font-medium text-[#444444]">
              <span>{t.hero.badge}</span>
            </div>

            <h1 className="text-[32px] leading-[1.15] font-bold tracking-[-0.035em] text-[#111111] sm:text-[50px]">
              {t.hero.titleLine1}
              <br />
              {t.hero.titleLine2}
            </h1>

            <p className="mx-auto mt-5 max-w-[740px] text-[15.5px] leading-[1.7] text-[#555555] sm:text-[17px]">
              {t.hero.subtitle}
            </p>

            {/* Primary & Secondary Action Buttons */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a
                href={primaryAsset.url}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#111111] px-6 text-[14px] font-medium text-white shadow-[0_2px_8px_rgba(0,0,0,0.14)] transition hover:bg-[#2a2a2a]"
              >
                <ArrowDownToLine className="h-4 w-4" />
                <span>{t.hero.downloadFor(primaryAsset.os, primaryAsset.arch)}</span>
              </a>

              <a
                href="#download"
                className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[#DCDCD8] bg-white px-5 text-[14px] font-medium text-[#111111] transition hover:border-[#111111] hover:bg-[#F7F7F5]"
              >
                <span>{t.hero.allPlatforms(release.version)}</span>
              </a>
            </div>

            <p className="mt-3.5 text-[12.5px] text-[#777777]">
              {t.hero.metaLine(release.version, release.publishedAt)}
            </p>

            {/* Notion-style Code Block for macOS Gatekeeper Tip */}
            <div className="mt-5 rounded-xl border border-[#E6E6E4] bg-[#F7F7F5] px-4 py-3.5 text-left sm:px-5">
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[#111111]">
                    {t.hero.gatekeeperTitle}
                  </div>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-[#666666]">
                    {t.hero.gatekeeperDesc}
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
                        <span>{t.hero.copied}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>{t.hero.copy}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Spacious 1320px Interactive Product Showcase */}
          <div className="mt-12 sm:mt-14">
            <InteractiveStudioPreview copy={t.preview} />
          </div>
        </section>

        {/* Dual Audience Block: Beginners vs Enthusiasts */}
        <section id="audience" className="mx-auto max-w-[1320px] px-6 py-8 sm:px-10">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {t.audienceCards.map((card) => (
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
                    <li
                      key={pt}
                      className="flex items-start gap-2.5 text-[14px] leading-relaxed text-[#444444]"
                    >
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
              {t.pillarsSection.heading}
            </h2>
            <p className="mt-2.5 text-[15.5px] leading-relaxed text-[#555555]">
              {t.pillarsSection.subheading}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-[#E6E6E4] bg-[#E6E6E4] lg:grid-cols-3">
            {t.pillarsSection.items.map((pillar) => {
              const Icon = PILLAR_ICONS[pillar.id] || Sparkles;
              return (
                <article
                  key={pillar.id}
                  className="flex flex-col justify-between bg-white p-6 sm:p-8"
                >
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
                      <li
                        key={b}
                        className="flex items-start gap-2 text-[12.5px] leading-relaxed text-[#555555]"
                      >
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

        {/* Core Imaging Capabilities Matrix */}
        <section id="algorithms" className="border-y border-[#E8E8E5] bg-[#FBFBFA] py-14 sm:py-20">
          <div className="mx-auto max-w-[1320px] px-6 sm:px-10">
            <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-[740px]">
                <div className="mb-2 inline-flex items-center gap-1.5 rounded border border-[#E2E2DF] bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#444444]">
                  <span>{t.algorithmsSection.eyebrow}</span>
                </div>
                <h2 className="text-[26px] font-bold tracking-[-0.025em] text-[#111111] sm:text-[34px]">
                  {t.algorithmsSection.heading}
                </h2>
                <p className="mt-2 text-[15.5px] leading-relaxed text-[#555555]">
                  {t.algorithmsSection.subheading}
                </p>
              </div>
              <div className="shrink-0 rounded-lg border border-[#E2E2DF] bg-white px-3.5 py-2 text-[12px] text-[#555555]">
                {t.algorithmsSection.pillPrefix}
                <strong className="text-[#111111]">{t.algorithmsSection.pillStrong}</strong>
                {t.algorithmsSection.pillSuffix}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {t.algorithmsSection.items.map((algo) => (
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
                {t.pipelineSection.heading}
              </h2>
              <p className="mt-2 text-[15.5px] leading-relaxed text-[#555555]">
                {t.pipelineSection.subheading}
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
              <span>{pipelineOpen ? t.pipelineSection.collapse : t.pipelineSection.expand}</span>
            </button>
          </div>

          {pipelineOpen && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {t.pipelineSection.steps.map((item) => (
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
                  {t.pipelineSection.privacyTitle}
                </div>
                <p className="mt-0.5 text-[13px] leading-relaxed text-[#555555]">
                  {t.pipelineSection.privacyDesc}
                </p>
              </div>
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-2 text-[11.5px] font-medium text-[#333333] sm:flex">
              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1.5 ring-1 ring-[#E2E2DF]">
                <Cpu className="h-3.5 w-3.5" /> {t.pipelineSection.badges.accel}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1.5 ring-1 ring-[#E2E2DF]">
                <Layers className="h-3.5 w-3.5" /> {t.pipelineSection.badges.icc}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1.5 ring-1 ring-[#E2E2DF]">
                <Scan className="h-3.5 w-3.5" /> {t.pipelineSection.badges.formats}
              </span>
            </div>
          </div>
        </section>

        {/* Notion-Style Comparison Table */}
        <section id="compare" className="mx-auto max-w-[1320px] px-6 pb-16 sm:px-10 sm:pb-20">
          <div className="mb-8 max-w-[680px]">
            <h2 className="text-[26px] font-bold tracking-[-0.025em] text-[#111111] sm:text-[34px]">
              {t.compareSection.heading}
            </h2>
            <p className="mt-2 text-[15.5px] leading-relaxed text-[#555555]">
              {t.compareSection.subheading}
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E6E6E4]">
            <table className="w-full min-w-[760px] border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-[#E6E6E4] bg-[#F7F7F5] text-[#444444]">
                  {t.compareSection.headers.map((header, idx) => (
                    <th
                      key={header}
                      className={`px-5 py-3.5 font-semibold ${
                        idx === t.compareSection.headers.length - 1 ? 'text-[#111111]' : ''
                      }`}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECEA] bg-white">
                {t.compareSection.rows.map((row) => (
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
                  {t.downloadSection.heading(release.version)}
                </h2>
                <p className="mt-2 text-[15px] text-[#555555]">
                  {t.downloadSection.subheading}
                </p>
              </div>
              <a
                href={release.releaseUrl || RELEASES_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[13.5px] font-medium text-[#111111] underline underline-offset-4 hover:text-[#555555]"
              >
                <span>{t.downloadSection.historyLink}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {localizedAssets.map((asset) => {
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
                            {t.downloadSection.recommendedBadge}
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
            <span className="text-[#888888]">{t.footer.tagline}</span>
          </div>
          <div className="flex items-center gap-5">
            <a href={RELEASES_URL} target="_blank" rel="noreferrer" className="hover:text-[#111111]">
              {t.footer.releases}
            </a>
            <a href="#top" className="hover:text-[#111111]">
              {t.footer.backToTop}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
