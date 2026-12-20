\# Emoji-Pet



一个基于 \*\*HTML5 Canvas + PyQt6 WebEngine\*\* 的跨平台颜文字桌宠。



支持 Windows 桌面版（透明穿透、系统托盘、安装器）与 GitHub Pages / 安卓 WebView 单文件网页版。



\## ✨ 功能



\### 桌宠

\- 多宠物同屏（1\~3 只，猫 / 狗 / 狐自动分配）

\- 悬吊物理、甩飞惯性、落地弹性、碰撞弹开

\- 拖拽、右键摸头、双击/三连击、喂食、戳热区

\- 被拖拽超过 10 秒有概率挣脱

\- 眨眼、打哈欠、抖动、随机动作

\- 睡眠 zZ 蓝色浮动动画

\- 宠物间对话气泡与碰撞弹幕

\- 自定义颜文字、大小、描边、颜色、粒子颜色、背景星空



\### 气泡与说话

\- 启动问候、定时报时、定时天气

\- 时间 / 天气 / 节日联动台词

\- 气泡淡入、停留、淡出、位置、颜色、字号、宽度、尾巴、弹性动画

\- 变量模板：`{time}` `{date}` `{weather}` `{temp}` `{city}` `{hunger}` `{affection}` `{name}` `{species}` `{api\_xxx}`

\- 安静时段



\### 行为积木

\- 条件 / 动作 / 循环

\- 条件：启动、定时、空闲、拖拽、拖久、喂食、点击、摸头、碰撞、落地、撞墙、鼠标靠近、饥饿、时间、深夜、天气、节日等

\- 动作：显示表情、说话、跳动、震动、粒子、等待、临时颜色/表情/物种等

\- 规则导入 / 导出、重置默认



\### 自定义 API

\- GET + HTTPS + 点号 JSON 路径，最多 5 个

\- 结果存入变量 `{api\_xxx}`，供气泡/规则引用



\### 配置与备份

\- 本地持久化（localStorage）

\- 导出配置（支持 File System Access API，让用户选择保存位置）

\- 导入配置

\- 重置为默认



\### Windows 桌面版

\- 透明无边框置顶窗口

\- 动态鼠标穿透（靠近宠物才实体化）

\- 系统托盘完整菜单（打开设置 / 喂食 / 备份配置 / 积木规则 / 控制台 / 隐藏显示 / 语言 / 退出）

\- 独立原生控制台窗口

\- 开机自启、单例锁

\- PyInstaller 打包 + Python 安装器（安装 / 修复 / 高级修复 / 卸载）



\## 🗂 目录



```text

Emoji-Pet/

├─ app/

│  ├─ main.py

│  ├─ bridge.py

│  ├─ backup.py

│  ├─ autostart.py

│  ├─ single\_instance.py

│  └─ requirements.txt

├─ docs/

│  ├─ index.html

│  ├─ css/main.css

│  ├─ js/

│  │  ├─ i18n.js

│  │  ├─ emojis.js

│  │  ├─ utils.js

│  │  ├─ state.js

│  │  ├─ bridge.js

│  │  ├─ weather.js

│  │  ├─ api.js

│  │  ├─ bubbles.js

│  │  ├─ pets.js

│  │  ├─ rules.js

│  │  ├─ ui-settings.js

│  │  ├─ ui-rules.js

│  │  ├─ ui-backup.js

│  │  └─ main.js

│  └─ assets/icon.png

├─ installer/

│  ├─ setup\_app.py

│  ├─ setup\_pages.py

│  ├─ setup\_logic.py

│  ├─ reg\_utils.py

│  ├─ lang/zh.json

│  ├─ lang/en.json

│  └─ build\_setup.bat

├─ tools/

│  └─ build\_pyinstaller.bat

├─ web/

│  └─ index.html        # Page / 安卓互通单文件版

├─ README.md

├─ README\_EN.md

├─ CHANGELOG.md

└─ LICENSE

```



\## 🚀 运行



\### Windows 桌面版



```bash

pip install -r app/requirements.txt

python app/main.py

```



\### GitHub Pages / 网页版



把 `web/index.html`（或单文件版）放到 GitHub Pages 仓库根目录即可。



\### 安卓 APK



1\. 把单文件 `index.html` 放进 `mysite/`

2\. 用 `website-to-apk`：



```bash

git clone https://github.com/Jipok/website-to-apk

cd website-to-apk

\# 把 index.html 放入 mysite/

./make.sh keygen

./make.sh build

```



配置示例：



```ini

id = EmojiPetApp

name = Emoji Pet

site = ./mysite

icon = ./mysite/icon.png

edgeToEdge = true

forceLandscapeMode = false

JSEnabled = true

```



\## 📦 打包 Windows EXE



```bat

tools\\build\_pyinstaller.bat

```



输出：`dist\\EmojiPet\\EmojiPet.exe`



\## 🧰 打包安装器



```bat

installer\\build\_setup.bat

```



输出：`dist\\Emoji-Pet-Setup.exe`



安装器支持：



\- 选择安装语言（中文 / English）

\- 阅读 AGPL-v3 协议

\- 自定义安装目录（末尾保留 `Emoji-Pet`）

\- 桌面快捷方式 / 开机自启

\- 安装进度与日志

\- 中途撤销安装

\- 修复 / 高级修复（注册表）

\- 卸载（可选保留配置到桌面）



\## 🕹 操作



\### 电脑

\- 左键拖拽宠物

\- 右键摸头

\- 三连击爱心

\- 托盘点菜单打开设置 / 控制台 / 规则等



\### 手机 / 网页

\- 单指拖拽

\- 右下角 ⚙️ 打开设置

\- 右下角 🍖 喂食



\## 🔐 网络说明



天气与定位使用公开 HTTPS 接口：

\- 定位：`ipapi.co` / `ipwho.is` / `freeipapi.com`

\- 天气：`open-meteo.com` / `wttr.in`



全部失败时自动跳过天气台词，不影响其他功能。



\## 📜 License



AGPL-v3. See `LICENSE`.



