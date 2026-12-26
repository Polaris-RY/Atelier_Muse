let selectedGem=-1,importSource=null;
const gemNames=['宫廷绸结','鎏金卷草','珍珠垂链','鸢尾徽章','宝石胸针','金枝花冠'];
const gemCache=new Map();
function scopes(){
  if(plate())return {all:'整稿',bodice:'上部',skirt:'下部'};
  return {...(hasTop()?{bodice:'衣身'}:{}),...(d.category!=='upper_body'?{skirt:d.category==='pants'?'裤身':'裙摆'}:{}),...(hasTop()&&d.sleeve?{sleeves:'袖子'}:{}),all:'全部'};
}
function printKey(scope=d.scope){return d.angle+':'+scope}
function activePrint(){return d.prints[printKey()]}
function choosePrint(kind,image){
  const prints={...d.prints},key=printKey();
  if(kind<0)delete prints[key];else prints[key]={kind,image,scale:100,x:d.scope==='sleeves'?437:512,y:d.scope==='skirt'?414:d.scope==='all'?315:214};
  view=0;tool='select';selectedGem=-1;update({prints},false);
}
function printLayers(c){
  const layer=make(),g=ctx(layer);
  for(const scope of ['all','bodice','skirt','sleeves']){
    const key=printKey(scope),p=d.prints[key];if(!p||!(scope in scopes()))continue;
    g.clearRect(0,0,1024,1024);g.save();
    if(scope==='skirt'||scope==='bodice'){
      const y=plate()?480:301;g.beginPath();
      if(scope==='skirt')g.rect(0,y,1024,1024-y);else g.rect(0,0,1024,d.category==='upper_body'?1024:y);
      g.clip();
    }
    g.translate(p.x,p.y);g.scale(p.scale/100,p.scale/100);
    if(p.kind<3){g.fillStyle=g.createPattern(patterns[p.kind],'repeat');g.fillRect(-12000,-12000,24000,24000)}
    else if(art[key]){const im=art[key],s=140/Math.max(im.width,im.height);g.drawImage(im,-im.width*s/2,-im.height*s/2,im.width*s,im.height*s)}g.restore();
    g.save();g.globalCompositeOperation='destination-in';g.drawImage(scope==='sleeves'?sleevesLayer:baseLayer,0,0);
    if(['bodice','skirt'].includes(scope)){g.globalCompositeOperation='destination-out';g.drawImage(sleevesLayer,0,0)}g.restore();
    c.save();c.globalCompositeOperation='source-atop';c.globalAlpha=p.kind===3?.95:.78;c.drawImage(layer,0,0);c.restore();
  }
}
function printPanel(){
  const zones=scopes();if(!(d.scope in zones))d.scope=Object.keys(zones)[0];const p=activePrint();
  return `<div class="block"><h3>${icon('image')}分区印花</h3>${tabs('scope',Object.values(zones),Object.keys(zones).indexOf(d.scope))}<div class="prints">${['无印花','蔷薇','波点','格纹'].map((n,i)=>button('pattern:'+(i-1),i?`<img src="${art['tile'+(i-1)]}" alt="${n}">`:icon('ban'),n,'print '+((p?.kind??-1)===i-1?'active':''))).join('')}</div>${button('upload:pattern',icon('upload')+'上传印花至'+zones[d.scope],'','outline upload')}${p?range('patternSize','印花缩放',p.scale,10,400,'%')+'<small>用箭头工具拖动印花，当前分区独立调整。</small>':''}</div>`;
}
const ribbonDefault='#eed8da';
function baroque(kind,line=false,bowColor=kind===0?ribbonDefault:'#c09b57',gemColor=kind===0?'#fff6e9':d.colors[0],shade=0){
  const cacheKey=[kind,line,bowColor,gemColor,shade].join(':');if(gemCache.has(cacheKey))return gemCache.get(cacheKey);
  bowColor=tint(bowColor,shade/100);
  const t=make(400,300),c=ctx(t);c.translate(200,150);c.lineCap=c.lineJoin='round';
  const contour=line?'#161313':tint(bowColor,kind===0?-.24:-.51),light=line?'white':tint(bowColor,.51),gold=c.createLinearGradient(0,-100,60,110);
  const tones=kind===0?[-.1,.45,.04,.6,-.14,.34,-.12]:[-.44,.24,-.11,.48,-.53,.41,-.5];
  tones.forEach((v,i)=>gold.addColorStop(i/6,line?'white':tint(bowColor,v)));
  const stroke=(s,w=9)=>{path(c,s,null,contour,w+3);path(c,s,null,gold,w);path(c,s,null,light,1)};
  function pearl(x,y,r,gem=false){const g=c.createRadialGradient(x-r*.4,y-r*.46,1,x,y,r);[light,gem?gemColor:'#fbecd7',gem?tint(gemColor,-.65):'#a88265'].forEach((v,i)=>g.addColorStop(i/2,v));c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=line?'white':g;c.fill();c.strokeStyle=contour;c.lineWidth=2;c.stroke()}
  for(const sign of [1,-1]){
    c.save();c.scale(sign,1);
    if(kind===0){
      path(c,'M2 4C34 29 36 112 108 142L96 108L145 112Q85 86 53 -4Z',gold,contour,2);
      path(c,'M4 1C126 -122 163 -117 155 -46C145 18 191 77 11 15Z',gold,contour,2);
      path(c,'M20 3C74 -3 132 -18 152 -42Q145 18 126 26Q78 38 20 3Z',line?'white':tint(bowColor,-.13),contour,1.6);
      path(c,'M18 -4Q75 -38 109 -60M18 6Q75 11 143 -26M26 24Q54 88 99 114',null,line?contour:light,3);
    }
    if([1,3,5].includes(kind)){
      stroke('M8 11C109 -78 156 -9 109 15C76 32 65 -6 99 -9M24 9C58 89 125 40 101 34M73 -24Q129 -17 174 -74Q167 -19 125 -4');
      for(let j=0;j<9;j++)pearl(31+j*15,-23-19*Math.sin(j*.46),4.8);
      if(kind===3)path(c,'M0 12Q51 -58 0 -124Q-23 -70 0 12Z',gold,contour,3);
      if(kind===5)for(let j=0;j<3;j++)flower(c,48+42*j,-51+12*j,33,'#bc8847');
    }
    if(kind===2||kind===5){for(let j=0;j<13;j++)pearl(12+j*13,34*Math.sin(j/3.6)-j*4,7);stroke('M4 20Q89 143 174 -44',3)}
    c.restore();
  }
  if(kind===4)for(let j=0;j<12;j++){c.rotate(Math.PI/6);path(c,'M0 -20Q-45 -82 0 -122Q45 -82 0 -20Z',gold,contour,3);pearl(0,-86,10)}
  if(kind===0){path(c,'M-26 -26Q0 -34 26 -26Q37 0 23 30Q0 36 -23 30Q-37 0 -26 -26Z',gold,contour,2);pearl(0,1,16,true)}
  else{for(let j=0;j<16;j++){const a=j*Math.PI/8;pearl(Math.cos(a)*36,Math.sin(a)*43,7)}
    c.scale(1,1.24);pearl(0,0,30,true);stroke('M0 41V72',4);pearl(0,80,12)}
  if(gemCache.size>40)gemCache.clear();gemCache.set(cacheKey,t);return t;
}
function drawOrnaments(c,line){
  for(const item of d.ornaments){if(item.angle!==d.angle)continue;
    const img=item.id?art[item.id+(line?'line':'')]:baroque(item.kind,line,item.color,item.gemColor,item.shade);if(!img)continue;
    const h=item.size*img.height/img.width;c.save();c.translate(item.x,item.y);c.rotate(item.rotation*Math.PI/180);c.drawImage(img,-item.size/2,-h/2,item.size,h);c.restore();
  }
}
function addGem(kind,extra={}){
  selectedGem=d.ornaments.length;tool='select';panel='detail';view=0;
  const item={kind,angle:d.angle,x:512,y:hasTop()&&[2,4].includes(kind)?212:306,size:kind===4?66:128,rotation:0,color:kind===0?ribbonDefault:'#c09b57',gemColor:kind===0?'#fff6e9':d.colors[0],shade:0,...extra};
  update({ornaments:[...d.ornaments,item]},false);
  $('.gemColors')?.scrollIntoView({block:'nearest'});
}
function gemColors(current){
  if(current.id)return '';
  const bow=current.kind===0,color=current.color||(bow?ribbonDefault:'#c09b57');
  return `<div class="gemColors"><label class="between">${bow?'蝴蝶结颜色':'饰品颜色'}<input data-ornament-color="color" type="color" value="${color}"></label>
    <div class="gemPalette">${['#fffdfa','#f5e6d5','#eed8da','#dfa0b3','#bdaede','#9abbd2','#a5cabe',d.colors[0]].map(col=>`<button class="jewelSwatch" style="background:${col}" data-act="gemColor:${col}" aria-label="饰品颜色 ${col}"></button>`).join('')}</div>
    ${range('gemShade','明暗',current.shade||0,-65,65,'%')}
    <label class="between">${bow?'结心颜色':'宝石颜色'}<input data-ornament-color="gemColor" type="color" value="${current.gemColor||(bow?'#fff6e9':d.colors[0])}"></label></div>`;
}
function editOrnament(key,value){
  const item=d.ornaments[selectedGem];if(!item||item.angle!==d.angle)return;
  record();item[key]=value;view=0;save();render();
}
function decorControls(){
  return `<div class="decorControls">${button('trim',icon(d.trim?'check-square':'square')+'点缀色滚边与花饰','','outline')}
    ${!plate()&&d.body<6?button('muteGold',icon(d.muteGold?'check-square':'square')+'原稿金色改为主色','','outline'):''}
    ${d.detail===4?button('pocketVisible',icon(d.pocketVisible?'eye-off':'eye')+(d.pocketVisible?'隐藏旧版贴袋':'恢复旧版贴袋'),'','outline'):''}
    ${d.detail?button('clearLegacy',icon('trash-2')+'移除旧版'+parts.detail[d.detail],'','outline'):''}</div>`;
}
function layerPanel(){
  const items=d.ornaments.map((g,i)=>g.angle===d.angle?`<div class="between padded">${g.id?'自制饰品':gemNames[g.kind]} ${i+1}${button('removeGem:'+i,icon('trash-2')+'移除','','magic')}</div>`:'').join('');
  const printed=Object.entries(scopes()).filter(([k])=>d.prints[printKey(k)]).map(([k,v])=>`<div class="between padded">${v}印花${button('removePrint:'+k,icon('trash-2')+'移除','','magic')}</div>`).join('');
  modal('画布图层 · '+angleNames[d.angle],`<p class="hint">${categories[d.category]} · 手绘 ${strokes().length} 笔</p><div class="layerList">${items+printed||'<p class="hint">当前视角没有独立饰品或印花。</p>'}</div>${decorControls()}<p class="hint">原稿中已有的图案可用「涂鸦 → 擦底稿」局部修改。</p>`,true);
}
function gemPanel(){
  const current=d.ornaments[selectedGem],items=d.ornaments.map((v,j)=>[v,j]).filter(([g])=>g.angle===d.angle);
  return `<div class="gemPanel">${decorControls()}<div class="grid">${gemNames.map((s,j)=>button('gem:'+j,`<img src="${baroque(j).toDataURL()}" alt="">${s}`,'','part jewel')).join('')}</div>
    ${button('upload:gem',icon('camera')+'导入饰品照片 / 手绘','','outline upload')}
    <p class="hint">点击添加，可叠放多件。直接拖动到领口、腰间或裙摆。</p>
    <div class="tags">${items.map(([g,j])=>button('selectGem:'+j,(g.id?'自制饰品':gemNames[g.kind])+' '+(j+1),'',selectedGem===j?'selected':'')).join('')}</div>
    ${current&&current.angle===d.angle?gemColors(current)+range('gemSize','饰品宽度',current.size,24,460,' px')+range('gemRotation','旋转角度',current.rotation,-180,180,'°')+button('deleteGem',icon('trash-2')+'移除这件饰品','','outline'):''}</div>`;
}
function gemImport(im){
  importSource=im;
  modal('自制饰品',`<canvas id="gemPreview" width="480" height="340"></canvas><p class="hint">适合纯色背景的饰品照片、纸上手绘或透明 PNG。按边缘背景去底，调整灵敏度查看轮廓。</p>
  <select id="gemMode" aria-label="饰品处理"><option>原色去底</option><option>黑白线稿</option><option>金色描线</option></select>${range('threshold','去底灵敏度',52,0,180)}${button('acceptGem','放到画布','','primary wide')}`,true);
  $('#gemMode').onchange=previewGem;previewGem();
}
function previewGem(){
  const im=importSource,s=Math.min(1,680/Math.max(im.width,im.height)),w=Math.max(1,Math.round(im.width*s)),h=Math.max(1,Math.round(im.height*s));
  const tmp=make(w,h),c=ctx(tmp);c.drawImage(im,0,0,w,h);const frame=c.getImageData(0,0,w,h),p=frame.data;
  const mask=new Uint8Array(w*h),q=new Uint32Array(w*h),t=+$('#gemPreview').parentElement.querySelector('input[data-range]').value;
  const corners=[0,w-1,w*h-w,w*h-1].map(j=>p.slice(j*4,j*4+4));let head=0,tail=0;
  function visit(j){if(mask[j])return;const i=j*4;if(p[i+3]<30||t&&corners.some(b=>b[3]>30&&Math.hypot(p[i]-b[0],p[i+1]-b[1],p[i+2]-b[2])<t)){mask[j]=1;q[tail++]=j}}
  for(let i=0;i<w;i++){visit(i);visit(w*h-1-i)}for(let i=0;i<h;i++){visit(i*w);visit(i*w+w-1)}
  while(head<tail){const n=q[head++];if(n%w)visit(n-1);if(n%w<w-1)visit(n+1);if(n>=w)visit(n-w);if(n<w*(h-1))visit(n+w)}
  const line=c.createImageData(w,h),a=line.data;let x0=w,x1=0,y0=h,y1=0;
  for(let j=0;j<w*h;j++){
    const i=j*4,x=j%w,y=Math.floor(j/w);if(mask[j]||p[i+3]<30){p[i+3]=0;continue}
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    const edge=!x||!y||x===w-1||y===h-1||mask[j-1]||mask[j+1]||mask[j-w]||mask[j+w];
    a[i+3]=edge||Math.abs(p[i]-p[i+4])+Math.abs(p[i+1]-p[i+w*4+1])>44?255:0;
  }
  const preview=$('#gemPreview'),g=ctx(preview);g.clearRect(0,0,480,340);preview.images=null;
  if(x1<=x0||y1<=y0)return;
  function crop(f){c.putImageData(f,0,0);const obj=make(x1-x0+1,y1-y0+1);ctx(obj).drawImage(tmp,-x0,-y0);return obj}
  const ink=crop(line),mode=$('#gemMode').selectedIndex,img=mode?crop(line):crop(frame);
  if(mode===2){const a=ctx(img);a.globalCompositeOperation='source-in';a.fillStyle='#af782a';a.fillRect(0,0,img.width,img.height)}
  const factor=Math.min(448/img.width,318/img.height);g.translate(240,170);g.scale(factor,factor);g.drawImage(img,-img.width/2,-img.height/2);g.resetTransform();preview.images=[img,ink];
}
async function loadDecor(){
  await Promise.all([...Object.entries(d.prints).filter(([,p])=>p.image).map(async ([key,p])=>art[key]=await load(p.image)),...d.ornaments.filter(g=>g.id).map(async g=>{art[g.id]=await load(g.src);art[g.id+'line']=await load(g.line)})]);
}
