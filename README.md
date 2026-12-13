# 🐾 Emoji Pet (颜文字桌宠)

[体验宠物](https://rivers-sheng.github.io/Emoji-pet/)

[点击下载颜文字桌宠(.exe)](https://github.com/rivers-sheng/Emoji-pet/releases/download/EmojiPet-windows/emojipet.exe)

[点击下载颜文字桌宠(.apk)](https://github.com/rivers-sheng/Emoji-pet/releases/download/EmojiPet-android/emojipet.apk)

一个基于 Python + PyQt6 WebEngine + HTML5 Canvas 打造的现代化、高互动性、全透明颜文字桌面宠物。

告别传统桌宠的卡顿与生硬！我们使用了强大的 Chromium 内核进行渲染，结合底层的 Windows API 实现**完美的动态鼠标穿透**。它不仅能在你的桌面上自由散步、被拖拽甩飞、跟随鼠标，还能感知系统主题、与你互动产生好感度。

## ✨ 核心特性

- 🚀 **极致丝滑的物理引擎**：拥有重力、弹力、空气阻力，你可以抓起它，甚至像“愤怒的小鸟”一样把它甩出去！
- 🖱️ **完美的动态鼠标穿透**：平时它就像空气一样，你可以正常点击桌面图标、写代码；只有当鼠标靠近它时，窗口才会瞬间“实体化”供你互动，离开即恢复穿透。
- 🎨 **高度定制化外观**：
  - 内置 3 种物种（猫、狗、狐）与专属颜文字。
  - 30 种精美预设颜色 + 自定义 HEX 色号输入。
  - 实时调节文字大小。
- 🧠 **丰富的情绪与状态机**：
  - 会发呆、散步、睡觉打呼噜、被鼠标甩过会吓一跳。
  - 长时间不理它，它会难过（掉好感度）；三连击会冒爱心。
  - 跟随鼠标的“黏人”模式。
  - 深夜启动会自动进入困倦状态。
- 🎆 **粒子特效系统**：走动和拖拽时会散落星星，开心时会冒出爱心（可在设置中关闭省电）。
- 🌓 **系统主题感知**：自动识别 Windows 深色/浅色模式，动态调整默认文字与描边颜色，确保在任何壁纸下都清晰可见。
- 📌 **系统托盘常驻**：不占用桌面空间，右键系统托盘图标即可一键呼出设置或退出。

## 🛠️ 技术栈

- **底层渲染**：HTML5 Canvas + 原生 JavaScript (高性能动画循环 `requestAnimationFrame`)
- **外壳容器**：Python 3 + PyQt6 + QtWebEngine (内嵌 Chromium 浏览器内核)
- **系统交互**：Windows User32 API (`SetWindowLongW` 实现窗口穿透，`QSystemTrayIcon` 实现托盘)

## 🚀 快速开始

### 1. 环境准备
请确保你的系统已安装 **Python 3.8+**。
安装所需依赖：
```bash
pip install PyQt6 PyQt6-WebEngine
```

### 2. 运行项目
确保 `main.py` 和 `main.html` 在同一个文件夹下，直接运行：
```bash
python main.py
```

## 📦 如何打包为独立 EXE

使用 `PyInstaller` 可以将它打包成一个无依赖的单文件 exe，方便分享给朋友（即使对方没有 Python 环境）。

1. 安装 PyInstaller：
```bash
pip install pyinstaller
```

2. 执行打包命令（注意 Windows 下 `--add-data` 使用分号 `;`）：
```bash
pyinstaller -F -w --add-data "main.html;." main.py
```

3. 打包完成后，在生成的 `dist` 文件夹中找到 `main.exe`，双击即可运行！
> **注意**：由于内嵌了 Chromium 引擎，打包后的 exe 体积大约在 100MB 左右，首次启动可能会有 1-2 秒的加载延迟，属于正常现象。

## 🕹️ 玩法与操作指南

- **拖拽**：鼠标左键按住它，可以随意拖拽。甩出去会有惯性。
- **摸头**：鼠标右键点击它，它会非常开心并跳起来。
- **三连击**：快速左键点击它 3 次，会触发爱心爆炸特效。
- **惊吓**：当它在地上发呆时，用鼠标快速从它面前甩过，它会吓一跳！
- **设置**：右键点击右下角系统托盘的 `(=^ω^=)` 图标，或者双击托盘图标，呼出高级设置面板。

## ⚠️ 常见问题与优化

**Q：双击 exe 后过了好几秒才出现？**
A：因为要加载 Chromium 浏览器内核，这属于正常现象。可以通过给系统加装内存条或固态硬盘缓解。

**Q：有的电脑上运行白屏或直接闪退？**
A：这是部分显卡驱动与 WebEngine 的硬件加速冲突。如果你遇到这种情况，可以在 `main.py` 最顶端加上强制软件渲染的代码：
```python
import os
os.environ["QTWEBENGINE_CHROMIUM_FLAGS"] = "--disable-gpu"
```

## 📜 开源协议 (License)

本项目采用 **Unlicense** 协议开源。

你可以自由地复制、修改、发布、使用、编译、销售或分发本软件，无论是个人使用还是商业用途，均无需注明出处。代码完全属于公有领域。
详细条款请参阅 [Unlicense 官方网站](https://unlicense.org/)。

***
*Enjoy your desktop companion! 如果觉得好玩，不妨在 GitHub 上点个 Star ⭐！*
