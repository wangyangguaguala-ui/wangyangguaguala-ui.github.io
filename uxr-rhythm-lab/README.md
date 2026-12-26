# UXR Rhythm Lab · 节奏实验室

> 一个“能玩的用研作品集”：一边跟奏，一边被观察。
> 100 秒的音乐跟奏任务里嵌入了双通道刺激、风格切换与反拍扰动，结束时自动生成**被试行为画像 + 研究假设卡**，可一键复制 / 导出。

<!-- ================= 可替换信息（同时在 js/config.js 的 candidate 字段中修改） =================
  姓名/昵称：[你的名字]
  目标岗位：用户研究实习生（偏定性访谈/混合研究/游戏或泛娱乐产品）
  代表性项目/观察：[填入 1-2 个你做过的调研或小实验结论]
  联系方式：[your@email.com] · GitHub：[github.com/yourname] · 作品集：[your-portfolio-link]
=============================================================================================== -->

![舞台](docs/screenshots/stage.png)

## 快速开始

| 方式 | 操作 |
| --- | --- |
| 本地直接打开 | 双击 `index.html`（file:// 下也能运行，3D 模型已 base64 内嵌） |
| 本地服务（推荐） | `python3 -m http.server 8080` → 打开 http://localhost:8080 |
| GitHub Pages | 把整个目录推到仓库，Settings → Pages 选 main 分支根目录（已带 `.nojekyll`） |

不需要安装依赖，也不需要构建。全部声音都由 Web Audio 实时合成，没有任何音频文件。

## 玩法与按键（键盘优先，鼠标补充）

| 按键 | 作用 |
| --- | --- |
| `Space` | 开始实验（100 秒，6 段协议）；进行中按下 = 标记“这一刻有感觉”（供 CIT 访谈回溯） |
| `D F J K` / 方向键 | 四条轨道跟奏，也可以直接点击轨道 |
| `Q` 安抚 · `W` 聚焦 · `E` 释放 | 回应提示卡；也可以用和弦 `D+F` / `F+J` / `J+K` 回应（80ms 内同时按下） |
| `A` | 模拟被试自动游玩（面试现场演示用） |
| `0` / `1–4` | 自由模式 / 切换风格：Lo-fi 82 · City Pop 104 · Synthwave 120 · Breakbeat 132 |
| `R` 报告 · `P` 档案抽屉 · `G` 导览 · `H` 帮助 · `M` 静音 · `L` 画质 | `[ ]` 调整判定偏移，`- =` 调整音量，`Esc` 关闭 / 中止 |
| 鼠标 | 拖拽旋转 3D 角色，滚轮缩放，双击复位 |

## 研究设计：构念 → 可观测指标

| 构念 | 在游戏中的操作化 | HUD / 报告中呈现 |
| --- | --- | --- |
| 认知负荷（Sweller） | 音符密度、双任务叠加、风格切换 | 负荷条；判定窗口随负荷自适应放宽（1 + 0.3·load） |
| 心流（Csikszentmihalyi） | 挑战与技能的平衡、连击稳定度 | Flow 环 + 区间标签（心流 / 焦虑 / 无聊 / 放松 / 唤醒） |
| 唤醒 / 效价（Russell） | 音高、鼓点密度、和弦色彩、色相 | AV 环形图拖尾 |
| 习惯与预期违背 | 无预告切风格、反拍段 [2,6] | 违背度峰值、重校准所需拍数 |
| 多资源 / Stroop | 提示的模态（视/听/双）、60% 一致 / 40% 冲突 | 冲突提示下的 RT 差 |
| 行为归因（Weiner） | 每次失误标注原因：未预告切换 / 已预告切换 / 双任务 / 反拍 / 密度 / 疲劳 | 失误归因条形图 |
| 被试内平衡 | 切换前预告的有无随机分配 | 预告与未预告条件的失误对比 |

结束后报告包含：KPI、关键发现、特质雷达、8 种行为画像之一、3 张假设卡（附验证方法）+ 1 张混淆变量卡、事件时间轴，以及访谈追问清单。

![报告](docs/screenshots/report.png)

## 3D 角色

`assets/yangguagua_rig.glb` 由 `tools/build_web_rig.py` 在 Blender 中生成（基于此前的“阳呱呱的小站”舞台模型）：用 Empty 层级做关节（髋 / 脊柱 / 头 / 肩 / 肘 / 手 / 腿 / 膝 / 脚），双腿收进衬裤和裙摆，双臂呈 A 字张开。网页端用 three.js r147 加载，实现了 Toon 材质 + 描边、两骨 IK、发尾弹簧、按风格固定的编舞（sway / step / drive / hype），以及随音高、鼓点、和弦切换的表情。

重新生成：
```bash
blender -b -P tools/build_web_rig.py
base64 -i assets/yangguagua_rig.glb | awk 'BEGIN{printf "window.RP_GLB_B64=\""}{printf "%s",$0}END{print "\";"}' > assets/yangguagua_rig.glb.js
```

## 稳定性与降级

- 画质三档 high / mid / low 自动升降级；持续低于 24fps 时 3D 进入休眠，退回 2D 立绘。
- 检测到弱网（saveData / 2g / 低内存）时不自动加载 3D，改为手动加载。
- 判定只依据音频时钟（getOutputTimestamp），与帧率无关；卡顿后会丢弃过期的视觉事件，音序器会自动重同步。
- 主循环中每个模块单独 try/catch，单个模块出错不会卡死页面；https 下用 Service Worker 做离线缓存。

## 目录结构

```
index.html            入口（顶部注释为可替换信息）
css/                  base / stage / panels
js/config.js          ★ 候选人档案、项目卡、方法论、风格、实验协议 —— 主要在这里替换内容
js/core/              util（事件总线、音频时间轴）、perf（自适应画质）
js/audio/             engine（合成器）、sequencer（音序器 + 协议）
js/game/              notes（判定）、dualtask（双通道提示）、autoplay（模拟被试）
js/research/          metrics（指标与归因）、insights（画像 / 假设卡 / Markdown）
js/render/            character3d（three.js 角色）、stage2d（舞台与轨道）、viz（频谱 / VU / AV）
js/ui/                hud、panels（抽屉）、report、input
assets/ vendor/       模型、立绘、three.js
tools/                Blender 建模脚本、无头 Chrome 冒烟测试
```

## 替换成你自己的内容

1. `js/config.js` → `candidate`：姓名、岗位、教育背景、可到岗时间、音乐经历、联系方式占位符。
2. `js/config.js` → `projects`：把两张“示例 · 请替换”的项目卡换成你真实做过的调研（背景 / 方法 / 发现 / 影响）。
3. `index.html` 和本 README 顶部的注释。
4. 可选：调整 `protocol`（段落、BPM、反拍位置）来设计你自己的实验条件。

## 测试

```bash
FORCE_TIER=high node tools/smoke-test.mjs "" /tmp/uxr-shots full   # 需要 Node 22+ 和 Chrome
```

## 声明

报告中的画像和假设卡是**基于单次试玩的启发式推断**，用于展示研究思路，不是心理测量结论。

## License

代码使用 MIT 许可；three.js 使用 MIT 许可（见 `vendor/LICENSE-three.txt`）。角色模型为本项目原创的 Blender 程序化建模。
