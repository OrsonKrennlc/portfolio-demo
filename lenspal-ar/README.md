# LensPal AR

一款面向相机新手的中英文网页原型。直接打开本目录的 index.html 即可使用内置示例，页面使用 Android 手机边框。相机档案、答题记录、拍摄任务、贴纸和养护检查保存在当前浏览器。

## 体验流程

- Explore · 点击相机按键或标记查看说明。Practice 可答题、重试和收集贴纸，右上角奖章可查看进度。
- 点击扫描按钮，选择演示识别或手选机型。逐个确认五个示例锚点后锁定。档案提供三种机型，图像和位置是教学示意。
- 点击机型进入 Live camera 并授予相机权限，按提示手动标记四个实物控件。尝试轻微平移画面。跟踪不稳定时可点顶部提示重新校准。切换主页面会停止采集。请在本机回环地址或 HTTPS 下使用。
- Exposure · 滑动参数观察景深、运动模糊、亮度与噪点。Compare 对比上次应用的参数，Apply settings 将新参数带回取景器。
- Missions · 人像、夜景、运动三种任务，每次只改一个参数。点击对焦框并调整参数后按快门，提示会随操作更新。
- Care · 检查镜头盖、电量、存储卡与清洁状态。

## 实现范围

内置机型识别使用模拟流程，不含相机品牌分类模型。实时取景使用本地摄像头，标记采用局部灰度图像匹配估算平移。明显的旋转、缩放、遮挡和重复纹理可能导致偏移。实时视频只用于本机预览和匹配。曝光与拍摄使用预置场景模拟，未连接实体相机控制或云端账户。

## 开发

在本目录运行 npm ci，再运行 npm run dev。预览地址为 http://127.0.0.1:5174/ 。运行 npm run build 后，Vite 会将独立网页写到 dist/index.html 和项目根目录的 index.html。编辑 src/ 下的源码，根目录 index.html 是构建产物。npm test 在独立的 Chrome 会话中使用模拟视频源验证交互。项目已内置所需的 Material Symbols 字体子集。如增加新图标，可用带 fonttools 和 brotli 的 Python 环境运行 subset.py。

## 素材

- [LensPal AR 功能画布与原始场景照片](https://www.figma.com/design/Ef8xIfDvVTWte366Hip5rt/?node-id=3280-8)
- [夜景照片](https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=900&q=85) 和 [跑步照片](https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=900&q=85) 来自 Unsplash。
- [Android Mobile Design](https://developer.android.com/design/ui/mobile) 与 [Material Components](https://developer.android.com/design/ui/mobile/guides/components/material-overview)
