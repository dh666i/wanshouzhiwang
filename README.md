![《洛城》曲内 03:57.20 的程序实机截图，金色飞花掠过红色主屏与两侧灯海](docs/luocheng.webp)

# 万兽之王 · 实时舞台模拟器

[![自动检查](https://github.com/dh666i/wanshouzhiwang/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/dh666i/wanshouzhiwang/actions/workflows/ci.yml)
[![GPL-3.0-only](https://img.shields.io/badge/license-GPL--3.0--only-bc8150)](LICENSE)
[![适合初次参与](https://img.shields.io/github/issues/dh666i/wanshouzhiwang/good%20first%20issue?label=good%20first%20issue)](https://github.com/dh666i/wanshouzhiwang/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22)

从看台选一个座位，沿内场跑一圈，或者站在主唱的位置看灯海。这个由歌迷制作的非官方项目用 **Three.js** 实时渲染《万兽之王》舞台，电脑版使用 Electron，手机和平板使用系统 WebView。赣州站 36 段编排共 3 小时 15 分 20 秒，《洛城》有独立的洛阳站时间轴。

> **[下载程序 · v1.3.0](https://github.com/dh666i/wanshouzhiwang/releases/latest)**　Windows · macOS · Android · iOS（需自行签名）
>
> **[资源包下载 · 夸克网盘](https://pan.quark.cn/s/9e81cabfe7f6?pwd=gXYS)**　提取码 `gXYS`　·　[导入说明](docs/media.md)
>
> 想先看舞美，打开程序点 **进入现场** 即可。使用完整演出素材时，请将 ZIP 原文件下载到本机，在程序首页点 **导入资源包**，选择该文件。

**[☕ 请作者喝杯咖啡](#请作者喝杯咖啡) · [提舞美建议](https://github.com/dh666i/wanshouzhiwang/issues/new?template=stage.yml) · [报告问题](https://github.com/dh666i/wanshouzhiwang/issues/new?template=bug.yml) · [找任务](https://github.com/dh666i/wanshouzhiwang/issues) · [贡献指南](CONTRIBUTING.md) · [讨论区](https://github.com/dh666i/wanshouzhiwang/discussions)**

## 实机高光

点击图片可放大。在程序里按 **G** 打开节目单，跳到图下标注的曲内时间。开场灯光秀在《狐狸》尾奏。

**光敏提示**　动图含闪光。系统开启「减少动态效果」时，支持该设置的浏览器会显示静态图。

<table>
  <tr>
    <td align="center" width="50%">
      <a href="docs/highlights/yiwai.webp">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="docs/highlights/yiwai-still.webp">
          <img src="docs/highlights/yiwai.webp" width="100%" alt="意外 · 彩带从四周升起，双层主屏依次亮起">
        </picture>
      </a>
      <br>
      <strong>意外</strong><br>
      03:14 彩带冲顶
    </td>
    <td align="center" width="50%">
      <a href="docs/highlights/diamond.webp">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="docs/highlights/diamond-still.webp">
          <img src="docs/highlights/diamond.webp" width="100%" alt="粉钻 · 粉色光点从两侧涌向顶棚，灯海铺满内场">
        </picture>
      </a>
      <br>
      <strong>粉钻</strong><br>
      02:36 满地粉钻
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <a href="docs/highlights/overture.webp">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="docs/highlights/overture-still.webp">
          <img src="docs/highlights/overture.webp" width="100%" alt="开场灯光秀 · 四座塔的光束在顶棚上方交汇成金色皇冠">
        </picture>
      </a>
      <br>
      <strong>开场灯光秀</strong><br>
      05:22 四塔合冠
    </td>
    <td align="center" width="50%">
      <a href="docs/highlights/snow.webp">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="docs/highlights/snow-still.webp">
          <img src="docs/highlights/snow.webp" width="100%" alt="认真的雪 · 蓝白光束穿过雪幕，冰面波纹向观众席扩散">
        </picture>
      </a>
      <br>
      <strong>认真的雪</strong><br>
      04:45 全场飘雪
    </td>
  </tr>
</table>

## 请作者喝杯咖啡

我是迟迟。要是台上的某一束光让你想起了现场，欢迎请我喝杯咖啡，或来抖音告诉我你最喜欢哪一段。谢谢你来看这场演出！

<table>
  <tr>
    <td align="center" width="50%">
      <strong>微信赞赏</strong><br><br>
      <a href="game/media/appreciation.png"><img src="game/media/appreciation.png" width="210" alt="迟迟的微信赞赏码，点击查看原图"></a><br><br>
      请作者喝杯咖啡
    </td>
    <td align="center" width="50%">
      <strong>抖音扫码关注</strong><br><br>
      <a href="game/media/douyin.png"><img src="game/media/douyin.png" width="210" alt="迟迟的抖音码，点击查看原图"></a><br><br>
      @CHICHIAPI
    </td>
  </tr>
</table>

赞赏完全自愿，所有功能免费使用。点击图片可查看原图。在电脑版右上角点 **提建议**，也可以直接扫码加我微信。

## 先看哪一段

| 在首页选择 | 看点 |
| --- | --- |
| 演出节目单 → 粉钻 | 到看台对角观察两圈光束交汇，再切到内场看彩带进入灯光 |
| 演出节目单 → 背过手 | 观察悬台、链阵和翻屏，拖动进度回看破笼前后的机械变化 |
| 洛阳 · 洛城 | 从红檐到月门，跟随伞舞、飞天和飞花切换镜头 |
| 电影导播 | 跟随演出自动取景，也可以接管镜头或从场外航拍 |
| 场馆漫步 | 沿四角台阶登上看台，举起虚拟宝宝剑，跟随所在区域一起亮灯 |

观看前可以在程序设置中开启「降低频闪」。现场视频仍可能含有闪光，对闪光敏感请避免观看或开启实体灯联动。

## 在电脑、手机和平板上观看

### Windows x64 免安装版

拿到 Windows 版 ZIP 后，先右键选择 **全部解压**，在解压后的文件夹里双击 **万兽之王实时舞台建模 v1.3.0.exe**。请保留同目录的文件和子文件夹。程序已包含运行环境，无需安装 Node.js 或联网启动。

直接点 **进入现场** 即可体验静音舞美。完整演出资源包是单独的 ZIP，使用首页的 **导入资源包** 选择它。详见[导入说明](docs/media.md)。

### Mac 通用版

适用于 macOS 13 及以上版本的 Apple 芯片和 Intel Mac。用访达解压 Mac 通用版 ZIP，将 **万兽之王.app** 拖到「应用程序」后打开。包内已包含运行环境。应用使用本地临时签名，未经 Apple Developer ID 签名或公证，首次打开可能受系统安全策略限制。

### Android、iPhone 和 iPad

| 平台 | 安装条件 |
| --- | --- |
| Android 9 及以上 | 安装已签名的 APK，需要支持 WebGL 2 的设备和较新的 Android System WebView |
| iOS / iPadOS 16.4 及以上 | 下载文件名以 `ios-unsigned.ipa` 结尾的 arm64 真机包。安装前需要用有效的 Apple 签名证书和匹配的描述文件签名 |

横屏打开后点 **进入现场**。单指拖动看向不同方向，双指捏合调整距离，漫步模式下可用左侧摇杆移动。工具栏放不下时可以左右滑动。手机和平板仅提供虚拟宝宝剑。

手机端使用素材时，把配套的完整 ZIP 原文件存到本机，在首页点 **导入资源包 → 选择 ZIP**。应用按需读取，保留原文件即可。重新启动应用后需重新选择。系统文件选择器可能创建临时副本，请预留足够的空间。手机端检查素材清单、文件目录、字幕和贴图，未逐一校验影音内容，请使用可信来源的原文件。

### 从源码启动电脑版

建议使用 Windows、支持 WebGL 2 的显卡、Git 和 [Node.js 24 LTS](https://nodejs.org/)。项目要求 Node.js 22.12 或更新版本。运行已有模型无需安装 Blender。

```sh
git clone https://github.com/dh666i/wanshouzhiwang.git
cd wanshouzhiwang
npm ci
npm start
```

第一次安装和启动需要联网获取依赖与 Electron。之后在项目目录运行 `npm start` 可以离线体验。程序从本地读取舞台和素材。主程序尚未在所有操作系统和显卡上验证。

<details>
<summary>首次启动下载 Electron 超时怎么办？</summary>

先确认能正常访问 GitHub。若需要在 PowerShell 临时指定下载镜像，可在同一个窗口运行以下命令。

```powershell
$env:ELECTRON_MIRROR = 'https://npmmirror.com/mirrors/electron/'
npm start
```

该设置只影响当前终端。显卡负担过高时可以在「设置 → 渲染画质」里降低渲染分辨率。

</details>

### 构建 Windows 免安装包

在 Windows x64 上克隆仓库并运行 `npm ci`。将本次修改加入 Git 暂存区，运行 `npm test` 和 `npm run build:win`。构建脚本校验 Git 索引、版本和运行依赖，从索引读取程序文件，在 `release/v版本号/` 下生成 ZIP 和对应的 SHA-256 校验文件。构建不会收录本地演出资源包或观看进度。

### 构建 Mac 和手机安装包

在已安装依赖的仓库中，先将要构建的文件加入 Git 暂存区，运行 `npm run test:repo` 和 `npm test`。以下命令在 `release/v版本号/` 下输出各平台的文件和 SHA-256 校验值。

| 命令 | 构建环境 |
| --- | --- |
| `npm run build:mac` | macOS、Xcode 命令行工具和可下载两种架构 Electron 的网络。设置 `STAGE_SMOKE=1` 可在解压后启动并检查进场 |
| `npm run build:ios` | 已选中完整 Xcode 的 Mac，使用 iPhoneOS SDK 编译，不包含分发证书或描述文件 |
| `npm run build:android` | JDK 17、Android SDK Platform 36、Build Tools 36.1.0，设置 `ANDROID_HOME` 指向 SDK |

Android 构建还需要 `STAGE_KEYSTORE` 指向仓库外的签名密钥库，别名为 `stage`。通过环境变量 `STAGE_STORE_PASS` 提供库和密钥共用的密码。保管好密钥和密码，后续版本需要沿用同一签名才能覆盖安装。请勿把签名文件或密码提交到仓库。

## 电脑版素材包和静音模式

**克隆后可以直接体验静音舞美。** 源码和安装包不含演出录音、现场视频或歌词正文。主屏和四座竖屏按曲目实时绘制，台沿显示曲名。使用自己有权使用的兼容素材，可以恢复对应的现场内容。

1. 在首页点 **进入现场** 旁的 **导入资源包**。已有观看进度时，它在 **继续观看** 旁边。演出中按 **B** 打开设置也能导入。
2. 选择完整演出 ZIP 原文件，再选存放位置。压缩包约 15.38 GB，解压另需 16 GB。建议用 NTFS 或 exFAT，选择项目目录之外的位置。
3. 等待校验完成。舞台自动重新载入，首页显示 **完整素材已载入**，之后无需反复导入。
4. 保留解压得到的 `万兽之王素材-xxxxxxxx` 文件夹。需要换盘时先关闭程序，移动整个目录，然后点 **关联已有文件夹**，选中包含 `manifest.json` 的那一级。

素材包对应 36 段赣州演出录音、百场回顾加映、《洛城》和 171 个屏幕视频。程序按节目、时间和屏幕位置选取素材，现场拍摄可能有遮挡、跨场次镜头或清晰度差异。无对应素材的段落沿用舞美编排。可随时单独切换主屏和竖屏。

也可以在设置中临时加入单个本地文件。见 [素材格式、命名和排查方法](docs/media.md)。

## 常用操作

| 按键 | 操作 |
| --- | --- |
| 空格 · G · H | 播放或暂停 · 节目单 · 操作说明 |
| Z · Shift + C | 选择座位 · 电影导播 |
| F5 · F10 | 场馆漫步 · 主唱视角 |
| WASD · Shift · Ctrl | 行走 · 跑步 · 低身慢走 |
| F1 · F2 | 漫步地图 · 鼠标跟随转头 |
| Shift + L | 在观众席或漫步时挥灯 |
| Shift + M · Shift + P | 主屏视频开关 · 四座竖屏视频开关 |
| B · T | 声音与舞台设置 · 舞台控制台 |
| F9 | 在支持的环境中打开实验性蓝牙宝宝剑联动 |

虚拟宝宝剑无需硬件。实体联动只应连接自己的设备，先试灯再确认。不同批次设备的兼容性和模型的实物尺寸仍需验证。

## 一起维护这个舞台

欢迎中文和英文 Issue 与 PR。没有开发环境也可以贡献。比如在 [舞美反馈](https://github.com/dh666i/wanshouzhiwang/issues/new?template=stage.yml) 写下场次、曲目、时间和观察方向，说明哪一组灯提前亮了，或哪块屏应从何时开始移动。

| 想改的内容 | 建议从这里开始 |
| --- | --- |
| 时间轴、曲目和灯光 | [show.js](game/show.js) · [desk.js](game/desk.js) · [light-score.js](game/light-score.js) |
| 场馆、机械和屏幕切分 | [venue.js](game/venue.js) · [machinery.js](game/machinery.js) · [screen-tracks.js](game/screen-tracks.js) |
| 漫步、镜头与手持道具 | [promenade.js](game/promenade.js) · [camera-motion.js](game/camera-motion.js) · [walk-light.js](game/walk-light.js) |
| 人物与右手建模 | [Blender 重建说明](tools/atelier/README.md) · [宝宝剑几何](game/baobao-sword.js) |
| 本地素材导入 | [主进程](game/media-pack.cjs) · [界面](game/pack-panel.js) · [同步时钟](game/sync.js) |

修改后运行 `npm test`。把准备提交的文件加入 Git 暂存区后运行 `npm run test:repo`。两项检查都能在没有演出媒体和显卡的环境中完成。更多细节见 [贡献指南](CONTRIBUTING.md)。

## 许可与声明

本项目由迟迟和社区贡献者维护，与艺人、演出主办方及场馆无官方隶属关系。舞台结构和动作包含基于观众视角的估算与艺术创作。

原创代码按 [GNU GPL v3.0 only](LICENSE) 发布。允许商用，分发修改版须遵守 GPLv3，包括保留许可和按规定向接收者提供完整对应源码。演出影音、歌词、名称标识及其他权利由各自权利人持有。请在使用或分享素材前确认授权。详见 [第三方说明](THIRD_PARTY_NOTICES.md) 和 [安全反馈](SECURITY.md)。

### English

A community-built, unofficial real-time concert stage simulator. Install Node.js 24, run `npm ci` and `npm start`. The default experience is silent with procedural visuals. Concert media is excluded. Press **G** for the programme, **F5** to walk, or **Shift + C** for automatic camera direction. Contributions in English and Chinese are welcome.
