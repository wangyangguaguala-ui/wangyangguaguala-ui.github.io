# 重返浙理

静态校园页面，站点路径为 `/zstu-campus/`。原型参考[浙理公开平面图](https://gradadmission.zstu.edu.cn/info/1011/3166.htm)和[校园实景](https://www.zstu.edu.cn/xxgk/xyfg/xsxq.htm)。建筑和地景为艺术化近似。

## 本地运行

在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，用 Chrome 打开 `http://127.0.0.1:8000/zstu-campus/`。部署使用 HTTPS。浏览器需支持 WebGL，联机还要支持 Web Crypto 和 WebSocket。

## 验收

1. 首次进入可以在南大门看见自己的全身。打开「我的形象」，修改造型、昵称并保存。刷新后检查本机记忆。
2. 选择「一起逛」创建房间，复制邀请链接，在另一个浏览器打开链接并点击「加入房间」。两个窗口应显示 2 人在线。
3. 用 WASD 移动，F 转向镜头，E 挥手。在手机上使用左侧摇杆和右侧动作按钮。打开地图可看到朋友的位置。
4. 点「周边」进入下沙高教园区，点任意校名或底部五校快捷按钮即可走到该校校门；在校园里点「校园地标」可直达主广场、运动场等位置，沿道路可步行跨校。
5. 选择不同地标，再从在线列表点「去会合」。关闭其中一个页面后，核对另一页的在线人数。联机房间覆盖整个高教园区，两位玩家可以分处不同学校或跨校会合。

## 联机边界

单人访问不会连接中转服务。开启房间才会通过 MQTT.js 连接 [EMQX 公共测试服务](https://www.emqx.com/en/mqtt/public-mqtt5-broker)，经 WSS 8084 端口发布临时状态，消息不保留。使用浏览器 Web Crypto 的 AES-GCM 加密状态，随机房间密钥放在链接的片段里。中转服务能看到网络地址和消息时间等元数据。任何拿到完整链接的人都能加入并发送状态，适合小范围好友演示，请使用昵称。没有账号、身份核验或长期在线保证。每端至多显示 15 位同行者，弱网及后台标签页节流可能影响实时性。

几何数据为 Blender 建模流程产出的 campus.js。Three.js 与 MQTT.js 浏览器构建和许可位于 vendor 目录。

## 校园边界与地标

参照[校方手绘地图](https://alumni.zstu.edu.cn/xiaoyou35qi.pdf#page=74)及考点图布置南大门、北大门、小北门、西门和东门。围墙、门房和门廊为近似造型，游戏里的通路不表示现实开放情况。

- [南侧航拍](https://alumni.zstu.edu.cn/info/1099/2107.htm)与[校园南面](https://alumni.zstu.edu.cn/info/1099/2160.htm)用于调整中轴花坛、门房和水景。
- [图书馆](https://alumni.zstu.edu.cn/info/1099/2150.htm)用于校准世纪广场的弧形布局。
- [钟楼立面](https://alumni.zstu.edu.cn/info/1099/2165.htm)与[环岛俯瞰](https://alumni.zstu.edu.cn/info/1099/2167.htm)用于复原宝铎楼和周边绿地。

在本目录执行 `node tests/gates.mjs` 可检查五处入校路线、墙体阻挡、周边五校入口与地标、跨校通道、地形高度和多人地标落脚点。

## 学林街与生活区

点底栏「校门」可直接选择五处校门。南大门提供校名石和通行车道两个落脚点。选「小北门」向北过街，即可到桂花园。点「生活区」也可直达三处餐厅、宿舍群、研究生楼与友谊楼。宿舍只建外观，三座食堂的一楼可从正面中央进入。

本版按日常称呼把紫薇阁一带标为三区。楼栋组合、沿街尺度、室内和部分立面为示意，未逐栋测量。地图和照片仅用于观察布局和造型，不作为网站贴图。

- [浙江理工大学校友地图第 74、75 页](https://alumni.zstu.edu.cn/xiaoyou35qi.pdf#page=75)和 [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) 用于核对学林街、文溯路、沿河宿舍排布。
- [生活一区航拍](https://alumni.zstu.edu.cn/info/1099/2118.htm)、[宿舍楼群](https://alumni.zstu.edu.cn/info/1099/2109.htm)和[学生公寓](https://alumni.zstu.edu.cn/info/1099/2161.htm) 用于核对白色立面、窗列、坡屋顶与高层楼体。
- [学校餐饮服务](https://admission.zstu.edu.cn/Home/ApplicationInfo/27)与[桂花园正门照片](https://k.sina.cn/article_7054766337_p1a47f310100100vu03.html)用于核对餐厅所属区域与柱廊。玫瑰园、紫薇阁外立面与三个餐厅内部均采用近似设计。

## 高教园区鸟瞰

底部点「周边」切到园区视角，点校名拉近，点「全景」回到浙理。切换视角不会改变联机角色的落脚点。点任意校名或底部五校快捷按钮，会以第三人称走进该校校门；校内沿主路可直达主楼广场、运动场等地标，也可以沿市政道路在两校之间步行。每所邻校校门都有门柱、校名横匾、夜间门灯和入口引道，校园内保留了轴线、操场、水面和主要楼群。校名和地标来自公开地图比对，楼群和室内为简化近似，不代表真实开放情况。

依据 [OpenStreetMap 街区图](https://www.openstreetmap.org/#map=15/30.3190/120.3530)、[Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) 和[下沙高校位置示意图](https://tianlai.bao.ac.cn/meeting/2024/accommodation.pdf#page=20)比对街道、操场、河道和主要建筑群位置。地图参考 © OpenStreetMap contributors，详见[版权与许可](https://www.openstreetmap.org/copyright)。未把地图瓦片打包到网页。

- 浙理西侧为杭州电子科技大学，东侧为浙江警官职业学院。
- 学源街以北由西向东表现浙江传媒学院、杭州职业技术大学和中国计量大学。
- 全园区小地图覆盖六所高校、主要道路、水系、绿地、操场、楼群、校名与地标，并实时显示自己与好友的位置。点击地图可移动或进入学校。
- 不同学校的楼群、运动场和水面为简化造型；围墙、校门和主要道路用于还原园区空间关系，不代表真实门禁与通行规则。二号大街以南仅示意街坊轮廓，未逐栋复原。
