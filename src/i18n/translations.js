export const LANG_STORAGE_KEY = 'okrome_homepage_lang';

export function getInitialLang() {
  if (typeof window === 'undefined') return 'zh';

  try {
    const params = new URLSearchParams(window.location.search);
    const urlLang = (params.get('lang') || '').toLowerCase();
    if (urlLang === 'en' || urlLang === 'zh') {
      return urlLang;
    }
  } catch {
    // ignore URL parse errors
  }

  try {
    const stored = (window.localStorage.getItem(LANG_STORAGE_KEY) || '').toLowerCase();
    if (stored === 'en' || stored === 'zh') {
      return stored;
    }
  } catch {
    // ignore storage access errors
  }

  const navLang = (
    (typeof navigator !== 'undefined' && (navigator.language || navigator.userLanguage)) ||
    'zh'
  ).toLowerCase();

  return navLang.startsWith('zh') ? 'zh' : 'en';
}

export function syncLangMetadata(lang, content) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    if (content?.meta?.title) {
      document.title = content.meta.title;
    }
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && content?.meta?.description) {
      metaDesc.setAttribute('content', content.meta.description);
    }
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('lang', lang);
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // ignore history API errors
    }
  }
}

export const TRANSLATIONS = {
  zh: {
    meta: {
      title: 'Okrome — 本地优先的 AI 摄影快速精修工作台',
      description:
        'Okrome 是一款本地优先的桌面端 AI 摄影快速精修工作台。结合对话式修图 Agent、视觉大模型审美诊断、专业线性光色彩科学与端侧智能选区，本地完成无损高画质导出。',
    },
    nav: {
      audience: '适用人群',
      capabilities: '核心能力',
      algorithms: '专业特性',
      architecture: '工作流程',
      download: '下载安装包',
      releases: 'Releases',
      downloadCta: '下载',
      langSwitchAria: '切换界面语言',
    },
    hero: {
      badge: 'v0.2.0 全新上线：对话式照片编辑 Agent · 六层本地沙盒 · macOS & Windows 原生应用',
      titleLine1: '对话指定你的修图方向，',
      titleLine2: '以现代色彩科学实现本地无损精修',
      subtitle:
        '支持一键 AI 智能审片与全新多轮对话修图 Agent，在严格单照片能力沙盒与本地高精色彩引擎下，把每一句自然语言修图意图转化为可微调、可撤销的无损暗房图层。',
      downloadFor: (os, arch) => `下载 ${os} 版（${arch}）`,
      allPlatforms: (version) => `全部平台版本（${version}）`,
      metaLine: (version, publishedAt) =>
        `最新版本 ${version}（${publishedAt}）· 原图零上传 · 支持 DeepSeek / Gemini / Claude / 本地 Ollama`,
      gatekeeperTitle: 'macOS 首次打开若提示「无法验证开发者」或「已损坏」',
      gatekeeperDesc:
        '当前安装包暂未配置 Apple 商店公证签名，拖入「应用程序」后在终端执行一次以下命令即可正常打开：',
      copy: '复制',
      copied: '已复制',
    },
    audienceCards: [
      {
        audience: '致「不知道怎么调参数」的新手',
        headline: '既能一键 AI 审片，也能像聊天一样直接告诉 Agent 你要什么感觉',
        points: [
          '不用背参数术语：直接对话说「去掉四周暗角」「天空更清透蓝一点、人像提亮」，Agent 自动落地为无损图层',
          '每轮修改都附带清晰明细、局部蒙版高亮与「一键撤销此轮」，随时按住空格对比原图效果',
          '出片前引擎会自动进行 512px 本地预检，拦截高光溢出、天空压灰与过度饱和，怎么调都不容易废片',
        ],
      },
      {
        audience: '致「追求精确控制与安全边界」的摄影爱好者',
        headline: '沙盒受控的对话 Agent + 桌面级高精色彩科学引擎',
        points: [
          'Agent 运行在进程内能力沙盒中：严格绑定当前单张照片、零磁盘写入、零 Shell/文件权限、执行前整批越权过滤',
          'AI 对话图层与「AI 智能审片」「手动微调」双向互通，重新一键审片时自动保留你的对话精修图层',
          '全链路广色域管理、内置 5 套大师色彩科学、.cube 3D LUT、3-Way 色轮与原分辨率 EXIF/ICC 无损直出',
        ],
      },
    ],
    pillarsSection: {
      heading: '三大核心支柱：AI 审美 · 色彩科学 · 专业微调',
      subheading:
        '不把修图交给神秘黑盒，也不止于简单的滤镜叠加——从看片诊断、端侧抠图到每一格直方图与色轮响应都清晰可控。',
      items: [
        {
          id: 'agent',
          label: '01 · 对话式 AI 修图 Agent & 审片诊断',
          title: '自由对话指定修图方向，六层本地能力沙盒护航',
          desc: '全新加入「AI 对话」工作区，不再只能被动接受自动分析——你可以多轮自然语言精细指挥光影、色彩与局部区域，也可与「AI 智能审片」无缝叠加协同，每轮均经过执行前越权过滤与 512px 闭环自检。',
          bullets: [
            '多轮定向精修：支持自然语言增删改局部/全局图层、切换色彩科学、调整色轮与胶片质感，每轮一键撤销',
            '六层能力沙盒隔离：严格限制在「仅编辑当前已选照片」，零文件系统/命令/写盘权限，切换照片自动作废在途草稿',
            '智能主体选区与双向互通：复用端侧实体定位与局部蒙版，重新一键审片时自动保留已有对话精修图层',
          ],
        },
        {
          id: 'color',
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
          id: 'manual',
          label: '03 · 完备的基础与质感微调台',
          title: '从一站式影调平衡到暗房全参数精修',
          desc: '既可以用 AI 生成的局部与全局条目一键出片，也可以随时切换到「手动微调」面板叠加完整参数组，所有调整在高性能原生管线中一次无损合成。',
          bullets: [
            '基础影调与色阶：曝光、高光/阴影、白场/黑场/伽马、白平衡与顺滑色调曲线',
            '高频质感与氛围：自然去雾（Dehaze）、微纹理增强、防光晕清晰度、高光柔光与边缘保护锐化',
            '人像与风光专项保护：大面积天空无缝贴合，人像皮肤独立润饰不连带背景变色',
          ],
        },
      ],
    },
    algorithmsSection: {
      eyebrow: 'CORE IMAGING CAPABILITIES',
      heading: '专业级影像处理能力',
      subheading: '从高光动态压缩、广色域管理到边缘贴合选区，兼顾新手的省心直出与专业用户的画质苛求。',
      pillPrefix: '全流程 ',
      pillStrong: '平滑影调与广色域管理',
      pillSuffix: ' · 拒绝断层与色偏',
      items: [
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
          name: '对话式修图 Agent 与六层能力沙盒',
          english: 'Sandboxed Photo Editing Agent',
          summary:
            '支持 OpenAI 兼容 / Gemini / Claude 多轮工具调用，通过编译期封闭白名单、响应后执行前整批越权过滤（PreExecutionGuard）、单会话强绑定、事务草稿与一键快照回滚，确保 Agent 只能无损编辑当前已选照片。',
          benefit: '想怎么修就怎么说，越界请求自动拦截，原图零风险',
        },
        {
          code: 'DETAIL-01',
          name: '去雾、Texture 与边缘保护锐化',
          english: 'Edge-Aware Detail Engine',
          summary:
            '智能区分真实物体轮廓与天空等平滑区域，在不产生黑白光晕的前提下独立强化材质纹理、通透去灰并柔化高光氛围，同时避免放大平滑区域的颗粒噪点。',
          benefit: '细节立体通透，暗部与天空依然纯净细腻',
        },
      ],
    },
    pipelineSection: {
      heading: '四步完成高画质本地精修',
      subheading: '云端大模型负责看懂摄影意图，本地桌面引擎负责精准执行，兼顾智能审片、数据隐私与原生性能。',
      collapse: '收起管线详情',
      expand: '展开管线详情',
      steps: [
        {
          step: '1',
          title: '色彩解码 + 本地画面感知',
          detail: '读取原图色彩配置并测量全局影调分布，同时完成画面主体、前后景深度与人像区域识别。',
        },
        {
          step: '2',
          title: '一键审片 或 多轮对话 Agent 精修',
          detail:
            '既可一键获取分级诊断清单，也可直接与沙盒受控的 AI 对话助手多轮沟通指定修图方向，两者图层双向互通且原图永不离机。',
        },
        {
          step: '3',
          title: '精细选区 + 本地效果核验',
          detail:
            '对天空、人物、花鸟或建筑生成边缘干净的局部蒙版，并通过内部预检修正潜在过曝或偏色，保证成片稳定耐看。',
        },
        {
          step: '4',
          title: '原生并行渲染 + 广色域无损导出',
          detail:
            '利用多核性能在原图分辨率上一次性融合局部与全局调色，无损导出 JPEG / WebP / PNG 并保留完整 EXIF 与色彩配置。',
        },
      ],
      privacyTitle: '隐私零妥协：原始照片永不上传云端',
      privacyDesc:
        'AI 审片仅上传轻量压缩预览图与基本亮度信息；最终导出时在本机对原始高清图像做全分辨率渲染，完整保留机身 EXIF 与 ICC 色彩配置。',
      badges: {
        accel: '本地硬件加速',
        icc: '广色域 ICC 管理',
        formats: 'JPEG · PNG · WebP · TIFF',
      },
    },
    compareSection: {
      heading: '为什么 Okrome 更适合大多数摄影人',
      subheading: '兼顾零基础用户的「低决策成本」与资深玩家的「高画质掌控感」。',
      headers: ['对比维度', '传统专业软件', '云端一键 AI 修图', 'Okrome'],
      rows: [
        {
          dim: '上手与可控性',
          traditional: '几十个专业面板，新手难以判断先调哪一项',
          cloudAi: '黑盒一键滤镜，不能看清细节也难局部修改',
          okrome: '一键 AI 审片 + 多轮对话 Agent 定向精修，新手开口即修、老手全参数可控',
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
      ],
    },
    downloadSection: {
      heading: (version) => `下载 Okrome ${version}`,
      subheading: '选择对应桌面平台安装包，安装后填入自己的视觉大模型 API Key（或连接本地 Ollama）即可开修。',
      historyLink: '查看 GitHub Releases 历史版本',
      recommendedBadge: '本机推荐',
      assets: {
        'macos-arm64': {
          arch: 'Apple Silicon',
          note: '原生 arm64 构建，支持本地硬件加速',
        },
        'macos-x64': {
          arch: 'Intel 处理器',
          note: '兼容 x86_64 Mac 机型',
        },
        'windows-exe': {
          arch: 'Windows 10 / 11 (64-bit)',
          note: 'NSIS 安装向导（推荐）',
        },
        'windows-msi': {
          arch: 'Windows 10 / 11 (64-bit)',
          note: '标准 MSI 企业安装包',
        },
      },
    },
    footer: {
      tagline: '· Desktop AI Darkroom & Color Lab',
      releases: '版本发布',
      backToTop: '返回顶部',
    },
    preview: {
      openPhoto: '打开照片',
      smartMasking: '智能选区',
      exportBtn: '导出',
      originalBadge: '原图',
      editedBadge: '优化预览',
      comparingOriginal: '原图对比中',
      compareModes: [
        { id: 'split', label: '分屏对比' },
        { id: 'edited', label: '优化后' },
        { id: 'original', label: '原图' },
      ],
      zoomOutAria: '缩小',
      zoomInAria: '放大',
      toggleZoomAria: '切换缩放',
      holdOriginal: '按住看原图',
      inspectorTitle: '暗房精修面板',
      activeCount: (enabled, total) => `已启用 ${enabled}/${total}`,
      providerLabel: 'OpenAI / 兼容接口 · deepseek-flash',
      rerunAi: '重新 AI 审片',
      tabs: {
        agent: 'AI 对话',
        ai: (enabled, total) => `AI 诊断 ${enabled}/${total}`,
        manual: '手动微调',
      },
      histogram: {
        title: '直方图',
        live: '实时',
        shadows: '暗部 P5 · 16',
        mid: '中位 · 172',
        highlights: '亮部 P99 · 235',
      },
      colorScience: {
        title: '色彩科学引擎',
        tag: '线性光 · 广色域',
        strength: '色彩科学强度',
        importLut: '导入外部 3D LUT（.cube）',
        profiles: {
          none: { label: '标准直出', badge: 'sRGB' },
          hncs: { label: '哈苏自然', badge: '推荐' },
          cc: { label: '富士经典正片', badge: 'CC' },
          portra: { label: '柯达 Portra', badge: '400' },
          cine: { label: '电影青橙', badge: '2383' },
          leica: { label: '莱卡德味', badge: 'Look' },
        },
      },
      agentTab: {
        sandboxTitle: '沙盒受控 · 仅编辑当前照片',
        sandboxSub: '零磁盘写入 · 执行前越权过滤 · 一键撤销',
        appliedBadge: '已无损应用',
        maskBtn: '蒙版',
        promptHint: '点选体验对话修图指令（实时联动左侧画布）：',
        prompts: {
          sky: '天空层次再压一点',
          leica: '切换莱卡德味',
          reset: '恢复均衡方案',
        },
        turns: {
          initial: {
            prompt: '把古亭主体再提亮一点，天空保持通透不要发灰',
            reply: '已更新「古亭主体暗部层次提亮」（阴影 +26）并启用「天空高光保护」，本地预检高光溢出 0.0%。',
            actions: ['局部 · 主体（阴影 +26）', '局部 · 天空（高光 -24）'],
          },
          sky: {
            prompt: '天空再压一点层次，让云层更立体',
            reply: '已将「天空高光保护与空气通透」强度提升至 130%，前景古亭亮度保持不变。',
            actions: ['局部 · 天空（强度 130%）'],
          },
          leica: {
            prompt: '切换为莱卡德味，增强明暗厚重感',
            reply: '已切换内置色彩科学引擎为「莱卡德味（85%）」，并保留现有 3 个调色图层。',
            actions: ['色彩科学：莱卡德味 85%'],
          },
          reset: {
            prompt: '恢复哈苏自然均衡方案',
            reply: '已恢复「哈苏自然（70%）」与默认推荐图层强度，所有调整均可一键撤销。',
            actions: ['色彩科学：哈苏自然 70%'],
          },
        },
      },
      aiTab: {
        summaryTitle: 'AI 审片总评',
        summaryBadge: '常规精修',
        lightingLabel: '光影特征：',
        lightingValue: '晴朗侧逆光 · 淡雅蓝天与园林倒影反差',
        summaryBody: '保持天空空气通透不压灰，重点提亮古亭主体层次并微调湖面倒影通透感。',
        toggleAria: (title) => `切换 ${title}`,
        maskBtn: '选区',
        items: {
          global_tone: {
            title: '全局影调与通透度平衡',
            regionLabel: '全局',
            chips: ['曝光 +0.05 EV', '高光 -18', '白场 +10'],
          },
          pavilion_subject: {
            title: '古亭主体暗部层次提亮',
            regionLabel: '局部 · 主体',
            chips: ['阴影 +26', '清晰度 +16', '减色密度 +18'],
          },
          sky_protect: {
            title: '天空高光保护与空气通透',
            regionLabel: '局部 · 天空',
            chips: ['高光 -24', '自然饱和 +14', '色温 -12'],
          },
        },
        footer: {
          recommended: '仅推荐',
          selectAll: '全选',
          reset: '重置',
        },
      },
      manualTab: {
        title: '基础光影 · 色彩科学微调',
        badge: '实时渲染',
        exposure: '曝光（Exposure）',
        contrast: '对比度（Contrast）',
        density: '减色密度（感知色度）',
        tags: ['高光/阴影', '色温/色调', '白场/黑场', '8通道 HSL', '3-Way 色轮', '清晰度/去朦胧'],
      },
    },
  },

  en: {
    meta: {
      title: 'Okrome — Local-First AI Photo Editing & Color Science Workstation',
      description:
        'Okrome is a local-first desktop AI photo editor and color science workstation for macOS & Windows. Direct edits via a sandboxed conversational AI Agent, smart local masking, and linear-light wide-gamut rendering.',
    },
    nav: {
      audience: 'Who It’s For',
      capabilities: 'Capabilities',
      algorithms: 'Core Engine',
      architecture: 'Workflow',
      download: 'Download',
      releases: 'Releases',
      downloadCta: 'Download',
      langSwitchAria: 'Switch language',
    },
    hero: {
      badge: 'New in v0.2.0: Conversational Photo Editing Agent · 6-Layer Local Sandbox · Native macOS & Windows',
      titleLine1: 'Direct your edits in plain words,',
      titleLine2: 'rendered locally with modern color science',
      subtitle:
        'Combine one-click AI photo critique with a multi-turn conversational editing Agent. Inside a strict single-photo capability sandbox and local high-precision color engine, every prompt becomes non-destructive, adjustable, and reversible darkroom layers.',
      downloadFor: (os, arch) => `Download for ${os} (${arch})`,
      allPlatforms: (version) => `All platforms (${version})`,
      metaLine: (version, publishedAt) =>
        `Latest ${version} (${publishedAt}) · Originals never leave your device · DeepSeek / Gemini / Claude / Local Ollama`,
      gatekeeperTitle: 'macOS warning: “Cannot verify developer” or “App is damaged” on first launch?',
      gatekeeperDesc:
        'Current builds are not yet Apple-notarized. After dragging okrome.app into Applications, run this command once in Terminal:',
      copy: 'Copy',
      copied: 'Copied',
    },
    audienceCards: [
      {
        audience: 'For beginners unsure where to start',
        headline: 'One-click AI critique, or simply chat with the Agent to shape the exact look you want',
        points: [
          'No jargon required: just say “remove edge vignetting” or “make the sky crisper and brighten the subject”—the Agent translates your intent into non-destructive layers',
          'Every turn includes a transparent change breakdown, hoverable local mask previews, one-click turn undo, and instant Spacebar before/after comparison',
          'An automatic local pre-render quality check guards against blown highlights, muddy skies, and oversaturation before every render',
        ],
      },
      {
        audience: 'For enthusiasts demanding precision & strict boundaries',
        headline: 'A sandboxed conversational Agent paired with desktop-grade color science',
        points: [
          'The Agent runs inside a strict in-process capability sandbox: locked to the active photo only, zero disk writes, zero shell or filesystem access, and batch pre-execution guardrails',
          'Conversational Agent layers sync seamlessly with One-Click AI Review and Manual Adjustments—re-running critique automatically preserves your custom Agent layers',
          'End-to-end wide-gamut color management, 5 curated color science profiles, .cube 3D LUT import, 3-Way color wheels, and lossless full-res EXIF/ICC export',
        ],
      },
    ],
    pillarsSection: {
      heading: 'Three Pillars: AI Taste · Color Science · Precision Control',
      subheading:
        'Never a black-box filter and never a cluttered maze of sliders—every critique, local mask, histogram shift, and color wheel stays transparent and under your control.',
      items: [
        {
          id: 'agent',
          label: '01 · Conversational Editing Agent & AI Critique',
          title: 'Direct edits in natural language, protected by a 6-layer local sandbox',
          desc: 'The new AI Chat workspace puts you in the director’s chair: refine light, color, and local regions across multiple turns, seamlessly stacked with One-Click AI Critique—every turn validated by pre-execution guards and local pre-render checks.',
          bullets: [
            'Multi-turn targeted retouching: add, tweak, or remove global & regional layers, switch color profiles, tune color wheels, and undo any turn in one click',
            '6-layer capability sandbox: strictly scoped to the currently open photo, zero filesystem/command/disk-write permissions, auto-discarding in-flight drafts when switching photos',
            'Smart local masking & two-way sync: shares on-device subject localization and regional masks while preserving Agent layers whenever you re-run AI Review',
          ],
        },
        {
          id: 'color',
          label: '02 · Linear-Light Color Science & Wide-Gamut Pipeline',
          title: 'Shape tones in linear light with end-to-end color management',
          desc: 'Leave harsh 8-bit filters behind. Starting from each photo’s embedded ICC profile, exposure, dehazing, and stylization are computed smoothly in linear light and perceptually uniform color space.',
          bullets: [
            'Full ICC color pipeline: natively decodes Display P3 / Adobe RGB and exports with embedded sRGB, Display P3, or Adobe RGB profiles',
            '5 curated camera & cinema color profiles (Hasselblad Natural, Fuji Classic Chrome, Kodak Portra, Cinema Teal & Orange, Leica Look)',
            'Import industry-standard .cube 3D LUTs and fine-tune Shadows / Midtones / Highlights with 3-Way color wheels—rich color without graying or banding',
          ],
        },
        {
          id: 'manual',
          label: '03 · Complete Darkroom Parameter Studio',
          title: 'From instant tonal balance to full manual darkroom mastery',
          desc: 'Finish in seconds with AI-generated regional & global items, or switch into the Manual panel anytime to stack full darkroom controls—composited in a single high-speed native pass.',
          bullets: [
            'Core tone & levels: Exposure, Highlights/Shadows, Whites/Blacks/Gamma, White Balance, and smooth monotone tone curves',
            'Texture & atmosphere: Natural Dehaze, micro-texture enhancement, halo-free Clarity, Highlight Glow, and edge-aware sharpening',
            'Portrait & landscape protection: seamless full-sky coverage and dedicated skin-tone refinement without spilling into surrounding backgrounds',
          ],
        },
      ],
    },
    algorithmsSection: {
      eyebrow: 'CORE IMAGING CAPABILITIES',
      heading: 'Studio-Grade Imaging Capabilities',
      subheading:
        'From graceful highlight roll-off and wide-gamut color fidelity to edge-hugging local masks—built for effortless polish and pixel-peeping standards alike.',
      pillPrefix: 'End-to-end ',
      pillStrong: 'Smooth Tonal & Wide-Gamut Pipeline',
      pillSuffix: ' · Zero banding or color cast',
      items: [
        {
          code: 'COLOR-01',
          name: 'Highlight Roll-Off Protection',
          english: 'Linear Optical Headroom',
          summary:
            'Computes exposure, temperature, and contrast in a linear optical pipeline, softly compressing near-clipping highlights and converging chroma so backlit skies, clouds, and bright signage stay airy and detailed.',
          benefit: 'Smooth, organic highlights without harsh clipping or muddy gray cast',
        },
        {
          code: 'COLOR-02',
          name: 'Perceptual Color Density',
          english: 'White-Point Preserving Saturation',
          summary:
            'Emulates the rich dye density of film in deeper tones within a perceptually uniform color space while strictly locking pure whites and neutral grays—so white walls and clouds stay clean.',
          benefit: 'Deep, filmic color richness without brittle digital oversaturation',
        },
        {
          code: 'COLOR-03',
          name: 'Wide-Gamut Color Management',
          english: 'ICC Pipeline & Anti-Banding',
          summary:
            'Automatically reads embedded Display P3 and Adobe RGB profiles for accurate calibration, then applies high-precision tonal smoothing before export to prevent posterization across sweeping sky gradients.',
          benefit: 'True-to-gamut color fidelity with zero sky banding',
        },
        {
          code: 'MASK-01',
          name: 'Adaptive Local Masking',
          english: 'Edge-Guided On-Device Selection',
          summary:
            'Optimized for everyday photography subjects—landscapes, portraits, architecture, and flora—combining depth cues and edge guidance to hug fine silhouettes like towers, hair, foliage, and petals.',
          benefit: 'Clean subject-background separation with virtually no edge halos',
        },
        {
          code: 'AGENT-01',
          name: 'Sandboxed Photo Editing Agent',
          english: '6-Layer Capability Isolation',
          summary:
            'Supports multi-turn tool calling across OpenAI-compatible, Gemini, and Claude models—enforcing a closed tool allowlist, batch pre-execution guardrails, single-session photo binding, transactional drafts, and one-click snapshot rollback.',
          benefit: 'Describe any edit freely—out-of-scope actions are blocked and originals stay untouched',
        },
        {
          code: 'DETAIL-01',
          name: 'Edge-Aware Detail Engine',
          english: 'Dehaze, Texture & Smart Sharpening',
          summary:
            'Separates true object contours from smooth regions like skies, enhancing surface micro-texture, lifting atmospheric haze, and adding soft highlight glow without halos or amplified sky noise.',
          benefit: 'Crisp three-dimensional clarity while shadows and skies remain clean',
        },
      ],
    },
    pipelineSection: {
      heading: 'Four Steps to Studio-Grade Local Retouching',
      subheading:
        'Cloud or local vision models understand your photographic intent while the native desktop engine handles precision rendering—balancing intelligence, privacy, and speed.',
      collapse: 'Hide workflow details',
      expand: 'Show workflow details',
      steps: [
        {
          step: '1',
          title: 'Color Decode + Local Scene Sensing',
          detail:
            'Decodes embedded ICC profiles, measures global tonal distribution, and maps foreground/background depth, subjects, and portrait regions locally.',
        },
        {
          step: '2',
          title: 'One-Click Critique or Multi-Turn Agent Chat',
          detail:
            'Receive an explainable checklist in one click or converse with the sandboxed AI Agent across multiple turns—both share layers seamlessly while originals stay on your computer.',
        },
        {
          step: '3',
          title: 'Precision Masking + Local Quality Check',
          detail:
            'Generates edge-clean masks for skies, people, flora, or architecture and runs an automatic pre-render check to prevent overexposure or color shifts.',
        },
        {
          step: '4',
          title: 'Native Parallel Render + Lossless Wide-Gamut Export',
          detail:
            'Composites all local and global adjustments at full original resolution using multi-core performance, exporting JPEG / WebP / PNG with full EXIF and ICC metadata.',
        },
      ],
      privacyTitle: 'Zero Compromise on Privacy: Originals Never Leave Your Device',
      privacyDesc:
        'Only a lightweight compressed preview and tonal summary are sent during AI review. Full-resolution rendering and export happen 100% locally with EXIF and ICC profiles preserved.',
      badges: {
        accel: 'Local Hardware Acceleration',
        icc: 'Wide-Gamut ICC Pipeline',
        formats: 'JPEG · PNG · WebP · TIFF',
      },
    },
    compareSection: {
      heading: 'Why Okrome Fits Most Photographers Better',
      subheading: 'Combining low decision overhead for newcomers with high image-quality control for enthusiasts.',
      headers: ['Dimension', 'Traditional Pro Suites', 'Cloud One-Click AI Apps', 'Okrome'],
      rows: [
        {
          dim: 'Ease & Control',
          traditional: 'Dozens of dense panels; hard for beginners to know what to adjust first',
          cloudAi: 'Black-box one-click filters with little visibility or local fine-tuning',
          okrome: 'One-click AI critique + conversational Agent + full manual sliders when you want them',
        },
        {
          dim: 'Color Engineering',
          traditional: 'Relies entirely on manual skill to tame highlights and saturation',
          cloudAi: 'Heavy filters often cause clipped saturation and sky banding',
          okrome: 'Linear-light color pipeline + end-to-end wide-gamut ICC management for clean output',
        },
        {
          dim: 'Local Masking',
          traditional: 'Manual brush masking or expensive cloud subscription add-ons',
          cloudAi: 'Mostly global presets or requires uploading full photos to cloud servers',
          okrome: 'On-device multi-dimensional smart masking for skies, portraits, flora, and depth layers',
        },
        {
          dim: 'Safety & Privacy',
          traditional: 'Ongoing subscriptions with manual quality control',
          cloudAi: 'Per-photo credits or mandatory cloud uploads with privacy risk',
          okrome: 'Local pre-render quality guard · Native desktop speed · Originals stay on your machine',
        },
      ],
    },
    downloadSection: {
      heading: (version) => `Download Okrome ${version}`,
      subheading:
        'Pick the installer for your desktop platform, then add your own Vision LLM API key (or connect local Ollama) to start editing.',
      historyLink: 'View all releases on GitHub',
      recommendedBadge: 'Recommended',
      assets: {
        'macos-arm64': {
          arch: 'Apple Silicon',
          note: 'Native arm64 build with local hardware acceleration',
        },
        'macos-x64': {
          arch: 'Intel Mac',
          note: 'Compatible with x86_64 Mac systems',
        },
        'windows-exe': {
          arch: 'Windows 10 / 11 (64-bit)',
          note: 'NSIS installer wizard (Recommended)',
        },
        'windows-msi': {
          arch: 'Windows 10 / 11 (64-bit)',
          note: 'Standard MSI enterprise package',
        },
      },
    },
    footer: {
      tagline: '· Desktop AI Darkroom & Color Lab',
      releases: 'Releases',
      backToTop: 'Back to top',
    },
    preview: {
      openPhoto: 'Open Photo',
      smartMasking: 'Smart Masking',
      exportBtn: 'Export',
      originalBadge: 'Original',
      editedBadge: 'Edited Preview',
      comparingOriginal: 'Comparing Original',
      compareModes: [
        { id: 'split', label: 'Split' },
        { id: 'edited', label: 'After' },
        { id: 'original', label: 'Before' },
      ],
      zoomOutAria: 'Zoom out',
      zoomInAria: 'Zoom in',
      toggleZoomAria: 'Toggle zoom',
      holdOriginal: 'Hold for Original',
      inspectorTitle: 'Darkroom Inspector',
      activeCount: (enabled, total) => `Active ${enabled}/${total}`,
      providerLabel: 'OpenAI-Compatible · deepseek-flash',
      rerunAi: 'Re-run AI Review',
      tabs: {
        agent: 'AI Chat',
        ai: (enabled, total) => `AI Review ${enabled}/${total}`,
        manual: 'Manual',
      },
      histogram: {
        title: 'Histogram',
        live: 'Live',
        shadows: 'Shadows P5 · 16',
        mid: 'Mid · 172',
        highlights: 'Highlights P99 · 235',
      },
      colorScience: {
        title: 'Color Science',
        tag: 'Linear · Wide Gamut',
        strength: 'Profile Strength',
        importLut: 'Import External 3D LUT (.cube)',
        profiles: {
          none: { label: 'Standard', badge: 'sRGB' },
          hncs: { label: 'Hasselblad Natural', badge: 'Pick' },
          cc: { label: 'Fuji Classic Chrome', badge: 'CC' },
          portra: { label: 'Kodak Portra', badge: '400' },
          cine: { label: 'Cinema Teal & Orange', badge: '2383' },
          leica: { label: 'Leica Look', badge: 'Look' },
        },
      },
      agentTab: {
        sandboxTitle: 'Sandboxed · Current Photo Only',
        sandboxSub: 'Zero disk writes · Pre-execution guard · One-click undo',
        appliedBadge: 'Applied Non-Destructively',
        maskBtn: 'Mask',
        promptHint: 'Try an interactive editing prompt (updates live on canvas):',
        prompts: {
          sky: 'Deepen sky tones',
          leica: 'Switch to Leica Look',
          reset: 'Reset balanced look',
        },
        turns: {
          initial: {
            prompt: 'Brighten the pavilion subject a bit more while keeping the sky airy and crisp',
            reply:
              'Updated “Pavilion Shadow Recovery” (Shadows +26) and enabled “Sky Highlight Protection”. Local pre-check highlight clipping: 0.0%.',
            actions: ['Region · Subject (Shadows +26)', 'Region · Sky (Highlights -24)'],
          },
          sky: {
            prompt: 'Add more tonal depth to the sky so the clouds pop',
            reply:
              'Boosted “Sky Highlight Protection & Airiness” strength to 130% while keeping the foreground pavilion luminance untouched.',
            actions: ['Region · Sky (Strength 130%)'],
          },
          leica: {
            prompt: 'Switch to Leica Look for richer micro-contrast',
            reply:
              'Switched Color Science to “Leica Look (85%)” while preserving all 3 existing adjustment layers.',
            actions: ['Color Science: Leica Look 85%'],
          },
          reset: {
            prompt: 'Restore the balanced Hasselblad Natural look',
            reply:
              'Restored “Hasselblad Natural (70%)” and recommended layer strengths. Every turn remains one-click reversible.',
            actions: ['Color Science: Hasselblad Natural 70%'],
          },
        },
      },
      aiTab: {
        summaryTitle: 'AI Critique Summary',
        summaryBadge: 'Balanced Polish',
        lightingLabel: 'Lighting: ',
        lightingValue: 'Crisp backlit daylight · airy blue sky & garden reflections',
        summaryBody:
          'Preserves sky airiness without dulling, lifts shadow structure on the pavilion subject, and enhances lake reflection clarity.',
        toggleAria: (title) => `Toggle ${title}`,
        maskBtn: 'Mask',
        items: {
          global_tone: {
            title: 'Global Tone & Clarity Balance',
            regionLabel: 'Global',
            chips: ['Exposure +0.05 EV', 'Highlights -18', 'Whites +10'],
          },
          pavilion_subject: {
            title: 'Pavilion Subject Shadow Recovery',
            regionLabel: 'Region · Subject',
            chips: ['Shadows +26', 'Clarity +16', 'Color Density +18'],
          },
          sky_protect: {
            title: 'Sky Highlight Protection & Airiness',
            regionLabel: 'Region · Sky',
            chips: ['Highlights -24', 'Vibrance +14', 'Temp -12'],
          },
        },
        footer: {
          recommended: 'Recommended',
          selectAll: 'Select All',
          reset: 'Reset',
        },
      },
      manualTab: {
        title: 'Tone & Color Science Controls',
        badge: 'Live Render',
        exposure: 'Exposure',
        contrast: 'Contrast',
        density: 'Subtractive Density (Perceptual)',
        tags: ['Highlights/Shadows', 'Temp/Tint', 'Whites/Blacks', '8-Ch HSL', '3-Way Wheels', 'Clarity/Dehaze'],
      },
    },
  },
};
