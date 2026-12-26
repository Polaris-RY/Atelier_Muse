// MakeHuman hm08 is in decimetres and Y-up. Map its anatomical landmarks
// onto the design's vertical reference, independently of the circumference fit.
function sampleProfile(rows,value){
  let j=1;
  while(j<rows.length-1&&rows[j][0]<value)j++;
  const a=rows[j-1],b=rows[j],t=limit((value-a[0])/(b[0]-a[0]),0,1);
  return a.slice(1).map((x,i)=>x+(b[i+1]-x)*t);
}
const landmarks=[[-8.17844,1],[-7.5,.958],[-3.8,.705],[-1.49,.505],[-.42,.425],[.8,.375],[1.84,.31],[3.3,.226],[4.32,.179],[4.75,.158],[5.2,.142],[5.5,.121],[7.46622,0]];
const armSource=[[.146,1.55,.14],[.19,1.66,.2],[.25,1.75,.14],[.315,1.89,.13],[.393,2.06,.32],[.445,2.05,.47],[.513,1.93,.7]];
function armCenter(t,shoulder,clearance){
  const u=limit((t-.155)/.317,0,1.14);
  return shoulder*.826+u*((d.proportion===1?8.1:6.5)+(d.pose===3?8:0))+clearance*u**1.45;
}
function armDepth(t){return 1.2+Math.max(0,t-.32)*21}
const mmIndices=[];
for(let i=0;i<formMesh.f.length;i+=4){const [a,b,c,e]=formMesh.f.slice(i,i+4);mmIndices.push(a,b,c,a,c,e)}

function mannequin(add,m,clearance){
  const H=m.height,fashion=d.proportion!==1,headScale=(fashion?8.65:9.6)*(H/165)**.54,hip=m.hip/5.56,bust=m.bust/5.37,waist=m.waist/5.55,shoulder=m.shoulder/2;
  const shape=[
    [0,headScale,headScale,.36],[.12,headScale,headScale,.35],[.14,fashion?7.9:9,9,.21],
    [.16,shoulder/1.94,10,.16],[.184,shoulder/1.97,10,.2],
    [.222,bust/1.35,bust*.7,.35],[.26,bust*.7,bust*.69,.52],
    [.31,waist/1.18,waist*.91,.59],[.357,(hip*.64+waist*.36)/1.44,hip*.67,.51],
    [.425,hip/1.72,hip*.64,.21],[.51,hip*.57,hip*.63,.42],
    [.69,hip*.55,hip*.58,.44],[.91,hip*.51,hip*.56,.31],[1,fashion?7.8:9.3,9,.35]
  ];
  const p=formMesh.v,positions=new Float32Array(p.length/4*3),colors=new Float32Array(positions.length),regions=new Float32Array(p.length/4*3);
  const atelier=d.formStyle==='linen';
  const linen=atelier?new THREE.Color('#d8c8b0'):new THREE.Color(skinTones[d.skin??1]).lerp(new THREE.Color('#f5e9d8'),.18);
  const hair=new THREE.Color(avatar().hair);
  const headY=t=>H*(1-t+(fashion?.009*Math.min(t/.11,Math.max(0,(.156-t)/.046)):0));
  const headXYZ=(x,y,z)=>[x*headScale,headY(sampleProfile(landmarks,y)[0])+Math.max(0,y-7.466)*headScale,(z-.36)*headScale];
  for(let i=0,k=0;i<p.length;i+=4,k+=3){
    const x=p[i],y=p[i+1],z=p[i+2],arm=p[i+3],t=sampleProfile(landmarks,y)[0],sign=Math.sign(x);
    const [sx,sz,origin]=sampleProfile(shape,t);
    let X=x*sx,Z=(z-origin)*sz;
    if(arm){
      const [cx,cz]=sampleProfile(armSource,t),radius=limit((fashion?8.6:9.4)*(m.bust/85)**.58,6.8,13);
      X+=arm*(sign*(armCenter(t,shoulder,clearance)+(Math.abs(x)-cx)*radius)-X);
      Z+=arm*(armDepth(t)+(z-cz)*radius-Z);
    }
    // Tuck hidden parts of the body inside the fitted garment shell. Keep
    // neck, arms and the exposed part of each leg on the original surface.
    if(!bodyOnly){
      const upper=limit((t-.181)/.039,0,1),lower=limit((.538-t)/.046,0,1),coverage=Math.min(upper,lower)*(1-arm);
      Z*=1-coverage*(z>.4?.37:.25);X*=1-coverage*.12;
    }
    const tone=linen.clone();
    if(!atelier&&y>6.04&&y>6.78+.54*(z-1.08)-.45*x*x&&z<1.38)tone.lerp(hair,.94);
    regions[k]=x;regions[k+1]=t;regions[k+2]=arm;
    positions[k]=X;positions[k+1]=headY(t);positions[k+2]=Z;tone.toArray(colors,k);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));geometry.setAttribute('region',new THREE.BufferAttribute(regions,3));
  const indices=[];
  for(let i=0;i<mmIndices.length;i+=3){
    const a=mmIndices[i],b=mmIndices[i+1],c=mmIndices[i+2];
    if(atelier&&Math.min(regions[a*3+1],regions[b*3+1],regions[c*3+1])<.127)continue;
    indices.push(a,b,c);
  }
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const skin=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82});
  if(bodyOnly&&!atelier)skin.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 region; varying vec3 zone;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nzone=region;');
    shader.fragmentShader='varying vec3 zone;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float neckline=.16+.033*max(0.,1.-zone.x*zone.x);
      float suit=smoothstep(0.,.001,zone.y-neckline)*(1.-smoothstep(.575,.576,zone.y))*(1.-smoothstep(.32,.34,zone.z));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.092,.069,.084),suit);`);
  };
  add(geometry,skin);
  if(atelier){
    const metal=new THREE.MeshStandardMaterial({color:'#b3915f',metalness:.35,roughness:.4});
    const top=add(new THREE.CylinderGeometry(5.1,5.75,2.2,64),metal);top.position.set(0,H*.87,.2);
    const neck=add(new THREE.CylinderGeometry(5.5,5.9,3,64),new THREE.MeshStandardMaterial({color:linen,roughness:.88}));neck.position.set(0,H*.858,.2);
    const finial=add(new THREE.SphereGeometry(2.35,32,24),metal);finial.position.set(0,H*.883,.2);finial.scale.y=.83;
    return geometry;
  }
  // Eye centres follow MakeHuman's eye helper joints. The sclera is matte.
  for(const s of [-1,1]){
    const eye=add(new THREE.SphereGeometry(.145*headScale,24,16),new THREE.MeshStandardMaterial({color:0xdac1ac,roughness:.72}));
    eye.position.set(...headXYZ(s*.283,6.434,1.102));
    const iris=add(new THREE.SphereGeometry(.057*headScale,20,12),new THREE.MeshStandardMaterial({color:0x493027,roughness:.5}));
    iris.scale.z=.35;iris.position.copy(eye.position);iris.position.z+=.133*headScale;
  }
  // Swept sculpted cap, tapered at the temples and gathered at the nape.
  const hairMaterial=new THREE.MeshStandardMaterial({color:hair,roughness:.76,side:THREE.DoubleSide});
  const verts=[],triangles=[];
  for(let j=0;j<=32;j++)for(let i=0;i<=128;i++){
    const a=2*Math.PI*i/128,v=j/32,s=Math.sin(a),co=Math.cos(a);
    const phi=v*(1.85-.54*co-.08*co*co+.23*s*co),wave=.014*Math.cos(32*a+v*3)*v;
    const x=(.807+wave)*Math.sin(phi)*s,z=.425+(.98+wave)*Math.sin(phi)*co;
    const y=6.55+(1.034+wave)*Math.cos(phi)+.05*s*Math.sin(phi);
    verts.push(...headXYZ(x,y,z));
    if(i&&j){const k=j*129+i;triangles.push(k-130,k-1,k,k-130,k,k-129)}
  }
  const cap=new THREE.BufferGeometry();cap.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));cap.setIndex(triangles);cap.computeVertexNormals();add(cap,hairMaterial);
  if(d.avatar!==3){
    const bun=add(new THREE.SphereGeometry(headScale*(d.avatar===1?.46:.39),36,24),hairMaterial);
    bun.position.set(...headXYZ(0,d.avatar===1?6.46:7.43,d.avatar===1?-.49:-.1));bun.scale.set(1.09,.92,.89);
  }
  return geometry;
}

const clothBounds=[[],[]],cutWidths=[],cutCenters=[];
// Recover the actual front silhouette, in artwork pixels. Use the same
// vertical scale for the hem and lateral flare; fit only the waist and hips.
function skirtFit(m){
  const row=skirts[d.body],length=d.body<6?655:row[2];
  const drop=length*(.676/655),unit=m.height*drop/length,waist=m.waist/5.55+1.1,hip=m.hip/5.56;
  const custom=plate()||result;
  function radius(f){
    const y=301+f*length,u=limit(drop*f/.116,0,1),k=limit(f*length/226,0,1);
    const scanned=sampleWidth(y),pattern=skirtWidth(row,f);
    const width=custom||d.body<6?scanned||pattern:pattern;
    const body=waist+(hip+1.15-waist)*Math.sin(u*Math.PI*.5);
    const ease=(1-k)**2;
    const art=width*unit+(waist-37*unit)*ease;
    const taper=limit((f-.25)/.29,0,1);
    const floor=body*(1-(row[5]==='trumpet'?.21:0)*taper);
    return Math.max(floor,Math.min(art,waist+f*length*.38));
  }
  const center=f=>d.body<6&&!custom?(cutCenters[Math.round(301+length*f)]||0)*unit*limit((f-.21)*2.1,0,1):0;
  return {length,drop,radius,center};
}
function sampleWidth(y){
  const row=Math.floor(y),p=cutWidths[row];if(!p)return 0;
  return p+((cutWidths[row+1]||p)-p)*(y-row);
}
function projectCloth(c,src,side,custom){
  const data=ctx(src).getImageData(0,0,1024,1024).data,rows=[];
  for(let y=0;y<1024;y++){
    let l=0,r=1023;const first=y*4096+3;
    while(l<1024&&data[first+l*4]<96)l++;
    while(r>l&&data[first+r*4]<96)r--;
    if(r>l)rows[y]=[l,r];
  }
  const y0=rows.findIndex(Boolean),y1=rows.length-1;
  const limits=clothBounds[side/2]=[];
  if(!side){cutWidths.length=0;cutCenters.length=0}
  if(y0<0)return;
  // Retain original artwork proportions. Smooth the envelope rather than
  // resampling single scan lines to different scales at every pleat.
  for(let y=0;y<1024;y++){
    let left=0,right=0,weight=0;
    const radius=y<310?8:16;
    for(let j=-radius;j<=radius;j++){
      const r=rows[y+j];if(!r)continue;
      const w=radius+1-Math.abs(j);left+=r[0]*w;right+=r[1]*w;weight+=w;
    }
    limits[y]=weight?[left/weight,right/weight]:[470,554];
  }
  // Replicate a narrow edge bleed to avoid blank fringes at the seam.
  const bleed=make(),b=ctx(bleed);b.drawImage(src,0,0);b.globalCompositeOperation='destination-over';
  rows.forEach(([l,r],y)=>{
    b.drawImage(src,l+2,y,3,1,l-57,y,61,1);b.drawImage(src,Math.max(0,r-4),y,3,1,r-3,y,60,1);
  });
  const start=hasTop()?145:295,end=d.category==='upper_body'?436:d.category==='pants'?trousers[d.body][1]:298+skirts[d.body][2];
  if(custom){
    c.drawImage(bleed,0,y0,1024,y1-y0+1,side*512,start,1024,end-start);
    const original=limits.slice();for(let j=0;j<1024;j++)limits[j]=original[limit(Math.round(y0+(y1-y0)*(j-start)/(end-start)),y0,y1)];
  }else c.drawImage(bleed,side*512,0);
  if(!side){
    const endY=custom?end:y1;
    for(let y=298;y<=endY;y++){
      const [left,right]=limits[y];
      cutWidths[y]=(right-left)*.5;cutCenters[y]=(right+left)*.5-512;
    }
    if(endY<=301)return;
    // Short layers sometimes overhang the rest of a skirt. Smooth the mesh
    // independently from the texture, keeping the waist and hem fixed.
    let rim=endY;for(let y=Math.max(301,endY-66);y<endY;y++)if(cutWidths[y]>cutWidths[rim])rim=y;
    for(let y=rim+1;y<1024;y++){
      const u=limit((y-rim)/Math.max(1,endY-rim),0,1);
      cutWidths[y]=cutWidths[rim]*(1+.025*u);cutCenters[y]=cutCenters[rim];
      if(!custom&&d.body<6)limits[y]=limits[rim];
    }
    for(const profile of [cutWidths,cutCenters]){
      const input=profile.slice();
      for(let y=301;y<=endY;y++){
        const radius=Math.min(23,y-301);let sum=0;
        for(let j=-radius;j<=radius;j++)sum+=input[Math.min(y+j,1023)]*(radius+1-Math.abs(j));
        profile[y]=sum/((radius+1)**2);
      }
    }
  }
}
function projectU(u,y,back){
  const bounds=clothBounds[+back][limit(Math.round(y),0,1023)];if(!bounds)return u;
  const [l,r]=bounds;return (l+(r-l)*(.025+u*.95))/1024;
}

// The two shoulder pieces have their own UVs. Bend them around the arms,
// and draw the original crossing sash over the bodice, including its beads.
function featherShoulder(add,m,texture,body){
  const shoulder=m.shoulder/2,bust=m.bust/5.37,waist=m.waist/5.55;
  const positionY=y=>m.height*(1-y/972);
  // Cache only the left shoulder's triangles and project the fabric onto
  // the fitted body's front surface, including for non-default measurements.
  const triangles=[],xyz=body.attributes.position.array,index=body.index.array;
  for(let i=0;i<index.length;i+=3){
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
    if(xyz[a]>4||xyz[a+1]<m.height*.71||xyz[a+1]>m.height*.89)continue;
    const x=xyz[a],y=xyz[a+1],dx=xyz[b]-x,dy=xyz[b+1]-y,ex=xyz[c]-x,ey=xyz[c+1]-y;
    const det=dx*ey-dy*ex;
    if(Math.abs(det)>.0001)triangles.push({x,y,dx,dy,ex,ey,det,a,b,c});
  }
  function surface(x,y,z){
    for(const tri of triangles){
      const rx=x-tri.x,ry=y-tri.y;
      const u=(rx*tri.ey-ry*tri.ex)/tri.det;if(u<0||u>1)continue;
      const v=(ry*tri.dx-rx*tri.dy)/tri.det;if(v<0||u+v>1)continue;
      const front=xyz[tri.a+2]*(1-u-v)+xyz[tri.b+2]*u+xyz[tri.c+2]*v;
      z=Math.max(z,front+.55);
    }
    return z;
  }
  const material=new THREE.MeshStandardMaterial({map:texture,alphaTest:.32,side:THREE.DoubleSide,roughness:.9});
  function panel(sample){
    const positions=[],uv=[],faces=[],cols=44,rows=24;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const [x,y,z,px,py]=sample(i/cols,j/rows);
      positions.push(x,y,x<0?surface(x,y,z):z);uv.push(px/1024,1-py/1024);
      if(i&&j){const k=j*(cols+1)+i;faces.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1)}
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(faces);geo.computeVertexNormals();add(geo,material);
  }
  panel((u,v)=>{
    const px=358+119*u,py=107+v*129;
    const x=-shoulder*.81+(px-442)*m.height/1050;
    const z=(v-.17)*9.4+3.25*u+1.35*Math.sin(u*5+v*2)+.7*Math.sin(u*17+v*5);
    return [x,positionY(py),z,px,py];
  });
  panel((u,v)=>{
    const a=u*Math.PI,s=Math.sin(a),co=Math.cos(a),arm=armCenter(.196,shoulder,0);
    const x=(arm+limit(bust*.28,3.7,7)+.21+v*.41)*s;
    const z=(bust*.8+1.55+v*.75)*co+1.15;
    return [x,positionY(201-19*s+34*v),z,524+65*s,202-22*s+30*v];
  });
  panel((u,v)=>{
    const px=414+40*u+v*108,py=151+v*126;
    const y=151+v*126,t=limit((y-205)/71,0,1),w=(1-t)*(bust+1.35)+t*(waist+2);
    const side=limit((px-512)/79,-.98,.97),x=side*w;
    const depth=(1-t)*(bust*.8+1.65)+t*(waist*.74+2.12);
    const overShoulder=limit(v/.47,0,1),front=depth*Math.sqrt(1-side*side)+1.65+.3*Math.sin(Math.PI*u);
    const z=(.8+u*2.7)*(1-overShoulder)+front*overShoulder;
    return [x,positionY(y),z,px,py];
  });
}

// Feather the turning edges of the front and back together in panel space.
// Both panels stay in their original coordinates at the centre of the dress.
function softenSeams(c){
  const frame=c.getImageData(0,0,2048,1024),p=frame.data,original=p.slice();
  for(let y=0;y<1024;y++){
    const [l,r]=clothBounds[0][y]||[470,554],[bl,br]=clothBounds[1][y]||[470,554];
    for(const side of [-1,1]){
      // Blend exactly once per texel even if the paired panels have different
      // widths. Feather the generated back more than the hand-drawn front.
      const mix=(origin,span,target,targetSpan,depth,maxWeight)=>{
        if(Math.abs(span)<1)return;
        const edge=origin+.025*span,n=Math.ceil(Math.abs(span)*depth);
        for(let j=-1;j<n;j++){
          const t=Math.max(0,j/n),w=maxWeight*(1-t*t*(3-2*t));
          const a=4*(2048*y+Math.round(edge)+j*Math.sign(span));
          const b=4*(2048*y+Math.round(target+(.025+t*depth)*targetSpan));
          for(let k=0;k<3;k++)p[a+k]=original[a+k]*(1-w)+original[b+k]*w;
        }
      };
      const front=side===1?r:l,rear=1024+(side===1?bl:br);
      mix(front,side*(l-r),rear,side*(br-bl),.065,.38);
      mix(rear,side*(br-bl),front,side*(l-r),.14,.62);
    }
  }
  c.putImageData(frame,0,0);
}
