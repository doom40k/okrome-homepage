export const GITHUB_REPO = 'doom40k/okrome-releases';
export const REPO_URL = `https://github.com/${GITHUB_REPO}`;
export const RELEASES_URL = `${REPO_URL}/releases`;
export const HOMEPAGE_REPO_URL = 'https://github.com/doom40k/okrome-homepage';

export const FALLBACK_RELEASE = {
  version: 'v0.1.2',
  publishedAt: '2026-12-16',
  releaseUrl: `${REPO_URL}/releases/tag/v0.1.2`,
  assets: [
    {
      id: 'macos-arm64',
      os: 'macOS',
      arch: 'Apple Silicon (M1–M4)',
      ext: '.dmg',
      fileName: 'okrome_0.1.2_aarch64.dmg',
      sizeText: '13.2 MB',
      url: `${REPO_URL}/releases/download/v0.1.2/okrome_0.1.2_aarch64.dmg`,
      note: '原生 arm64 构建，支持 CoreML 硬件加速',
    },
    {
      id: 'macos-x64',
      os: 'macOS',
      arch: 'Intel 处理器',
      ext: '.dmg',
      fileName: 'okrome_0.1.2_x64.dmg',
      sizeText: '14.6 MB',
      url: `${REPO_URL}/releases/download/v0.1.2/okrome_0.1.2_x64.dmg`,
      note: '兼容 x86_64 Mac 机型',
    },
    {
      id: 'windows-exe',
      os: 'Windows',
      arch: 'Windows 10 / 11 (64-bit)',
      ext: '.exe',
      fileName: 'okrome_0.1.2_x64-setup.exe',
      sizeText: '8.5 MB',
      url: `${REPO_URL}/releases/download/v0.1.2/okrome_0.1.2_x64-setup.exe`,
      note: 'NSIS 安装向导（推荐）',
    },
    {
      id: 'windows-msi',
      os: 'Windows',
      arch: 'Windows 10 / 11 (64-bit)',
      ext: '.msi',
      fileName: 'okrome_0.1.2_x64_en-US.msi',
      sizeText: '12.0 MB',
      url: `${REPO_URL}/releases/download/v0.1.2/okrome_0.1.2_x64_en-US.msi`,
      note: '标准 MSI 企业安装包',
    },
  ],
};

function formatMb(bytes) {
  if (!bytes || bytes <= 0) return '';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function normalizeReleasePayload(data) {
  if (!data || !Array.isArray(data.assets) || data.assets.length === 0) {
    return FALLBACK_RELEASE;
  }
  const version = data.tag_name || FALLBACK_RELEASE.version;
  const assetsByMatcher = [
    {
      id: 'macos-arm64',
      match: (name) => name.endsWith('_aarch64.dmg'),
      base: FALLBACK_RELEASE.assets[0],
    },
    {
      id: 'macos-x64',
      match: (name) => name.endsWith('_x64.dmg'),
      base: FALLBACK_RELEASE.assets[1],
    },
    {
      id: 'windows-exe',
      match: (name) => name.endsWith('_x64-setup.exe'),
      base: FALLBACK_RELEASE.assets[2],
    },
    {
      id: 'windows-msi',
      match: (name) => name.endsWith('.msi'),
      base: FALLBACK_RELEASE.assets[3],
    },
  ];

  const resolvedAssets = assetsByMatcher.map(({ match, base }) => {
    const found = data.assets.find((a) => typeof a?.name === 'string' && match(a.name));
    if (!found) return base;
    return {
      ...base,
      fileName: found.name,
      sizeText: formatMb(found.size) || base.sizeText,
      url: found.browser_download_url || base.url,
    };
  });

  return {
    version,
    publishedAt: data.published_at ? data.published_at.slice(0, 10) : FALLBACK_RELEASE.publishedAt,
    releaseUrl: data.html_url || RELEASES_URL,
    assets: resolvedAssets,
  };
}

export function detectPreferredAssetId() {
  if (typeof navigator === 'undefined') return 'macos-arm64';
  const ua = (navigator.userAgent || '').toLowerCase();
  const platform = (navigator.platform || '').toLowerCase();
  if (ua.includes('win') || platform.includes('win')) {
    return 'windows-exe';
  }
  // Apple Silicon browsers report MacIntel on Safari/Chrome, so check WebGL GPU hint when available
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl');
    const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
    const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    if (renderer && /intel/i.test(renderer) && !/apple/i.test(renderer)) {
      return 'macos-x64';
    }
  } catch {
    // ignore WebGL probe errors
  }
  return 'macos-arm64';
}
