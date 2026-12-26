// All garment pieces share a 1024 square, with the waist at (512, 301).
const $=q=>document.querySelector(q), make=(w=1024,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h}), ctx=c=>c.getContext('2d'), art={};
const cuts={1:[404,391,1409,201],2:[363,339,1403,177],3:[365,345,1382,89],6:[395,379,1437,95],7:[361,352,1389,148],8:[376,360,1407,103]};
const ids=[1,2,6,3,7,8], names=['雾蓝鎏金','碧海流光','午夜星辰','翡翠幻影','冰川之羽','月光缎带'];
const bases=['#82aaca','#75b2b5','#29395a','#258664','#b3c6e1','#e9dcca'];
const parts={body:['蓬蓬裙','A 字裙','鱼尾裙','直筒裙','高低裙','开衩裙'],neck:['一字肩','心形领','V 形领','圆领','方领','立领','西装领','斜肩领'],sleeve:['无袖','短袖','泡泡袖','灯笼袖','插肩袖','长袖'],detail:['无装饰','蝴蝶结','腰带','纽扣','贴袋','拉链']};
parts.neck.push('羽饰领','不对称领','褶裥领');
const labels={body:'裙身廓形',neck:'领型',sleeve:'袖型',detail:'装饰细节'},partIcons=['shirt','gem','scissors','flower-2'];
const materials=['桑蚕丝','薄纱','丝绒','蕾丝','水洗牛仔','棉麻'];
const palettes=['#fffdfa','#f2e6d2','#d3b99d','#976c56','#ba9261','#abadaf','#302f34','#ecc3c9','#c97993','#9c364f','#b8a5d4','#82aaca','#729c8b'];
const initial={name:'蓝雾华尔兹',category:'dresses',body:0,neck:0,sleeve:0,detail:0,colors:[bases[0],'#ede1ca','#bc8e4e'],strokes:[],print:-1,px:512,py:456,scale:100,material:0,lighting:0,plates:{},angle:0,prompt:''};
Object.assign(initial,{pose:0,scope:'bodice',prints:{},ornaments:[],measure:null,trim:false,muteGold:false});
let d=structuredClone(initial), view=0,notes=false,step=0,zoom=100,dx=0,dy=0;
const baseLayer=make(),lineLayer=make(),garment=make(),drawing=make(), form=make(), textures=[], patterns=[];
function load(src){return new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(new Error('图片读取失败'));im.src=src})}
function seeded(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
function path(c,s,fill,stroke,width=1){const p=new Path2D(s);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}return p}
function rgb(hex){return hex.slice(1).match(/../g).map(v=>parseInt(v,16))}
function hex(arr){return '#'+arr.map(v=>Math.min(255,Math.max(0,Math.round(v))).toString(16).padStart(2,'0')).join('')}
function tint(col,x){return hex(rgb(col).map(v=>x<0?v*(1+x):v+(255-v)*x))}
function suggest(col){
  const [r,g,b]=rgb(col).map(v=>v/255),max=Math.max(r,g,b),min=Math.min(r,g,b),diff=max-min,l=(max+min)/2;
  const h=diff===0?0:(max===r?(g-b)/diff:max===g?2+(b-r)/diff:4+(r-g)/diff)*60;
  const sat=diff===0?0:diff/(1-Math.abs(2*l-1));
  function vary(a,t,s=1){const y=Math.min(.92,Math.max(.16,t)),k=n=>(n+(360+h+a)/30)%12;return hex([0,8,4].map(n=>255*(y-Math.min(y,1-y)*sat*s*Math.max(-1,Math.min(k(n)-3,9-k(n),1)))))}
  return [[col,vary(28,l*.65+.39,.86),vary(-31,l*.57+.08)],[col,vary(180,l*.67+.3),vary(161,l*.61+.13)],[col,vary(0,l*.44+.55,.7),vary(0,l*.6)]];
}
function buildTextures(){
  const rnd=seeded(12);
  for(let i=0;i<6;i++){
    const t=make(512),c=ctx(t),data=c.createImageData(512,512),a=data.data;
    for(let y=0;y<512;y++)for(let x=0;x<512;x++){
      const p=(y*512+x)*4,noise=rnd()-.5,u=x+9*Math.cos(y/64)+Math.sin(x/40)*18, f=Math.sin(u/16+y/53), shine=Math.pow((f+1)/2,7),grain=[noise*20,((x+y)%3)*18+noise*34,noise*66,Math.cos(x*.9)*Math.cos(y*.9)*30,((2*x+y)%6)*15+noise*51,((x%4)*(y%4))*9+noise*36][i];
      const light=120+f*36+shine*[76,37,22,48,31,16][i]+grain;
      a[p]=light*[1,.93,.84,1,.75,.99][i];a[p+1]=light*[.95,.9,.68,.95,.92,.94][i];a[p+2]=light*[.94,.9,.74,.9,1.15,.87][i];a[p+3]=255;
    }
    c.putImageData(data,0,0);
    if(i===3)for(let y=0;y<530;y+=22)for(let x=0;x<530;x+=27)flower(c,x+(y%44?14:0),y,13,'#e6e0d9');
    textures.push(t);art['fabric'+i]=t.toDataURL('image/jpeg',.85);
  }
  for(let k=0;k<3;k++){
    const t=make(128),c=ctx(t);
    if(k===0)for(let j=0;j<6;j++){
      c.save();c.translate(rnd()*112+8,rnd()*96+10);c.rotate(rnd()*4);path(c,'M0 0Q-6 22 12 34M0 18Q-19 20 -15 10Q-5 9 0 18M4 23Q5 11 15 12Q16 21 4 23','#afa379','#7e885a',.65);flower(c,0,0,12+rnd()*9,j%2?'#cc898c':'#b75c67');c.restore();
    }
    if(k===1)for(let y=0;y<128;y+=32)for(let x=0;x<128;x+=32){c.beginPath();c.arc(x+8+(y%64?12:0),y+12,5,0,7);c.fillStyle='#fdfafa';c.fill()}
    if(k===2)for(let i=0;i<128;i+=32){c.fillStyle='#71413668';c.fillRect(i,0,9,128);c.fillRect(0,i,128,9);c.fillStyle='#86693e';c.fillRect(i+14,0,1,128);c.fillRect(0,i+14,128,1)}
    patterns.push(t);
  }
}
function flower(c,x,y,s,col){c.save();c.translate(x,y);c.scale(s/16,s/16);for(let i=0;i<6;i++){c.rotate(Math.PI/3);path(c,'M0 0C-12 -16 9 -18 0 0',col,'#fff3',1)}c.fillStyle='#d2a45d';c.fillRect(-2,-2,4,4);c.restore()}

function sketch(key,index,large=false){
  if(key==='body'&&d.category==='pants')return pantsIcon(index);
  if(key==='body'&&d.category==='dresses')return dressIcon(index);
  if(key==='body'&&index>=6)return skirtIcon(index);
  const bodice='M29 9L41 13L51 9 47 25Q44 28 46 31H34Q35 26 29 9Z';
  const skirts=['M34 30Q15 43 7 83Q35 95 73 83Q65 47 46 30Z','M34 30L14 84Q45 90 66 84L46 30Z','M34 30C20 46 48 65 11 85Q37 91 69 85C36 64 60 45 46 30Z','M34 30Q28 37 29 52L26 85Q38 88 54 85L51 52Q52 37 46 30Z','M34 30Q27 36 10 82Q36 95 70 82Q60 43 46 30Z','M34 30C25 43 38 61 21 85L31 87L43 46L40 87L58 84Q55 73 51 42L46 30Z'];
  let outline='',lines='',under='';
  if(key==='body' && d.category!=='upper_body'){
    outline=(d.category==='lower_body'?'':bodice)+skirts[index];
    lines=['M36 31Q18 70 20 86M36 33L27 87M40 30L37 89M41 33L50 87M44 32Q61 73 60 87M12 79Q36 89 69 79','M36 30L27 86M39 30L39 80M44 30L55 85M16 81Q40 86 65 81','M32 61Q40 66 48 61M34 64L26 86M38 64L36 87M45 64L54 86','M36 30L33 85M44 31L45 85M27 82Q41 85 54 82','M12 79Q44 28 65 72M18 71L35 31M23 64L39 30M32 59L42 84M41 56L50 87M43 31L57 63','M31 40L46 31M29 46L48 34M42 46L55 84M34 37L43 45'][index];
    if(d.category!=='lower_body')lines+='M31 12L45 28M34 24L49 12M33 28H47M34 10L32 6M47 9L46 5';
  }else if(key==='detail'){
    if(!index)return '<i data-lucide="ban"></i>';
    outline=['','M36 43Q8 14 13 56L36 50L25 74L39 66L40 48L47 71L58 75L44 50Q74 64 66 28L44 43Z','M9 36Q40 41 71 36L71 55Q40 61 9 55ZM33 39H48V56H33Z','M46 26A6 6 0 1 0 34 26A6 6 0 1 0 46 26M46 46A6 6 0 1 0 34 46A6 6 0 1 0 46 46M46 66A6 6 0 1 0 34 66A6 6 0 1 0 46 66','M18 22H62L60 61L41 73L20 61ZM18 23L40 41L62 23Z','M30 14H49V78H30ZM35 22L46 22L43 37H37Z'][index];lines=['','M36 42V51H44V43ZM18 40L35 46L19 49M60 36L43 46L61 47','M35 42L45 42V53H36ZM46 48L55 48','M38 26L42 26M38 46L42 46M38 66L42 66','M22 34L24 58L40 67L56 58L58 34','M38 37V78M42 37V78'][index];
  }else{
    const necks=['M12 34Q38 47 68 34','M18 30Q28 19 40 34Q52 19 62 30','M16 26L31 19L40 43L49 19L64 26','M16 26L31 19Q40 44 49 19L64 26','M16 26L30 19V36H50V19L64 26','M16 26L33 19L31 12H49L47 19L64 26','M16 26L32 18L40 48L48 18L64 26','M16 38L47 16L64 26'];
    necks.push('M13 26L21 32L16 18L25 27L29 12L33 31L44 40L66 25','M18 26L33 16L29 35L53 17L64 26','M18 26L24 21L37 33L57 16L64 26');
    let n=key==='neck'?index:3;
    let hem=key==='body'?['L51 56L59 74H21L29 56','L52 61L62 76H18L28 61','L51 58L58 64H22L29 58','L56 75H24','L65 76H15','L57 72L24 56'][index]:'L52 59L57 73H23L28 59';
    under='M12 82Q19 22 9 38Q9 24 28 21L33 18L34 8M68 82Q61 22 71 38Q71 24 52 21L47 18L46 8M19 24L39 30L60 24';
    outline=necks[n]+'L56 44'+hem+'L24 44Z';
    lines='M24 43L34 52L32 68M56 43L46 52L48 68'+(n===6?'M32 18L25 26L31 29L28 34L40 48L52 34L49 29L55 26L48 18':n===0?'M15 37Q42 54 64 37M24 39L52 58':'');
    if(key==='sleeve'||key==='body'){
      const p=['','M16 26L6 46L20 52L25 42Z','M16 26Q-3 33 8 49L19 52Q31 42 16 26Z','M16 26Q5 34 4 60L11 78H17Q28 45 16 26Z','M29 20Q10 24 8 38L5 70L14 71L22 46Z','M16 26L7 75L16 75L24 43Z'][key==='sleeve'?index:index===4?1:0];
      under+=p;outline+=p;
      outline+=p.replace(/([MLQ ]?)(\d+) (\d+)/g,(_,a,b,c)=>a+(80-b)+' '+c);
    }
  }
  return `<svg class="sketch" viewBox="0 0 80 94" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.12"><path d="${under}" opacity=".54"/><path d="${outline}" fill="${large?'none':'#edeae6'}"/><path d="${lines}" stroke-width=".82"/><path d="${outline+lines}" transform="translate(.9 1) skewX(-1.4)" opacity=".29" stroke-width=".65"/></svg>`;
}
// The original art is drawn in different poses. Calibrate each source at
// its actual opaque waist and recenter the hips, leaving trains asymmetric.
const waistFit={1:[409,110,0],2:[365,87,0],3:[368,131,31],6:[397,119,38],7:[362,86,0],8:[378,122,4]};
function drawPiece(c,id,bottom){
  const [,waist,hem]=cuts[id],s=663/(hem-waist),q=bottom?s:Math.min(.77,188/(waist-cuts[id][3]));
  const [mid,width,lean]=waistFit[id],im=art['dress'+id],pad=im.width>816?90:0;
  const start=bottom?298:Math.max(0,Math.floor(301-waist*q)),end=bottom?Math.min(1024,Math.ceil(301+(im.height-waist)*q)):304;
  for(let row=start;row<end;row++){
    const y=waist+(row-301)/q,delta=y-waist;
    const scale=s+(74/width-s)*Math.max(0,1-Math.abs(delta)/138)**2;
    const center=mid+pad+lean*Math.min(1,Math.max(0,delta/310));
    c.drawImage(im,0,y,im.width,1/q,512-center*scale,row,im.width*scale,1);
  }
}
const bodiceLayer=make();
function startBodice(){const g=ctx(bodiceLayer);g.clearRect(0,0,1024,1024);return g}
function joinBodice(c){
  const a=slant();
  if(!a){c.drawImage(bodiceLayer,0,0);return}
  // Inverse mapping: full tilt at shoulders; zero offset AND slope at waist.
  const g=ctx(bodiceLayer),src=g.getImageData(302,0,420,336).data,out=g.createImageData(420,336);
  for(let y=0;y<306;y++){
    const u=Math.max(0,Math.min(1,(296-y)/118)),k=a*u*u*(3-2*u),shear=k*.38;
    for(let x=1;x<419;x++){
      const rx=((x-210)+shear*(y-301))/(1+k*shear),sx=rx+210,sy=y-k*rx;
      if(sx<0||sx>=419||sy<0||sy>=335)continue;
      const ix=Math.floor(sx),iy=Math.floor(sy),p=(iy*420+ix)*4,to=(y*420+x)*4,fx=sx-ix,fy=sy-iy;
      for(let j=0;j<4;j++)out.data[to+j]=((1-fx)*src[p+j]+fx*src[p+4+j])*(1-fy)+((1-fx)*src[p+1680+j]+fx*src[p+1684+j])*fy;
    }
  }
  g.putImageData(out,302,0);c.drawImage(bodiceLayer,0,0);
}
function silhouette(){
  const c=ctx(baseLayer),f=ctx(form),id=ids[d.body];
  c.clearRect(0,0,1024,1024);f.clearRect(0,0,1024,1024);
  ctx(sleevesLayer).clearRect(0,0,1024,1024);
  if(plate())return drawPlate(c,plate());
  drawFigure(f);
  if(d.category==='pants'){drawPants(c);return colorize()}
  if(d.angle)return elevation(c,f);
  const top=d.category!=='lower_body',bottom=d.category!=='upper_body',n=d.neck;
  if(bottom){if(id)drawPiece(c,id,true);else newSkirt(c,d.body)}
  if(top){
    const t=[1,2,3,2,2,2,2,8,6,7,3][n];
    if(d.category==='upper_body'){
      const hems=['Q460 339 442 417Q516 432 582 417L549 298','L420 423Q500 442 604 423L547 292','L457 342Q514 358 567 342L549 299','L437 433L585 433L550 297','L398 461Q505 495 626 461L555 264','L449 390L591 481L551 294'];
      const g=c.createLinearGradient(448,0,573,0);['#6386a5','#b6cddd','#4d6983','#8498af','#183a64'].forEach((s,i)=>g.addColorStop(i/4,s));path(c,'M474 292'+hems[d.body]+'Z',g,'#4e535a',1.6);
    }
    drawFrontBodice(startBodice(),t,n);joinBodice(c);
  }else path(c,'M474 292Q511 296 550 292L551 307L473 307Z',d.trim?d.colors[2]:d.colors[0],tint(d.colors[0],-.38));
  colorize();
}
function drawFrontBodice(c,t,n){
    if(n===9){
      const lining=c.createLinearGradient(466,0,576,16);
      ['#809ab4','#e3edf6','#a2bdd6','#65809a'].forEach((col,i)=>lining.addColorStop(i/3,col));
      path(c,'M486 181Q531 168 576 152Q584 203 534 258L516 288L481 251Z',lining,'#536a83',1.2);
      for(let j=0;j<7;j++)path(c,`M479 ${212+6*j}Q522 ${195+7*j} ${565-3*j} ${170+11*j}`,null,'#62718d80',1);
    }
    drawPiece(c,t,false);
    if(n===8){
      // Remove the source mannequin's paper-coloured neckline between the straps.
      c.save();c.globalCompositeOperation='destination-out';
      path(c,'M466 89L456 128L494 170L516 198L550 179L517 120Z','black');c.restore();
    }
    if(n>1 && n<7){
      const edges=['','','M431 164L489 136L511 222L543 134L594 155','M431 164L489 136Q520 201 544 134L594 155','M431 164L484 136L483 192L553 190L551 135L594 155','M431 164L491 136L489 106Q514 120 548 102L546 134L594 155','M431 164L490 133L511 241L545 134L594 155'];
      const g=c.createLinearGradient(431,0,595,0);['#829baa','#d1dce1','#6386a5','#1c4251'].forEach((s,i)=>g.addColorStop(i/3,s));path(c,edges[n]+'L569 223Q510 248 454 228Z',g,'#3e484f',1.5);
      path(c,edges[n],null,d.trim?'#c29962':'#45536b',d.trim?5:1.6);
      if(n===6)path(c,'M490 132L468 150L476 162L468 175L511 244L568 169L559 164L570 147L545 133L511 241Z','#d0c3a9','#5c4c39',1.5);
    }
}
function colorize(){
  const c=ctx(baseLayer),b=c.getImageData(0,0,1024,1024),p=b.data,edge=ctx(lineLayer).createImageData(1024,1024),e=edge.data;
  const colors=d.colors.map(rgb),original=d.colors[0]===bases[d.body]&&d.colors[1]===initial.colors[1]&&d.colors[2]===initial.colors[2];
  const light=[169,153,61,91,188,211][d.body]||153,paired=[0,1,8,10,9,7][d.body]===d.neck;
  for(let i=0;i<p.length;i+=4){
    if(!p[i+3])continue;
    const y=i>>12,r=p[i],g=p[i+1],blue=p[i+2],lum=r*.28+g*.56+blue*.16;
    const trim=r>blue+15&&r>g+5,band=y<290&&(trim||r>=blue-5&&lum>120),upper=y<302;
    if(!plate()&&d.category!=='pants'&&!d.angle&&(upper||d.body<6)&&(!original||upper&&!paired||!upper&&d.category==='upper_body'||d.muteGold&&trim)){
      const col=colors[d.muteGold&&trim?0:trim&&lum<160?2:band?1:0];
      const mid=trim?154:band?191:upper||d.category==='upper_body'?147:light;
      const v=(lum-mid)/(lum>mid?255-mid:mid);
      for(let j=0;j<3;j++)p[i+j]=v>0?col[j]+(255-col[j])*v*.95:col[j]*(1+v*.94);
    }
    const border=p[i-1]<80||p[i+7]<80||p[i-4093]<80||p[i+4099]<80;
    const val=Math.max(p[i-4],p[i+4],p[i-4096],p[i+4096])-p[i];
    e[i+3]=border?255:val>35?Math.min(255,val*2.2):0;
  }
  c.putImageData(b,0,0);
  if(!plate()&&hasTop()&&d.sleeve){drawArms(ctx(sleevesLayer),true);c.drawImage(sleevesLayer,0,0)}
  technicalDrawing(edge);composite();
}
function details(c,line=false){
  if(!d.detail||d.detail===4&&!d.pocketVisible||plate()||d.angle&&d.detail!==2)return;
  const color=line?'#fff':d.colors[2],ink=line?'#000':tint(color,-.48),bright=line?'#fff':tint(color,.48);
  const g=c.createLinearGradient(466,305,556,320);[ink,bright,color,ink,bright,color].forEach((v,j)=>g.addColorStop(j/5,v));
  c.save();if(d.category==='lower_body')c.translate(0,d.detail<=2?11:131);
  if(d.detail===1){path(c,'M510 297C424 221 441 350 508 307L476 406L501 392L514 311L545 400L565 415L523 307C592 345 596 238 517 299Z',line?color:g,ink,1.5);path(c,'M503 293L522 292L524 309L505 311Z',bright,ink,2)}
  if(d.detail===2)path(c,'M469 290Q515 300 555 290L559 309Q516 320 464 310ZM499 294H526V312H499Z',line?color:g,ink,2);
  if(d.detail===3)for(let i=0;i<5;i++){c.beginPath();c.arc(512,212+20*i,5,0,7);c.fillStyle=bright;c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke()}
  if(d.detail===4)path(c,'M470 221L506 226L502 255L482 264L466 248ZM469 223L486 238L505 227',color,ink,1.5);
  if(d.detail===5){path(c,'M508 201H516V312H508Z',color,ink,1.5);for(let i=0;i<26;i++)c.fillRect(507,204+i*4,6,2)}c.restore();
}
function composite(){
  const c=ctx(garment);c.clearRect(0,0,1024,1024);c.drawImage(baseLayer,0,0);
  printLayers(c);details(c);paint();
}
function paint(line=false){
  const c=ctx(drawing);c.clearRect(0,0,1024,1024);c.lineCap=c.lineJoin='round';
  for(const s of strokes()){c.globalCompositeOperation=s.erase||s.cut?'destination-out':'source-over';strokePath(c,s,line?'black':s.color)}
  c.globalCompositeOperation='source-over';
}
function flat(line=false,white=false){
  const t=make(),c=ctx(t);
  c.drawImage(line?lineLayer:garment,0,0);if(line){details(c,true);paint(true)}
  drawOrnaments(c,line);
  c.globalCompositeOperation='destination-out';for(const s of strokes())if(s.cut)strokePath(c,s,'black');c.globalCompositeOperation='source-over';
  c.drawImage(drawing,0,0);if(line)paint();if(white){c.globalCompositeOperation='destination-over';c.fillStyle='white';c.fillRect(0,0,1024,1024)}return t;
}
function fabric(){
  const t=flat(),c=ctx(t);c.save();c.globalCompositeOperation='source-atop';c.globalAlpha=[.22,.21,.32,.38,.38,.34][d.material];c.fillStyle=c.createPattern(textures[d.material],'repeat');c.fillRect(0,0,1024,1024);
  if(d.lighting===0){const grad=c.createLinearGradient(346,0,689,0);['#0c143874','#fff1','#fff4','#0408215c','#fff1'].forEach((s,i)=>grad.addColorStop(i/4,s));c.globalAlpha=1;c.fillStyle=grad;c.fillRect(0,0,1024,1024)}c.restore();return t;
}
function ink(c){
  const rnd=seeded(629),dark='#534840',pencil='#68574685';
  function scribble(x,y,w){
    c.beginPath();c.moveTo(x,y);for(let i=0;i<w;i+=4+rnd()*6){const s=rnd();c.bezierCurveTo(x+i+2,y-10*s,x+i+10,y+9*s-4,x+i+5,y-2);if(s<.13)c.bezierCurveTo(x+i-4,y+5,x+i+4,y-15,x+i+6,y-3);if(s>.92)c.moveTo(x+i+11,y)}c.strokeStyle='#605147b0';c.lineWidth=.9;c.stroke();
  }
  function writing(x,y,v,sz=-1){c.save();c.translate(x,y);c.rotate(-.066);c.font=`${sz<0?33:sz}px pen`;c.fillStyle=dark;c.fillText(v,0,0);c.restore()}
  function leader(x,y,target,ty,w,left){const a=left?x+w:x-6,b=left?1:-1;path(c,`M${x-6} ${y+6}l${w+14} -4 M${a} ${y+4}Q${(target+a)/2} ${y+7} ${target} ${ty}l${-10*b} -3M${target} ${ty}l${-7*b} 7`,null,pencil,1.1);scribble(x,y+19,w*.81);scribble(x+3,y+32,w*.58)}
  c.save();c.lineCap='round';
  path(c,'M517 45L513 948 M301 302L735 302 M364 144L669 144 M406 79L405 413 M617 107L619 464 M170 923L860 929 M248 821L777 820',null,'#93806b42',.9);
  path(c,'M324 948Q450 993 735 952 M302 955L437 972 720 956 M363 954Q458 978 675 965M460 73L554 69 M406 296v14M612 298v9',null,'#8676616b');
  if(d.category!=='lower_body'){
    writing(248,170,['Off shoulder','Sweetheart','V neckline','Round neck','Square neck','High collar','Lapel','One shoulder','Feathers','Asymmetry','Draped'][d.neck]);leader(246,170,440,198,115,true);
    writing(672,259,'Fitted waist');leader(670,259,561,297,112,false);
  }
  if(d.category!=='upper_body'){
    writing(226,482,['Layered tulle','Satin folds','Silk velvet','Draped silk','Soft tulle','Silk drape'][d.body]||skirts[d.body][1]);leader(222,482,370,526,115,true);
    writing(734,630,'Embroidery',31);leader(732,630,662,680,99,false);
    c.save();c.translate(264,554);c.rotate(.09);c.scale(.67,.66);
    const note='M32 6L32 13L19 20L33 50L30 60L-6 154Q42 175 89 154L48 58L50 49L62 21L49 13L49 4M19 20L42 43L62 21M26 22L40 36L54 21M34 51L48 49M42 45L45 160M34 55L8 157M37 55L24 161M49 61L70 157M44 57L60 160 M26 56L54 54M0 155L89 156';
    path(c,note,null,'#685b54ac',1.3);c.translate(-1.2,1);path(c,note,null,pencil,.65);c.restore();
  }
  writing(653,114,'Couture',46);path(c,'M644 126Q703 110 799 112M682 129L747 118',null,'#6d53498c',1.4);c.restore();
}
function sheet(){const t=make(),c=ctx(t);c.fillStyle='#faf7f1';c.fillRect(0,0,1024,1024);if(notes&&!view&&!d.angle&&!plate()&&d.category==='dresses')ink(c);if(!view)c.drawImage(form,0,0);c.drawImage(flat(view===1),0,0);if(!view)foregroundArm(c);return t}
