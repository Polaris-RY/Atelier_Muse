// Garment and mannequin dimensions in centimetres. Parameterized rings are
// actual geometry; projected artwork supplies the front and back textiles.
let fittingMode=1,renderer,scene,camera,dummy,turn=0,pitch=0,mag=1,spin=false,spinFrame,bodyOnly=false;
const in3D=()=>step===2&&fittingMode===0;
const avatars=[
  {name:'匀称',shape:[1,1,1,1],hair:0x49302b},
  {name:'梨形',shape:[.96,.97,1.10,.95],hair:0x2d2424},
  {name:'沙漏',shape:[1.07,.91,1.06,1.01],hair:0x633a29},
  {name:'直身',shape:[1.01,1.11,.96,1.07],hair:0x302a30}
];
const avatar=()=>avatars[d.avatar??0];
const skinTones=['#f5d8c2','#dfb394','#bf8666','#925e46','#654238'];
function personSettings(){return {avatar:d.avatar??0,skin:d.skin??1,formStyle:d.formStyle||'model',proportion:d.proportion??0,measure:d.measure&&{...d.measure}}}
// Fashion illustration and measurement views share one set of user inputs.
// Changing the visual proportions must not rewrite a person's measurements.
function fitDimensions(){
  const m=measurements();if(d.proportion===1)return m;
  return {...m,shoulder:m.shoulder*.83,bust:m.bust*.81,waist:m.waist*.8,hip:m.hip*.81};
}
function avatarIcon({shape},i){
  const [b,w,h,s]=shape.map((n,j)=>[11,7,13,14][j]*n**2);
  const hair=['M-6 10Q-6 -1 0 1Q7 0 6 10Q2 6 2 4Q0 9 -6 10','M-6 17Q-10 1 0 1Q10 1 6 17L4 6L-5 8Z','M-5 9Q-8 1 0 2Q7 0 6 10L0 5Z','M-6 13Q-9 0 1 2Q8 2 6 10L-2 6Z'][i];
  return `<svg viewBox="-26 0 52 106" aria-hidden="true"><ellipse cy="9" rx="5.6" ry="7" fill="#d5ad96"/><path d="${hair}" fill="#60463c"/><path d="M-3 14L-3 19L-${s} 23L-21 56M3 14V19L${s} 23L21 56" stroke="#d5ad96" stroke-width="4" stroke-linecap="round" fill="none"/><path fill="currentColor" d="M-${s*.68} 19Q0 26 ${s*.68} 19L${b} 30Q${w-1} 37 ${w} 42Q${h} 48 ${h} 56L10 81L8 103H4L1 60H-1L-4 103H-8L-10 81L-${h} 56Q-${h} 48 -${w} 42Q-${w-1} 37 -${b} 30Z"/></svg>`;
}
const bounds={height:['身高',140,205],weight:['体重',35,145],bust:['胸围',65,146],waist:['腰围',48,140],hip:['臀围',72,156],shoulder:['肩宽',30,56]};
const limit=(n,l,h)=>Math.max(l,Math.min(n,h));
function estimate(height,weight){
  const [b,w,h,s]=avatar().shape;
  const factor=Math.sqrt(weight*165/height/55),proportions={height,weight,bust:85*factor*b,waist:68*factor*w,hip:93*factor*h,shoulder:37*s*(.55*height/165+.45*factor)};
  for(const [key,[,min,max]] of Object.entries(bounds))proportions[key]=limit(Math.round(proportions[key]),min,max);
  return proportions;
}
function measurements(){return d.measure??=estimate(165,55)}
function measurementPanel(){
  const m=measurements();
  return `<div class="between"><h2>选择人物</h2>${toolBtn('bodyReset','rotate-ccw','重置尺寸')}</div>
  <div class="avatars">${avatars.map((v,i)=>button('avatar:'+i,avatarIcon(v,i)+v.name,'',v===avatar()?'chosen':'')).join('')}</div>
  ${tabs('formStyle',['人物模特','裁缝人台'],+(d.formStyle==='linen'))}
  <div class="proportion">${tabs('proportion',['时装比例','尺寸比例'],d.proportion??0)}</div>
  <small>${d.proportion===1?'按输入围度估算，不做时装化修饰。':'修长展示，保留你填写的实际尺寸。'}</small>
  <div class="tones" style="margin-top:12px">${d.formStyle==='linen'?'亚麻色人台 · 无面部细节':'肤色'+skinTones.map((v,i)=>`<button style="background:${v}" data-act="tone:${i}" aria-label="肤色 ${i+1}" aria-pressed="${i===(d.skin??1)}"></button>`).join('')}</div>
  <div class="between"><h3>${icon('ruler')}身高与体重</h3></div>
  ${Object.entries(bounds).map(([k,[title,min,max]],i)=>`${i===2?'<div class="block between"><h3>体型微调</h3>'+button('estimate','重新估算','','magic')+'</div>':''}<div class="measure"><label>${title}<span><input type="number" min="${min}" max="${max}" value="${m[k]}" data-number="${k}" aria-label="${title}"> ${k==='weight'?'kg':'cm'}</span></label><input type="range" aria-label="调节${title}" min="${min}" max="${max}" value="${m[k]}" data-measure="${k}"></div>`).join('')}
  <p class="hint">换人物、改身高或体重会重新估算围度。建议最后填写实测值。</p>${button('step:0',icon('arrow-left')+'返回设计','','outline')}`;
}
function adjustMeasure(k,v){
  const m=measurements();m[k]=limit(Math.round(v),bounds[k][1],bounds[k][2]);
  if(k==='height'||k==='weight')d.measure=estimate(m.height,m.weight);
  for(const [key,value] of Object.entries(d.measure)){
    $(`[data-number=${key}]`).value=value;$(`[data-measure=${key}]`).value=value;
  }
  save();buildModel();updateBodySummary();
}
document.addEventListener('input',e=>{if(e.target.dataset.measure)adjustMeasure(e.target.dataset.measure,+e.target.value)});
document.addEventListener('change',e=>{if(e.target.dataset.number)adjustMeasure(e.target.dataset.number,+e.target.value)});
function fittingTabs(){return `<div class="segment top">${button('fitting:1','AI 真人试穿','',fittingMode?'on':'')}${button('fitting:0','3D 示意','',!fittingMode?'on':'')}</div>`}
function fittingAction(a,i){
  switch(a){
    case 'show3d':fittingMode=0;openBodyEditor();changeStep(2,true);break;
    case 'avatar':{
      const {height,weight}=measurements();d.avatar=i;d.measure=estimate(height,weight);
      openBodyEditor();save();render();break;
    }
    case 'tone':d.skin=i;save();render();break;
    case 'formStyle':d.formStyle=i?'linen':'model';save();render();break;
    case 'proportion':d.proportion=i;save();render();break;
    case 'wear':bodyOnly=false;closePanels();stopSpin();turn=pitch=0;mag=1;save();render();break;
    case 'fitting':stopSpin();fittingMode=i;setZoom(0);render();$('#right .scroll').scrollTop=$('#left .scroll').scrollTop=0;break;
    case 'turn':stopSpin();turn=[0,Math.PI/4,Math.PI/2,Math.PI][i];pitch=0;render3d();break;
    case 'spin':autoplay();break;
    case 'bodyOnly':if(i)openBodyEditor();else bodyOnly=false;render();break;
    case 'estimate':case 'bodyReset':d.measure=a==='estimate'?estimate(measurements().height,measurements().weight):estimate(165,55);save();render();break;
    case 'magnify':mag=i?limit(mag+i/100,.5,2.6):1;render3d();break;
    case 'save3d':savePreview(2,true).then(()=>toast('3D 视图已保存'));break;
    case 'proof':showProof();break;
    case 'downloadProof':download($('#proofCanvas'),'原稿与成衣对照');dialog.close();break;
    default:return false;
  }return true;
}
function toggleFitting(){
  const active=in3D();$('#fitting').hidden=$('#threeTools').hidden=!active;
  $('#viewport').hidden=$('#zoom').hidden=active;
  if(!active){stopSpin();$('#sculpt')?.remove();return}
  $('#threeTools').innerHTML=toolBtn('magnify:-15','minus','缩小人台')+button('magnify:0','全身')+toolBtn('magnify:15','plus','放大人台')+'<hr>'+toolBtn('turn:0','rotate-ccw','恢复正面')+toolBtn('expand','maximize','全屏');
  try{buildModel();setupSculpt();updateBodySummary()}catch(e){console.error(e);$('#fitting').innerHTML='<p class="tip">3D 预览无法启动，请开启浏览器硬件加速，或切换到照片试穿。</p>'}
}
function openBodyEditor(){stopSpin();bodyOnly=true;turn=pitch=0;mag=1}
function updateBodySummary(){
  const m=measurements(),el=$('#bodySummary');if(el)el.textContent=`${avatar().name} · ${m.height} cm / ${m.weight} kg`;
  for(const handle of document.querySelectorAll('#sculpt button')){
    const key=handle.dataset.sculpt;handle.textContent=bounds[key][0]+' '+m[key]+' cm';
  }
}
const markers={shoulder:[.164,2],bust:[.22,5.37],waist:[.31,5.55],hip:[.425,5.56]};
function positionHandles(){
  const layer=$('#sculpt');if(!layer)return;
  layer.hidden=Math.abs(Math.sin(turn/2))>.08||Math.abs(pitch)>.1||spin||mag>1.3;
  if(layer.hidden)return;
  const m=fitDimensions(),w=layer.clientWidth,h=layer.clientHeight;
  for(const handle of layer.children){
    const key=handle.dataset.sculpt,[t,divisor]=markers[key],left=key==='shoulder'||key==='waist';
    const p=new THREE.Vector3((left?-1:1)*m[key]/divisor,m.height*(1-t),0).project(camera);
    const x=(p.x+1)*w/2,y=(1-p.y)*h/2;
    handle.style.top=y+'px';handle.style.left=limit(left?x-handle.offsetWidth-22:x+22,4,w-handle.offsetWidth-4)+'px';
  }
}
function setupSculpt(){
  $('#sculpt')?.remove();if(!bodyOnly)return;
  const layer=document.createElement('div');layer.id='sculpt';$('#stage').append(layer);
  for(const key of Object.keys(markers)){
    const handle=document.createElement('button');handle.dataset.sculpt=key;handle.title='左右拖动调整'+bounds[key][0];
    const direction=key==='shoulder'||key==='waist'?-1:1;handle.className=direction<0?'leftHandle':'rightHandle';
    handle.onpointerdown=e=>{
      e.preventDefault();handle.setPointerCapture(e.pointerId);const start=e.clientX,original=measurements()[key];
      handle.onpointermove=ev=>adjustMeasure(key,original+direction*(ev.clientX-start)*(key==='shoulder'?.18:.37));
    };
    handle.onlostpointercapture=()=>handle.onpointermove=null;
    handle.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key))adjustMeasure(key,measurements()[key]+(e.key==='ArrowRight'?1:-1))};
    layer.append(handle);
  }
  updateBodySummary();positionHandles();
}
function showroomPanel(){
  return `<h2>${icon(bodyOnly?'person-standing':'box')}${bodyOnly?'塑造人物':'成衣展示'}</h2><p class="tip padded" id="bodySummary"></p>
    ${tabs('bodyOnly',['穿着效果','调整人物'],+bodyOnly)}
    ${bodyOnly?'<p class="hint">在正面向外拖动尺寸标签可以加宽，向内拖动可以收窄。拖动人物可旋转，点「正面」回到调整状态。</p>':''}
    <div class="block"><h3>观察角度</h3><div class="angleGrid">${['正面','斜侧','侧面','背面'].map((name,i)=>button('turn:'+i,name,'','outline')).join('')}</div>
    ${button('spin',icon(spin?'pause':'rotate-3d')+(spin?'暂停旋转':'360° 旋转'),'','outline')}
    <p class="hint">拖动人台自由旋转，滚轮缩放。身高体重仅估算比例，衣服按当前版型贴合展示，不预测真实松紧。</p></div>
    <div class="block"><h3>${categories[d.category]} · ${materials[d.material]}</h3>${bodyOnly?'':button('proof',icon('columns-3')+'原稿对照','','outline')}<img class="thumb sampleDesign" src="${product().toDataURL('image/webp')}" alt="正面设计"><small>${plate()?'上传稿按所选基础款贴图':'当前款式的三维示意'} · ${result?'AI 成衣':'设计配色'}</small></div>
    ${button('step:0',icon('scissors')+'保留人物，去改款','','outline')}${button('save3d',icon('bookmark-plus')+'保存展示版本','','outline')}`;
}
function ensureScene(){
  if(renderer)return;
  const box=$('#fitting');renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));box.append(renderer.domElement);
  scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-100,100,100,-100,.1,1300);
  scene.add(new THREE.HemisphereLight(0xfffbf6,0xe4d9e2,1.92));
  for(const [x,y,z,power] of [[-120,140,160,1.55],[120,95,-120,1.05],[130,-10,90,.37]]){
    const l=new THREE.DirectionalLight(0xfffaf2,power);l.position.set(x,y,z);scene.add(l);
  }
  const shadow=make(256),c=ctx(shadow),fade=c.createRadialGradient(128,128,0,128,128,128);fade.addColorStop(0,'#4a30324a');fade.addColorStop(1,'#4a303200');c.fillStyle=fade;c.fillRect(0,0,256,256);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,115),new THREE.MeshBasicMaterial({transparent:true,map:new THREE.CanvasTexture(shadow),depthWrite:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-.8;scene.add(floor);
  let grip;
  box.onpointerdown=e=>{stopSpin();grip=[e.clientX,e.clientY,turn,pitch];box.setPointerCapture(e.pointerId)};
  box.onpointermove=e=>{if(!grip)return;turn=grip[2]+(e.clientX-grip[0])*.012;pitch=limit(grip[3]+(e.clientY-grip[1])*.006,-.48,.54);render3d()};
  box.onlostpointercapture=()=>grip=null;
  new ResizeObserver(()=>{if(in3D())render3d()}).observe(box);
}
function render3d(){
  if(!dummy||!in3D())return;
  const w=$('#fitting').clientWidth,h=$('#fitting').clientHeight;if(!w||!h)return;
  const height=measurements().height,s=Math.max(height*.605,modelWidth*h/w)/mag;
  if(renderer.domElement.clientWidth!==w||renderer.domElement.clientHeight!==h)renderer.setSize(w,h);
  Object.assign(camera,{left:-s*w/h,right:s*w/h,top:s,bottom:-s});camera.updateProjectionMatrix();
  const angle=.055+pitch,center=height*(d.formStyle==='linen'?.425:.47);camera.position.set(0,center+400*Math.sin(angle),400*Math.cos(angle));camera.lookAt(0,center,0);
  dummy.rotation.y=turn;renderer.render(scene,camera);positionHandles();
}
let modelWidth=55;
function stopSpin(){spin=false;cancelAnimationFrame(spinFrame);const el=$('[data-act=spin]');if(el){el.innerHTML=icon('rotate-3d')+'360° 旋转';refresh()}}
function autoplay(){if(spin)return stopSpin();spin=true;render();let last=performance.now();function frame(t){if(!spin||!in3D())return;turn+=(t-last)*.00057;last=t;render3d();spinFrame=requestAnimationFrame(frame)}spinFrame=requestAnimationFrame(frame)}
function snapshot(){
  render3d();const source=renderer.domElement,ratio=renderer.getPixelRatio();
  renderer.setPixelRatio(1800/Math.max(source.clientWidth,source.clientHeight));renderer.render(scene,camera);
  const t=make(source.width,source.height),c=ctx(t);c.fillStyle='#f9f6f2';c.fillRect(0,0,t.width,t.height);c.drawImage(source,0,0);
  renderer.setPixelRatio(ratio);render3d();return t;
}
function showProof(){
  stopSpin();
  const original={turn,pitch,mag},w=980,h=1550;
  const proof=make(w*3,h+185),c=ctx(proof);
  c.fillStyle='#f9f6f2';c.fillRect(0,0,proof.width,proof.height);
  function column(image,i,title){
    c.save();c.translate(i*w,0);c.beginPath();c.rect(0,0,w,h);c.clip();
    const scale=h/image.height;c.drawImage(image,(w-image.width*scale)/2,0,image.width*scale,h);c.restore();
    c.fillStyle='#623e4c';c.textAlign='center';c.font='38px Microsoft YaHei';c.fillText(title,w*(i+.5),h+43);
  }
  const size=renderer.getSize(new THREE.Vector2()),ratio=renderer.getPixelRatio();
  try{
    // Render all three panels at the same scale, independent of the screen size.
    const height=measurements().height,frame=Math.max(height*.605,modelWidth*h/w);
    const design=make(w,h),g=ctx(design),scale=h*height/(2*frame*965);
    g.translate(w/2-512*scale,h/2-522*scale);g.scale(scale,scale);
    g.drawImage(form,0,0);g.drawImage(flat(),0,0);column(design,0,'平面原稿');
    pitch=0;mag=1;render3d();
    Object.assign(camera,{left:-frame*w/h,right:frame*w/h,top:frame,bottom:-frame});camera.updateProjectionMatrix();
    renderer.setPixelRatio(1);renderer.setSize(w,h,false);
    for(const [i,label] of [[1,'正面'],[2,'斜侧']]){
      dummy.rotation.y=(i-1)*Math.PI/4;renderer.render(scene,camera);column(renderer.domElement,i,label);
    }
  }finally{renderer.setSize(size.x,size.y,false);renderer.setPixelRatio(ratio);({turn,pitch,mag}=original);render3d()}
  c.font='28px Microsoft YaHei';c.fillStyle='#856c74';
  const title=d.category==='dresses'&&!plate()?looks[d.body][0]:d.name;
  c.fillText(`${title}    /    ${materials[d.material]}    /    ${d.proportion===1?'尺寸比例':'时装比例'} · 3D 示意`,proof.width/2,h+114,proof.width-140);
  modal('原稿与成衣对照',`<div id="proofSlot"></div>${button('downloadProof',icon('download')+'保存对照图','','primary wide')}`);
  proof.id='proofCanvas';proof.className='full';$('#proofSlot').append(proof);
}
// Sample the two visible panels separately. A row's opaque extent is its
// pattern width; transparent margins are not painted onto the mannequin.
let textileKey='',clothMap,sleeveMap,featherMap;
function textile(){
  const key=JSON.stringify({...d,measure:null,skin:null,avatar:null,formStyle:null});if(key===textileKey&&clothMap?.sourceImage===result)return clothMap;
  clothMap?.dispose();sleeveMap?.dispose();sleeveMap=null;featherMap?.dispose();featherMap=null;
  const tile=make(2048,1024),c=ctx(tile);c.fillStyle=d.colors[0];c.fillRect(0,0,2048,1024);
  const previous=d.angle,pose=d.pose;
  try{
    // Fit from the neutral design; a tilted sketch is not a new pattern.
    d.pose=0;
    for(const side of [0,2]){
      d.angle=side;silhouette();let src=flat();
      if(!plate()&&hasTop()&&d.sleeve){
        if(!side){
          const swatch=make(256,512),s=ctx(swatch);s.fillStyle=d.colors[1];s.fillRect(0,0,256,512);
          const arm=armAxes()[0],len=[0,.29,.32,.98,.53,1][d.sleeve];
          const {left,right}=armStrip(arm,len,t=>19-8*t*len);
          for(let y=0;y<512;y++){
            const j=Math.floor(y*48/512),[x,v]=left[j],w=Math.max(1,right[j][0]-x);
            s.drawImage(src,x,v,w,3,0,y,256,1);
          }
          sleeveMap=new THREE.CanvasTexture(swatch);sleeveMap.colorSpace=THREE.SRGBColorSpace;
        }
        const layer=ctx(src);layer.globalCompositeOperation='destination-out';layer.drawImage(sleevesLayer,0,0);
      }
      if(!side&&result)src=cleanPaper(result);
      if(!side&&!result&&!plate()&&d.neck===8&&hasTop()){
        const feather=make(),g=ctx(feather);
        g.drawImage(src,0,0);
        featherMap=new THREE.CanvasTexture(feather);featherMap.colorSpace=THREE.SRGBColorSpace;
        // The feathers are their own piece; keep them out of the torso UV bounds.
        const torso=ctx(src);torso.save();torso.globalCompositeOperation='destination-out';
        path(torso,'M340 62H585V188L460 206L468 237H340Z','black');torso.restore();
      }
      projectCloth(c,src,side,!!plate()||(!side&&!!result));
    }
  }finally{d.angle=previous;d.pose=pose;silhouette()}
  softenSeams(c);
  clothMap=new THREE.CanvasTexture(tile);clothMap.colorSpace=THREE.SRGBColorSpace;clothMap.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());clothMap.sourceImage=result;textileKey=key;return clothMap;
}
function buildModel(){
  ensureScene();
  if(dummy){scene.remove(dummy);dummy.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})}
  dummy=new THREE.Group();scene.add(dummy);
  const m=fitDimensions(),H=m.height,ratio=H/165,shoulder=m.shoulder/2,hip=m.hip/5.56,bust=m.bust/5.37,waist=m.waist/5.55;
  const base=new THREE.MeshStandardMaterial({color:0x6d6160,roughness:.92});
  const dress=d.category==='dresses',pants=d.category==='pants',lower=dress||d.category==='lower_body';
  const map=bodyOnly?null:textile();
  const textileMaterial=(color,useMap=false)=>new THREE.MeshPhysicalMaterial({color:useMap?0xffffff:color,map:useMap?map:null,side:THREE.DoubleSide,roughness:[.65,.86,.91,.77,.9,.98][d.material],specularIntensity:[.34,.16,.08,.18,.14,.08][d.material],sheen:[.15,.12,.44,.1,.07,.08][d.material],sheenColor:new THREE.Color(d.colors[0]),sheenRoughness:.8,emissive:useMap?0xffffff:0,emissiveMap:useMap?map:null,emissiveIntensity:.12});
  const cloth=textileMaterial(null,true),accent=textileMaterial(d.colors[1]),belt=textileMaterial(d.colors[2]);
  if(sleeveMap&&map){accent.map=sleeveMap;accent.color.set(0xffffff)}
  modelWidth=shoulder+25;
  const add=(g,mat)=>{const o=new THREE.Mesh(g,mat);dummy.add(o);return o};
  // Each row: height fraction from crown, half-width, depth, centre x/z,
  // garment texture y, optional angular displacement.
  function rings(rows,mat,uvPart=0){
    // Duplicate the side seam so no triangle interpolates across the atlas.
    const pos=[],uv=[],idx=[],n=160,stride=n+2;
    rows.forEach(([t,w,z,x=0,cz=0,v=0,offset],j)=>{
      for(let col=0;col<stride;col++){
        const back=col>n/2,i=back?col-1:col;
        const a=i/n*Math.PI*2-Math.PI/2,s=Math.sin(a),co=Math.cos(a),[dr,dy,textureY=v]=offset?offset(a,s,co):[0,0];
        pos.push(x+(w+dr)*s,H*(1-t)-dy,cz+(z+dr)*co);
        const u=(s+1)/2,part=uvPart<0?u*.48:uvPart>0?.52+u*.48:u;
        const uMap=mat===cloth?projectU(back?1-part:part,textureY,back):(back?1-part:part);
        uv.push((Number(back)+uMap)/2,1-textureY/1024);
        if(j&&col&&col!==n/2+1){const k=j*stride+col;idx.push(k-stride-1,k-1,k,k-stride-1,k,k-stride)}
      }
    });
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    const normals=g.attributes.normal,normal=new THREE.Vector3(),other=new THREE.Vector3();
    for(let r=0;r<rows.length;r++)for(const [a,b] of [[0,stride-1],[n/2,n/2+1]]){
      const i=r*stride+a,k=r*stride+b;normal.fromBufferAttribute(normals,i).add(other.fromBufferAttribute(normals,k)).normalize();
      normals.setXYZ(i,normal.x,normal.y,normal.z);normals.setXYZ(k,normal.x,normal.y,normal.z);
    }
    return add(g,mat);
  }
  const skirt=!bodyOnly&&lower?skirtFit(m):null;
  const clearance=skirt?Math.max(0,skirt.radius(Math.min(1,.215/skirt.drop))+2.6-shoulder*.826-7):0;
  const bodyGeometry=mannequin(add,m,clearance);
  if(!bodyOnly&&featherMap)featherShoulder(add,m,featherMap,bodyGeometry);
  const torso=[[.099,5.1,5.4],[.139,5.7,5.7],[.151,shoulder*.7,7],[.163,shoulder*.89,8.1],[.186,shoulder*.86,9],[.22,bust,bust*.8,0,1.5],[.26,bust*.94,bust*.72,0,.9],[.31,waist,waist*.74],[.345,waist+.9,waist*.77],[.389,hip*.94,hip*.68],[.425,hip,hip*.77,0,-1],[.472,hip*.96,hip*.73,0,-.5],[.496,hip*.6,hip*.51]];
  if(!bodyOnly&&hasTop()){
    const end=[.46,.47,.367,.48,.496,.459][d.body],loose=[0,4,0,1.4,6,1][d.body];
    const rows=torso.slice(1,8).map(([t,w,z,x,cz],j)=>[t,w+1.1,z+1.35,0,cz||0,[110,132,153,179,214,247,301][j]]);
    const neck=d.neck;
    if([0,1,8,10].includes(neck))rows.splice(0,3);else if(neck!==5)rows.shift();
    if(neck===0){
      const top=rows[0];top[5]=184;top[1]=shoulder+1.9;
      rows.splice(1,0,[.206,bust+1.25,bust*.8+1.5,0,1.3,207]);
    }
    if(neck===8){rows[0][5]=213;rows[0][1]=bust+1.4;rows[0][2]=bust*.78+1.45;rows[0][4]=1.25}
    // Carry the neckline into the next courses instead of pushing the first
    // row below the second one. This prevents folded-over V and one-shoulder tops.
    const edgeHeight=rows[0][0];
    const neckOffset=(a,s,co)=>{
      const front=Math.max(0,co);
      switch(neck){
        case 1:return 1.6*Math.cos(s*7)*front+.7;
        case 2:case 6:return (neck===2?10:12)*Math.max(0,1-Math.abs(s)*1.5)*front;
        case 3:return 5*front**3;
        case 4:return 6*limit((.66-Math.abs(s))*12,0,1)*front;
        case 5:return 0;
        case 7:case 9:return 4.5*(1-s);
        case 8:return 1.7+1.6*co*co;
        default:return 2*co*co;
      }
    };
    for(const row of rows){
      const fade=Math.max(0,(.269-row[0])/(.269-edgeHeight));
      row[6]=(a,s,co)=>{
        const dy=neckOffset(a,s,co)*fade;
        return [0,dy*ratio,row[5]+(neck===8?0:dy*4.7)];
      };
    }
    if(!dress)for(let j=8;j<12;j++){
      const [t,w,z]=torso[j],u=Math.min(t,end);rows.push([u,w+loose+2,z+loose*.7+2,0,0,301+700*(u-.31)]);if(t>=end)break;
    }
    rings(rows,cloth);
    const [t,w,z,x,cz,v,offset]=rows[0];if(d.trim)rings([[t,w+.16,z+.16,x,cz,v,offset],[t+.003,w+.23,z+.21,x,cz,v,offset]],belt);
    if(neck===0){
      const band=[];
      for(let j=0;j<=16;j++){
        const f=j/16,depth=Math.max(13,bust*.81+2.7);
        band.push([.176+f*.035,shoulder+2.36+.55*Math.sin(Math.PI*f),depth+f,0,1.25,167+f*26,
          (a,s,co)=>[.39*Math.sin(f*17+2*s),Math.max(0,co)**4*(3.3+f*1.1)-s*1.25+.25*Math.sin(3*a)]]);
      }
      rings(band,cloth);const edge=band[0];if(d.trim)rings([edge,[edge[0]+.0024,edge[1]+.16,edge[2]+.2,0,1.25,169,edge[6]]],belt);
    }
  }else if(!bodyOnly)rings(torso.slice(3,10).map(([t,w,z,x,cz])=>[t,w+.6,z+.6,x,cz]),base);
  for(const sign of [-1,1]){
    const armWidth=limit(bust*.28,3.7,7),axis=[.155,.163,.192,.255,.316,.377,.457,.476];
    const arm=axis.map((t,i)=>{const x=sign*armCenter(t,shoulder,clearance),w=[.18,.7,.94,.96,.86,.88,.62,.55][i]*armWidth;return [t,w,w*1.08,x,armDepth(t)]});
    modelWidth=Math.max(modelWidth,Math.abs(arm.at(-1)[3])+7);
    if(!bodyOnly&&hasTop()&&d.sleeve){
      const last=[0,3,3,7,4,7][d.sleeve],puff=[2,3].includes(d.sleeve);
      const sleeve=arm.slice(0,last+1).map(([t,w,z,x,cz],j)=>{const r=1+(puff?4*Math.sin(j/last*Math.PI):0);return [t-.002,w+r,z+r,x,cz,1024*j/last]});
      rings(sleeve,accent);const [t,w,z,x,cz]=sleeve.at(-1);if(d.trim)rings([[t-.008,w+.4,z+.4,x,cz],[t,w+.4,z+.4,x,cz]],belt);
    }
    const leg=[[.411,.42,.59],[.465,.49,.68],[.507,.47,.59],[.594,.39,.45],[.698,.29,.315],[.731,.285,.3],[.797,.32,.37],[.9,.205,.225],[.958,.165,.205]].map(([t,w,z])=>[t,w*hip,z*hip,sign*hip*(.466+.23*(t-.4)),t>.77?-1:0]);
    if(!bodyOnly&&(pants||d.category==='upper_body')){
      const [,h,k,e]=pants?trousers[d.body]:trousers[0],bottom=.31+(h-300)*.00099;
      const rows=leg.filter(([t])=>t<bottom).map(([t,w,z,x,cz])=>[t,Math.max(w+.9,hip*k/90),z+1.5,x,cz,300+(t-.31)*960]);
      rows.push([bottom,Math.max(hip*e/87,rows.at(-1)[1]*.67),Math.max(hip*e/85,rows.at(-1)[2]*.72),sign*hip*.6,0,h]);
      rings(rows,pants?cloth:base,sign);
    }
  }
  if(skirt){
    const row=skirts[d.body],{drop,length,radius,center}=skirt;
    const ringsList=[];
    for(let j=0;j<=156;j++){
      const f=j/156,t=.309+drop*f,w=radius(f);
      const z=Math.max(waist*.78+.6,w*(.79-.19*f))+.45;modelWidth=Math.max(modelWidth,w*1.14);
      const folds=(a,s,co)=>{
        const phase=a*row[6]+.27*Math.sin(3*a+f*2)+.32*f;
        const wave=Math.sin(phase)*(.24+f*.79)+Math.sin(phase*2)*.18;
        const drape=f+.033*Math.sin(a+.7)+.018*Math.cos(3*a);
        const tier=['tiers','flounce','tutu'].includes(row[7])?.74*Math.sin(9*Math.PI*drape):0;
        let raised=0;
        if(row[7]==='tail')raised=325*(1-Math.abs(s)**1.6)*Math.max(0,co);
        if(row[7]==='bias')raised=107.5*(1-s);
        if(row[7]==='petal')raised=45*Math.exp(-8*(s-.26)**2);
        const dy=d.body<6?-(5.5+2*Math.cos(a*3))*Math.abs(s)**4*f**7:0;
        const v=301+(length-raised)*f;
        return [(wave+tier)*Math.sqrt(f)*.65,dy*ratio+f**3*(.42*Math.sin(phase)+.52*Math.sin(3*a))-raised*f*H*drop/length,v];
      };
      ringsList.push([t,w,z,center(f),0,301+length*f,folds]);
    }
    rings(ringsList,cloth);
    const [t,w,z,x,cz,v,fn]=ringsList.at(-1);if(d.trim)rings([[t-.004,w+.2,z+.2,x,cz,v,fn],[t,w+.2,z+.2,x,cz,v,fn]],belt);
  }else if(!bodyOnly){
    const yoke=torso.slice(7).map(([t,w,z,x,cz])=>[t,w+1.2,z+1.3,0,cz||0,301+(t-.31)*905]);
    yoke.push([.505,hip*.35,hip*.43,0,0,480]);rings(yoke,pants?cloth:base);
  }
  render3d();
}
