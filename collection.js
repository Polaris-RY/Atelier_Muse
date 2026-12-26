// Length, hem half-width, hip width, shape, folds and finishing treatment.
const skirts=[
  ['蓬蓬裙','Tulle',652,271,124,'bell',14,'tiers'],
  ['A 字裙','A-line',652,266,83,'flare',9,'wrap'],
  ['鱼尾裙','Mermaid',652,173,76,'trumpet',11,'train'],
  ['直筒裙','Column',652,108,71,'slim',8,'wrap'],
  ['高低裙','Cascade',652,247,94,'flare',11,'cascade'],
  ['开衩裙','Slit',652,146,75,'slim',9,'slit'],
  ['百褶裙','Pleats',457,169,78,'flare',28,'knife','#a099b9'],
  ['蛋糕裙','Ruffles',590,245,95,'bell',20,'tiers','#dda8b4'],
  ['花苞裙','Tulip',278,87,124,'tulip',10,'petal','#c97d84'],
  ['大拖尾','Train',650,356,83,'trumpet',16,'train','#b0c0d9'],
  ['茶歇裙','Tea dress',469,202,84,'flare',10,'wrap','#96ac95'],
  ['铅笔裙','Pencil',353,63,79,'slim',6,'vent','#535971'],
  ['芭蕾裙','Ballet',211,189,136,'bell',24,'tutu','#e6bec5'],
  ['荷叶边裙','Flounce',559,198,71,'slim',14,'flounce','#bc768b'],
  ['斜裁裙','Bias cut',541,152,78,'flare',8,'bias','#87aaae'],
  ['马面裙','Brocade',577,179,82,'flare',30,'brocade','#953955'],
  ['伞裙','Circle',392,244,113,'bell',13,'circle','#9aa8c9'],
  ['燕尾裙','Swallowtail',635,222,102,'flare',13,'tail','#738197']
];
for(const row of skirts.slice(6)){parts.body.push(row[0]);bases.push(row[8])}
const angleNames=['正面','侧面','背面'];
const strokes=()=>d.strokes.filter(s=>(s.angle||0)===d.angle);
const plate=()=>d.plates[d.angle];
function strokePath(c,s,color){
  c.lineCap=c.lineJoin='round';c.lineWidth=s.size;c.strokeStyle=color;
  c.beginPath();c.moveTo(...s.points[0]);for(const pt of s.points)c.lineTo(...pt);c.stroke();
}
function skirtWidth(row,t){
  const [,,len,end,hip,shape]=row, u=Math.min(1,105/len), hipEase=Math.sin(Math.min(1,t/u)*Math.PI/2);
  if(shape==='bell')return 37+(end-37)*Math.pow(t,.69);
  if(shape==='flare')return 37+(end-37)*t+(hip-37-(end-37)*u)*hipEase*(1-t);
  const v=Math.max(0,(t-u)/(1-u));
  if(shape==='trumpet')return 37+(hip-37)*hipEase-27*Math.sin(v*Math.PI)+(end-hip)*Math.pow(Math.max(0,(v-.48)/.52),2.6);
  if(shape==='tulip')return 37+(hip-37)*hipEase+(end-hip)*v*v;
  return 37+(hip-37)*hipEase+(end-hip)*Math.pow(v,end>hip?3.5:1);
}
function skirtMesh(index,angle){
  const row=skirts[index], [,,length,,,shape,count,trim]=row,side=angle===1,back=angle===2;
  const trailing=trim==='train'||trim==='tail'||(length>600&&shape!=='slim');
  function point(u,t){
    const width=skirtWidth(row,t),sweep=side?(trailing?138:28)*t*t:0;
    const x=512+width*u*(side?.75:1)+sweep+(side?8*Math.sin(6*t):0);
    let h=length;
    if(!back&&trim==='bias')h-=215*(1-u)/2;
    if(!back&&(trim==='tail'||trim==='cascade'))h-=(trim==='tail'?325:201)*(side?(1-u)/2:1-Math.abs(u)**1.6);
    if(side&&trailing)h-=45*(1-u);
    if(trim==='petal')h-=45*Math.exp(-8*(u-.26)**2);
    const wave=(trim==='knife'?3:8)*Math.sin(u*count*Math.PI)+4*Math.cos(9*u);
    return [x,298+t*(h+wave-17*u*u)];
  }
  const line=(a,b,t)=>Array.from({length:Math.max(72,count*6)+1},(_,i,arr)=>point(a+(b-a)*i/Math.max(72,count*6),t));
  const seam=(u,start,end)=>Array.from({length:33},(_,i)=>point(u,start+(end-start)*i/32));
  const panel=(a,b,start,end)=>[...seam(a,start,end),...line(a,b,end),...seam(b,end,start),...line(b,a,start)];
  return {point,line,seam,panel,count,trim,length};
}
const trace=(pts,closed=false)=>'M'+pts.map(([x,y])=>`${x.toFixed(1)} ${y.toFixed(1)}`).join('L')+(closed?'Z':'');
const thumbs=new Map();
function skirtIcon(i){
  const key=i+d.category;if(thumbs.has(key))return thumbs.get(key);
  const {panel,seam,line,trim}=skirtMesh(i,0);
  let outline=trace(panel(-1,1,0,1),true),lines='';
  if(d.category==='dresses')outline+='M476 300L446 111L509 147L577 111L548 300Z';
  for(let j=-2;j<=2;j++)lines+=trace(seam(j*.3,.03,.99));
  if(trim==='tiers'||trim==='flounce'||trim==='tutu')for(const t of [.4,.65,.84])lines+=trace(line(-1,1,t));
  if(trim==='wrap'||trim==='petal')lines+='M545 301Q542 488 389 600';
  const svg=`<svg class="sketch" viewBox="120 48 784 967" fill="none" stroke-width="11" stroke-linejoin="round"><path d="${outline}" fill="#edeae6"/><path d="${lines}" stroke-width="7"/></svg>`;
  thumbs.set(key,svg);return svg;
}
function newSkirt(c,index){
  const {point,line,seam,panel,count,trim}=skirtMesh(index,d.angle),[main,second,gold]=d.colors,rand=seeded(204+index);
  const dark=tint(main,-.64),edge='#493d3c',shadow='#271b3161',back=d.angle===2;
  c.save();c.lineJoin='round';
  function silk(a,b,start,end,col,folds){
    const fabric=path(c,trace(panel(a,b,start,end),true),col,edge,1.6);
    c.save();c.clip(fabric);
    for(let j=0;j<folds;j++){
      const u=a+(b-a)*j/folds,v=u+(b-a)/folds;
      // Short gradient segments follow the opening of each pleat.
      for(let n=0;n<24;n++){
        const t=start+n*(end-start)/24,bot=t+(end-start)/24+.002;
        const x=point(u,t)[0],right=point(v,t)[0],g=c.createLinearGradient(x,0,right,0);
        const light=.12+.14*Math.cos(u*3);
        [[0,-.32],[.16,-.13],[trim==='knife'?.82:.63,light+.16],[.87,.02],[1,-.27]].forEach(([p,k])=>g.addColorStop(p,tint(col,k)));
        path(c,trace([point(u,t),point(u,bot),point(v,bot),point(v,t)],true),g);
      }
      path(c,trace(seam(u,start,end)),null,shadow,1.1);
      for(let k=0;k<4;k++)path(c,trace(seam(u+(v-u)*rand(),start,(start+end)/2+rand()*(end-start)/2)),null,k%2?'#fff4':'#42323438',rand()+.5);
    }
    c.restore();
    if(d.trim)path(c,trace(line(a,b,end)),null,gold,2.5);
    path(c,trace(line(a,b,end-.012)),null,edge,1);
  }
  silk(-1,1,0,1,main,count);
  if(trim==='tiers'||trim==='tutu'||trim==='flounce'){
    const layers=trim==='flounce'?[.82,.69]:[.84,.64,.43,.25];
    for(const t of layers){
      const rim=line(-1,1,t).map(([x,y],j)=>[512+(x-512)*1.07,y+8*Math.sin(j*.59)]);
      const s=trace([...rim,...line(1,-1,t-.19)],true);
      c.save();c.shadowColor=shadow;c.shadowBlur=9;c.shadowOffsetY=9;path(c,s,tint(main,.08)+'bd',dark,1);c.restore();
      path(c,trace(rim),null,second,3);
      for(let j=0;j<rim.length;j+=4)path(c,trace([point(j*2/(rim.length-1)-1,t-.16),rim[j]]),null,shadow,1.6);
    }
  }
  if(!back&&['petal','wrap','slit'].includes(trim)){
    const p=point(-.91,1),q=point(.52,.06),r=point(.19,1);
    const flap=`M${q}Q${point(.55,.68)} ${p}L${r}Z`;
    path(c,flap,tint(main,-.31)+'b5',dark,1.2);if(d.trim)path(c,`M${q}Q${point(.55,.68)} ${p}`,null,gold,3);
  }
  if(trim==='brocade'){
    silk(-.33,.33,0,1,tint(main,-.1),2);
    if(d.trim){for(let i=-4;i<=4;i++)flower(c,...point(i*.22,.9),12,gold);
      for(const t of [.81,.84,.95,.97])path(c,trace(line(-1,1,t)),null,gold,3)}
  }
  if(d.trim&&['train','circle','tail'].includes(trim))for(let i=0;i<90;i++)flower(c,...point(rand()*1.92-.96,.86+rand()*.123),3+rand()*6,i%3?gold:second);
  if(trim==='vent'&&back)path(c,trace([point(-.16,1),point(0,.62),point(.08,1)]),dark,edge,1.8);
  c.restore();
}

// A construction drawing, not a reconstruction of the hidden side of a photograph.
function elevation(c,f){
  const side=d.angle===1,[col,trim]=d.colors,edge=tint(col,-.62),accent=d.trim?d.colors[2]:edge;
  const grad=c.createLinearGradient(437,0,589,0);
  [-.48,-.12,.32,-.13,.22,-.39].forEach((v,i)=>grad.addColorStop(i/5,tint(col,v)));
  if(d.category!=='upper_body')newSkirt(c,d.body);
  else{
    const y=[422,433,345,436,473,445][d.body],w=[74,108,60,76,114,86][d.body];
    path(c,`M475 291Q460 323 ${512-w} ${y}Q522 ${y+13} ${512+w} ${y}L549 291Z`,grad,edge,2);
  }
  if(d.category==='lower_body'){path(c,'M475 291H549L551 310H473Z',grad,edge);return colorize()}
  const base=c;c=startBodice();
  const low=[184,163,142,142,146,119,137,159,165,151,157][d.neck];
  const neck=side?`M444 193Q491 ${low-23} 561 ${low}`:`M433 ${low}Q467 ${low+15} 512 ${d.neck===2?260:low+46}Q557 ${low+13} 591 ${low}`;
  const body=neck+(side?'Q566 205 547 300H475C500 243 416 244 444 193Z':'Q551 248 549 301H475Q472 235 433 '+low+'Z');
  path(c,body,grad,edge,1.7);path(c,neck,null,trim,7);
  c.save();c.clip(new Path2D(body));
  for(let j=0;j<14;j++)path(c,`M425 ${160+12*j}Q505 ${183+12*j} 588 ${148+j*12}`,null,j%2?'#fff7':'#37284078',1.2);
  c.restore();
  if(side)path(c,'M523 178Q506 218 529 302',null,edge,2);
  else{
    path(c,`M503 ${low+43}L506 301M521 ${low+43}L518 301`,null,accent,3);
    for(let j=low+46;j<290;j+=11)path(c,`M505 ${j}l14 10M519 ${j}l-14 10`,null,edge,1.8);
    if(d.detail===1)path(c,'M512 300Q420 234 447 340L512 307L574 340Q598 242 512 300L484 478L506 448L517 318L559 458L561 412Z',accent,edge,1.6);
  }
  joinBodice(base);colorize();
}
function chooseAngle(i){
  d.angle=i;result=tryResult=null;setZoom(0);silhouette();save();render();
}
function triptych(){
  const current=d.angle,out=make(2400,1140),c=ctx(out);
  c.fillStyle='#faf7f1';c.fillRect(0,0,out.width,out.height);
  try{
    angleNames.forEach((name,i)=>{
      d.angle=i;silhouette();const image=flat(view===1);
      c.save();c.translate(800*i,0);c.fillStyle='#663747';c.textAlign='center';c.font='26px Microsoft YaHei';
      c.fillText(name+(i&&!plate()?' · 示意':''),400,1084);
      const w=plate()?792:1016;c.beginPath();c.rect(0,0,800,1024);c.clip();
      if(!plate()&&!view)c.drawImage(form,-108,8,1016,1016);c.drawImage(image,400-w/2,516-w/2,w,w);if(!view){c.translate(-108,8);c.scale(1016/1024,1016/1024);foregroundArm(c)}c.restore();
    });
  }finally{d.angle=current;silhouette()}
  return out;
}
