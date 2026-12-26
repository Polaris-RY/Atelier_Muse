"""Local web server and single-worker GPU queue for Atelier Muse."""
import base64
import io
import os
import secrets
import threading
import time
import webbrowser
from urllib.parse import urlsplit
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests
from flask import Flask, abort, request, send_from_directory
from PIL import Image
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT / '.env', interpolate=False)
app = Flask(__name__, static_folder=None)
app.config['MAX_CONTENT_LENGTH'] = 24 * 1024 * 1024
COMFY = os.getenv('COMFYUI_URL', 'http://127.0.0.1:8188').rstrip('/')
CAT = os.getenv('CATVTON_URL', 'http://127.0.0.1:5191').rstrip('/')
CHECKPOINT = os.getenv('SDXL_CHECKPOINT', 'sd_xl_base_1.0.safetensors')
CONTROLNET = os.getenv('SDXL_LINEART', 'lineart_sdxl.safetensors')
IMAGE_BASE=os.getenv('IMAGE_API_BASE','https://api.openai.com/v1').strip().rstrip('/').removesuffix('/images/edits')
IMAGE_MODEL=os.getenv('IMAGE_API_MODEL','gpt-image-1').strip()
IMAGE_PROTOCOL=os.getenv('IMAGE_API_PROTOCOL','responses' if IMAGE_MODEL=='gpt-6.3-astra' else 'edits').strip().lower()
if IMAGE_PROTOCOL not in ('responses','edits'):
    raise RuntimeError('IMAGE_API_PROTOCOL 必须为 responses 或 edits')
IMAGE_KEY=os.getenv('IMAGE_API_KEY','').strip()
FASHN_KEY=os.getenv('FASHN_API_KEY','').strip()
TRYON_ENGINE=os.getenv('TRYON_ENGINE','auto').strip().lower()
if TRYON_ENGINE=='auto':
    TRYON_ENGINE='fashn' if FASHN_KEY else 'edit' if IMAGE_KEY else 'catvton'
if TRYON_ENGINE not in ('edit','fashn','catvton'):
    raise RuntimeError('TRYON_ENGINE 必须为 auto、edit、fashn 或 catvton')
if IMAGE_KEY:
    url=urlsplit(IMAGE_BASE)
    if (not IMAGE_MODEL or not url.hostname or url.username or url.password or url.query or url.fragment or
            (url.scheme!='https' and not (url.scheme=='http' and url.hostname in ('localhost','127.0.0.1','::1')))):
        raise RuntimeError('后台图片服务地址或模型配置错误')
FABRICS = ['flowing mulberry silk', 'sheer layered tulle', 'plush velvet',
           'floral lace', 'heavyweight washed denim', 'woven cotton linen']
CATEGORIES = {'dresses': 'dress', 'upper_body': 'fashion top', 'lower_body': 'skirt', 'pants':'trousers'}
jobs = {}
worker = ThreadPoolExecutor(max_workers=1)


@app.get('/')
def home():
    return send_from_directory(ROOT, 'index.html')


@app.get('/<path:name>')
def asset(name):
    if name not in {'app.js', 'studio.js', 'workshop.js', 'collection.js', 'pattern.js', 'ornaments.js', 'three.min.js', 'form-data.js', 'mannequin.js', 'fitting.js', 'style.css', 'icons.js', 'logo.svg', 'script.ttf', 'cormorant-normal.woff2', 'cormorant-italic.woff2'}:
        if not name.startswith('art/') or not name.endswith('.webp'):
            abort(404)
    return send_from_directory(ROOT, name)


_model_check=(0,'unknown')
_model_lock=threading.Lock()
_edit_state=(0,'unknown')
AUTOBITS=urlsplit(IMAGE_BASE).hostname=='cc.autobits.cc'
IMAGE_FALLBACK=os.getenv('IMAGE_API_FALLBACK','gpt-image-2.6-flare' if AUTOBITS and IMAGE_MODEL=='gpt-image-2.6-sunburst' else '').strip()


def image_status(refresh=False):
    """An incomplete model catalogue must not block a valid edit request."""
    global _model_check
    if not AUTOBITS:
        return 'configured'
    with _model_lock:
        if not refresh and time.monotonic()<_edit_state[0]:
            return _edit_state[1]
        if not refresh and time.monotonic()<_model_check[0]:
            return _model_check[1]
        state='unknown'
        try:
            reply=requests.get(IMAGE_BASE+'/models',headers={'Authorization':'Bearer '+IMAGE_KEY},
                               timeout=6,allow_redirects=False)
            if reply.status_code==401:
                state='unauthorized'
            elif reply.status_code==200:
                state='listed' if any(row.get('id')==IMAGE_MODEL for row in reply.json()['data']) else 'unlisted'
        except (requests.RequestException,KeyError,TypeError,AttributeError,ValueError):
            pass
        _model_check=(time.monotonic()+60,state)
        return state


@app.get('/api/status')
def status():
    def available(node, key, value):
        data = requests.get(f'{COMFY}/object_info/{node}', timeout=2).json()
        return value in data[node]['input']['required'][key][0]

    state=image_status(request.args.get('refresh')=='1') if IMAGE_KEY else 'local'
    try:
        render = state!='unauthorized' if IMAGE_KEY else (available('CheckpointLoaderSimple', 'ckpt_name', CHECKPOINT) and available(
            'ControlNetLoader', 'control_net_name', CONTROLNET))
    except (requests.RequestException, KeyError, TypeError, IndexError):
        render = False
    try:
        if TRYON_ENGINE=='catvton':
            cat = requests.get(CAT+'/health', timeout=2).json().get('ready', False)
        else:
            cat = bool(FASHN_KEY) if TRYON_ENGINE=='fashn' else bool(IMAGE_KEY and render)
    except requests.RequestException:
        cat = False
    return {'render': render, 'tryon': cat,'imageState':state,'sharedEdit':TRYON_ENGINE=='edit'}


def graph(line, draft, prompt):
    def node(kind, **params):
        return {'class_type': kind, 'inputs': params}

    return {
        '1': node('CheckpointLoaderSimple', ckpt_name=CHECKPOINT),
        '2': node('LoadImage', image=line),
        '3': node('LoadImage', image=draft),
        '4': node('CLIPTextEncode', clip=['1', 1], text=prompt),
        '5': node('CLIPTextEncode', clip=['1', 1], text='person, face, body, hanger, text, sketch, drawing, watermark, colored background, extra garments, extra accessories, changed cut, cropped hem, distorted print'),
        '6': node('ControlNetLoader', control_net_name=CONTROLNET),
        '7': node('ControlNetApplyAdvanced', positive=['4', 0], negative=['5', 0], control_net=['6', 0],
                  image=['2', 0], strength=.9, start_percent=0.0, end_percent=.96, vae=['1', 2]),
        '8': node('VAEEncode', pixels=['3', 0], vae=['1', 2]),
        '9': node('KSampler', model=['1', 0], positive=['7', 0], negative=['7', 1], latent_image=['8', 0],
                  seed=secrets.randbits(52), steps=30, cfg=5.5, sampler_name='dpmpp_2m', scheduler='karras', denoise=.37),
        '10': node('VAEDecode', samples=['9', 0], vae=['1', 2]),
        '11': node('SaveImage', images=['10', 0], filename_prefix='Atelier-Muse')
    }


def render(job, images, category, material, lighting, prompt, mode):
    def upload(key):
        response = requests.post(COMFY+'/upload/image', files={
            'image': (secrets.token_hex(10)+'.png', images[key], 'image/png')}, timeout=30)
        response.raise_for_status()
        return response.json()['name']

    job['message'] = '正在解析版型与配色…'
    workflow = graph(upload('lineart'), upload('draft'), prompt)
    if mode:
        workflow['5']['inputs']['text']='photograph, busy background, letters, watermark, face, multiple designs'
        workflow['7']['inputs']['strength']=.25 if mode=='angle' else .72
        workflow['9']['inputs']['denoise']=.76 if mode=='angle' else .55
    response = requests.post(COMFY+'/prompt', json={'prompt': workflow}, timeout=20)
    if not response.ok:
        raise ValueError('ComfyUI 拒绝工作流，请检查模型文件名及节点版本')
    task = response.json()['prompt_id']
    job['message'] = '正在绘制设计稿…' if mode else '正在渲染面料与光影…'
    deadline = time.monotonic()+600
    while time.monotonic()<deadline:
        history = requests.get(COMFY+'/history/'+task, timeout=10).json().get(task)
        if history:
            if history['status']['status_str']=='error':
                raise ValueError('渲染失败，请查看 ComfyUI 控制台和显存占用')
            output = history['outputs']['11']['images'][0]
            response = requests.get(COMFY+'/view', params=output, timeout=30)
            response.raise_for_status()
            return response.content
        time.sleep(1)
    raise ValueError('渲染超时，请检查 ComfyUI 队列')


class GenerationError(Exception):
    """A user-facing error; never forward provider response bodies to the browser."""


def check_response(response):
    if not 200<=response.status_code<300:
        info={401:'生成服务认证失败，请联系管理员',403:'当前生成服务不可用，请联系管理员',404:'生成服务暂不可用',
              400:'服务无法处理图片，请检查参考图或联系管理员',429:'生成服务繁忙或额度不足',
              422:'图片或请求格式不兼容'}
        raise GenerationError(info.get(response.status_code,'服务请求失败')+f'（{response.status_code}）')


def fashn_tryon(job,images,category):
    headers={'Authorization':'Bearer '+FASHN_KEY}
    def uri(key):
        return 'data:image/png;base64,'+base64.b64encode(images[key]).decode('ascii')
    job['message']='正在分析人物姿态与服装轮廓…'
    inputs={'model_image':uri('person'),'garment_image':uri('garment'),
            'category':{'upper_body':'tops','dresses':'one-pieces'}.get(category,'bottoms'),
            'garment_photo_type':'flat-lay','mode':'quality','return_base64':True,'output_format':'png'}
    response=requests.post('https://api.fashn.ai/v1/run',headers=headers,timeout=60,allow_redirects=False,
                           json={'model_name':'tryon-v1.6','inputs':inputs})
    check_response(response)
    task=response.json().get('id')
    if not task:
        raise GenerationError('试穿任务提交失败')
    deadline=time.monotonic()+420
    while time.monotonic()<deadline:
        response=requests.get('https://api.fashn.ai/v1/status/'+task,headers=headers,timeout=25,allow_redirects=False)
        check_response(response)
        data=response.json()
        if data.get('status')=='completed':
            value=data['output'][0]
            if isinstance(value,str) and value.startswith('data:'):
                return base64.b64decode(value.split(',',1)[1],validate=True)
            url=urlsplit(value)
            if url.scheme!='https' or url.hostname!='cdn.fashn.ai':
                raise GenerationError('试穿服务未返回可用图片')
            response=requests.get(value,timeout=60,allow_redirects=False)
            check_response(response)
            return response.content
        if data.get('status') in ('failed','canceled','cancelled') or data.get('error'):
            raise GenerationError('未能完成试穿，请使用清晰的正面人物照和完整成衣图')
        if data.get('status')=='processing':
            job['message']='正在生成穿着效果与自然褶皱…'
        time.sleep(1.5)
    raise GenerationError('试穿超时，请稍后重试')


def response_image(headers,kind,references,prompt):
    content=[{'type':'input_text','text':'Use the image generation tool to produce a single image. '+prompt}]
    for image in references:
        content.append({'type':'input_image','image_url':'data:image/png;base64,'+base64.b64encode(image).decode('ascii')})
    payload={'model':IMAGE_MODEL,'store':False,'input':[{'role':'user','content':content}],
             'tools':[{'type':'image_generation','output_format':'png','quality':'medium',
                       'size':'1024x1024' if kind=='artwork' else '1024x1536'}],
             'tool_choice':{'type':'image_generation'}}
    response=requests.post(IMAGE_BASE+'/responses',headers=headers,json=payload,allow_redirects=False,timeout=(15,420))
    check_response(response)
    data=response.json()
    if data.get('status')=='completed':
        for item in data.get('output',[]):
            if item.get('type')=='image_generation_call' and item.get('result'):
                return base64.b64decode(item['result'].split(',',1)[-1],validate=True)
    raise GenerationError('模型未返回生成图片，请检查图像工具是否可用或调整设计描述')


def remote_edit(job,kind,images,prompt):
    global _edit_state
    headers={'Authorization':'Bearer '+IMAGE_KEY}
    keys={'artwork':['draft'],'render':['draft','lineart'],'tryon':['person','garment']}[kind]
    job['message']={'artwork':'正在绘制设计稿…','render':'正在生成写实成衣…','tryon':'正在合成试穿图…'}[kind]
    if IMAGE_PROTOCOL=='responses':
        return response_image(headers,kind,[images[key] for key in keys],prompt)
    files=[('image' if len(keys)==1 else 'image[]',(key+'.png',images[key],'image/png')) for key in keys]
    models=[IMAGE_MODEL]
    if AUTOBITS and IMAGE_FALLBACK and IMAGE_FALLBACK!=IMAGE_MODEL:
        models.append(IMAGE_FALLBACK)
    for model in models:
        response=requests.post(IMAGE_BASE+'/images/edits',headers=headers,files=files,
                               data={'model':model,'prompt':prompt,'n':1},allow_redirects=False,timeout=(15,420))
        if AUTOBITS and response.status_code==403:
            try:
                code=str(response.json()['error']['code'])
            except (KeyError,TypeError,ValueError):
                code=''
            if code=='20010':
                if model!=models[-1]:
                    job['message']='主模型暂时无可用供给，正在切换备用模型…'
                    continue
                _edit_state=(time.monotonic()+90,'no_supply')
                raise GenerationError('图像模型暂无可用供给，请稍后重试（20010）')
        check_response(response)
        break
    data=response.json()['data'][0]
    if data.get('b64_json'):
        return base64.b64decode(data['b64_json'])
    if urlsplit(data.get('url','')).scheme=='https':
        image=requests.get(data['url'],timeout=60,allow_redirects=False)
        check_response(image)
        return image.content
    raise ValueError('接口没有返回图片，请确认选择了图片编辑模型')


def instruction(kind,category,material,lighting,options):
    mode,desc,angle,colors=options
    if kind=='tryon':
        return (f'Photorealistic virtual try-on. Image 1 is the person and camera reference. Image 2 is the exact {CATEGORIES[category]} to wear. '
                'Replace the original garment completely, including its old hem. Retain identity, face, hair, pose, body proportions, hands, background, framing and unrelated garments. '
                'Construct the garment around the body in perspective. Follow shoulders and arms, preserve foreground hair and hands, add realistic contact shadows and gravity folds. '
                'Keep the cut, hem length, color blocking, exact print scale and all embellishments. No pasted flat overlay, no collage. Output a single photograph.')
    if mode:
        style={'draft':'delicate graphite pencil concept sketch with clean contour lines, no color',
               'final':'refined hand-painted couture fashion illustration, rich watercolor, fine ink details, dimensional folds',
               'angle':'orthographic fashion illustration matching the original design and colors, rotated from the supplied front view'}[mode]
        return (f'{style}. Single {CATEGORIES[category]}, {angle} view only. Preserve the reference silhouette, proportions and hand edits except for requested changes. '
                f'Keep centered with full hem visible, plain white paper, no annotations or labels. Designer instructions: {desc}')
    style='flat lay' if lighting else 'ghost mannequin'
    return (f'Front view of one {CATEGORIES[category]}, {FABRICS[material]}, {style}, neutral studio lighting, pure white background. '
            'Translate image 1 from fashion drawing to a product photograph without redesigning it. Image 2 is a construction guide only. '
            'Preserve outline, neckline, sleeve length, waist position, hem width and asymmetry, train length, print placement, bows, feathers and embroidery. '
            'Keep original hue and lightness. Change only material microtexture, drape and lighting. No new trims, belts, pockets, jewelry or extra panels. '
            f'No person, mannequin parts, drawing marks, text or composite. Show the full piece with margins. Color references: {colors}.')


def infer(job, kind, images, category, material, lighting, options):
    global _edit_state
    try:
        prompt=instruction(kind,category,material,lighting,options)
        if kind=='tryon' and TRYON_ENGINE=='fashn':
            output=fashn_tryon(job,images,category)
        elif (kind=='tryon' and TRYON_ENGINE=='edit') or (kind!='tryon' and IMAGE_KEY):
            output=remote_edit(job,kind,images,prompt)
        elif kind in ('render','artwork'):
            output = render(job, images, category, material, lighting,prompt,options[0])
        else:
            job['message'] = '正在解析服装区域与拟合人体姿态…'
            mask_category='lower_body' if category=='pants' else category
            response = requests.post(CAT+'/tryon', data={'category':mask_category, 'dilation':6},
                                     files={k:(k+'.png',v,'image/png') for k,v in images.items()}, timeout=600)
            response.raise_for_status()
            output = response.content
        buf = io.BytesIO()
        image=Image.open(io.BytesIO(output)).convert('RGB')
        if kind in ('render','tryon'):
            from PIL import ImageChops
            for key in images:
                ref=Image.open(io.BytesIO(images[key])).convert('RGB')
                if ref.size==image.size and ImageChops.difference(image,ref).getbbox() is None:
                    raise GenerationError('生成服务返回了输入原图，请重试')
        image.save(buf,'PNG')
        if IMAGE_KEY and (kind!='tryon' or TRYON_ENGINE=='edit'):
            _edit_state=(time.monotonic()+300,'verified')
        job['src'] = 'data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()
    except requests.RequestException:
        job['error']='无法连接图片服务或请求超时，请检查地址与网络'
    except GenerationError as err:
        job['error'] = str(err)[:140]
    except Exception:
        app.logger.exception('Image generation failed')
        job['error'] = '推理失败，请检查模型服务与运行日志'
    finally:
        job['finished'] = time.time()


@app.post('/api/<kind>')
def submit(kind):
    if kind not in ('render','tryon','artwork'):
        abort(404)
    if request.headers.get('Origin') not in (None,request.host_url.rstrip('/')):
        abort(403)
    category = request.form.get('category')
    material = request.form.get('material',type=int)
    if category not in CATEGORIES or material not in range(len(FABRICS)):
        return {'error':'缺少品类或材质'},400
    mode=request.form.get('mode','') if kind=='artwork' else ''
    if kind=='artwork' and mode not in ('draft','final','angle'):
        return {'error':'画稿阶段无效'},400
    angle=request.form.get('angle','front')
    if angle not in ('front','side','back'):
        return {'error':'视角无效'},400
    options=(mode,request.form.get('description','')[:1200],angle,request.form.get('colors','')[:40])
    if {'endpoint','model','apiKey'} & request.form.keys() or 'X-Image-Key' in request.headers:
        return {'error':'请刷新页面后重试'},400
    if kind=='tryon' and ((TRYON_ENGINE=='edit' and not IMAGE_KEY) or (TRYON_ENGINE=='fashn' and not FASHN_KEY)):
        return {'error':'试穿服务暂不可用'},503
    if IMAGE_KEY and (kind!='tryon' or TRYON_ENGINE=='edit') and image_status()=='unauthorized':
        return {'error':'生成服务认证失败，请联系管理员'},503
    keys = ['lineart','draft'] if kind!='tryon' else ['person','garment']
    images = {}
    for key in keys:
        if key not in request.files:
            return {'error':'缺少输入图片'},400
        data = request.files[key].read()
        try:
            im = Image.open(io.BytesIO(data))
            if im.format!='PNG' or max(im.size)>2048 or (key!='person' and im.size!=(1024,1024)):
                raise ValueError
            im.verify()
        except (ValueError, OSError, Image.DecompressionBombError):
            return {'error':'图片格式或大小错误'},400
        images[key]=data
    ident = secrets.token_hex(16)
    jobs[ident] = job = {'message':'等待生成…'}
    worker.submit(infer,job,kind,images,category,material,request.form.get('lighting')=='1',options)
    expiry = threading.Timer(1200, jobs.pop, args=(ident,None))
    expiry.daemon=True
    expiry.start()
    return {'id':ident},202


@app.get('/api/jobs/<ident>')
def progress(ident):
    job = jobs.get(ident)
    if job is None:
        return {'error':'任务已过期'},404
    return job.copy()


if __name__=='__main__':
    if not os.getenv('NO_BROWSER'):
        threading.Timer(1,webbrowser.open,args=('http://127.0.0.1:5188',)).start()
    app.run(host='127.0.0.1',port=5188,threaded=True)
