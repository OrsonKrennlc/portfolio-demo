# Pocket Pack

支持中英文的摄影装包交互原型。通过 GitHub Pages 打开即可使用，三维模型需要 WebGL 2。浏览器会在本地保存数据。

## 建议演示路径

1. 打开杭州样例。拖动模型旋转，点击右上角展开，点击模型里的镜头查看可换仓位。左上角 3D 菜单可恢复默认视角。
2. 点击 Add gear，加入 70–200mm f/4。防雨罩移到上方，长镜头入仓，重量超过 4 kg 的部分会触发检查。点击清单里的镜头可以移除。
3. 点击 Weight 查看重心和换位建议，在 Bags 中比较三种背包。在 Ready 里确认收纳袋，或者打开保留提醒开关保存并查看报告。
4. 点击首页的行程名切换或新建行程。Gear 中可以维护套装、添加自定义物品及设置中英文、单位和配件提醒。桌面版网页右上方也能切换语言。
5. 勾选用于标记实物已装好。加入清单即进入三维规划。每个物品独占一个兼容位置，无法安放的物品会列在模型下方，并触发适配提醒。

## 模拟范围

使用固定隔间、器材类型、示例重量和预留缓冲体积计算适配。外挂脚架和水壶只计重量。负重包括包体，重心按各件器材相对于包体的加权位置估计。取用时间为演示值。天气手动指定，行程建议由本地规则生成。所有数据只用于概念演示，未接入天气服务、实物扫描或物理碰撞求解。

## 开发

使用 Node 24、npm 和本机 Chrome 测试。使用 npm ci 安装依赖，npm run dev 仅监听 127.0.0.1，npm run build 更新本目录的 index.html 和 dist/assets/，站点根目录的导航页独立维护，npm test 对构建结果执行浏览器回归测试。开发时使用的 WebGL 场景、交互界面和规划规则分别在 src/Scene.jsx 与 src/model.js、src/main.jsx、src/plan.js。材质和几何体由程序生成。图标来自 Material Symbols Rounded，已内置子集。更改图标名后可以用装有 fonttools 和 brotli 的 Python 环境运行 subset.py 重新生成子集。

[Android Mobile](https://developer.android.com/design/ui/mobile) · [Material Components](https://developer.android.com/design/ui/mobile/guides/components/material-overview) · [Figma 功能参考](https://www.figma.com/design/Ef8xIfDvVTWte366Hip5rt/?node-id=3280-10)
