const sleevesLayer=make(),hasTop=()=>['upper_body','dresses'].includes(d.category);
const looks=[
  ['鎏金蓬裙',0,0],['裹胸 A 字',1,0],['羽饰鱼尾',8,0],['褶裥直身',10,0],['斜襟高低',9,0],['单肩开衩',7,0],
  ['方领百褶',4,1],['泡袖蛋糕',1,2],['斜肩花苞',7,0],['深 V 拖尾',2,5],['茶歇裹裙',6,1],['立领铅笔',5,0],
  ['芭蕾纱裙',1,0],['荷叶长裙',0,3],['缎面斜裁',9,0],['立领马面',5,5],['圆领伞裙',3,2],['羽饰燕尾',8,0]
];
const tops=['束腰上衣','娃娃衫','短款上衣','直身衬衣','落肩上衣','斜裁上衣'];
const topCuts=[[4,5],[1,2],[0,1],[5,5],[3,4],[7,0]];
const trousers=[['直筒裤',930,39,42],['阔腿裤',949,55,64],['微喇裤',944,29,66],['烟管裤',848,32,23],['西装短裤',507,44,43],['九分锥裤',812,42,28]];
const poses=['标准站姿','斜肩','单手叉腰','舒展','反向斜肩','隐藏人台'];
const slant=()=>d.pose===1?.17:d.pose===4?-.17:0;
function tilt(c){c.translate(512,301);c.transform(1,slant(),-slant()*.38,1,0,0);c.translate(-512,-301)}
function selectLook(key,i){
  const changes={[key]:i};
  if(key==='body'){
    if(hasTop()){
      const [neck,sleeve]=d.category==='dresses'?looks[i].slice(1):topCuts[i];
      Object.assign(changes,{neck,sleeve});
    }
    if(bases.includes(d.colors[0])&&['dresses','lower_body'].includes(d.category))changes.colors=[bases[i],...d.colors.slice(1)];
  }
  update(changes);
}
function dressIcon(i){
  const [,neck,sleeve]=looks[i],head=['M28 15Q40 21 52 15','M32 16Q36 10 40 16Q45 10 48 16','M30 12L40 22L50 12','M30 11Q40 21 50 11','M30 11L34 10V16H46V10L50 11','M30 12L37 10V7H43V10L50 12','M30 11L35 9L40 22L45 9L50 11','M32 19L48 9L51 13','M28 11L30 6L33 12L34 8L36 16L41 19L51 13','M31 16L36 9L38 15L47 8L51 12','M30 14L35 11L41 17L48 10L50 12'][neck];
  const {panel,seam}=skirtMesh(i,0),resize=pts=>pts.map(([x,y])=>[40+(x-512)*.091,30+(y-298)*.086]);
  let clothes=head+'L44 30H36Z'+trace(resize(panel(-1,1,0,1)),true);
  if(sleeve){const y=[0,21,22,40,31,41][sleeve];clothes+=`M31 12Q21 10 25 ${y}L30 ${y}L35 16ZM49 12Q59 10 55 ${y}L50 ${y}L45 16Z`}
  const lines=[-.66,-.33,0,.33,.66].map(t=>trace(resize(seam(t,0,1)))).join('');
  return `<svg class="sketch" viewBox="0 0 80 94" stroke-width="1.05"><path d="${clothes}" fill="${tint(bases[i],.69)}"/><path d="M34 17L44 29M45 17L36 29${lines}" fill="none" stroke-width=".65"/></svg>`;
}
function pantsIcon(i){const [,len,knee,hem]=trousers[i],y=(len-300)*.11+18;return `<svg class="sketch" viewBox="0 0 80 94" fill="#edeae6"><path d="M29 10H51L56 30L${49+knee*.2} ${y*.72}L${49+hem*.21} ${y}H43L40 32L37 ${y}H${31-hem*.21}L${31-knee*.2} ${y*.72}L24 30Z"/><path d="M28 15H52M40 15V31M32 16L23 27M48 16L57 27M32 24L29 ${y}M48 24L51 ${y}" fill="none"/></svg>`}

function armAxes(){
  const side=d.angle===1;
  return (side?[1]:[-1,1]).map(s=>{
    const shoulder=[512+(side?8:s*60)+53*slant(),164+s*60*slant()];
    const bent=d.pose===2&&s===1,spread=d.pose===3;
    const elbow=[512+(side?29:s*(bent?143:spread?123:83)),bent?285:307];
    const wrist=[512+(side?1:s*(bent?60:spread?176:96)),bent?337:spread?442:457];
    return [shoulder,elbow,wrist];
  });
}
function armStrip(points,length,width){
  const left=[],right=[];
  for(let i=0;i<=48;i++){
    const t=i/48,u=t*length*2,idx=u<1?0:1,[x,y]=points[idx],[x1,y1]=points[idx+1],a=u-idx;
    const X=x+(x1-x)*a,Y=y+(y1-y)*a,w=width(t),l=Math.hypot(x1-x,y1-y);
    left.push([X-w*(y1-y)/l,Y+w*(x1-x)/l]);right.push([X+w*(y1-y)/l,Y-w*(x1-x)/l]);
  }
  return {left,right,shape:trace([...left,...right.slice().reverse()],true)};
}
function drawArms(c,cloth){
  for(const axis of armAxes()){
    const [[x,y],,[wx,wy]]=axis,kind=d.sleeve,len=cloth?[0,.29,.32,.98,.53,1][kind]:1;
    const puff=cloth&&[2,3].includes(kind),edge=cloth?tint(d.colors[1],-.57):'#72665f';
    const width=t=>cloth?19-8*t*len+(puff?18*Math.sin(Math.PI*t)**.55:0):15-8.5*t+1.6*Math.sin(3.4*Math.PI*t);
    const {left,right}=armStrip(axis,len,width);
    const gradient=c.createLinearGradient(x-33,0,x+29,0);
    [-.28,.04,.39,-.14,-.24].forEach((k,i)=>gradient.addColorStop(i/4,cloth?tint(d.colors[1],k):tint('#ead5c4',k*.44)));
    const cap=cloth?`M${left[0]}Q${x} ${y-(puff?57:36)} ${right[0]}`:`M${left[0]}Q${x} ${y-28} ${right[0]}`;
    if(cloth)path(c,cap+trace(right).replace('M','L')+trace(left.slice().reverse()).replace('M','L')+'Z',gradient,edge,1.4);
    else{
      const outer=x<512?left:right,inner=x<512?right:left;
      path(c,trace(outer),null,edge,1.4);path(c,trace(inner.slice(7)),null,edge,1.2);
      path(c,trace(inner.slice(21,36)),null,'#b99d8042',4);
    }
    if(cloth){
      for(const v of [.12,.26,.71,.84])path(c,trace(left.map(([a,b],i)=>[a*(1-v)+right[i][0]*v,b*(1-v)+right[i][1]*v])),null,'#71503266',1);
      if(d.trim)path(c,trace([left.at(-1),right.at(-1)]),null,d.colors[2],5);
      if(kind===4)path(c,`M${x} ${y-14}L${x+(x<512?45:-45)} ${y-23}L${x} ${y+55}Z`,gradient,edge,1.5);
    }else{
      c.save();c.translate(wx,wy);if(d.pose===2&&x>512)c.rotate(1.13);if(x>512)c.scale(-1,1);
      path(c,'M-6 -1C-7 12 -9 22 -6 33L-1 48Q3 51 3 46L1 30L6 44Q10 45 9 40L6 22Q14 37 15 32L11 13L6 0M-4 21L-2 38M1 22L2 33',null,edge,1.1);c.restore();
    }
  }
}
function drawFigure(c){
  if(d.pose===5)return;
  const side=d.angle===1,back=d.angle===2;
  c.save();c.lineCap=c.lineJoin='round';c.globalAlpha=.71;
  function pencil(s,w=1.35){
    path(c,s,null,'#655a54',w);c.save();c.translate(-1.1,.8);path(c,s,null,'#74686050',.75);c.restore();
  }
  // Keep the 9-head croquis on the same waistline as the garment. Leave
  // long covered legs out of the drawing so they never emerge beside a train.
  const hem=d.category==='upper_body'?441:d.category==='pants'?trousers[d.body][1]:298+skirts[d.body][2]-(d.body===17&&d.angle!==2?325:d.body===14?215:0);
  if(hem<914){
    for(const sign of [-1,1]){
      c.save();c.beginPath();c.rect(275,Math.min(hem-55,hem*.94),460,1024);c.clip();
      c.translate(512,0);c.scale(side?.52*sign:sign,1);
      if(side&&sign===-1)c.globalAlpha=.36;
      pencil('M2 412C5 540 25 582 19 644C16 671 22 693 19 720C11 771 39 861 37 899Q36 912 31 923Q24 948 26 962Q31 970 49 969C58 954 48 928 52 906C52 843 73 754 59 710Q53 680 56 645C60 558 89 434 66 367');
      pencil('M23 655Q33 637 42 649M24 674Q30 685 42 678M24 709Q22 767 32 798M38 911L43 926M29 954L51 953',.85);c.restore();
    }
  }
  c.save();tilt(c);
  if(side){
    pencil('M499 97Q503 122 484 142C480 152 479 176 465 190Q445 215 469 228C481 242 482 276 478 297M531 87Q523 121 551 142C572 167 551 242 545 298');
    pencil('M535 87C565 30 510 3 485 37Q480 47 482 64L474 76L481 79L479 85L482 89Q481 103 493 103L506 99M484 69L495 65M481 85L489 85M517 70Q528 59 523 73L517 82');
  }else{
    pencil('M494 92C495 114 498 127 480 135C462 142 440 139 437 164M530 92C529 114 526 127 544 135C562 142 584 139 587 164');
    pencil('M464 200C466 225 482 272 476 300M560 200C558 225 542 272 548 300');
    pencil(back?'M512 117L512 249M455 159Q506 183 490 196M569 159Q518 183 534 196':'M464 147Q499 148 505 157M560 147Q525 148 519 157M492 126L503 149M532 126L521 149',1.05);
    if(!back){
      pencil('M482 58Q481 85 493 96L507 107Q512 110 518 107L534 94Q544 79 542 53');
      if(d.croquis!==1)pencil('M488 61Q495 57 504 62M520 62Q528 56 536 61M490 66Q496 70 503 67M522 67Q529 70 535 65M511 72L509 82L514 83M504 92L512 91L519 92M508 95L515 95',.95);
    }else pencil('M483 62Q489 102 513 104Q539 100 542 60');
    pencil('M482 67C468 18 510 7 534 27Q554 43 541 71');
  }
  if(d.croquis!==1){
    const tone='#745f524a';
    path(c,side?'M490 42Q512 34 520 69L527 96Q568 48 525 21Q495 14 490 42Z':back?'M483 64C466 4 557 10 541 67Q516 120 483 64Z':'M482 68C458 6 563 -3 542 69Q531 53 520 33Q493 44 482 68Z',tone,'#645042',1.25);
    c.save();c.translate(side?546:519,side?40:21);c.rotate(.32);for(let i=0;i<7;i++){c.beginPath();c.ellipse(0,0,15+i*.9,10+i*.74,i*.41,0,5.6);c.strokeStyle='#59443799';c.lineWidth=.85;c.stroke()}c.restore();
    for(let i=0;i<7;i++)pencil(side?`M${489+i} 40Q516 ${15+i} 542 ${36+i}`:`M${479+i} ${53+i}Q487 ${22+i} ${521+i} ${22+i}Q548 ${32+i} ${541+i} 56`,.48);
  }
  c.restore();if(!side)drawArms(c,false);c.restore();
}
function foregroundArm(c){
  if(d.angle!==1||plate()||d.pose===5||d.sleeve&&hasTop())return;
  c.save();c.globalAlpha=.78;drawArms(c,false);c.restore();
}
function drawPants(c,outline=false){
  const [,end,knee,hem]=trousers[d.body],side=d.angle===1,ink=outline?'#262329':tint(d.colors[0],-.6);
  c.save();c.translate(512,0);
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);const center=side?16:Math.max(48,hem+4),k=Math.min(620,end-55);
    const g=c.createLinearGradient(0,0,center+hem,0);[-.46,.06,.35,-.12,-.38].forEach((v,i)=>g.addColorStop(i/4,tint(d.colors[0],v)));
    path(c,`M0 292H41Q79 354 78 410L${center+knee} ${k}L${center+hem} ${end}L${center-hem} ${end+2}L${Math.max(1,center-knee)} ${k}L0 416Z`,outline?'white':g,ink,2);
    path(c,`M30 325L${center} ${end-7}M${center-hem} ${end-7}H${center+hem}M0 317H56M0 302V417M35 321Q44 357 71 368`,null,ink,1.65);
    if(d.angle===2)path(c,'M12 348L60 342L57 395L32 405L12 395Z',null,ink,1.6);
    c.restore();
  }c.restore();
}
function technicalDrawing(edge){
  const c=ctx(lineLayer);c.clearRect(0,0,1024,1024);
  if(plate()){c.putImageData(edge,0,0);return}
  if(d.category==='pants')return drawPants(c,true);
  // Trace the alpha silhouette independently from fabric brightness and print.
  const a=ctx(baseLayer).getImageData(0,0,1024,1024).data,p=edge.data;
  for(let i=3;i<p.length;i+=4){
    const on=a[i]>95;p[i]=on&&(a[i-8]<96||a[i+8]<96||a[i-8192]<96||a[i+8192]<96)?255:0;
  }
  c.save();c.drawImage(baseLayer,0,0);c.globalCompositeOperation='source-in';c.fillStyle='white';c.fillRect(0,0,1024,1024);c.restore();
  const outline=make();ctx(outline).putImageData(edge,0,0);c.drawImage(outline,0,0);
  c.save();c.globalCompositeOperation='source-atop';const ink='#222127';
  if(hasTop()){
    c.save();tilt(c);
    path(c,'M446 145Q435 196 469 233M578 146Q590 203 555 233M475 202Q496 236 492 298M549 201Q529 239 532 298M512 112V298',null,ink,1.8);
    c.setLineDash([4,4]);path(c,'M451 144Q440 193 474 231M573 146Q584 200 550 232M517 112V297',null,ink,1.2);c.restore();
    if(d.sleeve)for(const axis of armAxes()){
      const {left,right}=armStrip(axis,[0,.29,.32,.98,.53,1][d.sleeve],()=>29);
      path(c,trace([left[46],right[46]]),null,ink,2);path(c,trace([left[2],right[6]]),null,ink,1.8);
    }
  }
  path(c,'M365 298Q512 310 658 298M365 291Q512 303 658 291',null,ink,1.8);
  if(d.category!=='upper_body'){
    const {line,seam,trim}=skirtMesh(d.body,d.angle);
    for(let j=-3;j<=3;j++)path(c,trace(seam(j*.21,.016,.98)),null,'#353039',1.42);
    for(const t of trim==='tiers'||trim==='tutu'?[.25,.43,.64,.84,.98]:trim==='flounce'?[.69,.82,.98]:[.98])path(c,trace(line(-1,1,t)),null,ink,1.8);
    if(d.body===0&&!d.angle)path(c,'M415 464Q500 415 704 562M334 622Q518 514 780 727',null,ink,2);
    if(['wrap','petal','slit'].includes(trim))path(c,'M548 304Q488 548 392 794',null,ink,2);
  }
  c.restore();
}
