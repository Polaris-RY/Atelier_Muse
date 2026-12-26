# Atelier Muse 使用与部署指南

[返回项目首页](../README.md) · [设计画布](#设计画布) · [AI 服务](#ai-服务) · [ComfyUI](#comfyui) · [CatVTON](#catvton)

如果是第一次运行，请先按[快速开始](../README.md#快速开始)安装依赖。在浏览器中打开 <http://127.0.0.1:5188>。工作室使用中文界面，以下步骤中的名称对应实际按钮。

## 设计画布

### 人体底稿与面料展示

- 设计画布右上角的人形图标可以切换「时装素描底稿」和「基础线描底稿」。采用约九头身的绘图比例，肩线、袖窿和手臂使用共同的关节位置。参考 [Adobe 的服装画比例指南](https://www.adobe.com/creativecloud/illustration/discover/fashion-illustration.html)，轮廓为本项目绘制。底稿不进入 AI 用的色稿和线稿。
- 3D 试衣左侧可选择「人物模特」或「裁缝人台」。两种模式使用同一份尺寸。3D 使用 [MakeHuman hm08 核心人体网格、成年女性体型目标和骨骼权重](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data)，这些核心资产按 [CC0](https://static.makehumancommunity.org/about/license.html) 发布。项目对基础网格做了姿态调整、尺寸映射和渲染适配。已预生成 `form-data.js`，本地运行无需联网；如需重建，可安装 NumPy、SciPy、requests 后运行 `python prepare_form.py`。
- 3D 按衣片的平滑轮廓映射正背图，使用柔光和各面料独立的光泽参数。单张画稿无法确定真实的背面结构、褶量与垂感，上传对应背面稿有助于保持一致。

### 先选人物，再看成衣

「时装比例」为默认展示模式，用修长的服装画比例显示人台，不会覆盖身高、体重或实测围度。切到「尺寸比例」可按原始输入估算。若此前是为了调整视觉效果而更改身高体重，请重新输入实际值，再校准围度。

旧稿的贴袋现在默认隐藏。点击画布左侧「图层」或展开「巴洛克饰品」可恢复或彻底移除旧版贴袋、腰带等组件。图层面板还可逐件移除饰品和分区印花。额外的点缀色滚边和花饰默认关闭，可在同一面板开启。历史版本的预览图保留保存当时的样子，恢复为可编辑稿后才应用新版显示规则。

1. 在「版型设计」点「3D 试衣」，选择匀称、梨形、沙漏或直身人物及肤色。手机上点底部「人物」打开设置。
2. 输入身高、体重后按回车或点其他位置。人物会按模板重新估算围度；请在选定人物、身高和体重之后再校准实测值。
3. 在「调整人物」正面视图，向外拖动肩宽、胸围、腰围或臀围标签加宽，向内拖动收窄。也可直接输入厘米数。旋转后点「正面」返回调整视图。
4. 点「穿上当前设计」查看 3D 轮廓示意。点「保留人物，去改款」，更换设计后通过「真人试穿 → 3D 示意」返回。人物和尺寸随草稿保存，重置服装不会清除尺寸。新保存的 3D 展示版本可以从版本历史恢复人物、服装设计和观察角度。
5. 在穿着效果右侧点「原稿对照」，可同时查看平面原稿、3D 正面与 45° 斜侧。点「保存对照图」导出 2940 × 1735 PNG，导出后保留原观察角度和缩放。原稿和三维图用于比较设计轮廓，不代表服装实测尺寸。

- **3D 人台**：点左侧「3D 试衣」或顶部「真人试穿 → 3D 示意」。这是独立的比例预览。AI 成衣和真人试穿直接使用原稿或白底成衣，不会使用 3D 截图。拖动旋转、滚轮缩放，或点正面、斜侧、侧面、背面及 360° 旋转。按当前视角导出 PNG，长边约 1800 px。需浏览器支持 WebGL。
- 3D 是参数化人台和款式网格，将当前设计正背面作为图案贴到表面。上传图使用当前基础款的网格。展示用于比较比例和轮廓，不是人体扫描、纸样、面料受力仿真或合身度测量。3D 与照片试穿分开，身高、体重和围度不发送给图片接口。
- **真人试穿**：默认内置模特改为纯背景、正面站姿的全身棚拍图；半身示例只供上装使用。先生成一张 AI 成衣图，再点「真人试穿」。成衣图和人物照片会发送给独立的 FASHN / CatVTON 或后台配置的图片模型，返回真正的生成结果；没有成功结果前只显示等待状态。不会把原照片或本地贴图冒充 AI 试穿。
- **服装设计**：连衣裙整款联动衣身、领型、袖型及裙摆，仍可单独细调领袖。上装、半身裙、裤装可分别选择。设计人台可选标准站姿、斜肩、反向斜肩、单手叉腰、舒展或隐藏；侧面和背面在画布下方切换。设计批注默认关闭。结构线稿用于查看服装外轮廓和示意缝线，不是可裁剪的生产纸样。
- **分区印花**：先点衣身、裙摆、裤身、袖子或全部，再选图案。各视角分区独立保存和缩放；取消某个分区时请先选择该区。上传的整张画稿按上下区域划分。
- **巴洛克饰品**：点击添加绸结、卷草、珍珠链、徽章、胸针或花冠。可在画布拖动，在面板中选中对应饰品调大小、旋转或移除。「导入饰品照片 / 手绘」接受 PNG、JPEG、WebP，优先使用干净单色背景。支持去底、黑白线稿和金色描线；复杂背景请先裁切。饰品自动保存到该设计中。
- **蝴蝶结**：选择「宫廷绸结」或点画布上的蝴蝶结，使用浅色预设或自定义色块修改缎带与结心，滑动「明暗」调节深浅。每个绸结独立保存，不影响衣服或其他饰品。

## 画稿、三视图与色库

- 「拼装 → 整款礼服」分为经典、优雅、创意三组，共 18 款。选中正面、侧面或背面后，画笔和底稿擦除只影响当前视角。画布下方的三栏图标可同时查看三视图，导出 2400 × 1140 PNG。
- 自动侧、背面是根据拼装参数绘制的结构示意，并非真实三维扫描。单独上传的正面稿不会自动改变这些示意。可切到对应视角，上传同一款的侧背稿；接入 AI 后也可以用「从正面生成侧面 / 背面」。视角生成以正面稿为参考，不保证隐藏细节完全一致。成衣和试穿使用正面稿。
- 「AI 画稿」支持上传 PNG、JPEG、WebP，建议使用白底单件服装图。填写描述，点「生成草稿」；在「手绘修改」中，画笔添加线条，橡皮擦新增笔迹，「擦底稿」可以擦去原有轮廓。完成修改，再点「精绘画稿」。每一步使用当前可见稿，结果自动存入版本历史；可以保存手绘中间稿再继续。独立画稿是图像，不会拆成领口等可替换组件；点「切回拼装版型」恢复组件编辑。
- 无 AI 时在浏览器本地提取线稿、识别部分颜色词并着色，不支持自由描述改款。选择「全部 192 色」可在设计、涂鸦和面料阶段挑选 12 个色系，也可用吸色、色值、自定义颜色和最近使用。修改面料或配色后需重新生成 AI 成衣。

## AI 服务

[`.env.example`](../.env.example) 以 AutoBits 的 `gpt-6.3-astra` 为示例。`IMAGE_API_PROTOCOL=responses` 通过 `POST /v1/responses` 调用 `image_generation` 工具。画稿传入当前设计；成衣传入色稿和线稿；真人试穿依次传入人物照和白底成衣。使用云端服务时，参考图会发往该服务。后台只接受实际返回的图片，纯文本回复不计为生成成功。

图片服务由维护者在项目根目录下的 `.env` 配置，与 `app.py` 同级。以下命令适用于 Windows PowerShell：

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

修改 `.env` 后重新启动工作室。右侧只显示服务是否就绪，不会显示密钥。浏览器不能设置、读取或提交服务密钥。试穿图片发送到 FASHN、CatVTON 或 `.env` 指定的图片服务；确认所用服务商和服务端的数据保留规则。

试穿可以使用三个后台引擎：`TRYON_ENGINE=fashn` 时调用 FASHN `tryon-v1.6`，`TRYON_ENGINE=edit` 时复用后台图片服务的双图输入，`TRYON_ENGINE=catvton` 时使用本地 CatVTON。若要使用传统的独立图片编辑模型，请同时修改 `IMAGE_API_MODEL` 和 `IMAGE_API_PROTOCOL=edits`，走 `POST /v1/images/edits`。

FASHN 示例：

```text
TRYON_ENGINE=fashn
FASHN_API_KEY=你的后台密钥
```

`IMAGE_API_KEY` 为该服务的密钥。`TRYON_ENGINE=auto` 依次选择已配置的 FASHN、图片编辑或本机 CatVTON。AutoBits 后台会查询模型列表；列表缺项只提示，不阻止实际生成。只有传统 `edits` 模式下 Sunburst 明确返回 403 / 20010 时，才尝试一次 Flare。超时、认证或额度问题不自动重试。点击「刷新」可重新查询列表；更换密钥则要重启后台。

真人试穿页将参考照和衣物分栏展示。可以直接点「生成成衣并试穿」连续执行两次生成，也可「上传白底成衣」跳过成衣生成。试穿失败后可复用已生成的成衣。成功后才能保存、导出试穿图和对照前后效果。

## ComfyUI

在单独的 ComfyUI 环境中运行 ComfyUI；准备兼容的 SDXL 1.0 checkpoint 与接受白底黑线的 SDXL Lineart ControlNet，分别放入 `models/checkpoints/` 和 `models/controlnet/`。本应用使用 ComfyUI 内置节点，按 API 返回的文件名匹配。下面的 PowerShell 环境变量应在启动工作室的同一个终端设置（示例值即默认值）：

```powershell
$env:COMFYUI_URL = 'http://127.0.0.1:8188'
$env:SDXL_CHECKPOINT = 'sd_xl_base_1.0.safetensors'
$env:SDXL_LINEART = 'lineart_sdxl.safetensors'
python app.py
```

渲染使用 1024 × 1024 色稿 VAE 编码、重绘幅度 0.37、ControlNet 强度 0.9、30 步采样。结构、印花和颜色由模型近似保留。`app.py` 的 `graph()` 定义了整个工作流。`/api/status` 检查模型名称和试穿服务健康状态，页面内可以重新检测。任务返回 ID，前端轮询 `/api/jobs/<id>`，服务端缓存 20 分钟。

## CatVTON

`cat_service.py` 在**独立的 CatVTON 推理环境**中运行。依赖含 CUDA 的 PyTorch、Detectron2、DensePose、SCHP、CatVTON 的 `model.cloth_masker.AutoMasker` 和 `model.pipeline.CatVTONPipeline`，以及 Flask。可参考 [CatVTON 示例工程](https://huggingface.co/spaces/zhengchong/CatVTON/tree/main) 安装该环境所需的依赖；建议在支持 Detectron2 的 Linux / WSL 环境中安装。模型和推理包均不随工作室分发。`CATVTON_WEIGHTS` 指向含 DensePose、SCHP 和 mix 注意力权重的目录，`CATVTON_BASE` 指向 Stable Diffusion inpainting 的 Diffusers 模型目录。示例（按实际路径修改）：

```bash
export PYTHONPATH=/path/to/CatVTON
export CATVTON_WEIGHTS=/path/to/zhengchong-CatVTON
export CATVTON_BASE=/path/to/stable-diffusion-inpainting
python /path/to/cat_service.py
```

默认监听 `127.0.0.1:5191`。如果地址不同，在工作室启动前设置 `CATVTON_URL`。服务接受 `POST /tryon`（multipart：`person`、`garment`、`category`、`dilation`），将 `upper_body`、`lower_body`、`dresses` 映射到 `upper`、`lower`、`overall`，默认膨胀 6 像素并羽化边缘，返回 768 × 1024 PNG。8 GB 显存机器建议分开运行渲染与试穿，渲染完成后先卸载 ComfyUI 占用的模型再启动试穿服务。

## 素材与验证范围

- `art/look*.webp` 和 `art/dress*.webp` 由项目提供的服装设计参考图整理而成。运行工作台只需要仓库中的图片。`prepare.py` 针对原始 Word 素材的坐标编写，源文档不随仓库分发；复用到其他文档需要修改裁剪坐标，并安装 NumPy、SciPy。
- 内置模特来自 [CatVTON 演示图](https://huggingface.co/spaces/zhengchong/CatVTON/tree/main/resource/demo/example/person/women) 与 [OOTDiffusion 示例 model_9](https://huggingface.co/spaces/levihsu/OOTDiffusion/tree/main/run/examples/model)。服装参考图、示例照片及模型权重按各自来源的授权范围使用。
- 前端依赖及字体许可：[Three.js](../three-LICENSE.txt) · [Lucide](../lucide-LICENSE.txt) · [Cormorant Garamond](../cormorant-OFL.txt) · [Mrs Saint Delafield](../script-OFL.txt)。
- 交互参考：[Prêt-à-Template 多视角服装库](https://www.pretatemplate.com/garments)、[Google Shopping 全身照试穿](https://blog.google/products/shopping/google-shopping-ai-mode-virtual-try-on-update/)。
- [羽饰鱼尾对照图](../art/feather-proof.webp) 使用 AutoBits 的 `gpt-6.3-astra` + `image_generation` 实测生成。点击「AI 成衣」或「真人试穿」中的「查看羽饰鱼尾生成示例」可离线查看，无需再次调用模型。
