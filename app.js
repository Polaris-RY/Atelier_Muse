const icon=name=>`<i data-lucide="${name}"></i>`;
const button=(action,content,title='',cls='',disabled=false)=>`<button data-act="${action}" ${title?`title="${title}" aria-label="${title}"`:''} class="${cls}" ${disabled?'disabled':''}>${content}</button>`;
const toolBtn=(act,name,title,active=false,disabled=false)=>button(act,icon(name),title,active?'on':'',disabled);
const tabs=(act,items,current,cls='')=>`<div class="segment ${cls}">${items.map((s,i)=>button(`${act}:${i}`,s,'',current===i?'on':'')).join('')}</div>`;
const range=(id,title,value,min,max,unit='')=>`<label class="slider"><span class="between">${title}<small>${value}${unit}</small></span><input data-range="${id}" data-unit="${unit}" type="range" min="${min}" max="${max}" value="${value}"></label>`;
const categories={dresses:'连衣裙',upper_body:'上装',lower_body:'半身裙',pants:'裤装'};
const canvas=$('#canvas'),stage=$('#stage'),dialog=$('dialog');
const refresh=()=>lucide.createIcons();
let past=[],future=[],panel='body',tool='select',target=0,pen='#963453',size=5,drag,timer,db,result=null,tryResult=null;
let models=7,backend={},photoCrop='full',pendingPhoto,uploadedGarment=false;
function toast(s){clearTimeout(timer);$('#toast').textContent=s;$('#toast').classList.add('show');timer=setTimeout(()=>$('#toast').classList.remove('show'),3400)}
function modal(title,body,small=false){dialog.className=small?'small':'';$('#modal').innerHTML=`<div class="between"><h2>${title}</h2>${toolBtn('close','x','关闭')}</div>${body}`;refresh();if(!dialog.open)dialog.showModal()}
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
function put(key,value){if(!db)return;const t=db.transaction('local','readwrite');t.objectStore('local').put(value,key);t.onabort=()=>toast('本地空间不足，未能保存')}
function get(key){return new Promise(ok=>{if(!db)return ok(null);const q=db.transaction('local').objectStore('local').get(key);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null)})}
function save(){put('draft',d)}
function resetFit(){tryResult=null}
function clearResults(){result=null;uploadedGarment=false;resetFit()}
function record(){past.push(structuredClone(d));if(past.length>50)past.shift();future=[];clearResults()}
function update(changes,rebuild=true){record();Object.assign(d,changes);save();if(rebuild)silhouette();else composite();render()}
async function restore(item){await hydrate(item);clearResults();save();silhouette();render()}
function leftPanel(){
  const mode=['pen','erase','cut'].includes(tool);
  const nav=tabs('mode',['拼装','涂鸦',icon('sparkles')+'AI 画稿'],mode?1:workshop?2:0,'top');
  if(mode)return nav+brushControls();
  if(workshop)return nav+workshopPanel();
  const sections=Object.keys(parts).filter(k=>hasTop()||k==='body'||k==='detail').filter(k=>!plate()||k==='detail').map(k=>{
    const open=panel===k,list=k!=='body'?parts[k]:d.category==='upper_body'?tops:d.category==='pants'?trousers.map(row=>row[0]):d.category==='dresses'?looks.map(row=>row[0]):parts.body;
    if(k==='detail')return `<div class="accordion">${button('panel:detail',icon('gem')+'巴洛克饰品<small>自制 / 添加</small>'+icon(open?'chevron-up':'chevron-down'))}${open?gemPanel():''}</div>`;
    const page=k==='body'&&list.length>6,offset=page?group*6:0;
    const picker=page?tabs('group',['经典','优雅','创意'],group,'collections'):'';
    return `<div class="accordion">${button('panel:'+k,`${icon(k==='body'?'shapes':partIcons[Object.keys(parts).indexOf(k)])}${k==='body'?(d.category==='dresses'?'整款礼服':'款式'):labels[k]}${page?' · 18':''}<small>${list[d[k]]}</small>${icon(open?'chevron-up':'chevron-down')}`)}${open?picker+`<div class="grid">${list.slice(offset,page?offset+6:list.length).map((name,j)=>button(`part:${k}:${j+offset}`,sketch(k,j+offset)+name,'',`part ${d[k]===j+offset?'checked':''}`)).join('')}</div>`:''}</div>`;
  }).join('');
  return nav+`<div class="between"><h2>服装品类</h2>${button('show3d',icon('box')+'3D 试衣','','magic')}</div><label class="category">${icon('shirt')}<select aria-label="服装品类" id="category">${Object.keys(categories).map(k=>`<option value="${k}" ${d.category===k?'selected':''}>${categories[k]}</option>`).join('')}</select></label>${plate()?button('detach','切回拼装版型','','outline'):`<div class="between poseRow"><span>${icon('user-round')}设计人台</span><select id="pose" aria-label="设计姿势">${poses.map((p,i)=>`<option value="${i}" ${d.pose===i?'selected':''}>${p}</option>`).join('')}</select></div>`}${sections}`;
}
function colorInput(col,brush=false){
  const key=brush?'pen':'color';
  return `<div class="swatchBox"><label style="background:${col}"><input aria-label="自定义颜色" type=color data-color="${key}" value="${col}"></label><input type=text aria-label="十六进制颜色" data-hex="${key}" value="${col.toUpperCase()}" maxlength=7>${toolBtn('picker:'+key,'pipette','吸取颜色')}</div><div class="colors">${palettes.map(s=>`<button data-act="${key}:${s}" title="${s}" style="background:${s}" class="${s===col?'active':''}"></button>`).join('')}<label title="更多颜色">${icon('plus')}<input aria-label="更多颜色" type=color data-color="${key}" value="${col}"></label></div>${button('library:'+key,icon('swatch-book')+'全部 192 色'+icon('chevron-right'),'','bookLink')}`;
}
function rightPanel(){
  const colors=d.colors;
  return `<div class="between"><h2>${icon('palette')}色彩搭配</h2>${toolBtn('resetColors','rotate-ccw','恢复默认配色')}</div>${tabs('target',['主色','辅色','点缀色'],target)}${colorInput(colors[target])}
  <div class="block"><h3><span class="magic row">${icon('sparkles')}</span>智能配色</h3>${suggest(colors[0]).map((arr,i)=>button('suggest:'+i,`<span class="trio">${arr.map(s=>`<b style="background:${s}"></b>`).join('')}</span>${['邻近色 · 柔和','互补色 · 撞色','同色系 · 层次'][i]}${icon('chevron-right')}`,'','suggest')).join('')}</div>
  ${printPanel()}${button('panel:detail',icon('gem')+'添加饰品 / 导入手绘','','outline')}`;
}
function toolbar(){
  $('#edits').innerHTML=toolBtn('undo','undo-2','撤销 (Ctrl+Z)',false,!past.length)+toolBtn('redo','redo-2','重做 (Ctrl+Y)',false,!future.length)+'<hr>'+toolBtn('reset','rotate-ccw','重置设计');
  $('#tools').innerHTML=[['select','mouse-pointer-2','选择 / 移动印花'],['pan','hand','平移画布'],['pen','pencil','画笔'],['erase','eraser','橡皮擦']].map(([k,s,n],i)=>(i===2?'<hr>':'')+toolBtn('tool:'+k,s,n,tool===k)).join('')+'<hr>'+toolBtn('layers','layers','查看画布图层');
  $('#views').innerHTML=['设计图','结构线稿'].map((s,i)=>button('view:'+i,s,'',i===view?'on':'')).join('')+(!plate()&&!view?'<hr>'+toolBtn('croquis','person-standing','切换人体底稿',d.croquis===1):'');
  $('#angles').innerHTML=angleNames.map((s,i)=>button('angle:'+i,s,'',i===d.angle?'on':'')).join('')+'<hr>'+toolBtn('compare','columns-3','三视图对照');
  $('#caption').textContent=plate()?angleNames[d.angle]+' · '+plate().label:d.angle?'版型推演 · 示意图':'';
  $('#caption').hidden=$('#angles').hidden=!!step;
  $('#annotate').innerHTML=button('notes','设计批注<i></i>','',notes?'on':'');
  for(const id of ['edits','tools','annotate','views'])$('#'+id).hidden=!!step;
  if(view||d.angle||plate()||d.category!=='dresses')$('#annotate').hidden=true;
  $('#zoom').innerHTML=toolBtn('zoom:-10','minus','缩小')+button('zoom:0',`<span>${zoom}%</span>`,'适应画布')+toolBtn('zoom:10','plus','放大')+'<hr>'+toolBtn('expand',document.body.classList.contains('expand')?'minimize':'maximize','全屏画布');
  canvas.style.cursor=step||tool==='pan'?'grab':tool==='select'?(activePrint()||d.ornaments.length?'move':'default'):'crosshair';
}
function render(){
  $('#project span').textContent=d.name;
  $('#steps').innerHTML=['版型设计','AI 成衣','真人试穿'].map((s,i)=>{const done=i<step&&(i===0||!!result);return (i?'<i></i>':'')+button('step:'+i,`<span>${done?icon('check'):i+1}</span>${s}`,'',i===step?'on':done?'done':'')}).join('');
  const sl=$('#left .scroll')?.scrollTop||0,sr=$('#right .scroll')?.scrollTop||0;
  $('#left').innerHTML=`<div class="scroll">${step?generationLeft():leftPanel()}</div>`;
  const modeling=in3D()&&bodyOnly;
  const waiting=step===2&&!in3D()&&!tryResult;
  const generateNow=waiting||step===1&&!result;
  const available=step===1?backend.render:backend.tryon&&(result||backend.render);
  const action=modeling?'wear':generateNow?'generate':'next';
  const prompt=['下一步：AI 成衣',result?'下一步：真人试穿':'AI 生成成衣',modeling?'穿上当前设计':in3D()?'导出 3D 示意':waiting?(result?'AI 一键试穿':'生成成衣并试穿'):'导出试穿图'][step];
  const primary=button(action,icon(generateNow?'sparkles':step===2&&!modeling?'download':'arrow-right')+prompt,'','primary',generateNow&&!available);
  $('#right').innerHTML=`<div class="scroll">${step?generationRight():rightPanel()}</div><div class="next">${primary}</div>`;
  if($('#description'))$('#description').value=d.prompt;
  $('#left .scroll').scrollTop=sl;$('#right .scroll').scrollTop=sr;
  $('footer').innerHTML=button('left',icon('shapes')+['版型','面料','人物'][step])+button('right',icon('palette')+['配色','渲染','试穿'][step])+primary;
  toolbar();toggleFitting();referencePanel();refresh();display();
}
function referencePanel(){
  const box=$('#references'),waiting=step===2&&!in3D()&&!tryResult;
  box.hidden=!waiting;box.replaceChildren();
  if(waiting){
    $('#viewport').hidden=$('#zoom').hidden=true;
    box.innerHTML=`<div class="refHeading"><h2>试穿准备</h2><p>确认人物和${result?'成衣':'设计稿'}，生成后在这里查看上身效果</p></div>
      <div class="refPair"><figure><img alt="人物参考照"><figcaption>人物参考</figcaption></figure>${icon('plus')}
      <figure><img alt="服装参考图"><figcaption>${result?uploadedGarment?'上传成衣':'AI 成衣':'设计原稿'}</figcaption></figure></div>
      <div class="refSteps">${icon('sparkles')}${!backend.tryon?'真人试穿暂不可用':result?'成衣已准备好，可直接试穿':backend.render?'先生成白底成衣，再自动试穿':'请上传已有的白底成衣图'}</div>`;
    const [person,garment]=box.querySelectorAll('img');
    person.src=models===4?art.user.toDataURL('image/jpeg',.93):model().src;
    garment.src=result?.src||flat(false,true).toDataURL();
  }
  if(step&&!in3D()&&!waiting){
    const current=step===1?result:tryResult;
    $('#caption').hidden=false;
    $('#caption').textContent=!current?'设计原稿':step===2?'AI 试穿结果':uploadedGarment?'上传成衣':'AI 成衣结果';
  }
}
function position(){
  const v=$('#viewport'),s=Math.max(100,Math.min(v.clientHeight*1.045,v.clientWidth*(step?1:1.35)))*zoom/100;
  canvas.style.width=s+'px';canvas.style.height=s+'px';canvas.style.transform=`translate(${dx}px,${dy}px)`;
}
function display(){
  if(in3D())return render3d();
  stage.classList.toggle('white',!!step);const c=ctx(canvas);c.clearRect(0,0,1024,1024);
  if(!step){if(notes&&!view&&!d.angle&&!plate()&&d.category==='dresses')ink(c);if(!view)c.drawImage(form,0,0);c.drawImage(flat(view===1),0,0);if(!view)foregroundArm(c)}else drawGeneration(c);
  position();
}
function chooseTool(k){tool=k;render();$('#left .scroll').scrollTop=0}
function setColor(key,col){col=col.toLowerCase();if(!/^#[0-9a-f]{6}$/.test(col)){render();return toast('请输入六位十六进制颜色，例如 #82AACA')}
  if(dialog.open)dialog.close();rememberColor(col);
  if(key==='pen'){pen=col;render()}else{const colors=d.colors.slice();colors[target]=col;view=0;update({colors})}}
async function pick(key){if(window.EyeDropper){try{const v=await new EyeDropper().open();setColor(key,v.sRGBHex)}catch{}}else $(`input[data-color=${key}]`).click()}
function setZoom(x){zoom=x?Math.max(40,Math.min(260,zoom+x)):100;if(!x)dx=dy=0;position();$('#zoom span').textContent=zoom+'%'}
function showLooks(){modal('灵感库 · 高定礼服',`<div class="grid gallery">${Array.from({length:8},(_,i)=>button('look:'+(i+1),`<img src="art/look${i+1}.webp" alt="设计参考 ${i+1}">`)).join('')}</div>`)}
function changeStep(i,editBody=false,restore3D=false){
  if(i===2&&!editBody&&!restore3D&&step!==2)fittingMode=1;
  if(i&&d.angle){d.angle=0;clearResults();silhouette();save();toast('成衣与试穿使用正面稿')}
  if(i===2&&step!==2&&fittingMode===0)bodyOnly=editBody||!d.measure;
  step=i;setZoom(0);tool='select';closePanels();render();$('#left .scroll').scrollTop=$('#right .scroll').scrollTop=0;
  if(i)checkBackend();
}
function closePanels(){for(const el of document.querySelectorAll('aside.open'))el.classList.remove('open')}
function download(src,title){const a=document.createElement('a');a.download=d.name+'-'+title+'.png';a.href=typeof src==='string'?src:src.toDataURL();a.click()}
function exportMenu(){
  const outputs=[['设计手稿','file-image'],['线稿控制图','pen-tool'],['色彩草图','palette'],['透明衣片','layers'],[uploadedGarment?'上传成衣图':'AI 成衣图','shirt'],[in3D()?'3D 示意图':'AI 试穿图','user-round']];
  modal('导出 PNG',outputs.map(([s,ic],i)=>i===4&&!result||i===5&&!(in3D()||tryResult)?'':button('download:'+i,icon(ic)+s,'','outline')).reverse().join('')+button('triple',icon('columns-3')+'三视图排版','','outline'),true);
}
async function act(action){
  if(!$('#busy').hidden)return;
  const [a,v,z]=action.split(':'),i=Number(v);
  if(fittingAction(a,i))return;
  switch(a){
    case 'close':dialog.close();break;
    case 'rename':modal('设计名称',`<input type=text id="newName" maxlength="32">${button('name','保存','','primary wide')}`,true);$('#newName').value=d.name;$('#newName').select();break;
    case 'name':if($('#newName').value.trim()){d.name=$('#newName').value.trim();save();dialog.close();render()}break;
    case 'looks':showLooks();break;
    case 'look':modal('设计参考 · 0'+v,`<img class="full" src="art/look${i}.webp">${button('looks','返回灵感库','','outline')}${ids.includes(i)?button('use:'+i,'应用此版型','','primary wide'):button('refcolor:'+i,'应用象牙白与香槟金配色','','primary wide')}`);break;
    case 'use':case 'refcolor':dialog.close();step=0;view=0;group=0;workshop=false;panel='body';tool='select';update(a==='use'?{...structuredClone(initial),...personSettings(),body:ids.indexOf(i),colors:[bases[ids.indexOf(i)],...initial.colors.slice(1)],name:names[ids.indexOf(i)],neck:[0,1,8,10,9,7][ids.indexOf(i)]}:{colors:['#eee6d3','#fffcf0','#bd944b']});break;
    case 'mode':workshop=i===2;chooseTool(i===1?'pen':'select');break;
    case 'draw':chooseTool(['pen','erase','cut'][i]);break;
    case 'group':group=i;render();break;
    case 'angle':chooseAngle(i);break;
    case 'compare':modal('三视图对照',`<img class="full" src="${triptych().toDataURL()}"><p class="tip">示意视角按所选版型推演。在侧面或背面打开「AI 画稿」，可上传对应画稿或根据正面生成。</p>${button('triple',icon('download')+'导出三视图','','primary wide')}`);break;
    case 'triple':download(triptych(),'三视图');dialog.close();break;
    case 'tool':chooseTool(v);break;
    case 'panel':panel=panel===v?'':v;tool='select';workshop=false;if(innerWidth<=830){closePanels();$('#left').classList.add('open')}render();$('.accordion .grid')?.scrollIntoView({block:'nearest'});break;
    case 'part':selectLook(v,+z);break;
    case 'gem':addGem(i);break;
    case 'gemColor':editOrnament('color',v);break;
    case 'selectGem':selectedGem=i;view=0;render();$('.gemColors')?.scrollIntoView({block:'nearest'});break;
    case 'deleteGem':case 'removeGem':{const ornaments=d.ornaments.filter((_,j)=>j!==(a==='deleteGem'?selectedGem:i));selectedGem=-1;update({ornaments},false);if(dialog.open)layerPanel();break}
    case 'removePrint':{const prints={...d.prints};delete prints[printKey(v)];update({prints},false);layerPanel();break}
    case 'trim':case 'muteGold':case 'pocketVisible':case 'clearLegacy':update(a==='clearLegacy'?{detail:0,pocketVisible:false}:{[a]:!d[a]});if(dialog.open)layerPanel();break;
    case 'acceptGem':{const pair=$('#gemPreview').images;if(!pair){$('#modal .hint').textContent='没有检测到前景，请降低去底灵敏度';break}const [img,line]=pair,id=crypto.randomUUID();art[id]=img;art[id+'line']=line;dialog.close();addGem(-1,{id,src:img.toDataURL(),line:line.toDataURL()});break}
    case 'layers':layerPanel();break;
    case 'clear':update({strokes:otherStrokes()},false);break;
    case 'target':target=i;render();break;
    case 'pen':case 'color':setColor(a,v);break;
    case 'picker':pick(v);break;
    case 'suggest':view=0;update({colors:suggest(d.colors[0])[i]});break;
    case 'resetColors':update({colors:[bases[d.body],...initial.colors.slice(1)]});break;
    case 'scope':d.scope=Object.keys(scopes())[i];selectedGem=-1;save();render();break;
    case 'pattern':choosePrint(i);break;
    case 'upload':$('#file').dataset.mode=v;$('#file').click();break;
    case 'crop':art.user=pendingPhoto;pendingPhoto=null;photoCrop=v;dialog.close();models=v==='half'&&d.category!=='upper_body'?7:4;resetFit();render();if(models!==4)toast('半身照已留作上装试穿，本次使用全身模特');break;
    case 'undo':case 'redo':{const undo=a==='undo',from=undo?past:future;if(from.length){(undo?future:past).push(d);await restore({...from.pop(),...personSettings()})}break}
    case 'reset':modal('重置设计？',`<p class="tip">恢复初始礼服和配色。重置后可撤销。</p>${button('resetYes','恢复初始设计','','primary wide')}`,true);break;
    case 'resetYes':dialog.close();setZoom(0);view=0;notes=false;group=0;workshop=false;panel='body';tool='select';update({...structuredClone(initial),...personSettings()});break;
    case 'view':view=i;render();break;
    case 'croquis':d.croquis=d.croquis===1?0:1;save();silhouette();render();toast(d.croquis?'基础线描底稿':'时装素描底稿');break;
    case 'notes':notes=!notes;render();break;
    case 'zoom':setZoom(i);break;
    case 'expand':document.body.classList.toggle('expand');toolbar();if(in3D())$('#zoom').hidden=true;refresh();position();break;
    case 'left':case 'right':{const node=$('#'+a),show=!node.classList.contains('open');closePanels();node.classList.toggle('open',show);break}
    case 'step':if(i===2)fittingMode=1;changeStep(i);break;
    case 'next':if(step===2)exportMenu();else changeStep(step+1);break;
    case 'export':exportMenu();break;
    case 'download':{dialog.close();const src=[()=>sheet(),()=>flat(true,true),()=>flat(false,true),()=>flat(),()=>result?.src,()=>in3D()?snapshot():tryResult?.src][i]();if(src)download(src,['手稿','线稿','色彩草图','透明衣片','成衣',in3D()?'3D展示':'试穿'][i]);break}
    default:if(!await workshopAction(a,i,v))await generationAction(a,i,v);
  }
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)act(b.dataset.act).catch(err=>toast(err.message))});
document.addEventListener('change',async e=>{
  const el=e.target;
  if(el.id==='category'){panel='body';changeCategory(el.value)}
  if(el.id==='pose')update({pose:+el.value});
  if(el.dataset.ornamentColor)editOrnament(el.dataset.ornamentColor,el.value);
  else if(el.dataset.color)setColor(el.dataset.color,el.value);
  if(el.dataset.hex)setColor(el.dataset.hex,'#'+el.value.replace(/^#/,''));
  if(el.id==='file'&&el.files[0]){
    const url=URL.createObjectURL(el.files[0]);
    try{
      const im=await load(url),s=Math.min(1,1536/Math.max(im.width,im.height)),t=make(Math.max(1,im.width*s),Math.max(1,im.height*s));ctx(t).drawImage(im,0,0,t.width,t.height);
      if(el.dataset.mode==='pattern'){art[printKey()]=t;choosePrint(3,t.toDataURL())}
      else if(el.dataset.mode==='gem')gemImport(t);
      else if(el.dataset.mode==='art')await importArtwork(t);
      else if(el.dataset.mode==='garment'){
        const clean=make(),c=ctx(clean);c.fillStyle='white';c.fillRect(0,0,1024,1024);fitPhoto(c,t);
        result=await load(clean.toDataURL());uploadedGarment=true;resetFit();render();toast('已选用上传的成衣图');
      }
      else{pendingPhoto=t;modal('确认照片范围',`<img class="thumb" src="${t.toDataURL('image/jpeg')}" alt="照片预览"><p class="hint">连衣裙、半身裙和裤装需要完整全身照。半身照只用于上装。</p>${button('crop:full','全身 · 从肩到脚均入镜','','primary wide')}${button('crop:half','半身 · 仅用于上装','','outline')}`,true)}
    }catch(err){toast(err.message)}finally{el.value='';URL.revokeObjectURL(url)}
  }
});
document.addEventListener('input',e=>{const el=e.target,k=el.dataset.range;if(!k)return;const v=+el.value;el.previousElementSibling.lastElementChild.textContent=v+el.dataset.unit;
  if(k==='threshold')return previewGem();
  if(k==='size')size=v;else if(['patternSize','gemRotation','gemSize','gemShade'].includes(k)){
    if(!el.dataset.started){record();el.dataset.started='1'}
    if(k==='patternSize')activePrint().scale=v;else d.ornaments[selectedGem][{gemSize:'size',gemRotation:'rotation',gemShade:'shade'}[k]]=v;
    composite();save();display();
  }else if(k.startsWith('body-'))adjustMeasure(k.slice(5),v);
});
document.addEventListener('keydown',e=>{if(dialog.open){if(e.key==='Enter'&&$('#newName'))act('name');return}if(e.target.matches('input,select,textarea')||!$('#busy').hidden)return;
  if(e.key==='Escape'){closePanels();if(document.body.classList.contains('expand'))act('expand')}
  if(!step&&e.key==='Delete'&&d.ornaments[selectedGem]?.angle===d.angle)act('deleteGem');
  if(!step&&(e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();act(e.key==='y'||e.shiftKey?'redo':'undo')}
});
function point(e){const r=canvas.getBoundingClientRect();return [Math.round((e.clientX-r.x)*1024/r.width),Math.round((e.clientY-r.y)*1024/r.height)]}
canvas.onpointerdown=e=>{
  if(e.button!==0||drag)return;canvas.setPointerCapture(e.pointerId);const [x,y]=point(e);
  const j=d.ornaments.findLastIndex(g=>g.angle===d.angle&&Math.abs(g.x-x)<g.size*.55&&Math.abs(g.y-y)<g.size*.55);
  const action=step?'pan':tool==='select'?(j>=0?'gem':activePrint()?'print':'pan'):tool;
  if(action==='gem'){selectedGem=j;panel='detail';workshop=false}
  const item=action==='gem'?d.ornaments[j]:activePrint();
  drag={action,x,y,item,px:item?.x,py:item?.y,left:e.clientX-dx,top:e.clientY-dy};
  if(['pen','erase','cut','print','gem'].includes(action))record();
  if(['pen','erase','cut'].includes(action)){d.strokes.push({angle:d.angle,color:pen,erase:tool==='erase',cut:tool==='cut',size,points:[[x,y]]});paint();display()}
};
canvas.onpointermove=e=>{
  if(!drag)return;const [x,y]=point(e);
  if(drag.action==='pan'){dx=e.clientX-drag.left;dy=e.clientY-drag.top;position();return}
  if(['print','gem'].includes(drag.action)){drag.item.x=drag.px+x-drag.x;drag.item.y=drag.py+y-drag.y;composite()}
  else{d.strokes.at(-1).points.push([x,y]);paint()}display();
};
canvas.onlostpointercapture=()=>{if(!drag)return;if(!step)save();if(drag.action!=='pan')render();if(drag.action==='gem')$('.gemColors')?.scrollIntoView({block:'nearest'});drag=null};
stage.onwheel=e=>{e.preventDefault();if(in3D())fittingAction('magnify',e.deltaY>0?-10:10);else setZoom(e.deltaY>0?-10:10)};
new ResizeObserver(position).observe($('#viewport'));
async function start(){
  if(location.protocol==='file:')return modal('Atelier Muse','<p class="tip">请双击同一文件夹中的「启动设计工作室.bat」，再打开本地工作台。</p><a href="http://127.0.0.1:5188">进入已启动的工作台</a>',true);
  const files=[...ids.map(id=>'dress'+id),...[1,2,3,7].map(i=>'model'+i)];
  await Promise.all([document.fonts.load('32px pen'),...files.map(async k=>art[k]=await load('art/'+k+'.webp')),new Promise(ok=>{const q=indexedDB.open('qihui',1);q.onupgradeneeded=()=>q.result.createObjectStore('local');q.onsuccess=()=>{db=q.result;ok()};q.onerror=()=>ok()})]);
  await hydrate(await get('draft')||d);
  buildTextures();patterns.forEach((tile,i)=>{const t=make(128),c=ctx(t);c.fillStyle=['#efe4d5','#8e9eb4','#e2c7a9'][i];c.fillRect(0,0,128,128);c.drawImage(tile,0,0);art['tile'+i]=t.toDataURL()});
  silhouette();render();checkBackend();
}
function generationLeft(){
  if(step===1)return `<h2>${icon('layers')}面料材质</h2><p class="hint">色卡展示纹理示意，画布保留原稿。生成后可对照细节。</p><div class="grid two">${materials.map((s,i)=>button('material:'+i,`<span class="sample" style="background-color:${d.colors[0]};background-image:url(${art['fabric'+i]})"></span>${s}`,'','option '+(d.material===i?'checked':''))).join('')}</div><div class="block"><h3>展示方式</h3>${tabs('light',['隐形人台','平铺展示'],d.lighting)}</div>${button('step:0',icon('arrow-left')+'返回版型设计','','outline')}`;
  if(in3D())return fittingTabs()+measurementPanel();
  const full=d.category!=='upper_body',options=[7,3,...(full?[]:[1,2]),...(art.user&&(!full||photoCrop==='full')?[4]:[])];
  if(!options.includes(models)){models=7;resetFit()}
  const labels={7:'全身 · 01',3:'全身 · 02',1:'半身 · 01',2:'半身 · 02',4:'我的照片'};
  return fittingTabs()+`<h2>${icon('contact')}棚拍模特</h2><p class="hint">${full?'已筛选全身照。':'上装可选全身或半身照。'}</p><div class="grid two portraits">${options.map(i=>button('model:'+i,`<img src="${i===4?art.user.toDataURL('image/jpeg'):'art/model'+i+'.webp'}" alt="">${labels[i]}`,'','option model '+(models===i?'checked':''))).join('')}</div>${button('upload:person',icon('upload')+'上传本人照片','','outline upload')}<p class="hint">正对镜头，背景简洁、光线均匀，双臂自然放松。${full?'请确保头顶到双脚完整入镜。':''}</p>${button('step:0',icon('arrow-left')+'返回设计调整款式','','outline')}`;
}
function generationRight(){
  if(in3D())return showroomPanel();
  const garment=step===1,ai=garment?result:tryResult;
  const unavailable=!garment&&!backend.tryon?'真人试穿':(garment||!result)&&!backend.render?'成衣生成':'';
  const modelNote=(garment||!result||backend.sharedEdit)&&({no_supply:'图像模型暂无可用供给，请稍后重试（20010）。',unlisted:'当前列表未列出图片模型，可尝试直接生成。',unknown:'暂时无法核实图片服务状态。',unauthorized:'图片服务认证失败，请联系管理员。'})[backend.imageState];
  return `<h2>${icon('sparkles')}${garment?'AI 成衣':'AI 真人试穿'}</h2><p class="tip padded">${categories[d.category]}　/　${materials[d.material]}　/　${d.lighting?'平铺展示':'隐形人台'}</p>
  ${garment?fabricColors():`<h3>试穿服装</h3><p class="hint">${result?uploadedGarment?'已选择自己的成衣图':'已采用生成的白底成衣':'使用当前设计稿生成成衣，或上传已有的白底单品图。'}</p>${button('upload:garment',icon('shirt')+'上传白底成衣','','outline')}${uploadedGarment?button('discardGarment','切回当前设计稿','','outline'):button('step:1','调整面料与配色','','outline')}`}
  <div class="block"><div class="between"><small>${unavailable?unavailable+'暂不可用':modelNote?'图片服务待确认':'可提交生成'}</small>${button('check',icon('refresh-cw')+'刷新','','magic')}</div>
  ${modelNote?`<p class="hint magic">${modelNote}</p>`:''}
  <p class="hint">${garment?'以原稿配色和线稿结构为参考，重点保留领口、腰线、裙摆与饰品位置。':'生成时会将人物照和成衣图交给试穿服务，按姿态重新绘制服装与遮挡。'}</p>
  ${button('sampleProof',icon('images')+'查看羽饰鱼尾生成示例','','outline')}
  ${ai?button('compareInput',icon('columns-2')+(garment?'原稿与成衣对照':'试穿前后对照'),'','outline')+button('generate',icon('refresh-cw')+'重新生成','','outline',!!unavailable)+button('saveVersion',icon('bookmark-plus')+'保存当前版本','','outline'):''}</div>`;
}
function product(){
  if(!result)return flat(false,true);
  const img=make(),c=ctx(img);c.fillStyle='white';c.fillRect(0,0,1024,1024);fitPhoto(c,result);return img;
}
function model(){return models===4?art.user:art['model'+models]}
function fitPhoto(c,im){const s=Math.min(1024/im.width,1024/im.height);c.drawImage(im,(1024-s*im.width)/2,(1024-s*im.height)/2,s*im.width,s*im.height)}
function drawGeneration(c){
  if(step===1)c.drawImage(product(),0,0);
  else if(tryResult)fitPhoto(c,tryResult);
}
async function checkBackend(refresh=false){
  try{const r=await fetch('/api/status'+(refresh?'?refresh=1':''),{cache:'no-store'});backend=await r.json()}catch{backend={}}
  if((step&&!in3D()||workshop&&!$('#description')?.matches(':focus'))&&!drag&&$('#busy').hidden)render();
}
async function savePreview(kind=step,force=false){
  if(!db)throw new Error('请允许浏览器使用本地存储');
  const three=kind===2&&in3D(),ai=kind===1?result:!three&&tryResult;
  if(!three&&!ai)return;
  const src=ai?ai.src:snapshot().toDataURL('image/webp',.95);
  const versions=await get('versions')||[];
  if(!force&&versions[0]?.src===src)return;
  const id=Date.now(),label=materials[d.material]+(kind===1?(uploadedGarment?' · 上传成衣':' · AI 成衣'):three?' · 3D':' · AI 试穿');
  put('design-'+id,d);versions.unshift({id,src,label,...(three?{scene:{turn,pitch,mag,bodyOnly}}:{kind,uploadedGarment})});put('versions',versions);
}
let entries=[],selected=0;
async function historyPanel(i=0){
  entries=await get('versions')||[];selected=i;
  if(!entries.length)return modal('版本历史','<p class="tip">还没有保存的版本。渲染成衣或试穿后，可在这里查看、对比并继续编辑。</p>'+button('close','继续设计','','primary wide'),true);
  const item=entries[i],prev=entries[i+1]||entries[i-1];
  modal('版本历史',`<div class="between"><small>${item.label}　${new Date(item.id).toLocaleString()}</small><small>${prev?'拖动对比　→　'+prev.label:''}</small></div>
  <div class="comparison"><img src="${item.src}">${prev?`<img id="other" src="${prev.src}" style="clip-path:inset(0 0 0 50%)"><div style="left:50%"></div><input aria-label="左右对比" type="range" oninput="document.getElementById('other').style.clipPath='inset(0 0 0 '+this.value+'%)';this.previousElementSibling.style.left=this.value+'%'">`:''}</div>
  <div class="history">${entries.map((e,j)=>button('version:'+j,`<img src="${e.src}"><span>${e.label}</span>`,'',i===j?'chosen':'')).join('')}</div>
  <div class="between">${button('remove',icon('trash-2')+'删除版本')}${button('resume','以此版继续设计','','primary')}</div>`);
  $('.chosen').scrollIntoView({block:'nearest',inline:'nearest'});
}
async function generationAction(a,i){
  switch(a){
    case 'light':update({lighting:i},false);break;
    case 'material':if(i!==d.material)update({material:i},false);break;
    case 'type':resetFit();changeCategory(Object.keys(categories)[i]);break;
    case 'model':if(i!==models){models=i;resetFit();render()}break;
    case 'discardGarment':clearResults();render();break;
    case 'sampleProof':modal('羽饰鱼尾 · AI 生成示例','<a href="art/feather-proof.webp" target="_blank" rel="noopener"><img class="full" src="art/feather-proof.webp" alt="酒红色礼服设计原稿、白底成衣和模特试穿对照"></a><p class="hint">点击图片查看大图。这是已保存的示例，不会发起生成。</p>');break;
    case 'compareInput':{
      const before=step===1?flat(false,true).toDataURL():models===4?art.user.toDataURL():model().src;
      const after=step===1?result:tryResult;
      modal(step===1?'设计稿与成衣':'试穿前后',`<div class="between"><small>${step===1?'原稿':'人物原照'}</small><small>${step===1?'成衣':'试穿效果'}</small></div><div class="comparison"><img src="${before}"><img src="${after.src}" style="clip-path:inset(0 0 0 50%)"><div style="left:50%"></div><input aria-label="拖动对比" type="range" oninput="this.previousElementSibling.previousElementSibling.style.clipPath='inset(0 0 0 '+this.value+'%)';this.previousElementSibling.style.left=this.value+'%'"></div>`);break;
    }
    case 'generate':await generate();break;
    case 'saveVersion':await savePreview(step,true);toast('已保存到版本历史');break;
    case 'check':await checkBackend(true);toast('已更新服务状态');break;
    case 'history':await historyPanel();break;
    case 'version':await historyPanel(i);break;
    case 'resume':{
      const entry=entries[selected],obj=await get('design-'+entry.id);if(!obj)break;
      dialog.close();record();step=0;await restore(obj);
      if(entry.scene){fittingMode=0;({turn,pitch,mag,bodyOnly}=entry.scene);changeStep(2,bodyOnly,true)}
      else if(entry.kind===1||entry.label.endsWith('成衣 AI')){result=await load(entry.src);uploadedGarment=!!entry.uploadedGarment;changeStep(1)}
      else changeStep(0);
      break;
    }
    case 'remove':{put('design-'+entries[selected].id,null);entries.splice(selected,1);put('versions',entries);await historyPanel();break}
  }
}
async function generate(mode=''){
  const busy=$('#busy');busy.hidden=false;$('#busy span').textContent='正在准备图像…';
  const kind=mode?'artwork':step===1?'render':'tryon';
  $('#left').inert=$('#right').inert=true;closePanels();
  try{
    if(kind==='tryon'&&!backend.tryon)throw Error('真人试穿暂不可用');
    if(kind==='tryon'&&!result){
      if(!backend.render)throw Error('成衣生成暂不可用，可上传白底成衣图');
      result=await requestImage('render','', '1 / 2 · ');uploadedGarment=false;
      await savePreview(1);render();
    }
    if(kind==='tryon'&&!result)throw Error('请先选择成衣');
    const im=await requestImage(kind,mode,kind==='tryon'?'试穿 · ':'');
    if(mode)await applyPlate(im,{draft:'AI 草稿',final:'AI 精绘',angle:'AI 视图'}[mode]);
    else{
      if(kind==='render'){result=im;uploadedGarment=false;resetFit()}else tryResult=im;
      setZoom(0);render();await savePreview();
    }
    toast('生成完成，已保存到版本历史');
  }finally{busy.hidden=true;$('#left').inert=$('#right').inert=false;checkBackend()}
}
async function requestImage(kind,mode,prefix){
    const data=new FormData();data.set('category',d.category);data.set('material',d.material);data.set('lighting',d.lighting);
    data.set('mode',mode);if(mode)data.set('description',d.prompt);data.set('angle',['front','side','back'][d.angle]);data.set('colors',d.colors.join(', '));
    const attach=(key,im)=>new Promise(ok=>im.toBlob(blob=>{data.set(key,blob,key+'.png');ok()}));
    if(kind!=='tryon'){
      const angle=d.angle;
      try{
        if(mode==='angle'){d.angle=0;silhouette()}
        await Promise.all([attach('lineart',flat(true,true)),attach('draft',flat(false,true))]);
      }finally{if(mode==='angle'){d.angle=angle;silhouette()}}
    }
    else{const m=model(),t=make(m.width,m.height);ctx(t).drawImage(m,0,0);await Promise.all([attach('person',t),attach('garment',product())])}
    const r=await fetch('/api/'+kind,{method:'POST',body:data}),job=await r.json();
    if(!r.ok)throw new Error(job.error);
    for(;;){
      const status=await (await fetch('/api/jobs/'+job.id)).json();if(status.error)throw new Error(status.error);
      $('#busy span').textContent=prefix+status.message;
      if(status.src)return load(status.src);
      await new Promise(ok=>setTimeout(ok,1100));
    }
}
start().catch(e=>toast(e.message));
