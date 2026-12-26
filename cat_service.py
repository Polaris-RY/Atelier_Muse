"""Run inside a separate CatVTON Python environment, with its source on PYTHONPATH."""
import io
import os
import threading
import torch
from flask import Flask, request, Response
from PIL import Image, ImageFilter, ImageOps
from model.cloth_masker import AutoMasker
from model.pipeline import CatVTONPipeline

service = Flask(__name__)
service.config['MAX_CONTENT_LENGTH'] = 24 * 1024 * 1024
root = os.environ['CATVTON_WEIGHTS']
masker = AutoMasker(densepose_ckpt=os.path.join(root,'DensePose'), schp_ckpt=os.path.join(root,'SCHP'),device='cuda')
pipeline = CatVTONPipeline(base_ckpt=os.environ['CATVTON_BASE'],attn_ckpt=root,attn_ckpt_version='mix',
                          weight_dtype=torch.float16,use_tf32=True,device='cuda')
lock=threading.Lock()


@service.get('/health')
def health():
    return {'ready':True}


@service.post('/tryon')
@torch.inference_mode()
def tryon():
    types={'upper_body':'upper','lower_body':'lower','dresses':'overall'}
    category = types[request.form['category']]
    dilation=max(0,min(16,int(request.form.get('dilation',6))))
    size=(768,1024)
    def prepare(key):
        im=ImageOps.exif_transpose(Image.open(request.files[key])).convert('RGB')
        return ImageOps.pad(im,size,method=Image.Resampling.LANCZOS,color='white')
    person,cloth=prepare('person'),prepare('garment')
    with lock:
        mask=masker(person,category)['mask'].convert('L')
        mask=mask.filter(ImageFilter.MaxFilter(dilation*2+1)).filter(ImageFilter.GaussianBlur(4))
        output=pipeline(image=person,condition_image=cloth,mask=mask,num_inference_steps=40,
                        guidance_scale=2.5,generator=torch.Generator(device='cuda').manual_seed(42))[0]
    buf=io.BytesIO()
    Image.composite(output,person,mask).save(buf,'PNG')
    return Response(buf.getvalue(),mimetype='image/png')


if __name__=='__main__':
    service.run(host='127.0.0.1',port=5191)
