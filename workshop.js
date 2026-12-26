let group=0,workshop=false;
const otherStrokes=()=>d.strokes.filter(s=>(s.angle||0)!==d.angle);
async function hydrate(item){
  d={...structuredClone(initial),...item};group=Math.floor(d.body/6);
  // The retired pocket was stored as detail=4, outside the editable ornaments.
  // Keep the old choice reversible without drawing it over every new outfit.
  if(d.detail===4&&item.pocketVisible===undefined)d.pocketVisible=false;
  if(d.detail===1){
    d.detail=0;
    d.ornaments=[...d.ornaments,{kind:0,angle:0,x:512,y:304,size:144,rotation:0,color:ribbonDefault,gemColor:'#fff6e9',shade:0}];
  }
  if(!item.prints&&item.print>=0)d.prints['0:all']={kind:item.print,image:item.image,x:item.px,y:item.py,scale:item.scale};
  selectedGem=-1;await loadDecor();
  workshop=!!plate();
  if(d.image)art.print=await load(d.image);
  await Promise.all(Object.entries(d.plates).map(async ([n,p])=>{art['plate'+n]=await load(p.src)}));
}
function changeCategory(category){
  const body=['upper_body','pants'].includes(category)?Math.min(d.body,5):d.body;
  const [neck,sleeve]=category==='upper_body'?topCuts[body]:looks[body].slice(1);
  group=Math.floor(body/6);update({body,category,neck,sleeve,scope:['dresses','upper_body'].includes(category)?'bodice':'skirt'});
}
function brushControls(){
  const i=['pen','erase','cut'].indexOf(tool);
  return `<h2>${angleNames[d.angle]} · 修改细节</h2><div class="spaced">${tabs('draw',['画笔','橡皮','擦底稿'],i)}</div>
  ${range('size',i?'橡皮大小':'画笔粗细',size,1,100,' px')}${!i?`<h3>画笔颜色</h3>${colorInput(pen,true)}`:''}
  <div class="tip padded">${['在画稿上勾线、添加图案。修改只应用于当前视角。','擦除新增笔迹，保留底稿。','擦除当前视角的底稿和笔迹，再用画笔补上新细节。'][i]}</div>
  ${button('clear',icon('rotate-ccw')+'还原本视角笔迹与擦除','','outline',!strokes().length)}${button('finish','完成修改','','primary wide')}`;
}
function workshopPanel(){
  const p=plate(),ready=!!backend.render;
  return `<div class="between"><h2>画稿创作</h2><small>${angleNames[d.angle]}</small></div>
  ${button('upload:art',icon('image-up')+`上传${angleNames[d.angle]}画稿`,'','dropArt')}
  <p class="hint">${p?'底稿：'+p.label:'也可以直接用当前设计作为底稿'}</p>
  <label class="promptLabel" for="description">设计描述</label>
  <textarea id="description" maxlength="1200" placeholder="例如：保留收腰轮廓，改成雾蓝色桑蚕丝，裙摆加金色刺绣。"></textarea>
  <div class="tags">${['雾蓝色','金色刺绣','薄纱','鱼尾裙'].map((tag,i)=>button('tag:'+i,tag)).join('')}</div>
  <div class="between engine"><small>${ready?'AI 绘制':'本地处理 · AI 暂不可用'}</small>${button('check',icon('refresh-cw')+'刷新','','magic')}</div>
  <div class="row create">${button('artwork:draft',ready?'生成草稿':'提取线稿','','outline')}${button('artwork:final',ready?'精绘画稿':'本地上色','','primary')}</div>
  ${d.angle?button('artwork:angle',icon('rotate-3d')+'从正面生成'+angleNames[d.angle],'','outline',!ready):''}
  <p class="hint">${ready?'生成时会发送当前底稿和描述。生成结果自动存入版本历史。':'本地可提取线条、按颜色词上色。文字改款与视角生成暂不可用。'}</p>
  <div class="block"><h3>画稿细节</h3>${button('tool:pen',icon('pencil')+'手绘修改 / 擦除底稿','','outline')}
  ${button('saveDrawing',icon('bookmark-plus')+'保存画稿版本','','outline')}${p?button('detach','切回拼装版型','','outline'):''}</div>`;
}
document.addEventListener('input',e=>{if(e.target.id==='description'){d.prompt=e.target.value;save()}});

function drawPlate(c,p){
  const im=art['plate'+d.angle];fitPhoto(c,im);
  if(p.colors.some((col,j)=>col!==d.colors[j])){
    const frame=c.getImageData(0,0,1024,1024),a=frame.data,cols=d.colors.map(rgb);
    for(let i=0;i<a.length;i+=4){
      if(!a[i+3])continue;
      const light=(a[i]*.3+a[i+1]*.59+a[i+2]*.11)/255;
      const slot=a[i]>a[i+2]+30&&a[i+1]>a[i+2]+10?2:light>.75?1:0;
      if(p.colors[slot]===d.colors[slot])continue;
      for(let j=0;j<3;j++)a[i+j]=light<.58?cols[slot][j]*light/.58:cols[slot][j]+(255-cols[slot][j])*(light-.58)/.42;
    }
    c.putImageData(frame,0,0);
  }
  colorize();
}

// Remove connected paper around a drawing, preserving enclosed pale fabric.
function cleanPaper(source){
  const out=make(),c=ctx(out);fitPhoto(c,source);
  const im=c.getImageData(0,0,1024,1024),a=im.data,queue=new Uint32Array(1024*1024),seen=new Uint8Array(queue.length);
  let read=0,end=0;
  function visit(pos){
    if(seen[pos])return;seen[pos]=1;const i=pos*4;
    if(a[i+3]&&Math.min(a[i],a[i+1],a[i+2])<233)return;
    a[i+3]=0;queue[end++]=pos;
  }
  for(let i=0;i<1024;i++){visit(i);visit(1023*1024+i);visit(i*1024);visit(i*1024+1023)}
  while(read<end){const n=queue[read++];if(n%1024)visit(n-1);if(n%1024<1023)visit(n+1);if(n>=1024)visit(n-1024);if(n<1023*1024)visit(n+1024)}
  c.putImageData(im,0,0);return out;
}
async function applyPlate(source,label){
  const im=cleanPaper(source),src=im.toDataURL();
  art['plate'+d.angle]=im;workshop=true;tool='select';view=0;
  update({plates:{...d.plates,[d.angle]:{src,label,colors:d.colors.slice()}},strokes:otherStrokes(),prints:Object.fromEntries(Object.entries(d.prints).filter(([key])=>!key.startsWith(d.angle+':'))),ornaments:d.ornaments.filter(g=>g.angle!==d.angle),scope:'all',print:-1});
  await saveDrawing(label);
}
async function importArtwork(t){await applyPlate(t,'上传原稿');toast('已将原稿存入版本历史，可以开始修改')}
async function saveDrawing(label){
  if(!db)return;
  const versions=await get('versions')||[],id=Date.now();
  put('design-'+id,d);versions.unshift({id,label:angleNames[d.angle]+' · '+label,src:flat(false,true).toDataURL('image/webp',.94)});put('versions',versions);
}
function localDrawing(mode){
  const image=flat(),c=ctx(image),pix=c.getImageData(0,0,1024,1024),a=pix.data;
  const dict={'雾蓝':'#82aaca','宝蓝':'#334a9c','深蓝':'#29395a','蓝':'#588abe','酒红':'#96294a','红':'#c63d48','粉':'#df91ae','紫':'#a086c1','墨绿':'#1d6256','绿':'#6a9c78','香槟':'#daba82','金':'#c59a4a','黄':'#e1bc4a','黑':'#282739','白':'#eee7d4'};
  const key=Object.keys(dict).find(k=>d.prompt.includes(k)),col=rgb(dict[key]||d.colors[0]);
  const luminance=new Uint8Array(a.length/4);
  for(let j=0;j<luminance.length;j++){const i=j*4;luminance[j]=a[i+3]?a[i]*.299+a[i+1]*.587+a[i+2]*.114:255}
  for(let j=0;j<luminance.length;j++){
    const i=j*4;if(!a[i+3])continue;
    const light=luminance[j],edge=Math.max(0,...[-1024,1024,-1,1].map(k=>(luminance[j+k]??255)-light));
    if(mode==='draft'){
      const shade=Math.max(24,238-edge*2.65-(255-light)*.34);
      a[i]=a[i+1]=a[i+2]=shade;
    }else{
      const wash=.76+.15*Math.cos(i%4096/120)+.09*Math.sin(j/31000);
      for(let k=0;k<3;k++)a[i+k]=(col[k]*.83+light*.17)*wash*Math.min(1,light/133)-edge*.46;
    }
  }
  c.putImageData(pix,0,0);return image;
}
async function artwork(mode){
  const ai=backend.render;
  if(mode==='angle'&&!ai)return;
  if(!ai){
    await applyPlate(localDrawing(mode),mode==='draft'?'本地草稿':'本地着色');
    toast(mode==='draft'?'已提取草稿，可继续修改':'已按颜色词本地着色');return;
  }
  await generate(mode);
}
async function workshopAction(a,i,v){
  switch(a){
    case 'finish':workshop=workshop||!!plate();chooseTool('select');break;
    case 'tag':d.prompt=(d.prompt?d.prompt+'，':'')+['雾蓝色','金色刺绣','薄纱','鱼尾裙'][i];$('#description').value=d.prompt;save();break;
    case 'saveDrawing':await saveDrawing('手绘修改');toast('已保存到版本历史');break;
    case 'artwork':await artwork(v);break;
    case 'detach':{const plates={...d.plates};delete plates[d.angle];workshop=false;update({plates,strokes:otherStrokes()});break}
    case 'library':showColors(v==='pen');break;
    default:return false;
  }
  return true;
}

const families=['玫瑰粉','胭脂红','珊瑚橙','香槟金','橄榄绿','翡翠绿','孔雀青','雾霾蓝','宝石蓝','薰衣紫','摩卡棕','黑白灰'];
const familyBase=['#d3669a','#c32a40','#ea7041','#dfac36','#929c3b','#3b9864','#288f96','#558bbc','#3449ad','#8752b4','#966453','#777777'];
const colorBook=familyBase.map(base=>[.9,.78,.66,.54,.42,.3,.2,.1,0,-.1,-.2,-.3,-.4,-.5,-.63,-.78].map(v=>tint(base,v)));
let recent=JSON.parse(localStorage.getItem('recentColors')||'[]');
function rememberColor(col){
  recent=[col,...recent.filter(c=>c!==col)].slice(0,12);localStorage.setItem('recentColors',JSON.stringify(recent));
}
function showColors(brush){
  const current=brush?pen:d.colors[target];
  const swatch=col=>`<button data-act="${brush?'pen':'color'}:${col}" style="background:${col}" title="${col.toUpperCase()}" aria-label="${col}" class="${current===col?'current':''}"></button>`;
  modal(`色彩库 · ${brush?'画笔':['主色','辅色','点缀色'][target]}`,`<div class="book">${recent.length?`<small>最近使用</small><div class="recent">${recent.map(swatch).join('')}</div>`:''}
    <div class="bookRows">${families.map((name,i)=>`<div class="bookRow"><small>${name}</small>${colorBook[i].map(swatch).join('')}</div>`).join('')}</div>
    <p class="hint">12 个色系 · 192 色　点击色块即可应用到当前设计</p></div>`);
}
function fabricColors(){return `<div class="fabricColors"><div class="between"><h3>${icon('palette')}面料颜色</h3>${toolBtn('resetColors','rotate-ccw','恢复默认配色')}</div>${tabs('target',['主色','辅色','点缀色'],target)}${colorInput(d.colors[target])}</div>`}
