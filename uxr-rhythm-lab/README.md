# 星光合奏夜 · UXR Rhythm Lab

在「点歌听现场」里听阳呱呱和伙伴演奏，或加入约 100 秒的六幕跟奏。点击「试听」可以单独听跟奏开场，点击「跟奏演示」可观看自动演示。

- **玩家视角** 默认从 F、J 两键进入，随后依次用到四轨，每次只需按一键。可以直接点击琴键，错过音符也能听完整首曲子。演出后先展示星光回忆。
- **研究者视角** 在开场前按 V 切换，再开始演出可体验双任务、应援和过渡提示。演出中按 V 只改变显示。展开回顾里的研究者视角可以复制或导出行为数据。模拟操作会单独标明。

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

不需要安装依赖，也不需要构建。内置曲目由 Web Audio 实时合成。

## 点歌听现场

从首页点「点歌听现场」即开始播放。选曲后可暂停、拖动进度、切歌或开启连续播放。「只看舞台」会收起歌单，拖动舞台可以旋转视角，双击复位。按 Esc 返回首页。点歌期间不进入跟奏流程，不计分，也不生成研究报告。

内置 40 首曲目。按曲名、作曲家或乐器筛选后，上下首和连播会使用筛选结果。演奏动作与琴键使用同一时间轴，双手位置近似模拟。曲目没有使用商业录音。

前五首为下列器乐选段。另有 [35 首作品及其乐谱版本](docs/recital-sources.md)，数字谱来自 Mutopia Project。

| 曲目 | 台上演奏 | 乐谱版本 |
| --- | --- | --- |
| 帕赫贝尔《D 大调卡农》 | 钢琴与吉他 | [柏林国家图书馆 Mus.ms. 16481/8，约 1838 至 1842 年](https://imslp.org/wiki/Canon_and_Gigue_in_D_major%2C_P.37_%28Pachelbel%2C_Johann%29) |
| 萨蒂《第一号裸体舞曲》 | 钢琴 | [法国国家图书馆 MS-8537，1888 年](https://imslp.org/wiki/3%20Gymnop%C3%A9dies%20%28Satie%2C%20Erik%29) |
| 贝多芬《致爱丽丝》 | 钢琴 | [Ludwig Nohl，Neue Briefe Beethovens，1867 年，第 28 至 33 页](https://imslp.org/wiki/Fur_elise) |
| 贝多芬《欢乐颂》 | 吉他 | [第九交响曲第四乐章，Schott，1826 年初版](https://www.sothebys.com/en/buy/auction/2023/books-manuscripts-and-music-from-medieval-to-modern/l-v-beethoven-first-edition-of-the-ninth-symphony) |
| 巴赫《C 大调前奏曲》 | 钢琴与吉他 | [BWV 846，Breitkopf & Härtel，1866 年](https://imslp.org/wiki/Prelude_and_Fugue_in_C_major%2C_BWV_846_%28Bach%2C_Johann_Sebastian%29) |

「加入本地音乐」可一次选择多个浏览器支持的音频，逐首选择钢琴、吉他、双人或持麦演唱。新文件会追加到本地曲单，刷新后清除。音频仅在本机播放。伴演随音量起伏和时间变化，不识别具体音符或歌词，也不合成人声。

运行 `node tools/smoke-test.mjs http://127.0.0.1:8080/ /tmp/recital-shots recital` 可在本地服务启动后检查各曲声音输出、拖动进度、连续播放和返回跟奏。

## 玩法与按键（键盘优先，鼠标补充）

| 按键 | 作用 |
| --- | --- |
| `Space` | 开始演出（100 秒，6 幕）；演出中按下 = 留一个 💗 心动时刻（研究里用作 CIT 访谈回溯的锚点） |
| `D F J K` / 方向键 | 四条轨道跟奏，也可以直接点击轨道 |
| `Q` 温柔 · `W` 专注 · `E` 燃起 | 回应观众应援；也可以用和弦 `D+F` / `F+J` / `J+K` 回应（80ms 内同时按下） |
| `A` | 自动演示（模拟玩家，面试现场演示用） |
| `0` / `1–5` | 自由点歌 / 换歌：Lo-fi 82 · City Pop 104 · Synthwave 120 · Breakbeat 132 · 晨光序曲 76 |
| `V` 视角 · `R` 演出回顾 · `P` 关于我 · `G` 导览 · `H` 帮助 · `M` 静音 · `L` 画质 | `[ ]` 调整判定偏移，`- =` 调整音量，`Esc` 关闭 / 中止 |
| 鼠标 | 拖拽旋转 3D 角色，滚轮缩放，双击复位 |

## 原创音乐与玩法

- **钢琴独奏** 用双弦、泛音衰减和踏板余音模拟钢琴。每个曲风都有八小节旋律，分解和弦、切分和八度在不同乐段交替出现。
- **钢琴与弦乐** 从 76 BPM 钢琴独奏开始，第三小节加入低弦，第五小节加入中高弦。中段有轻鼓，安可撤掉鼓组，以钢琴分解和弦收尾。两版均为 Web Audio 合成。
- **用研问题** 哪种编曲更能吸引新玩家继续参与？轻松跟奏两版共用同一谱面。导出保留开局编曲、玩法和模拟标志。结合首次命中、标记时刻和访谈追问，不应从单次选曲推断因果。若要比较编曲效果，需要控制响度和练习顺序。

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

![模型](docs/screenshots/model.png)

`assets/yangguagua_rig.glb` 由 `tools/build_web_rig.py` 在 Blender 中程序化生成（基于此前的“阳呱呱的小站”舞台模型）：
- **造型细节**：分缕刘海、侧发、11 缕后发和呆毛（都用 Catmull-Rom 曲线挤出的渐细发束），头发高光环；眼睛分为眼眶 / 虹膜 / 下半高光 / 瞳孔 / 双高光，带睫毛；小鼻子、尖一点的下巴；水手领、胸前和腰后的蝴蝶结、百褶裙、蕾丝衬裙、泡泡袖和袖口花边；手掌、手指和拇指分开建模；带搭扣的玛丽珍鞋和花边袜；麦克风有网罩和金属环。
- **关节**：用 Empty 层级做关节（髋 / 裙摆 / 脊柱 / 头 / 发尾 / 呆毛 / 肩 / 肘 / 手 / 腿 / 膝 / 脚）。
- **动作（js/render/character3d.js）**：四种风格各有 6 个舞步组成的乐句循环，每 2 小节换一个动作并平滑过渡。舞步包括挥手、比心、托腮、指天、踢腿、伸手、后仰、举麦互动、挥拳、转圈和转圈跳；另有指挥、侧耳倾听、滑步和连击庆祝，待机时还有挥手眨眼、东张西望、伸懒腰。叠加层有两骨 IK、呼吸、发尾 / 裙摆 / 呆毛弹簧（转圈时裙摆会张开）、眼神跟随鼠标并不时小扫视、眨眼和单眼眨，表情随音高、鼓点、和弦和判定变化。

重新生成：
```bash
blender -b -P tools/build_web_rig.py
python3 tools/embed_glb.py      # 生成 file:// 用的 base64 版本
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
js/config.js          ★ 候选人档案、项目卡、方法论、5 种曲风、6 幕演出流程 —— 主要在这里替换内容
js/core/              util（事件总线、音频时间轴）、perf（自适应画质）
js/audio/             engine（合成器）、concert（旋律与配器）、sequencer（音序器 + 协议）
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
