# Okrome Official Homepage

> **Okrome** 桌面端 AI 摄影快速精修工具的官方单页宣传网站，视觉风格参考 Notion 的极简黑白文档美学，并内置可交互的 AI 诊断清单与前后对比演示。

- 安装包公开分发仓库：[doom40k/okrome-releases](https://github.com/doom40k/okrome-releases/releases)
- 技术栈：`pnpm` · `Vite` · `React` · `JavaScript` · `Tailwind CSS`（零 TypeScript）

## 本地开发

```bash
pnpm install
pnpm dev
```

## 构建与 GitHub Pages 部署

```bash
pnpm build
```

仓库已内置 [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)，推送到 `main` 分支后会自动构建并部署至 GitHub Pages。
