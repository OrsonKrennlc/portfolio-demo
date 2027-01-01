# Roamline

通过 GitHub Pages 打开本目录。图片和地图随页面按需加载。桌面使用雾蓝等高线背景和居中的模拟手机。竖屏按可用宽高等比缩放整个 428 × 900 手机模型，内部界面固定为 402 × 874。小屏幕上文字和按钮随模型一起缩小。所有页面固定为亮色，浏览器可减少动态效果、降低透明度和提高对比度。

## 演示路径

- **Today** 使用固定的演示时刻 2025 年 11 月 13 日 09:41，默认打开上海行程。封面和 Full itinerary 进入当天详情，时间线条目可直接编辑。
- **Trips** 按进行中、即将出发和过去分组，支持按城市或国家搜索。点击更多按钮可编辑行程、管理同行人、打开地图和删除行程。
- **创建行程** 从 Today 或 Trips 顶部的加号进入。输入城市并选择候选项，也可添加自定义目的地。日历选择一天即为单日游，再选结束日期可以跨月。编辑已有行程时会保护已有站点。
- **排程** 详情页连续展示多天行程。滚动或使用底部日期条切换当天，点右下角加号添加地点、活动、市内或城际交通，也可补充起点和住宿。所有时间按同一时区输入，跨夜交通需勾选次日到达。重叠时可使用建议时间、手改或保留冲突。可自动调整的冲突先预览再应用，保留航班、铁路、轮渡和手动锁定项目的时间。在下一次编辑前可撤销本次自动调整。
- **Map** 使用原设计的世界示意图，在 Trips 与 Photos 之间切换。View all 可按旅行日期区分同一城市的多次旅行。点击旅行卡片或行程详情中的 Trip map 打开日地图。上海、大理、京都、悉尼、布哈拉和墨尔本内置部分地区底图与部分地点的近似坐标。编号对应当天行程序号，虚线仅表示访问顺序。未定位的项目留在列表中。无实时地理编码或导航。
- **Profile** 从头像进入，编辑本地资料、查看已完成旅行的统计和兴趣分值。Set up preferences 或 [欢迎页](index.html#welcome) 提供示例照片和最多六张本地照片。可以逐张跳过，最后统一保存。推荐由示例兴趣基准和本地评分计算。

## 数据与隐私

沿用浏览器 localStorage 的 roamline.v1 键。行程、同行人、资料和评分只保存在本地。照片在引导中读取，日期和 GPS 仅在可用时展示，不保存照片或 EXIF，不上传文件。无需账号密码，不会发出邀请。浏览器可能对本地文件采用不同的存储策略，复制到其他路径或浏览器不一定会带入原有数据。

## 开发与验证

在本目录运行 npm ci 安装依赖。npm run dev 使用 127.0.0.1 的 5176 端口。npm run build 更新 index.html 和 dist/assets/，发布时需同时更新。npm test 在独立的 Chrome 浏览器上下文通过本地服务器测试构建结果，验证排程、跨夜、撤销、导航、地图、照片、持久化、外框居中、首屏遮挡和移动视口，截图写入 /tmp/roam-*.jpg。测试使用系统 Chrome 和触控模拟，未覆盖真实 iPhone 或 VoiceOver。

运行 `node capture.mjs` 可将作品集的 8 张界面图重新保存至 `dist/screens`。截图使用独立的 Chrome 上下文，分辨率为 1206 × 2622，仅含屏幕内容，保留系统状态栏，供原机框套用。

## 设计与地图

基于 [Figma 画布](https://www.figma.com/design/Ef8xIfDvVTWte366Hip5rt/?node-id=0-1) 和 Apple 的 [组件指南](https://developer.apple.com/design/human-interface-guidelines/components)、[标签栏](https://developer.apple.com/design/human-interface-guidelines/tab-bars) 与 [模态表单](https://developer.apple.com/design/human-interface-guidelines/sheets)。原型通过 React 和 CSS 模拟系统交互与材质。

离线底图 src/streets.json 提取自 [OpenFreeMap](https://openfreemap.org/) 的 24 个 z10 矢量瓦片，保留道路、水域、绿地等简化图层。按 Web Mercator 瓦片横纵编号保存，路径取整至每格 2048 单位。图层来自 [OpenMapTiles](https://openmaptiles.org/)，数据 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，适用 ODbL 1.0。详见 [第三方许可](THIRD-PARTY-NOTICES.txt)。
