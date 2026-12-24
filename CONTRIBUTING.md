# 参与万兽之王

欢迎新朋友。代码、实物尺寸、观察到的舞台动作、键盘操作、文档和兼容性反馈都很有用。中文和英文均可。

## 从哪里开始

- [适合初次参与](https://github.com/dh666i/wanshouzhiwang/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) 的任务范围较小，可以直接认领。动手前在 Issue 里简单说下你想做哪部分。
- [反馈舞美](https://github.com/dh666i/wanshouzhiwang/issues/new?template=stage.yml) 时，写清场次、曲目、**曲内时间**和观察机位。比如“第 18 段 02:35.76，对角二层，左侧竖屏先于主屏切画面约半秒”。注明哪些是实地观察，哪些是创意建议。跨场次可能存在差异。
- [报告故障](https://github.com/dh666i/wanshouzhiwang/issues/new?template=bug.yml) 时，尽量列出最短复现步骤。删去日志中的用户名、设备标识、路径和私人信息。
- 涉及多个曲目、存档格式或依赖的大改动，建议先在 [讨论区](https://github.com/dh666i/wanshouzhiwang/discussions) 说明方案。小修复可以直接发 PR。

## 提交第一个 PR

1. 在 GitHub 上 Fork 项目，克隆自己的 Fork。按 [启动说明](README.md) 安装依赖。
2. 从最新的 `main` 创建分支，例如 `git switch -c fix/tower-timing`。一次解决一个明确问题。
3. 修改代码，补充对应测试。先运行相关的测试文件，再跑完整检查。
4. 用 `git add` 指定改过的文件。执行 `git diff --cached --check` 和 `npm run test:repo`，确认提交清单。
5. 提交并推送分支，选择 [向主仓库发起 Pull Request](https://github.com/dh666i/wanshouzhiwang/compare)。写明影响的曲目和机位、测试方法和没有验证的环境。关联 Issue 可写 `Closes #编号`。

## 开发与检查

| 命令 | 覆盖范围 |
| --- | --- |
| `npm test` | 全部逻辑测试，包含演出时码、导播、场馆、屏幕、灯光、机械与导入 |
| `npm run test:walk` | 漫步路径、台阶、虚拟手和宝宝剑 |
| `npm run test:lights` | 舞美控制与应援灯分区 |
| `node tools/test-media-pack.mjs` | 素材映射、无包、移动、错误输入与取消 |
| `npm run test:repo` | 检查 Git 暂存区中的文件类型、静态引用和测试登记 |

首页封面取自开源版「洛阳 · 洛城」曲内 03:57.20，使用「震撼增强」模式和正面看台机位。更新封面时请关闭界面和外部素材，导出一张 5:2 的静态 WebP，宽度至少 1600 像素，文件不超过 1 MiB。

「实机高光」取自同一套程序渲染器，开启了「降低频闪」。[四段画面](README.md#实机高光) 均为 608 × 304 的循环 WebP，约 18 帧每秒。更新时请保留曲内时间与文字描述，并同步替换 `docs/highlights/` 里同名的 `-still.webp` 静态图。请检查循环接缝和明暗变化，勿载入现场影音。

自动检查无需 GPU、演出媒体或蓝牙设备。渲染、硬件和机位改动请尽量进行本机体验，写清分辨率、显卡和测试时间点。未测项如实填写即可，提交 PR 无需上传演出素材或预览视频。

## 编排与模型

- [show.js](game/show.js) 定义全场时间轴。用 `q.t` 表示演出秒数，`q.s` 表示曲内秒数。直接跳转、倒拖和暂停后应能重建相同的机械与灯光状态。
- [screen-tracks.js](game/screen-tracks.js) 负责屏幕匹配。主屏、下翻屏和四塔应保留独立的切换与回退行为。没有视频时也要检查程序绘制的舞美。
- 确认近景、远景和场外机位的结果。新增灯光同时检查「降低频闪」。尽量复用几何体和材质，避免在每帧创建大量对象。
- 人物修改见 [Blender 工具说明](tools/atelier/README.md)。请同时提交生成脚本和相关模型数据，避免手动编辑编码后的缓冲区。
- 新测试保存为 `tools/test-主题.mjs`，在 [tests.mjs](tools/tests.mjs) 中导入。新增文件名建议用小写英文字母和连字符。

## 可选的离线工具

大多数贡献不需要重新生成数据。以下工具会覆盖对应的衍生文件，请在独立分支使用。

- `tools/fit-towers.py` 只需要 Python 和 NumPy，根据已标记的角点估算四塔几何参数。
- `tools/paint.py`、`tools/window.py`、`tools/roof.py` 和 `tools/surfaces.py` 生成纹理。按此顺序执行，使用 Pillow、NumPy 和 OpenCV。屋面和章节字形脚本默认使用 Windows 字体，可通过 `STAGE_FONT` 指定章节字体。
- `tools/score-*.py` 使用本地 FFmpeg 和 NumPy 提取灯光控制数据。需要分析素材时，先把环境变量 `WSZW_MEDIA` 指向包含 `audio` 和 `screens` 的已解压素材目录。单项脚本会更新各自的数据表。`score-colour.py` 是独立的取色工具，另需传入含 `p1.mp4` 至 `p36.mp4` 的本地参考目录，这些原始参考文件不在素材包内。

## 内容与许可

提交即表示你有权提供自己的贡献，并同意以项目的 [GPL-3.0-only](LICENSE) 许可发布原创代码。第三方组件须保留来源和许可。不要提交现场影音、歌词正文、未经授权的图像、私有配置、个人数据、下载凭据或构建产物。使用你有权使用的本地素材进行验证。

仓库只收录作者迟迟提供的赞赏码、抖音码和微信联系码。提交 PR 时请勿添加其他二维码或替换作者收款信息。仓库检查会校验这三张原图的内容。

Please fork the project, branch from `main`, describe the exact scene or reproduction steps, and run `npm test` and `npm run test:repo`. Keep concert media and personal information out of commits, issues and pull requests.
