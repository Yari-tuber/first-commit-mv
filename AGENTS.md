# AGENTS.md

本文件是给以后参与修改本项目的 AI 助手看的规矩，必须遵守。

## 项目简介

这是用代码逐帧绘制的 MV《第一次提交》：

- `index.html`：网页入口
- `mv/mv.js`：MV 画面运行库（读取歌、歌词、卡点和镜头，负责渲染与播放）
- `scene.js`：具体场景、镜头、转场、歌词样式与后期
- `song.json` / `cues.json`：听歌拆解与卡点表
- `audio.mp3`：成片音频
- `fonts/`：页面字体与授权文件
- `scripts/check_site.py`：网页自动检查脚本
- `.github/workflows/check-site.yml`：GitHub Actions 自动检查

## 必须遵守的规矩

1. **先开分支，不许直接推送到 `main`**
   - 每次修改前先从最新 `main` 开新分支（例如 `git switch -c fix/xxx main`）。
   - 所有改动提交到分支并推送，然后开 Pull Request 给人看，等确认后由人合并。
   - 不要直接向 `main` 推送任何提交。

2. **不许上传密钥、密码和本地凭据**
   - 不要把 key、密码、token、`.env`、私钥、云服务凭据等任何敏感文件提交到仓库。
   - 遵守 `.gitignore` 的规则；如果新增了敏感文件类型，先补 `.gitignore`。
   - 提交前检查 `git status` 和 `git diff`，确认没有意外带入密钥或本地文件。

3. **改完必须跑网页检查**
   - 合并前至少本地运行一次：`python scripts/check_site.py`
   - 也要确认 GitHub Actions 的「自动检查网页」工作流通过。
   - 如果改了页面资源或加载逻辑，检查必须确认页面能正常打开并渲染出画面。

## 开发提示

- 页面资源已压缩：音频为 `audio.mp3`，字体只保留实际使用的 `NotoSansSC-900/500` 子集（`fonts/fonts.json`）。
- 新增字体或音频资源时注意体积，不要重新引入几十 MB 的未压缩资源。
- 修改完成后在 PR 描述里写清楚：改了什么、怎么验证的、是否影响线上页面。
