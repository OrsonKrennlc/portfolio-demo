# Snap Helper

面向摄影外拍的网页原型。打开本目录的 index.html 可独立体验，无需安装。默认英文，桌面右上角可切换中文。手机窄屏下在 Notes → 帮助中切换语言或重置演示。

## 体验路线

1. 点击 Today 的照片查看原始构图，切换网格可观察构图关系。右上角加号可导入截图、带位置的照片、GPX、GeoJSON 或 Snap Helper 的攻略 JSON。英文截图可选择本机 OCR。链接保留来源，支持识别分享链接及部分含坐标的 URL，不能自动抓取任意网页。缺少信息时请手动核对位置和作者。
2. 默认计划为北京颐和园。选择 Kunming Lake walk（昆明湖漫步），从南湖岛过十七孔桥到铜牛，沿东堤走至知春亭，3 个机位共约 1.2 km。地图可拖动、缩放和搜索本机机位。Preview 逐步演示示例路线，Go 打开 Google Maps 步行导航。用户可调整路线顺序，改动后改用直线连接并注明估算方式。GPX 和 GeoJSON 单次最多导入 24 个机位。
3. 在 Check conditions 确认机位、天气、光线、主体速度、支撑、焦距与画幅。选择 Motion 或 Depth，查看快门、光圈、ISO 建议与一条调整原因。Adjust 可覆盖建议。
4. 在取景器拖动示例、切换网格、点按主体，或点击相机启用实拍。完成后可保存照片、参数、现场条件、心得与原攻略，供下次复用。
5. 在 Community 浏览 9 套示例（颐和园、故宫、慕田峪长城、上海外滩、富士山、巴黎塞纳河、圣迭戈拉霍亚的索尔克生物研究所、金门大桥、贝克海滩），收藏、点赞、从地图查看机位或把它加入当前路线。用加号或从手记创建帖子。帖子和互动保存在本机，示例作者为虚构昵称，照片出处见下方。用详情页的 Share 主动发送构图和坐标或复制文字，设备支持时可附带照片。Guide file 导出可转交和重新导入的 JSON，可能含照片和精确位置，请在分享前检查。

## 范围与隐私

- 数据保存在当前浏览器的 IndexedDB，不提供账号或多用户云端同步。浏览器清理存储或重置演示会清除本机记录。
- 示例光线、时刻和温度是初始演示值。Get weather 使用选中机位的经纬度向 Open-Meteo 查询天气。设备定位与相机权限分别按需申请。演示不要求启用这两种权限。
- 构图辅助采用网格与手动主体标记。参数建议是简化的曝光规则，不控制相机硬件。示例图片与机位为构图参考，非实测复刻点。
- 内置各示例机位周边的局部地图与颐和园步行路线快照。演示逐段预览不跟踪实际行走位置，真实导航需联网。离线地图以外仍可使用经纬度和外部导航。

## 本地开发

在本目录运行 npm ci 和 npm run dev，访问 http://127.0.0.1:5175/ 。相机和定位需要 HTTPS 或 localhost。运行 npm run build 将 src/ 构建成单文件 dist/index.html 并同步至根目录 index.html。运行 npm test 在 Chrome 中用模拟媒体源检查独立网页。开发服务器也可用 DEMO=http://127.0.0.1:5175/ npm test 验证。

已内置 Roboto Flex 及 Material Symbols Rounded 子集。新增图标后可执行 uv run --no-project --with fonttools --with brotli python subset.py 重新生成子集。

## 素材与设计参考

- [Snap Helper 功能画布](https://www.figma.com/design/Ef8xIfDvVTWte366Hip5rt/?node-id=3280-12) · [Android 移动端设计](https://developer.android.com/design/ui/mobile) · [Material 组件](https://developer.android.com/design/ui/mobile/guides/components/material-overview)
- 地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，来自 OpenFreeMap 的离线矢量数据。示例路线由 routing.openstreetmap.de 的 OSRM 步行服务生成。地图与路线数据见 src/assets/bay.json、atlas.json、route.json 和 walk.json，适用 ODbL。
- [Open-Meteo](https://open-meteo.com/) 提供可选天气查询。英文 OCR 使用 Tesseract.js 与本地英文模型。第三方授权和照片链接收录在 THIRD-PARTY-NOTICES.txt。

- [索尔克生物研究所参观须知](https://www.salk.edu/about/visiting-salk/)。建筑参观需预约，摄影请遵守场地规定。
- [索尔克研究所庭院](https://commons.wikimedia.org/wiki/File:Salk_Institute_courtyard_looking_west_to_the_Pacific.jpg) © Travis Zhang (Qi Zhang)，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。其他新增图片来源详见 THIRD-PARTY-NOTICES.txt。

### 旧金山素材

旧版照片供历史收藏、手记和导入文件使用。新版仅展示金门大桥与贝克海滩两套旧金山示例。

- [pier](https://unsplash.com/photos/golden-gate-bridge-at-sunset-with-ocean-waves-GfWk23uAHY0)
- [baker](https://unsplash.com/photos/golden-gate-bridge-in-san-francisco-fFeUlum1tJ8)
- [trees](https://unsplash.com/photos/golden-gate-bridge-in-san-francisco-EXIduUa0Zao/)
- [gate](https://unsplash.com/photos/golden-gate-bridge-in-san-francisco-3RgTssYUUSg)
- [rocks](https://unsplash.com/photos/the-golden-gate-bridge-is-seen-at-sunset-bjBKScf35no)
- [point](https://unsplash.com/photos/golden-gate-bridge-H-nrCo02cic)
- [tram](https://unsplash.com/photos/a-cable-car-is-traveling-down-a-busy-street-QHfy9JGc1L8)
- [fog](https://unsplash.com/photos/golden-gate-bridge-emerges-from-morning-fog-UAMMYDJo0I0)
- [ladies](https://unsplash.com/photos/painted-ladies-in-san-francisco-california-KiIf5KO5WsA)
- [palace](https://unsplash.com/photos/palace-of-fine-arts-in-san-francisco-RfBWHMk_8pA)
