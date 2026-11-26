# takemetothehighest

黑色主题个人作品集，基于 moely.link 的瀑布流画廊外壳改造。静态 HTML / CSS / JavaScript，无需在线数据库或 API。

网站：https://hayayha1.github.io/takemetothehighest/

仓库：https://github.com/hayayha1/takemetothehighest

## 本地预览

运行 `npm start`，访问 http://localhost:4173 。

## 更新作品

运行 `python scripts/import-artworks.py`，默认从 `D:\projects\aigc\outputs` 递归导入，也可在命令末尾指定其他目录。需要 Python 和 Pillow。导入保留原图并生成 WebP 预览；原目录不变。提交并推送 `main` 后自动更新 GitHub Pages。

## GitHub Pages

推送到 GitHub 仓库后，在 Settings → Pages → Build and deployment 将 Source 设为 GitHub Actions。`.github/workflows/pages.yml` 负责发布。所有资源使用相对路径，兼容 `用户名.github.io/仓库名/`。

## 展示操作

- 展示大小滑块调整画廊图片宽度，自动记住偏好；图片完整保留比例。
- 点击作品打开预览；使用按钮或滚轮缩放（5%–800%），放大后拖动。
- 支持适应屏幕、原尺寸、全屏、原图下载、方向键切换和 Esc 关闭。
- 按系列筛选、搜索名称、随机浏览。

代码遵循 GPL-3.0，来源见 THIRD_PARTY_NOTICES.md。作品版权归作品所有者。
