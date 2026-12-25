# 《花串满堂》ArtCraft 美术资产与 Base64 打包管线

遵循 **ArtCraft（Show, Don't Tell 先搭景再出图）** 工作流，为 9:16 竖屏微信/抖音小游戏构建风格高度统一、零网络延迟加载的 15 项 Base64 美术资产包。

## 1. 资产规格与引擎预算

- **目标引擎**：HTML5 Canvas 2D / 微信小游戏（单包预算 < 150 KB Base64 WebP）
- **统一视角与光影**：正交平视（Orthographic Front View），右上 30° 暖金灯笼主光 + 紫红夜色环境补光，景泰蓝掐丝珐琅 + 宫廷雕漆材质。
- **资产清单（共 15 项）**：
  - 场景层：`bg_courtyard`（540×960）、`ui_pavilion_beam`（540×220）
  - 花珠层：`charm_peony`、`charm_sunflower`、`charm_hydrangea`、`charm_lotus`、`charm_orchid`、`charm_persimmon`、`charm_mystery`（各 128×128 透明 WebP）
  - 底部道具 UI：`icon_hint`（宫灯）、`icon_undo`（翡翠回溯箭）、`icon_rope`（盘长金丝结）、`icon_reveal`（莲花透视镜）（各 128×128 透明 WebP）
  - 绳索道具：`prop_tassel`（红丝金结流苏 88×156）、`prop_lock_seal`（祥云雕漆金锁 128×104）

## 2. ArtCraft 桌面端实操流程（用户在 ArtCraft 内执行）

1. **先搭景锁定构图（Scene Blocking / 2D Compositing）**：
   - 场景与亭台横梁：在 ArtCraft 中使用 **2D Image Compositing** 摆放 9:16 竖屏参考框，上部 20% 预留给飞檐亭台，中部 60% 留出深色柔焦庭院作为挂绳舞台，底部 15% 预留给深漆道具栏。
   - 花珠与图标套系：在画布中建立 2×3 / 2×2 等距宫格参考，确保所有图标轮廓占比一致（75%–82% 居中）。
2. **模型选择（单主模型 + 单备选）**：
   - 概念与基础套图：**FLUX 1.1 Pro**（备选 **Seedream 5.0 Pro**）
   - 局部修边与细节精修：**Nano Banana Pro**（备选 **GPT Image**）配合 **Canvas Image Editing** 蒙版重绘
   - 商店宣传视频（可选）：锁定最终 Key Art 后使用 **Veo 3.1** / **Kling**（Image to Video）生成 6 秒拉链成串买量素材
3. **核心 Prompt 模板**：
   - **道具四宫格（1:1）**：`A clean 2x2 grid of 4 ornate Chinese imperial cloisonne and gold-enamel mobile game UI booster icons on pure flat #FFFFFF background, generously spaced, no text: golden palace lantern, emerald jade rewind arrow, crimson-gold braided silk knot, golden lotus eye mirror. Hand-painted 3A mobile game art, glossy enamel highlights.`
   - **流苏与封印锁（16:9）**：`Two ornate Chinese imperial game props side by side on pure flat #FFFFFF background, no text: lush crimson silk tassel with carved gold filigree cap, antique imperial red-enamel brass padlock with golden cloud engravings. Hand-painted 3A mobile game sprite cutout.`

## 3. 引擎级后处理与 Base64 打包检查表

1. 在 ArtCraft 内对所有非背景图执行 **Background Removal**，检查边缘无白边杂色并紧贴 Alpha 边界裁切。
2. 将导出的 PNG 放入项目 `art_raw/` 目录。
3. 运行 `python3 tools/pack_assets.py`，自动完成白底边缘柔化抠图、Lanczos 缩放、WebP（quality 80–82）极限压缩，并生成零请求延迟的 `src/assets.js` Base64 Data URI 资产库。
