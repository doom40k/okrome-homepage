import { useState } from 'react';
import { Columns2, Palette, SlidersHorizontal, Sparkles } from 'lucide-react';

const UI_HIGHLIGHTS = [
  {
    id: 'split',
    icon: Columns2,
    label: '分屏实时对比',
    desc: '左侧画布支持拖动分屏对比、多档缩放及底部「按住看原图」与空格键速览，实时查看每一步调色变化。',
  },
  {
    id: 'histogram',
    icon: SlidersHorizontal,
    label: '实时 RGB 直方图',
    desc: '右侧暗房面板内置毫秒级 RGB + 亮度直方图及暗部/高光溢出三角警示，为大模型提供客观曝光基准。',
  },
  {
    id: 'science',
    icon: Palette,
    label: '色彩科学引擎',
    desc: '内置标准直出、哈苏自然、富士经典正片、柯达 Portra、电影青橙、莱卡德味 6 档矩阵与 .cube 3D LUT 导入。',
  },
  {
    id: 'diagnosis',
    icon: Sparkles,
    label: 'AI 审片与诊断清单',
    desc: '先评判原片成色与光影特征，再拆解为全局与局部选区清单，支持独立开关、0%–150% 强度及 SAM 2.1 选区预览。',
  },
];

export default function InteractiveStudioPreview() {
  const [activeId, setActiveId] = useState('split');
  const activeItem = UI_HIGHLIGHTS.find((item) => item.id === activeId) || UI_HIGHLIGHTS[0];

  return (
    <div className="space-y-3">
      {/* Real Lumina Desktop App Screenshot inside clean Notion frame */}
      <figure className="overflow-hidden rounded-2xl border border-[#E2E2DF] bg-white shadow-[0_24px_64px_rgba(0,0,0,0.09)]">
        <img
          src="./lumina-ui-preview.png"
          alt="Lumina 桌面端实际工作台界面：左侧为原图与优化预览分屏对比，右侧为暗房精修面板、实时直方图、色彩科学引擎与 AI 审片清单"
          width={1024}
          height={658}
          className="block h-auto w-full select-none"
        />
      </figure>

      {/* Monochrome Notion-style UI Guide Strip */}
      <div className="rounded-xl border border-[#E6E6E4] bg-[#F7F7F5] p-3 sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11.5px] font-medium text-[#777777]">界面导览</span>
          {UI_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11.5px] font-medium transition ${
                  active
                    ? 'border-[#111111] bg-[#111111] text-white'
                    : 'border-[#E2E2DF] bg-white text-[#444444] hover:border-[#111111] hover:text-[#111111]'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[12.5px] leading-relaxed text-[#555555]">{activeItem.desc}</p>
      </div>
    </div>
  );
}
