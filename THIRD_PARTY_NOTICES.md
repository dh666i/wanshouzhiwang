# 第三方组件与素材说明

[GPL-3.0-only](LICENSE) 适用于本项目原创代码。第三方组件保留各自许可与声明。

| 项目 | 用途与许可 |
| --- | --- |
| [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) | 实时渲染。仓库内的模块保留了 [MIT 许可](game/lib/LICENSE) 和作者声明 |
| [Electron](https://github.com/electron/electron) | 桌面运行时，MIT。运行时包含的 Chromium 等组件另有各自的许可和声明 |
| [yauzl](https://github.com/thejoshwolfe/yauzl) | 读取本地 ZIP64 素材包，MIT。依赖的版本和许可见 [锁文件](package-lock.json) |
| [@noble/hashes](https://github.com/paulmillr/noble-hashes) | 移动端核对素材清单、字幕和图片的 SHA-256，MIT。安装包内附 `licenses/noble-hashes.txt` |
| [MakeHuman Community / MPFB2](https://github.com/makehumancommunity/mpfb2/tree/30c159e4632ce72a6c0c6ec9650987cf432608cc/src/mpfb/data) | 通用手臂网格与骨骼数据，[CC0 1.0](https://github.com/makehumancommunity/mpfb2/blob/30c159e4632ce72a6c0c6ec9650987cf432608cc/LICENSE.md) |

[hm08-arms.json](tools/atelier/hm08-arms.json) 提取了 MPFB2 数据目录中 `3dobjs/base.obj`、`rigs/standard/rig.default.json` 和 `rigs/standard/weights.default.json` 的单侧手臂、关节和权重。项目使用 Blender Python 脚本调整握姿和材质。[重建方法](tools/atelier/README.md)

宝宝剑灯色控制参考公开的 [RGB 协议说明](https://github.com/SanXiaoXing/monster-king-lightstick/blob/main/docs/protocol/PROTOCOL.md)，由项目独立实现。硬件与商标归相应权利人所有。

微信赞赏码、抖音码和微信联系码由原作者迟迟提供。扫码前请核对账号。赞赏完全自愿，程序离线显示这些图片，扫码操作由手机上的微信或抖音完成。

各平台应用图标使用作者迟迟的双鸟头像。图标包含多种本地尺寸，启动时无需联网获取头像。

启动页和主菜单的「万兽之王」金色题字沿用网页版样式。字形来自[舞台顶棚](tools/roof.py)，由[纹理脚本](tools/surfaces.py)添加渐变和高光，未附带字体文件。

首页的《洛城》封面、四段实机动图及对应的静态图均取自本项目实时渲染的舞台，未载入现场影音。仓库中的模型、灯光参数和程序化纹理由代码生成或手工编排。演出录音、拍摄画面、歌曲歌词、艺人及演出标识等权利归各自权利人所有，项目许可不授予这些内容的使用或再分发权。
