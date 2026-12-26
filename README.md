<div align="center">

<img src="logo.svg" width="54" alt="Atelier Muse">

# Atelier Muse

**从一张服装手稿，到一件穿在身上的设计。**

An AI-powered fashion design studio for sketching garments, exploring fabrics, and trying designs on a model.

[快速开始](#快速开始) · [功能截图](#功能截图) · [使用方法](#使用方法) · [启用 AI](#启用-ai) · [部署指南](docs/guide.md)

</div>

![羽饰鱼尾：从酒红色设计稿到白底成衣，再到棚拍模特试穿](art/feather-proof.webp)

*同一款「羽饰鱼尾」的实际生成示例。对照左肩羽饰、斜向珠绣和薄纱拖尾，查看设计细节如何从画稿延续到上身效果。*

Atelier Muse 是一个在浏览器里运行的服装设计工作室。可以从内置款式开始，逐步调整领口、袖型和配色；也可以上传自己的手稿，用画笔修改局部。想看比例时，转动 3D 人台；想看面料和上身效果时，把原稿交给 AI 生成成衣和试穿图。

**没有 API Key 也可以开始。** 版型设计、涂鸦、配色、三视图、3D 示意和 PNG 导出都可在本地使用。AI 精绘、写实成衣和真人试穿需要另行配置生成服务。

## 快速开始

需要 **Python 3.10+** 和现代浏览器。3D 预览需要 WebGL。前端库、字体和基础素材已随仓库提供，无需 Node.js 或前端构建。

```bash
git clone https://github.com/Polaris-RY/Atelier_Muse.git
cd Atelier_Muse
```

**Windows · PowerShell**

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```

**macOS / Linux**

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python app.py
```

浏览器会自动打开 **<http://127.0.0.1:5188>**。使用期间保持终端运行，按 `Ctrl+C` 停止服务。Windows 完成安装后，也可双击 `启动设计工作室.bat`。

> 请通过本地服务打开工作室。直接双击 `index.html` 会影响画布读取、合成和导出。

## 功能截图

![Atelier Muse 设计工作台：左侧选择服装部件，中间为手绘画布，右侧调整颜色和印花](docs/screenshots/studio.webp)

| 局部配色与饰品 | 正面、侧面与背面 |
| :--- | :--- |
| [![独立调整蝴蝶结、结心和分区印花](docs/screenshots/ornaments.webp)](docs/screenshots/ornaments.webp) | [![酒红色羽饰礼服三视图对照](docs/screenshots/views.webp)](docs/screenshots/views.webp) |
| 选中蝴蝶结，单独修改缎带与结心颜色。印花可只用在衣身、裙摆或袖子上。 | 切换角度独立绘制，也可以上传对应画稿，再排成一张三视图。 |
| **3D 人台** | **面料与成衣** |
| [![用可调尺寸的三维人物查看斜侧穿着效果](docs/screenshots/mannequin.webp)](docs/screenshots/mannequin.webp) | [![选择桑蚕丝、薄纱等面料并查看设计原稿](docs/screenshots/fabric.webp)](docs/screenshots/fabric.webp) |
| 选择体型，校准身高、体重与围度，旋转观察肩、腰、裙摆的比例。 | 选择六种面料之一，生成白底成衣后可与原稿滑动对比。 |

![试穿准备界面：分栏确认人物参考照和白底成衣](docs/screenshots/try-on.webp)

*试穿前分栏确认两张输入图；页首最右侧是同一流程生成的试穿结果。点击截图可以查看细节。*

## 使用方法

### 试做第一件礼服

1. **选款。** 在「版型设计 → 拼装」选择「连衣裙 → 经典 → 羽饰鱼尾」。18 款礼服会联动衣身、领型和袖型，也可切换到上装、半身裙或裤装单独设计。
2. **定色。** 在「主色」中输入 `#9C364F`，按回车应用酒红色。也可以从 12 个色系、192 个预设色中选择，再试试邻近色或互补色方案。
3. **改细节。** 在「分区印花」中先选区域，再选图案；拖动图案调整位置。「巴洛克饰品」可添加绸结、胸针、珍珠链，也能将白纸上的手绘饰品照片去底、提线后放到画布上。
4. **看轮廓。** 点击画布下方的三栏图标对照正、侧、背面；或点「3D 试衣」，输入身高体重后校准肩宽、胸围、腰围和臀围，再点「穿上当前设计」。
5. **导出。** 右上角「导出」可下载设计手稿、结构线稿、色彩草图和透明衣片。单张画布为 `1024 × 1024`，三视图为 `2400 × 1140`。生成成功后，还可以下载成衣和试穿结果。

### 从自己的画稿开始

进入「AI 画稿 → 上传正面画稿」，选择 PNG、JPEG 或 WebP。建议使用浅色背景、衣身完整的单件设计图。可以尝试这样的描述：

> 保留左肩羽饰、斜向珠绣和鱼尾下摆，把主面料改为酒红色桑蚕丝。收腰位置不变，拖尾用两层半透明薄纱，白底，正面完整展示。

生成草稿后，用「画笔」补充细节，用「橡皮」擦除新增笔迹，或用「擦底稿」重画原有轮廓。完成后再精绘。未连接 AI 时，可使用本地提线和上色功能。

### 生成成衣与试穿图

- **从设计稿试穿：** 进入「AI 成衣」选择面料和展示方式，点击「AI 生成成衣」。也可直接进入「真人试穿」点击「生成成衣并试穿」，依次执行两次生成。
- **已有成衣照：** 在「真人试穿」上传白底单品图，跳过成衣生成。选择棚拍模特或上传自己的正面照。裙装和裤装需完整全身照，半身照仅用于上装。
- **对比版本：** 右上角「版本历史」支持滑动对比和恢复设计。试穿失败时可复用已生成的成衣。草稿与历史存放在当前浏览器的 IndexedDB 中，换设备、换访问地址或清除站点数据前请导出作品。

| 常用操作 | 方法 |
| --- | --- |
| 撤销 / 重做 | `Ctrl+Z` / `Ctrl+Y`，macOS 可用 `⌘` 替代 `Ctrl` |
| 移动画布 / 缩放 | 手掌工具拖动 / 滚轮缩放，点击百分比复位 |
| 移除饰品 | 选中后按 `Delete`，或打开「图层」逐件移除 |
| 查看示例 | 「AI 成衣」或「真人试穿」→「查看羽饰鱼尾生成示例」，无需调用模型 |

**关于还原度：** 自动侧背面是结构示意，3D 人台用于观察轮廓和比例，不能替代布料物理仿真或生产纸样。AI 试穿以人物照和白底成衣为输入，不使用 3D 截图。生成结果可能改变局部细节，请与原稿对照。

## 启用 AI

由维护者在项目根目录复制 `.env.example` 为 `.env`，填写所选服务的配置后重启 Flask。已有 `.env` 时直接编辑即可。网页不需要填写密钥。

| 方案 | 后台配置 | 用途 |
| --- | --- | --- |
| Responses + 图像工具 | `IMAGE_API_PROTOCOL=responses`，设置 `IMAGE_API_BASE`、`IMAGE_API_MODEL`、`IMAGE_API_KEY` | 画稿、成衣、双图试穿；示例见 [`.env.example`](.env.example) |
| 兼容图片编辑接口 | `IMAGE_API_PROTOCOL=edits`，模型需支持 `/images/edits` 与双图输入 | 同上 |
| 专用试穿服务 | `TRYON_ENGINE=fashn` 和 `FASHN_API_KEY` | 已有成衣图时可直接试穿 |
| 本地推理 | ComfyUI + SDXL Lineart、CatVTON | 自行安装推理环境与权重，详见[部署指南](docs/guide.md#comfyui) |

`TRYON_ENGINE=auto` 依次选择已配置的 FASHN、图片服务或本机 CatVTON。云端生成会向相应服务发送所需的参考图，可能产生费用。`.env` 已列入 Git 忽略规则。

## 项目结构

| 文件 | 职责 |
| --- | --- |
| `index.html` · `style.css` · `app.js` | 浏览器工作台、画布交互、导出与版本历史 |
| `studio.js` · `pattern.js` · `collection.js` · `ornaments.js` | 衣片合成、人体底稿、款式与饰品 |
| `workshop.js` | 画稿导入、局部编辑与色库 |
| `fitting.js` · `mannequin.js` · `form-data.js` | Three.js 人台、尺寸变形和服装映射 |
| `app.py` · `cat_service.py` | Flask 服务、异步任务、云端与本地推理适配 |
| `art/` · `docs/` | 预生成素材、示例、截图与使用指南 |

更多说明：[完整使用与部署指南](docs/guide.md) · [素材来源及第三方许可](docs/guide.md#素材与验证范围)
