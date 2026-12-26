# 重返浙理

静态校园页面，站点路径为 `/zstu-campus/`。原型参考[浙理公开平面图](https://gradadmission.zstu.edu.cn/info/1011/3166.htm)和[校园实景](https://www.zstu.edu.cn/xxgk/xyfg/xsxq.htm)。建筑和地景为艺术化近似。

## 本地运行

在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，用 Chrome 打开 `http://127.0.0.1:8000/zstu-campus/`。部署使用 HTTPS。浏览器需支持 WebGL，联机还要支持 Web Crypto 和 WebSocket。

## 验收

1. 首次进入可以在南大门看见自己的全身。打开「我的形象」，修改造型、昵称并保存。刷新后检查本机记忆。
2. 选择「一起逛」创建房间，复制邀请链接，在另一个浏览器打开链接并点击「加入房间」。两个窗口应显示 2 人在线。
3. 用 WASD 移动，F 转向镜头，E 挥手。在手机上使用左侧摇杆和右侧动作按钮。打开地图可看到朋友的位置。
4. 选择不同地标，再从在线列表点「去会合」。关闭其中一个页面后，核对另一页的在线人数。

## 联机边界

单人访问不会连接中转服务。开启房间才会通过 MQTT.js 连接 [EMQX 公共测试服务](https://www.emqx.com/en/mqtt/public-mqtt5-broker)，经 WSS 8084 端口发布临时状态，消息不保留。使用浏览器 Web Crypto 的 AES-GCM 加密状态，随机房间密钥放在链接的片段里。中转服务能看到网络地址和消息时间等元数据。任何拿到完整链接的人都能加入并发送状态，适合小范围好友演示，请使用昵称。没有账号、身份核验或长期在线保证。每端至多显示 15 位同行者，弱网及后台标签页节流可能影响实时性。

几何数据为 Blender 建模流程产出的 campus.js。Three.js 与 MQTT.js 浏览器构建和许可位于 vendor 目录。

## 校园边界与地标

参照[校方手绘地图](https://alumni.zstu.edu.cn/xiaoyou35qi.pdf#page=74)及考点图布置南大门、北大门、小北门、西门和东门。围墙、门房和门廊为近似造型，游戏里的通路不表示现实开放情况。

- [南侧航拍](https://alumni.zstu.edu.cn/info/1099/2107.htm)与[校园南面](https://alumni.zstu.edu.cn/info/1099/2160.htm)用于调整中轴花坛、门房和水景。
- [图书馆](https://alumni.zstu.edu.cn/info/1099/2150.htm)用于校准世纪广场的弧形布局。
- [钟楼立面](https://alumni.zstu.edu.cn/info/1099/2165.htm)与[环岛俯瞰](https://alumni.zstu.edu.cn/info/1099/2167.htm)用于复原宝铎楼和周边绿地。

在本目录执行 `node tests/gates.mjs` 可检查五处入校路线、墙体阻挡和多人地标落脚点。
